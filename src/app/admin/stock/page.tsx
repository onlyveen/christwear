import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { getAvailability } from "@/lib/inventory";
import { productNames } from "@/lib/catalog";
import { ActionForm } from "../ActionForm";
import { updateStock } from "../actions";

export const metadata: Metadata = { title: "Stock" };
export const instant = false;

async function StockTable() {
  await connection();
  await requireAdmin();
  const [availability, names] = await Promise.all([getAvailability(getDb()), productNames()]);
  const stock = [...availability.values()];

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead className="border-b border-line">
          <tr>
            {["SKU", "Design", "Size", "On hand", "Held (checking out)", "Available", "Set on hand"].map((h) => (
              <th key={h} scope="col" className="label px-3 py-2 font-normal text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {stock.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-6 text-muted">
                No SKUs yet. Run <code>npm run db:seed</code>.
              </td>
            </tr>
          )}
          {stock.map((r) => {
            return (
              <tr key={r.sku} className="border-b border-line last:border-0">
                <td className="px-3 py-2 tabular-nums text-[12px]">{r.sku}</td>
                <td className="px-3 py-2">{names.get(r.productId) ?? r.productId}</td>
                <td className="px-3 py-2">{r.size}</td>
                <td className={`px-3 py-2 tabular-nums ${r.onHand < 0 ? "text-danger" : ""}`}>{r.onHand}</td>
                <td className="px-3 py-2 tabular-nums text-muted">{r.held}</td>
                <td className="px-3 py-2 font-semibold tabular-nums">{r.available}</td>
                <td className="px-3 py-2">
                  <ActionForm action={updateStock} className="flex items-center gap-2">
                    <input type="hidden" name="sku" value={r.sku} />
                    <input
                      name="onHand"
                      type="number"
                      min={0}
                      max={100000}
                      defaultValue={Math.max(0, r.onHand)}
                      className="field w-20 py-1"
                      aria-label={`On hand for ${r.sku}`}
                    />
                    <button className="label underline underline-offset-4" type="submit">
                      Save
                    </button>
                  </ActionForm>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function StockPage() {
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-bold">Stock</h1>
      <p className="max-w-prose text-[13px] text-muted">
        For pre-orders, &quot;on hand&quot; is the number you&apos;re willing to sell in this drop. Paid orders reduce it
        automatically; checkouts in progress hold units for 20 minutes.
      </p>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <StockTable />
      </Suspense>
    </div>
  );
}
