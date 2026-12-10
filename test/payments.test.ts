import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { beforeEach, test } from "node:test";
import { packForProduct, parseEvent, verifySignature } from "../src/lib/polar";

const NOW = 1_800_000_000;

beforeEach(() => {
  process.env.POLAR_PRODUCT_STARTER = "11111111-1111-4111-8111-111111111111";
  process.env.POLAR_PRODUCT_PRO = "22222222-2222-4222-8222-222222222222";
});

/** Signs the way Standard Webhooks does: base64 HMAC-SHA256 of "id.timestamp.body" with the decoded whsec_ key. */
function sign(body: string, secret: string, id = "evt_1", ts = NOW): { id: string; timestamp: string; signature: string } {
  const key = secret.startsWith("whsec_") ? Buffer.from(secret.slice(6), "base64") : Buffer.from(secret, "utf8");
  const sig = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest("base64");
  return { id, timestamp: String(ts), signature: `v1,${sig}` };
}
const SECRET = `whsec_${Buffer.from("super-secret-key-bytes").toString("base64")}`;

test("a correct Standard Webhooks signature is accepted", () => {
  const body = JSON.stringify({ type: "order.paid" });
  assert.equal(verifySignature(body, sign(body, SECRET), SECRET, NOW), true);
});

test("the legacy key scheme (UTF-8 bytes of the whole secret) is also accepted", () => {
  const body = JSON.stringify({ type: "order.paid" });
  const h = sign(body, "plain-secret-without-prefix");
  assert.equal(verifySignature(body, h, "plain-secret-without-prefix", NOW), true);
  const legacy = `whsec_${Buffer.from("x").toString("base64")}`;
  const sig = createHmac("sha256", Buffer.from(legacy, "utf8")).update(`evt_1.${NOW}.${body}`).digest("base64");
  assert.equal(verifySignature(body, { id: "evt_1", timestamp: String(NOW), signature: `v1,${sig}` }, legacy, NOW), true);
});

test("one valid signature among several is enough", () => {
  const body = "{}";
  const h = sign(body, SECRET);
  assert.equal(verifySignature(body, { ...h, signature: `v1,AAAA ${h.signature}` }, SECRET, NOW), true);
});

test("wrong secret, tampered body, bad timestamp, replays and missing headers are rejected", () => {
  const body = JSON.stringify({ credits: 1 });
  const good = sign(body, SECRET);
  assert.equal(verifySignature(body, sign(body, "whsec_b3RoZXI="), SECRET, NOW), false);
  assert.equal(verifySignature(body + " ", good, SECRET, NOW), false);
  assert.equal(verifySignature(body, good, SECRET, NOW + 301), false, "older than 5 minutes");
  assert.equal(verifySignature(body, sign(body, SECRET, "evt_1", NOW - 400), SECRET, NOW), false);
  assert.equal(verifySignature(body, { ...good, id: null }, SECRET, NOW), false);
  assert.equal(verifySignature(body, { ...good, signature: null }, SECRET, NOW), false);
  assert.equal(verifySignature(body, { ...good, signature: "garbage" }, SECRET, NOW), false);
  assert.equal(verifySignature(body, { ...good, timestamp: "not-a-number" }, SECRET, NOW), false);
});

test("credits come from the Polar product id, never from anything the client can send", () => {
  assert.equal(packForProduct("11111111-1111-4111-8111-111111111111")?.credits, 20);
  assert.equal(packForProduct("22222222-2222-4222-8222-222222222222")?.credits, 100);
  assert.equal(packForProduct("someone-elses-product"), null);
  assert.equal(packForProduct(null), null);
});

test("order events are parsed, including the user id copied from checkout metadata", () => {
  const e = parseEvent({
    type: "order.paid",
    data: {
      id: "ord_42",
      status: "paid",
      product_id: "11111111-1111-4111-8111-111111111111",
      total_amount: 1900,
      currency: "usd",
      metadata: { user_id: "u1", pack: "starter" },
      customer: { email: "A@B.com" },
    },
  });
  assert.deepEqual(e, { type: "order.paid", orderId: "ord_42", status: "paid", email: "a@b.com", productId: "11111111-1111-4111-8111-111111111111", amountCents: 1900, currency: "USD", userId: "u1" });
  assert.equal(parseEvent({ nope: true }), null);
  assert.equal(parseEvent(null), null);
  assert.equal(parseEvent({ type: "order.paid", data: { id: "x", metadata: { user_id: 5 } } })?.userId, null);
});
