import { createHmac, timingSafeEqual } from "crypto";
import { env, need } from "./env";
import { ApiError } from "./http";
import { PACKS, type Pack } from "./pricing";

const baseUrl = (): string => (env().POLAR_SERVER === "sandbox" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh");

export function productIdFor(pack: Pack["id"]): string {
  const { POLAR_PRODUCT_STARTER, POLAR_PRODUCT_PRO } = env();
  const id = pack === "starter" ? POLAR_PRODUCT_STARTER : POLAR_PRODUCT_PRO;
  if (!id) throw new ApiError(503, "Checkout is not configured.", "NOT_CONFIGURED");
  return id;
}

/** Maps a Polar product id back to our pack. Credits are derived from THIS, never from client data. */
export function packForProduct(productId: string | null | undefined): Pack | null {
  if (!productId) return null;
  const e = env();
  if (e.POLAR_PRODUCT_STARTER === productId) return PACKS.find((p) => p.id === "starter") ?? null;
  if (e.POLAR_PRODUCT_PRO === productId) return PACKS.find((p) => p.id === "pro") ?? null;
  return null;
}

/** Creates a hosted Polar checkout session and returns its URL. */
export async function createCheckout(args: { pack: Pack["id"]; userId: string; email: string }): Promise<string> {
  const { POLAR_ACCESS_TOKEN, APP_URL } = need("POLAR_ACCESS_TOKEN", "APP_URL");
  const res = await fetch(`${baseUrl()}/v1/checkouts/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${POLAR_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "Polar-Version": env().POLAR_API_VERSION,
    },
    body: JSON.stringify({
      products: [productIdFor(args.pack)],
      customer_email: args.email,
      allow_discount_codes: false,
      // Metadata set on the checkout is copied to the resulting order.
      metadata: { user_id: args.userId, pack: args.pack },
      success_url: `${APP_URL.replace(/\/+$/, "")}/success?checkout_id={CHECKOUT_ID}`,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error("Polar checkout failed", res.status, await res.text().catch(() => ""));
    throw new ApiError(502, "We could not start the checkout. Please try again.", "CHECKOUT_FAILED");
  }
  const body = (await res.json()) as { url?: string };
  if (!body.url) throw new ApiError(502, "We could not start the checkout. Please try again.", "CHECKOUT_FAILED");
  return body.url;
}

export interface WebhookHeaders {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
}

/**
 * Standard Webhooks signature: base64 HMAC-SHA256 of "{webhook-id}.{webhook-timestamp}.{raw body}".
 * Secrets created after 8 Sep 2026 use the base64-decoded part after "whsec_"; older ones use the UTF-8 bytes of the whole string.
 * Both keys are tried, as Polar's own SDK does. The timestamp must be within 5 minutes.
 */
export function verifySignature(rawBody: string, headers: WebhookHeaders, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > 300) return false;

  const keys: Buffer[] = [Buffer.from(secret, "utf8")];
  if (secret.startsWith("whsec_")) keys.unshift(Buffer.from(secret.slice(6), "base64"));

  const provided = signature
    .split(" ")
    .map((part) => part.trim())
    .filter((part) => part.startsWith("v1,"))
    .map((part) => Buffer.from(part.slice(3), "base64"));
  if (provided.length === 0) return false;

  const content = `${id}.${timestamp}.${rawBody}`;
  for (const key of keys) {
    const expected = createHmac("sha256", key).update(content).digest();
    if (provided.some((p) => p.length === expected.length && timingSafeEqual(p, expected))) return true;
  }
  return false;
}

export interface ParsedEvent {
  type: string;
  orderId: string;
  status: string;
  email: string;
  productId: string | null;
  amountCents: number;
  currency: string;
  userId: string | null;
}

interface RawEvent {
  type?: string;
  data?: {
    id?: string;
    status?: string;
    product_id?: string | null;
    product?: { id?: string } | null;
    total_amount?: number;
    currency?: string;
    metadata?: { user_id?: unknown } | null;
    customer?: { email?: string } | null;
    user?: { email?: string } | null;
  };
}

export function parseEvent(payload: unknown): ParsedEvent | null {
  const p = payload as RawEvent;
  const d = p?.data;
  if (!p?.type || !d?.id) return null;
  const userId = d.metadata && typeof d.metadata.user_id === "string" ? d.metadata.user_id : null;
  return {
    type: p.type,
    orderId: String(d.id),
    status: d.status ?? "",
    email: (d.customer?.email ?? d.user?.email ?? "").toLowerCase(),
    productId: d.product_id ?? d.product?.id ?? null,
    amountCents: Number(d.total_amount ?? 0),
    currency: (d.currency ?? "usd").toUpperCase(),
    userId,
  };
}
