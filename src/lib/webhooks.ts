import { eq } from "drizzle-orm";
import { webhookEvents } from "./db/schema";
import type { Db } from "./db/types";
import { markOrderPaid } from "./orders";

type RazorpayEvent = {
  event?: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string } };
    order?: { entity?: { id?: string; amount_paid?: number; currency?: string } };
  };
};

export type WebhookOutcome = "duplicate" | "ignored" | "paid" | "already_paid" | "unknown_order";

/**
 * Handle a Razorpay webhook whose signature has already been verified.
 * Idempotent: duplicate deliveries short-circuit, and markOrderPaid only
 * transitions once even if the browser callback got there first.
 */
export async function processRazorpayEvent(
  db: Db,
  eventId: string,
  body: RazorpayEvent,
  now: Date = new Date(),
): Promise<{ outcome: WebhookOutcome; orderId?: string }> {
  const [seen] = await db.select({ id: webhookEvents.id }).from(webhookEvents).where(eq(webhookEvents.id, eventId));
  if (seen) return { outcome: "duplicate" };

  const type = body.event ?? "unknown";
  let result: { outcome: WebhookOutcome; orderId?: string } = { outcome: "ignored" };

  if (type === "order.paid" || type === "payment.captured") {
    const payment = body.payload?.payment?.entity;
    const razorpayOrderId = body.payload?.order?.entity?.id ?? payment?.order_id;
    const amount = body.payload?.order?.entity?.amount_paid ?? payment?.amount;
    const currency = body.payload?.order?.entity?.currency ?? payment?.currency;
    if (razorpayOrderId && payment?.id && typeof amount === "number" && currency === "INR") {
      const res = await markOrderPaid(db, { razorpayOrderId, razorpayPaymentId: payment.id, amountPaise: amount }, now);
      if (!res) result = { outcome: "unknown_order" };
      else result = { outcome: res.transitioned ? "paid" : "already_paid", orderId: res.order.id };
    }
  }
  // payment.failed and others: nothing to do; the stock hold simply expires.

  await db.insert(webhookEvents).values({ id: eventId, type, receivedAt: now }).onConflictDoNothing();
  return result;
}
