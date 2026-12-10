import { NextRequest } from "next/server";
import { z } from "zod";
import { keyedHash, sha256 } from "@/lib/crypto";
import { db } from "@/lib/db";
import { diagnosisSchema, toPreview, type DiagnosisResult } from "@/lib/diagnosis-schema";
import { env, need } from "@/lib/env";
import { diagnoseImage } from "@/lib/gemini";
import { ApiError, handle, json } from "@/lib/http";
import { MAX_IMAGE_BYTES, sniffImage } from "@/lib/image";
import { assertDiagnosisAllowed, assertGlobalCap } from "@/lib/rate-limit";
import { clientIp, getUser, getVisitorId } from "@/lib/session";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const cropSchema = z.string().trim().max(40).optional();

export const POST = handle(async (req: NextRequest) => {
  const { SESSION_SECRET } = need("SESSION_SECRET", "DATABASE_URL");
  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) throw new ApiError(400, "Please attach a photo.", "NO_IMAGE");
  if (file.size > MAX_IMAGE_BYTES) throw new ApiError(413, "That photo is too large. Please use a smaller one.", "TOO_LARGE");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) throw new ApiError(415, "Please upload a JPG, PNG or WEBP photo.", "BAD_TYPE");
  // Strip control characters so the crop note cannot smuggle instructions through odd formatting.
  const crop = cropSchema.parse(typeof form?.get("crop") === "string" ? (form?.get("crop") as string).replace(/[\u0000-\u001f]/g, " ") : undefined) || undefined;

  const user = await getUser();
  const visitorId = await getVisitorId();
  const ipHash = keyedHash(clientIp(req), "ip", SESSION_SECRET);
  await assertDiagnosisAllowed({ visitorId, ipHash, userId: user?.id ?? null });

  // The same photo + crop note within 30 days reuses the stored answer: no extra AI cost.
  const imageHash = sha256(bytes);
  const previous = await db.diagnosis.findFirst({
    where: { imageHash, crop: crop ?? null, createdAt: { gt: new Date(Date.now() - 30 * 86_400_000) } },
    orderBy: { createdAt: "desc" },
  });
  let result: DiagnosisResult;
  let cached = false;
  const parsedPrevious = previous ? diagnosisSchema.safeParse(previous.result) : null;
  if (parsedPrevious?.success) {
    result = parsedPrevious.data;
    cached = true;
  } else {
    await assertGlobalCap();
    result = await diagnoseImage(bytes, mime, crop);
  }

  let row = await db.diagnosis.create({
    data: { userId: user?.id ?? null, visitorId, ipHash, imageHash, crop: crop ?? null, result, model: env().GEMINI_MODEL, cached },
  });

  // A signed-in user with credits gets the full plan straight away (1 credit, taken atomically).
  let credits = user?.credits ?? 0;
  if (user) {
    const spent = await db.user.updateMany({ where: { id: user.id, credits: { gt: 0 } }, data: { credits: { decrement: 1 } } });
    if (spent.count === 1) {
      row = await db.diagnosis.update({ where: { id: row.id }, data: { unlockedAt: new Date() } });
      credits -= 1;
    }
  }
  const unlocked = row.unlockedAt !== null;
  return json({ id: row.id, unlocked, credits, loggedIn: Boolean(user), result: unlocked ? result : toPreview(result) });
});
