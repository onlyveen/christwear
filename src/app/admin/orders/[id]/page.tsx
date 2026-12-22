import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { site } from "@/config/site";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { formatINR } from "@/lib/money";
import { getOrderById } from "@/lib/orders";
import { ActionForm } from "../../ActionForm";
import { orderAction } from "../../actions";

export const metadata: Metadata = { title: "Order" };
export const instant = false;

function fmt(d: Date | null) {
  return d
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(d)
    : "—";
}

async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const order = await getOrderById(getDb(), id);
  if (!order) notFound();
  const s = order.status;
  const waText = encodeURIComponent(`Hi ${order.customerName.split(" ")[0]}, this is ${site.name} about your order ${order.number}.`);
  const waLink = `https://wa.me/${order.phone.replace(/\D/g, "")}?text=${waText}`;

  return (
    <div className="grid max-w-4xl gap-8">
      <div>
        <Link href="/admin" className="text-[12px] text-muted">
          ← Orders
        </Link>
        <h1 className="mt-2 text-xl font-bold">
          {order.number} <span className="ml-2 text-[13px] font-normal text-muted">{s.replace("_", " ")}</span>
        </h1>
        {order.stockIssue && (
          <p className="mt-2 border border-danger px-3 py-2 text-danger">
            Stock issue: this payment arrived after its hold expired and stock ran short. Check before printing.
          </p>
        )}
      </div>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="grid gap-1 text-[13px]">
          <h2 className="label text-muted">Customer</h2>
          <p className="font-semibold">{order.customerName}</p>
          <p>
            <a href={`tel:${order.phone}`} className="underline underline-offset-4">{order.phone}</a> ·{" "}
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">WhatsApp</a>
          </p>
          <p>{order.email}</p>
          {order.note && <p className="mt-2">Note: {order.note}</p>}
        </div>
        <div className="grid gap-1 text-[13px]">
          <h2 className="label text-muted">Delivery</h2>
          {order.address ? (
            <address className="not-italic">
              {order.address.line1}
              {order.address.line2 ? <>, {order.address.line2}</> : null}
              <br />
              {order.address.city}, {order.address.state} {order.address.pincode}
            </address>
          ) : (
            <p>{site.pickupLabel ?? "Pickup"}</p>
          )}
          {order.trackingUrl && (
            <a href={order.trackingUrl} className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">
              Tracking link
            </a>
          )}
        </div>
      </section>

      <section className="border border-line">
        <table className="w-full text-left text-[13px]">
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id} className="border-b border-line">
                <td className="px-3 py-2">
                  {i.productCode} {i.productName}
                </td>
                <td className="px-3 py-2">{i.size}</td>
                <td className="px-3 py-2">× {i.qty}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatINR(i.unitPaise * i.qty)}</td>
              </tr>
            ))}
            <tr className="border-b border-line text-muted">
              <td className="px-3 py-2" colSpan={3}>Shipping</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatINR(order.shippingPaise)}</td>
            </tr>
            <tr>
              <td className="px-3 py-2 font-semibold" colSpan={3}>Total</td>
              <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatINR(order.totalPaise)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="grid gap-3">
        <h2 className="label text-muted">Actions</h2>
        <ActionForm action={orderAction} className="grid gap-3">
          <input type="hidden" name="id" value={order.id} />
          {(s === "paid" || s === "packed") && order.deliveryMethod === "ship" && (
            <input
              name="trackingUrl"
              type="url"
              placeholder="https://tracking link (for Mark shipped)"
              className="field max-w-md"
              aria-label="Tracking link"
            />
          )}
          <div className="flex flex-wrap gap-3">
            {s === "paid" && (
              <button className="btn" name="action" value="pack">
                Mark packed
              </button>
            )}
            {(s === "paid" || s === "packed") && order.deliveryMethod === "ship" && (
              <button className="btn" name="action" value="ship">
                Mark shipped
              </button>
            )}
            {(s === "paid" || s === "packed" || s === "shipped") && (
              <button className="btn btn-ghost" name="action" value="deliver">
                {order.deliveryMethod === "pickup" ? "Mark picked up" : "Mark delivered"}
              </button>
            )}
            {["paid", "packed", "shipped", "delivered"].includes(s) && (
              <button className="btn btn-ghost" name="action" value="refund" title="Issue the refund in the Razorpay dashboard first">
                Mark refunded
              </button>
            )}
            {s === "pending_payment" && (
              <button className="btn btn-ghost" name="action" value="cancel">
                Cancel and release stock
              </button>
            )}
          </div>
        </ActionForm>
        <p className="text-[12px] text-muted">Refunds are issued in the Razorpay dashboard. Mark the order refunded here afterwards.</p>
      </section>

      <section className="grid grid-cols-2 gap-x-6 gap-y-1 text-[12px] text-muted md:grid-cols-3">
        <span>Created {fmt(order.createdAt)}</span>
        <span>Paid {fmt(order.paidAt)}</span>
        <span>Packed {fmt(order.packedAt)}</span>
        <span>Shipped {fmt(order.shippedAt)}</span>
        <span>Delivered {fmt(order.deliveredAt)}</span>
        <span>Razorpay {order.razorpayPaymentId ?? order.razorpayOrderId ?? "—"}</span>
      </section>
    </div>
  );
}

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <OrderAdmin params={params} />
    </Suspense>
  );
}
