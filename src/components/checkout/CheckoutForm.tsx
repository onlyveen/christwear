"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useBag } from "@/components/bag/BagProvider";
import { useBagSummary } from "@/components/bag/BagView";
import { site } from "@/config/site";
import { formatINR } from "@/lib/money";
import { INDIAN_STATES } from "@/lib/states";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; on(event: string, cb: (r: { error?: { description?: string } }) => void): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

type Session = {
  key: string;
  publicId: string;
  number: string;
  razorpayOrderId: string;
  amountPaise: number;
  holdExpiresAt: string;
};

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    const s = existing ?? document.createElement("script");
    s.addEventListener("load", () => resolve());
    s.addEventListener("error", () => reject(new Error("Couldn't load the payment window. Check your connection.")));
    if (!existing) {
      s.src = SCRIPT_SRC;
      s.async = true;
      document.body.appendChild(s);
    }
  });
}

export function CheckoutForm() {
  const router = useRouter();
  const { lines, ready, clear } = useBag();
  const { rows, subtotal } = useBagSummary();
  const [delivery, setDelivery] = useState<"ship" | "pickup">("ship");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const session = useRef<{ fingerprint: string; data: Session } | null>(null);

  const shipping = delivery === "ship" ? site.shippingPaise : 0;
  const shipLabel = site.shippingPaise === 0 ? "Free" : formatINR(site.shippingPaise);

  if (!ready) return <p className="px-5 py-10 text-muted lg:px-10">Loading…</p>;
  if (rows.length === 0) {
    return (
      <div className="px-5 py-16 lg:px-10">
        <p className="text-[15px]">Your bag is empty.</p>
        <Link href="/" className="btn mt-6">
          Shop the drop
        </Link>
      </div>
    );
  }

  async function openPayment(s: Session, prefill: { name: string; email: string; contact: string }) {
    await loadRazorpay();
    const rzp = new window.Razorpay!({
      key: s.key,
      order_id: s.razorpayOrderId,
      amount: s.amountPaise,
      currency: "INR",
      name: site.name,
      description: `Order ${s.number}`,
      prefill,
      theme: { color: "#111111" },
      handler: async (resp: RazorpayResponse) => {
        setNotice("Confirming your payment…");
        try {
          const res = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resp),
          });
          const data = (await res.json().catch(() => ({}))) as { publicId?: string; error?: string };
          clear();
          session.current = null;
          // Even if verification here fails, the webhook confirms the payment; the order page polls.
          router.push(`/order/${data.publicId ?? s.publicId}`);
        } catch {
          clear();
          router.push(`/order/${s.publicId}`);
        }
      },
      modal: {
        ondismiss: () => {
          setBusy(false);
          setNotice(`Payment not completed. Your sizes are held until ${new Date(s.holdExpiresAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.`);
        },
      },
    });
    rzp.on("payment.failed", (r) => {
      setError(r.error?.description ?? "Payment failed. You can try again.");
    });
    rzp.open();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setFieldErrors({});
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get("name") ?? ""),
      phone: String(f.get("phone") ?? ""),
      email: String(f.get("email") ?? ""),
      deliveryMethod: delivery,
      address:
        delivery === "ship"
          ? {
              line1: String(f.get("line1") ?? ""),
              line2: String(f.get("line2") ?? ""),
              city: String(f.get("city") ?? ""),
              state: String(f.get("state") ?? ""),
              pincode: String(f.get("pincode") ?? ""),
            }
          : undefined,
      note: String(f.get("note") ?? ""),
      lines: lines.map((l) => ({ productId: l.productId, size: l.size, qty: l.qty })),
    };
    const prefill = { name: payload.name, email: payload.email, contact: payload.phone };
    const fingerprint = JSON.stringify(payload);

    setBusy(true);
    try {
      // Reuse the open order if nothing changed and the hold is still valid.
      const existing = session.current;
      if (existing && existing.fingerprint === fingerprint && new Date(existing.data.holdExpiresAt) > new Date()) {
        await openPayment(existing.data, prefill);
        return;
      }
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<Session> & {
        error?: string;
        fields?: Record<string, string>;
      };
      if (!res.ok) {
        if (data.fields) setFieldErrors(data.fields);
        throw new Error(data.error ?? "Couldn't start checkout. Please try again.");
      }
      session.current = { fingerprint, data: data as Session };
      await openPayment(data as Session, prefill);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const fe = (k: string) =>
    fieldErrors[k] ? (
      <span className="text-[12px] text-danger" id={`err-${k}`}>
        {fieldErrors[k]}
      </span>
    ) : null;

  return (
    <form onSubmit={onSubmit} className="grid lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid content-start gap-8 border-line px-5 py-8 lg:border-r lg:px-10">
        <fieldset className="grid gap-3">
          <legend className="label mb-3 text-muted">Contact</legend>
          <label className="grid gap-1">
            <span className="text-[12px]">Full name</span>
            <input name="name" required maxLength={80} autoComplete="name" className="field" aria-describedby="err-name" />
            {fe("name")}
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1">
              <span className="text-[12px]">Mobile (WhatsApp)</span>
              <input name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" className="field" aria-describedby="err-phone" />
              {fe("phone")}
            </label>
            <label className="grid gap-1">
              <span className="text-[12px]">Email</span>
              <input name="email" required type="email" autoComplete="email" maxLength={120} className="field" aria-describedby="err-email" />
              {fe("email")}
            </label>
          </div>
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="label mb-3 text-muted">Delivery</legend>
          {site.pickupLabel ? (
          <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {(
              [
                ["ship", "Ship to me", shipLabel],
                ["pickup", site.pickupLabel, "Free"],
              ] as const
            ).map(([value, label, price]) => (
              <label key={value} className="flex cursor-pointer items-center justify-between gap-3 bg-page px-4 py-3 has-[:checked]:bg-ink has-[:checked]:text-white">
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="delivery"
                    value={value}
                    checked={delivery === value}
                    onChange={() => setDelivery(value)}
                    className="accent-current"
                  />
                  <span className="text-[13px] font-semibold">{label}</span>
                </span>
                <span className="text-[12px]">{price}</span>
              </label>
            ))}
          </div>
          ) : (
            <p className="text-[13px]">Shipping across India · {shipLabel}</p>
          )}

          {delivery === "ship" ? (
            <div className="grid gap-3">
              <label className="grid gap-1">
                <span className="text-[12px]">Address line 1</span>
                <input name="line1" required maxLength={120} autoComplete="address-line1" className="field" />
              </label>
              <label className="grid gap-1">
                <span className="text-[12px]">Address line 2 (optional)</span>
                <input name="line2" maxLength={120} autoComplete="address-line2" className="field" />
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="grid gap-1">
                  <span className="text-[12px]">City</span>
                  <input name="city" required maxLength={60} autoComplete="address-level2" className="field" />
                </label>
                <label className="grid gap-1">
                  <span className="text-[12px]">State</span>
                  <select name="state" required autoComplete="address-level1" className="field" defaultValue="">
                    <option value="" disabled>
                      Select
                    </option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1">
                  <span className="text-[12px]">Pincode</span>
                  <input name="pincode" required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" className="field" />
                </label>
              </div>
              {fe("address")}
            </div>
          ) : (
            <p className="text-[13px] text-muted">We&apos;ll WhatsApp you the pickup point and time when your order is ready.</p>
          )}
        </fieldset>

        <label className="grid gap-1">
          <span className="label text-muted">Note (optional)</span>
          <textarea name="note" maxLength={300} rows={2} className="field" placeholder="Church or group name, gift note…" />
        </label>
      </div>

      <aside className="px-5 py-8 lg:px-10">
        <h2 className="label text-muted">Summary</h2>
        <ul className="mt-3 grid gap-2 text-[13px]">
          {rows.map((r) => (
            <li key={`${r.productId}-${r.size}`} className="flex justify-between gap-4">
              <span>
                {r.product.code} {r.product.name} · {r.size} × {r.qty}
              </span>
              <span className="tabular-nums">{formatINR(r.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-4 text-[13px]">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatINR(subtotal)}</dd>
          <dt>Shipping</dt>
          <dd className="tabular-nums">{shipping ? formatINR(shipping) : "Free"}</dd>
          <dt className="pt-2 font-semibold">Total</dt>
          <dd className="pt-2 font-semibold tabular-nums">{formatINR(subtotal + shipping)}</dd>
        </dl>
        <button type="submit" className="btn mt-6 w-full" disabled={busy}>
          {busy ? "Opening payment…" : `Pay ${formatINR(subtotal + shipping)}`}
        </button>
        <p className="mt-3 text-[12px] text-muted">
          Secure payment by Razorpay (UPI, cards, netbanking). Prices in INR. By paying you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-4">terms</Link> and{" "}
          <Link href="/refunds" className="underline underline-offset-4">exchange policy</Link>.
        </p>
        <div aria-live="polite" className="mt-4 grid gap-2 text-[13px]">
          {notice && <p className="border border-line px-3 py-2">{notice}</p>}
          {error && (
            <p className="border border-danger px-3 py-2 text-danger" role="alert">
              {error}
            </p>
          )}
        </div>
      </aside>
    </form>
  );
}
