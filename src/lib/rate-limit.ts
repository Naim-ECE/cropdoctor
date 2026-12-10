import { db } from "./db";
import { env } from "./env";
import { ApiError } from "./http";

const DAY = 86_400_000;

export const LIMITS = {
  anonPerVisitorPerDay: 2,
  anonPerIpPerDay: 6,
  userPerDay: 60,
  codesPerEmailPerHour: 5,
  codesPerIpPerHour: 12,
} as const;

/** Throws 429 if this caller already used up today's free allowance. */
export async function assertDiagnosisAllowed(args: { visitorId: string; ipHash: string; userId: string | null }): Promise<void> {
  const since = new Date(Date.now() - DAY);
  if (args.userId) {
    const n = await db.diagnosis.count({ where: { userId: args.userId, createdAt: { gt: since } } });
    if (n >= LIMITS.userPerDay) throw new ApiError(429, "Daily limit reached. Please come back tomorrow.", "DAILY_LIMIT");
    return;
  }
  const [byVisitor, byIp] = await Promise.all([
    db.diagnosis.count({ where: { visitorId: args.visitorId, userId: null, createdAt: { gt: since } } }),
    db.diagnosis.count({ where: { ipHash: args.ipHash, userId: null, createdAt: { gt: since } } }),
  ]);
  if (byVisitor >= LIMITS.anonPerVisitorPerDay || byIp >= LIMITS.anonPerIpPerDay) {
    throw new ApiError(429, "You have used today's free previews. Create a free account or buy credits to continue.", "FREE_LIMIT");
  }
}

/** Global safety valve on paid AI calls. */
export async function assertGlobalCap(): Promise<void> {
  const n = await db.diagnosis.count({ where: { cached: false, createdAt: { gt: new Date(Date.now() - DAY) } } });
  if (n >= env().DAILY_DIAGNOSIS_CAP) throw new ApiError(503, "We are at capacity today. Please try again tomorrow.", "CAPACITY");
}
