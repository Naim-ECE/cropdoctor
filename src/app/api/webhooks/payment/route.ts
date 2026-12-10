import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { env, need } from "@/lib/env";
import { ApiError, handle, json } from "@/lib/http";
import { packForProduct, parseEvent, verifySignature } from "@/lib/polar";

export const dynamic = "force-dynamic";

/**
 * Polar webhook. Credits are granted ONLY here, after the Standard Webhooks signature of the raw body checks out.
 * Idempotent: providerOrderId is unique, so a retried or redelivered event can never grant credits twice.
 */
export const POST = handle(async (req: NextRequest) => {
  const { POLAR_WEBHOOK_SECRET } = need("POLAR_WEBHOOK_SECRET");
  const raw = await req.text();
  const valid = verifySignature(
    raw,
    { id: req.headers.get("webhook-id"), timestamp: req.headers.get("webhook-timestamp"), signature: req.headers.get("webhook-signature") },
    POLAR_WEBHOOK_SECRET,
  );
  if (!valid) throw new ApiError(403, "Invalid signature", "BAD_SIGNATURE");

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new ApiError(400, "Invalid JSON");
  }
  const event = parseEvent(payload);
  if (!event) return json({ ignored: "unrecognised payload" }, { status: 202 });

  if (event.type === "order.paid") {
    if (event.status !== "paid") return json({ ignored: "not paid" }, { status: 202 });
    const pack = packForProduct(event.productId);
    if (!pack) {
      console.error("Webhook for an unknown product", event.productId, event.orderId);
      return json({ ignored: "unknown product" }, { status: 202 });
    }
    const user =
      (event.userId ? await db.user.findUnique({ where: { id: event.userId } }) : null) ??
      (event.email ? await db.user.upsert({ where: { email: event.email }, update: {}, create: { email: event.email } }) : null);
    if (!user) return json({ ignored: "no user" }, { status: 202 });

    try {
      await db.$transaction([
        db.purchase.create({
          data: {
            providerOrderId: event.orderId,
            userId: user.id,
            email: event.email || user.email,
            pack: pack.id,
            credits: pack.credits,
            amountCents: event.amountCents,
            currency: event.currency,
            testMode: env().POLAR_SERVER === "sandbox",
          },
        }),
        db.user.update({ where: { id: user.id }, data: { credits: { increment: pack.credits } } }),
      ]);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return json({ duplicate: true });
      throw err;
    }
    return json({ ok: true });
  }

  if (event.type === "order.refunded") {
    const purchase = await db.purchase.findUnique({ where: { providerOrderId: event.orderId } });
    if (!purchase || purchase.refundedAt) return json({ ok: true });
    await db.$transaction(async (tx) => {
      const claimed = await tx.purchase.updateMany({ where: { id: purchase.id, refundedAt: null }, data: { refundedAt: new Date() } });
      if (claimed.count !== 1) return;
      const user = await tx.user.findUniqueOrThrow({ where: { id: purchase.userId } });
      const take = Math.min(user.credits, purchase.credits); // never go below zero
      if (take > 0) await tx.user.update({ where: { id: user.id }, data: { credits: { decrement: take } } });
    });
    return json({ ok: true });
  }

  return json({ ignored: event.type }, { status: 202 });
});
