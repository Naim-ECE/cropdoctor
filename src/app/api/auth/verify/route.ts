import { NextRequest } from "next/server";
import { z } from "zod";
import { keyedHash, safeEqualHex } from "@/lib/crypto";
import { db } from "@/lib/db";
import { need } from "@/lib/env";
import { ApiError, handle, json } from "@/lib/http";
import { createSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const body = z.object({ email: z.string().trim().toLowerCase().email().max(254), code: z.string().regex(/^\d{6}$/) });

export const POST = handle(async (req: NextRequest) => {
  const { email, code } = body.parse(await req.json().catch(() => ({})));
  const { SESSION_SECRET } = need("SESSION_SECRET");
  const bad = new ApiError(400, "That code is wrong or has expired.", "BAD_CODE");

  const row = await db.loginCode.findFirst({
    where: { email, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!row || row.attempts >= 5) throw bad;
  if (!safeEqualHex(keyedHash(code, row.id, SESSION_SECRET), row.codeHash)) {
    await db.loginCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
    throw bad;
  }
  const claimed = await db.loginCode.updateMany({ where: { id: row.id, consumedAt: null }, data: { consumedAt: new Date() } });
  if (claimed.count !== 1) throw bad;

  const user = await db.user.upsert({ where: { email }, update: {}, create: { email } });
  await createSession(user.id);
  return json({ ok: true, user: { email: user.email, credits: user.credits } });
});
