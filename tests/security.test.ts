import { createHmac } from "node:crypto";
import { site } from "@/config/site";
import { describe, expect, it } from "vitest";
import {
  hashPassword,
  isLoginBlocked,
  recordLoginAttempt,
  signSession,
  verifyPassword,
  verifySession,
} from "@/lib/admin-auth";
import { formatINR } from "@/lib/money";
import { verifyPaymentSignature, verifyWebhookSignature } from "@/lib/razorpay";
import { csvCell, escapeHtml, maskPhone } from "@/lib/security";
import { checkoutSchema, normalizeIndianMobile } from "@/lib/validation";
import { testDb } from "./helpers";

const SECRET = "test_key_secret_123";

describe("Razorpay signatures", () => {
  it("accepts a valid checkout signature and rejects tampering", () => {
    const sig = createHmac("sha256", SECRET).update("order_A1|pay_B2").digest("hex");
    expect(verifyPaymentSignature("order_A1", "pay_B2", sig, SECRET)).toBe(true);
    expect(verifyPaymentSignature("order_A1", "pay_B3", sig, SECRET)).toBe(false);
    expect(verifyPaymentSignature("order_A1", "pay_B2", sig, "other_secret")).toBe(false);
    expect(verifyPaymentSignature("order_A1", "pay_B2", "short", SECRET)).toBe(false);
  });

  it("verifies webhooks over the exact raw body", () => {
    const body = JSON.stringify({ event: "order.paid", amount: 100 });
    const sig = createHmac("sha256", SECRET).update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig, SECRET)).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig, SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, null, SECRET)).toBe(false);
  });
});

describe("admin auth", () => {
  it("hashes and verifies passwords with scrypt", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong password!!", hash)).toBe(false);
    await expect(hashPassword("short")).rejects.toThrow();
  });

  it("signs sessions that expire and can't be forged", () => {
    const secret = "s".repeat(40);
    const now = new Date("2027-01-01T00:00:00Z");
    const { token } = signSession(secret, now);
    expect(verifySession(token, secret, now)).toBe(true);
    expect(verifySession(token, "x".repeat(40), now)).toBe(false);
    expect(verifySession(token, secret, new Date(now.getTime() + 13 * 3600_000))).toBe(false);
    const forged = token.replace(/^admin\.\d+/, `admin.${now.getTime() + 999 * 3600_000}`);
    expect(verifySession(forged, secret, now)).toBe(false);
    expect(verifySession(undefined, secret, now)).toBe(false);
  });

  it("locks out an IP after 5 failed logins in 15 minutes", async () => {
    const db = await testDb();
    const now = new Date("2027-01-01T00:00:00Z");
    for (let i = 0; i < 5; i++) await recordLoginAttempt(db, "iphash", false, now);
    expect(await isLoginBlocked(db, "iphash", now)).toBe(true);
    expect(await isLoginBlocked(db, "other", now)).toBe(false);
    expect(await isLoginBlocked(db, "iphash", new Date(now.getTime() + 16 * 60_000))).toBe(false);
  });

  it("starts counting again after a successful login", async () => {
    const db = await testDb();
    const t = (m: number) => new Date(Date.UTC(2027, 0, 1, 0, m));
    for (let i = 0; i < 4; i++) await recordLoginAttempt(db, "ip", false, t(i));
    await recordLoginAttempt(db, "ip", true, t(5));
    await recordLoginAttempt(db, "ip", false, t(6));
    expect(await isLoginBlocked(db, "ip", t(7))).toBe(false);
  });
});

describe("input handling", () => {
  it("normalises Indian mobile numbers", () => {
    expect(normalizeIndianMobile("+91 98765 43210")).toBe("+919876543210");
    expect(normalizeIndianMobile("09876543210")).toBe("+919876543210");
    expect(normalizeIndianMobile("12345")).toBeNull();
    expect(normalizeIndianMobile("5876543210")).toBeNull();
  });

  it("requires an address for shipping, and refuses pickup unless the store offers it", () => {
    const base = { name: "A", phone: "9876543210", email: "a@b.co", note: "", lines: [{ productId: "cw-001", size: "M", qty: 1 }] };
    expect(checkoutSchema.safeParse({ ...base, deliveryMethod: "ship" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, deliveryMethod: "pickup" }).success).toBe(site.pickupLabel !== null);
  });

  it("neutralises CSV formulas and escapes HTML", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("+91987")).toBe("'+91987");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(escapeHtml(`<img src=x onerror="a">`)).toBe("&lt;img src=x onerror=&quot;a&quot;&gt;");
  });

  it("formats money and masks phones", () => {
    expect(formatINR(59900)).toBe("₹599");
    expect(formatINR(150)).toBe("₹1.50");
    expect(maskPhone("+919876543210")).toBe("+91 98xxxxxx10");
  });
});
