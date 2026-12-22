import { hmacHex, safeEqual } from "./security";

export type GatewayOrder = { id: string; amount: number; currency: "INR" };

/** Minimal payment-gateway interface so checkout logic can be tested offline. */
export interface PaymentGateway {
  createOrder(input: { amountPaise: number; receipt: string; notes: Record<string, string> }): Promise<GatewayOrder>;
}

export class PaymentGatewayError extends Error {}

/** Razorpay Orders API over fetch (no SDK). Server-side only: uses the key secret. */
export function razorpayGateway(keyId: string, keySecret: string): PaymentGateway {
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  return {
    async createOrder({ amountPaise, receipt, notes }) {
      let res: Response;
      try {
        res = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
          body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, notes }),
          signal: AbortSignal.timeout(10_000),
          cache: "no-store",
        });
      } catch (err) {
        throw new PaymentGatewayError(`Razorpay unreachable: ${(err as Error).name}`);
      }
      if (!res.ok) {
        // Don't log the body: it can echo request details.
        throw new PaymentGatewayError(`Razorpay order creation failed (${res.status})`);
      }
      const data = (await res.json()) as { id?: string; amount?: number; currency?: string };
      if (!data.id || data.amount !== amountPaise || data.currency !== "INR") {
        throw new PaymentGatewayError("Unexpected response from Razorpay");
      }
      return { id: data.id, amount: data.amount, currency: "INR" };
    },
  };
}

/**
 * Checkout success callback check: HMAC-SHA256(order_id + "|" + payment_id)
 * with the key secret must equal razorpay_signature.
 */
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string,
): boolean {
  return safeEqual(hmacHex(keySecret, `${orderId}|${paymentId}`), signature);
}

/** Webhook check: HMAC-SHA256 of the raw request body with the webhook secret. */
export function verifyWebhookSignature(rawBody: string, signature: string | null, webhookSecret: string): boolean {
  if (!signature) return false;
  return safeEqual(hmacHex(webhookSecret, rawBody), signature);
}
