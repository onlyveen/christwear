import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { orderStatus, type OrderStatus } from "@/lib/db/schema";
import { formatINR } from "@/lib/money";
import { listOrders, sizeTotals } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };
export const instant = false;

const STATUS_STYLE: Partial<Record<OrderStatus, string>> = {
  paid: "bg-ink text-white",
  packed: "bg-ink/80 text-white",
  pending_payment: "text-muted",
  cancelled: "text-muted line-through",
  refunded: "text-warn",
};

function fmtDate(d: Date) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(d);
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const statusParam = typeof sp.status === "string" ? sp.status : "";
  const status = (orderStatus.enumValues as readonly string[]).includes(statusParam) ? (statusParam as OrderStatus) : undefined;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const db = getDb();
  const [rows, totals] = await Promise.all([listOrders(db, { status, q }), sizeTotals(db)]);

  return (
    <div className="grid gap-8">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-xl font-bold">Orders</h1>
          <form className="flex flex-wrap gap-2" role="search">
            <select name="status" defaultValue={statusParam} className="field w-auto" aria-label="Status">
              <option value="">All statuses</option>
              {orderStatus.enumValues.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
            <input name="q" defaultValue={q} placeholder="Number, name or phone" className="field w-56" aria-label="Search" />
            <button className="btn min-h-0 py-2" type="submit">
              Filter
            </button>
          </form>
        </div>
        <div className="mt-4 overflow-x-auto border border-line">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead className="border-b border-line">
              <tr>
                {["Order", "Date", "Customer", "Total", "Delivery", "Status"].map((h) => (
                  <th key={h} scope="col" className="label px-3 py-2 font-normal text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-muted">
                    No orders yet.
                  </td>
                </tr>
              )}
              {rows.map((o) => (
                <tr key={o.id} className="border-b border-line last:border-0">
                  <td className="px-3 py-2 font-semibold">
                    <Link href={`/admin/orders/${o.id}`} className="underline underline-offset-4">
                      {o.number}
                    </Link>
                    {o.stockIssue && <span className="ml-2 text-danger">stock issue</span>}
                  </td>
                  <td className="px-3 py-2 text-muted">{fmtDate(o.createdAt)}</td>
                  <td className="px-3 py-2">{o.customerName}</td>
                  <td className="px-3 py-2 tabular-nums">{formatINR(o.totalPaise)}</td>
                  <td className="px-3 py-2">{o.deliveryMethod === "pickup" ? "Pickup" : (o.address?.city ?? "")}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 text-[12px] ${STATUS_STYLE[o.status] ?? ""}`}>{o.status.replace("_", " ")}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-lg font-bold">To print (paid + packed)</h2>
          <div className="flex gap-4 text-[12px]">
            <a className="underline underline-offset-4" href="/api/admin/export?type=sizes">Size totals CSV</a>
            <a className="underline underline-offset-4" href="/api/admin/export?type=orders">Orders CSV</a>
            <a className="underline underline-offset-4" href="/api/admin/export?type=waitlist">Waitlist CSV</a>
          </div>
        </div>
        {totals.length === 0 ? (
          <p className="text-muted">Nothing to print yet.</p>
        ) : (
          <ul className="grid gap-1 text-[13px]">
            {Object.entries(
              totals.reduce<Record<string, string[]>>((acc, t) => {
                (acc[`${t.productCode} ${t.productName}`] ??= []).push(`${t.size} ${t.qty}`);
                return acc;
              }, {}),
            ).map(([product, sizes]) => (
              <li key={product}>
                <span className="font-semibold">{product}</span> — {sizes.join(", ")}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}
