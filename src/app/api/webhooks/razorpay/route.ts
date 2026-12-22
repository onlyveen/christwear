import { createHash } from "node:crypto";
import { BadRequest, json, readText } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { need } from "@/lib/env";
import { notifyPaid } from "@/lib/notify";
import { AmountMismatchError } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { processRazorpayEvent } from "@/lib/webhooks";

/**
 * Razorpay webhook. Configure in the Razorpay dashboard with events
 * `order.paid` and `payment.captured`, and the RAZORPAY_WEBHOOK_SECRET.
 */
export async function POST(req: Request) {
  let raw: string;
  try {
    raw = await readText(req, 256 * 1024);
  } catch (err) {
    const status = err instanceof BadRequest ? err.status : 400;
    return json({ error: "Bad request" }, status);
  }

  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"), need("RAZORPAY_WEBHOOK_SECRET"))) {
    return json({ error: "Invalid signature" }, 401);
  }

  let body: Parameters<typeof processRazorpayEvent>[2];
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  // Razorpay sends a unique id per event; fall back to a hash of the body.
  const eventId =
    req.headers.get("x-razorpay-event-id") ?? `sha256:${createHash("sha256").update(raw).digest("hex").slice(0, 40)}`;

  try {
    const result = await processRazorpayEvent(getDb(), eventId, body);
    if (result.outcome === "paid" && result.orderId) notifyPaid(result.orderId);
    return json({ ok: true, outcome: result.outcome });
  } catch (err) {
    if (err instanceof AmountMismatchError) {
      // Don't make Razorpay retry forever; flag it in the logs for the owner.
      console.error("[webhook]", err.message);
      return json({ ok: false, outcome: "amount_mismatch" });
    }
    console.error("[webhook] processing failed:", (err as Error).message);
    // 5xx makes Razorpay retry later; processing is idempotent.
    return json({ ok: false }, 500);
  }
}
