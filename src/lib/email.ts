import { env } from "./env";
import { ApiError } from "./http";

/** Sends the login code. Brevo over HTTPS in production; printed to the console in development. */
export async function sendLoginCode(to: string, code: string): Promise<void> {
  const e = env();
  const text = `Your ${e.EMAIL_FROM_NAME} login code is ${code}. It expires in 10 minutes. If you did not request it, ignore this e-mail.`;
  if (!e.BREVO_API_KEY || !e.EMAIL_FROM) {
    if (e.isProd) throw new ApiError(503, "E-mail login is not configured.", "NOT_CONFIGURED");
    console.info(`[DEV login code] ${to}: ${code}`);
    return;
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": e.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ sender: { name: e.EMAIL_FROM_NAME, email: e.EMAIL_FROM }, to: [{ email: to }], subject: `Your login code: ${code}`, textContent: text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    console.error("Brevo rejected the e-mail", res.status, await res.text().catch(() => ""));
    throw new ApiError(502, "We could not send the e-mail. Please try again.", "EMAIL_FAILED");
  }
}
