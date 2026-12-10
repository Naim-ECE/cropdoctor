import { handle, json } from "@/lib/http";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const user = await getUser();
  return json({ user: user ? { email: user.email, credits: user.credits } : null });
});
