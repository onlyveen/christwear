import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { site, whatsappLink } from "@/config/site";
import { SubHeader } from "@/components/shell/Shell";
import { getDb } from "@/lib/db/client";
import { formatINR } from "@/lib/money";
import { getOrderByPublicId } from "@/lib/orders";
import { maskPhone } from "@/lib/security";
import { PendingRefresher } from "./PendingRefresher";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

const STEPS = [
  { key: "paid", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

async function OrderDetails({ params }: { params: Promise<{ publicId: string }> }) {
  await connection();
  const { publicId } = await params;
  const order = await getOrderByPublicId(getDb(), publicId);
  if (!order) notFound();

  const help = whatsappLink(`Hi! A question about my order ${order.number}.`);
  const stepIndex = STEPS.findIndex((s) => s.key === order.status);
  const done = (i: number) => stepIndex >= i || order.status === "delivered";

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="border-line px-5 py-8 lg:border-r lg:px-10">
        <p className="label text-muted">Order {order.number}</p>
        {order.status === "pending_payment" && (
          <>
            <h2 className="mt-2 text-xl font-bold">Waiting for payment confirmation…</h2>
            <p className="mt-2 text-muted">This usually takes a few seconds. The page updates by itself.</p>
            <PendingRefresher />
          </>
        )}
        {order.status === "cancelled" && (
          <>
            <h2 className="mt-2 text-xl font-bold">This checkout expired</h2>
            <p className="mt-2 text-muted">No payment was taken. If money left your account, message us and we&apos;ll sort it out.</p>
          </>
        )}
        {order.status === "refunded" && <h2 className="mt-2 text-xl font-bold">This order was refunded</h2>}
        {["paid", "packed", "shipped", "delivered"].includes(order.status) && (
          <>
            <h2 className="mt-2 text-xl font-bold">Thank you, {order.customerName.split(" ")[0]}!</h2>
            <p className="mt-2 text-muted">A confirmation is on its way to your email.</p>
            <ol className="mt-8 grid grid-cols-4 border border-line">
              {STEPS.map((s, i) => (
                <li
                  key={s.key}
                  className={`border-r border-line px-3 py-3 text-[12px] last:border-r-0 ${done(i) ? "bg-ink text-white" : "text-muted"}`}
                  aria-current={STEPS[stepIndex]?.key === s.key ? "step" : undefined}
                >
                  {s.label}
                </li>
              ))}
            </ol>
            {order.trackingUrl && (
              <p className="mt-4">
                <a href={order.trackingUrl} className="font-semibold underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                  Track your parcel
                </a>
              </p>
            )}
          </>
        )}

        <ul className="mt-8 grid gap-2 border-t border-line pt-6 text-[13px]">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <span>
                {i.productCode} {i.productName} · {i.size} × {i.qty}
              </span>
              <span className="tabular-nums">{formatINR(i.unitPaise * i.qty)}</span>
            </li>
          ))}
        </ul>
      </div>
      <aside className="px-5 py-8 text-[13px] lg:px-10">
        <dl className="grid grid-cols-[1fr_auto] gap-y-1">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatINR(order.subtotalPaise)}</dd>
          <dt>Shipping</dt>
          <dd className="tabular-nums">{order.shippingPaise ? formatINR(order.shippingPaise) : "Free"}</dd>
          <dt className="pt-2 font-semibold">Total</dt>
          <dd className="pt-2 font-semibold tabular-nums">{formatINR(order.totalPaise)}</dd>
        </dl>
        <div className="mt-6 grid gap-1 border-t border-line pt-6">
          <p className="label text-muted">Delivery</p>
          <p>{order.deliveryMethod === "pickup" ? (site.pickupLabel ?? "Pickup") : `Shipping to ${order.address?.city ?? ""}, ${order.address?.state ?? ""}`}</p>
          <p className="text-muted">{maskPhone(order.phone)}</p>
        </div>
        {help && (
          <a href={help} className="btn btn-ghost mt-6 w-full" target="_blank" rel="noopener noreferrer">
            Questions? WhatsApp us
          </a>
        )}
      </aside>
    </div>
  );
}

export default function OrderPage({ params }: PageProps<"/order/[publicId]">) {
  return (
    <>
      <SubHeader back={{ href: "/", label: "Shop" }} title="Your order" />
      <Suspense fallback={<p className="px-5 py-10 text-muted lg:px-10">Loading your order…</p>}>
        <OrderDetails params={params} />
      </Suspense>
    </>
  );
}
