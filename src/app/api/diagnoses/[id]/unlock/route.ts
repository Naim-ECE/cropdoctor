import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { diagnosisSchema } from "@/lib/diagnosis-schema";
import { ApiError, handle, json } from "@/lib/http";
import { getUser, getVisitorId } from "@/lib/session";

export const dynamic = "force-dynamic";

export const POST = handle(async (_req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const user = await getUser();
  if (!user) throw new ApiError(401, "Please sign in to unlock your plan.", "AUTH");
  const visitorId = await getVisitorId();
  const row = await db.diagnosis.findUnique({ where: { id } });
  const mine = row && (row.userId === user.id || (row.userId === null && row.visitorId === visitorId));
  if (!row || !mine) throw new ApiError(404, "Not found.", "NOT_FOUND");
  const result = diagnosisSchema.parse(row.result);

  if (row.unlockedAt) return json({ id, unlocked: true, credits: user.credits, result });

  // Spend exactly one credit, and only if there is one (atomic, so double clicks cannot overspend).
  const credits = await db.$transaction(async (tx) => {
    const spent = await tx.user.updateMany({ where: { id: user.id, credits: { gt: 0 } }, data: { credits: { decrement: 1 } } });
    if (spent.count !== 1) throw new ApiError(402, "You have no credits left. Buy a pack to unlock this plan.", "NO_CREDITS");
    await tx.diagnosis.update({ where: { id }, data: { unlockedAt: new Date(), userId: user.id } });
    return (await tx.user.findUniqueOrThrow({ where: { id: user.id } })).credits;
  });
  return json({ id, unlocked: true, credits, result });
});
