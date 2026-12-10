import { NextRequest } from "next/server";
import { z } from "zod";
import { createCheckout } from "@/lib/polar";
import { ApiError, handle, json } from "@/lib/http";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const body = z.object({ pack: z.enum(["starter", "pro"]) });

export const POST = handle(async (req: NextRequest) => {
  const user = await getUser();
  if (!user) throw new ApiError(401, "Please sign in to buy credits.", "AUTH");
  const { pack } = body.parse(await req.json().catch(() => ({})));
  const url = await createCheckout({ pack, userId: user.id, email: user.email });
  return json({ url });
});
