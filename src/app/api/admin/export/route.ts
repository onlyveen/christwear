import { desc } from "drizzle-orm";
import { connection } from "next/server";
import { isAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { orderItems, orders, waitlist } from "@/lib/db/schema";
import { sizeTotals } from "@/lib/orders";
import { toCsv } from "@/lib/security";

function csv(name: string, body: string) {
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="christwear-${name}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(req: Request) {
  await connection();
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const type = new URL(req.url).searchParams.get("type");
  const db = getDb();

  if (type === "sizes") {
    const rows = await sizeTotals(db);
    return csv("size-totals", toCsv([["Code", "Design", "Size", "Qty"], ...rows.map((r) => [r.productCode, r.productName, r.size, r.qty])]));
  }

  if (type === "orders") {
    const list = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5000);
    const items = await db.select().from(orderItems);
    const byOrder = new Map<string, string[]>();
    for (const i of items) (byOrder.get(i.orderId) ?? byOrder.set(i.orderId, []).get(i.orderId)!).push(`${i.productCode} ${i.size} x${i.qty}`);
    return csv(
      "orders",
      toCsv([
        ["Number", "Status", "Created", "Name", "Phone", "Email", "Delivery", "Address", "Items", "Total (INR)", "Note"],
        ...list.map((o) => [
          o.number,
          o.status,
          o.createdAt.toISOString(),
          o.customerName,
          o.phone.replace(/^\+/, ""), // no leading "+", which spreadsheets treat as a formula
          o.email,
          o.deliveryMethod,
          o.address ? `${o.address.line1}, ${o.address.line2 ? o.address.line2 + ", " : ""}${o.address.city}, ${o.address.state} ${o.address.pincode}` : "",
          (byOrder.get(o.id) ?? []).join("; "),
          (o.totalPaise / 100).toFixed(2),
          o.note ?? "",
        ]),
      ]),
    );
  }

  if (type === "waitlist") {
    const rows = await db.select().from(waitlist).orderBy(desc(waitlist.createdAt));
    return csv("waitlist", toCsv([["Email", "Phone", "Interest", "Joined"], ...rows.map((r) => [r.email, (r.phone ?? "").replace(/^\+/, ""), r.productInterest ?? "", r.createdAt.toISOString()])]));
  }

  return new Response("Unknown export type", { status: 400 });
}
