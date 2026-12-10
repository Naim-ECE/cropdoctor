import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "crypto";

export const sha256 = (value: string | Buffer): string => createHash("sha256").update(value).digest("hex");

export const randomToken = (bytes = 32): string => randomBytes(bytes).toString("base64url");

export const generateCode = (): string => randomInt(0, 1_000_000).toString().padStart(6, "0");

/** Keyed hash bound to a row id, so codes and IPs are never stored in the clear. */
export function keyedHash(value: string, context: string, secret: string): string {
  return createHmac("sha256", secret).update(`${context}:${value}`).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}
