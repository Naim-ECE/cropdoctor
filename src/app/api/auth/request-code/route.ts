import { NextRequest } from "next/server";
import { z } from "zod";
import { generateCode, keyedHash } from "@/lib/crypto";
import { db } from "@/lib/db";
import { sendLoginCode } from "@/lib/email";
import { need } from "@/lib/env";
import { ApiError, handle, json } from "@/lib/http";
import { LIMITS } from "@/lib/rate-limit";
import { clientIp } from "@/lib/session";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

const body = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

export const POST = handle(async (req: NextRequest) => {
  const { email } = body.parse(await req.json().catch(() => ({})));
  const { SESSION_SECRET } = need("SESSION_SECRET");
  const ipHash = keyedHash(clientIp(req), "ip", SESSION_SECRET);
  const hourAgo = new Date(Date.now() - 3_600_000);

  const [byEmail, byIp, last] = await Promise.all([
    db.loginCode.count({ where: { email, createdAt: { gt: hourAgo } } }),
    db.loginCode.count({ where: { ipHash, createdAt: { gt: hourAgo } } }),
    db.loginCode.findFirst({ where: { email }, orderBy: { createdAt: "desc" } }),
  ]);
  if (byEmail >= LIMITS.codesPerEmailPerHour || byIp >= LIMITS.codesPerIpPerHour) {
    throw new ApiError(429, "Too many codes requested. Please try again later.", "RATE_LIMIT");
  }
  if (last && Date.now() - last.createdAt.getTime() < 45_000) {
    throw new ApiError(429, "Please wait a few seconds before asking for another code.", "COOLDOWN");
  }

  await db.loginCode.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86_400_000) } } });
  const id = randomUUID();
  const code = generateCode();
  await db.loginCode.create({ data: { id, email, ipHash, codeHash: keyedHash(code, id, SESSION_SECRET), expiresAt: new Date(Date.now() + 10 * 60_000) } });
  try {
    await sendLoginCode(email, code);
  } catch (err) {
    await db.loginCode.delete({ where: { id } }).catch(() => undefined);
    throw err;
  }
  return json({ ok: true });
});
