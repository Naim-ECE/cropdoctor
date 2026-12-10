import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { diagnosisSchema, toPreview } from "@/lib/diagnosis-schema";
import { ApiError, handle, json } from "@/lib/http";
import { getUser, getVisitorId } from "@/lib/session";

export const dynamic = "force-dynamic";

export const GET = handle(async (_req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const [user, visitorId] = await Promise.all([getUser(), getVisitorId()]);
  const row = await db.diagnosis.findUnique({ where: { id } });
  const mine = row && ((user && row.userId === user.id) || (row.userId === null && row.visitorId === visitorId));
  if (!row || !mine) throw new ApiError(404, "Not found.", "NOT_FOUND");
  const result = diagnosisSchema.parse(row.result);
  const unlocked = row.unlockedAt !== null;
  return json({ id: row.id, unlocked, createdAt: row.createdAt, result: unlocked ? result : toPreview(result) });
});
