import type { User } from "@prisma/client";
import { cookies } from "next/headers";
import { randomToken, sha256 } from "./crypto";
import { db } from "./db";
import { env } from "./env";

const SESSION_COOKIE = "cd_session";
const VISITOR_COOKIE = "cd_vid";
const SESSION_DAYS = 30;

const cookieBase = () => ({ httpOnly: true, sameSite: "lax" as const, secure: env().isProd, path: "/" });

export async function createSession(userId: string): Promise<void> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.session.create({ data: { userId, tokenHash: sha256(token), expiresAt } });
  (await cookies()).set(SESSION_COOKIE, token, { ...cookieBase(), expires: expiresAt });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export async function getUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
}

/** Anonymous visitor id, so a free preview can be unlocked later by the same browser. */
export async function getVisitorId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(VISITOR_COOKIE)?.value;
  if (existing && /^[A-Za-z0-9_-]{20,64}$/.test(existing)) return existing;
  const id = randomToken(24);
  jar.set(VISITOR_COOKIE, id, { ...cookieBase(), maxAge: 365 * 86_400 });
  return id;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}
