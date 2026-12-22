import { z } from "zod";
import { SIZES } from "@/data/products";
import { site } from "@/config/site";
import { INDIAN_STATES } from "./states";

export { INDIAN_STATES };

/** Accepts "+91 98765 43210", "098765 43210", "9876543210" → "+919876543210". */
export function normalizeIndianMobile(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

const text = (max: number) => z.string().trim().min(1).max(max);

export const cartLineSchema = z.object({
  productId: z.string().regex(/^[a-z0-9-]{1,40}$/),
  size: z.enum(SIZES),
  qty: z.number().int().min(1).max(site.maxQtyPerLine),
});

export const cartSchema = z.array(cartLineSchema).min(1).max(20);

const addressSchema = z.object({
  line1: text(120),
  line2: z.string().trim().max(120).optional().default(""),
  city: text(60),
  state: z.enum(INDIAN_STATES),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit pincode"),
});

export const checkoutSchema = z
  .object({
    name: text(80),
    phone: z
      .string()
      .trim()
      .transform((v, ctx) => {
        const n = normalizeIndianMobile(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number" });
          return z.NEVER;
        }
        return n;
      }),
    email: z.string().trim().toLowerCase().email().max(120),
    deliveryMethod: z.enum(["ship", "pickup"]),
    address: addressSchema.optional(),
    note: z.string().trim().max(300).optional().default(""),
    lines: cartSchema,
  })
  .superRefine((v, ctx) => {
    if (v.deliveryMethod === "ship" && !v.address) {
      ctx.addIssue({ code: "custom", path: ["address"], message: "Address is required for shipping" });
    }
    if (v.deliveryMethod === "pickup" && !site.pickupLabel) {
      ctx.addIssue({ code: "custom", path: ["deliveryMethod"], message: "Pickup isn't available" });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CartLineInput = z.infer<typeof cartLineSchema>;

export const verifySchema = z.object({
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]{6,40}$/),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]{6,40}$/),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export const waitlistSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => (v ? normalizeIndianMobile(v) : null)),
  productInterest: z.string().trim().max(60).optional(),
  // Honeypot: real people never fill this hidden field.
  website: z.string().max(0).optional(),
});
