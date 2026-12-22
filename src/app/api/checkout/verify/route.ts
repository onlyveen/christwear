import { assertSameOrigin, BadRequest, json, readJson } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { need } from "@/lib/env";
import { notifyPaid } from "@/lib/notify";
import { AmountMismatchError, markOrderPaid } from "@/lib/orders";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { verifySchema } from "@/lib/validation";

/** Browser callback after Razorpay Checkout succeeds. The webhook is the backup. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJson(req, verifySchema);
    const ok = verifyPaymentSignature(
      body.razorpay_order_id,
      body.razorpay_payment_id,
      body.razorpay_signature,
      need("RAZORPAY_KEY_SECRET"),
    );
    if (!ok) return json({ error: "Payment could not be verified." }, 400);

    const res = await markOrderPaid(getDb(), {
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
    });
    if (!res) return json({ error: "Order not found." }, 404);
    if (res.transitioned) notifyPaid(res.order.id);
    return json({ publicId: res.order.publicId, status: res.order.status });
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message }, err.status);
    if (err instanceof AmountMismatchError) {
      console.error("[verify]", err.message);
      return json({ error: "Payment amount mismatch. We'll look into it." }, 409);
    }
    console.error("[verify] unexpected:", (err as Error).message);
    return json({ error: "Something went wrong." }, 500);
  }
}
