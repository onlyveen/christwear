import { storeMode } from "@/config/site";
import { assertSameOrigin, BadRequest, json, readJson } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { env, need } from "@/lib/env";
import { OutOfStockError } from "@/lib/inventory";
import { createCheckout, RateLimitError } from "@/lib/orders";
import { CartError } from "@/lib/pricing";
import { PaymentGatewayError, razorpayGateway } from "@/lib/razorpay";
import { clientIp, hashIp } from "@/lib/security";
import { checkoutSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    if (storeMode() !== "live") return json({ error: "The store isn't open yet." }, 403);
    assertSameOrigin(req);
    const input = await readJson(req, checkoutSchema);
    const keyId = need("RAZORPAY_KEY_ID");
    const result = await createCheckout(getDb(), razorpayGateway(keyId, need("RAZORPAY_KEY_SECRET")), input, {
      ipHash: hashIp(clientIp(req.headers), env().SESSION_SECRET),
    });
    return json({
      key: keyId, // publishable id, safe for the browser
      publicId: result.publicId,
      number: result.number,
      razorpayOrderId: result.razorpayOrderId,
      amountPaise: result.amountPaise,
      holdExpiresAt: result.holdExpiresAt.toISOString(),
    });
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message, fields: err.fields }, err.status);
    if (err instanceof CartError) return json({ error: err.message }, 400);
    if (err instanceof OutOfStockError) {
      return json({ error: "Some sizes just sold out. Please update your bag.", shortages: err.shortages }, 409);
    }
    if (err instanceof RateLimitError) return json({ error: err.message }, 429);
    if (err instanceof PaymentGatewayError) {
      console.error("[checkout]", err.message);
      return json({ error: "Payments are temporarily unavailable. Please try again in a minute." }, 502);
    }
    console.error("[checkout] unexpected:", (err as Error).message);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
