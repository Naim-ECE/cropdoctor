import { db } from "@/lib/db";
import { diagnosisSchema } from "@/lib/diagnosis-schema";
import { ApiError, handle, json } from "@/lib/http";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const user = await getUser();
  if (!user) throw new ApiError(401, "Please sign in.", "AUTH");
  const rows = await db.diagnosis.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return json({
    data: rows.map((r) => {
      const parsed = diagnosisSchema.safeParse(r.result);
      return {
        id: r.id,
        createdAt: r.createdAt,
        unlocked: r.unlockedAt !== null,
        crop: parsed.success ? parsed.data.crop : r.crop,
        condition: parsed.success ? parsed.data.condition : "",
      };
    }),
  });
});
