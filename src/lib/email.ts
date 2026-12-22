import "server-only";
import { site, siteHost } from "@/config/site";
import { env } from "./env";
import { formatINR } from "./money";
import type { OrderWithItems } from "./orders";
import { escapeHtml } from "./security";

type Mail = { to: string; subject: string; html: string; text: string };

/** Send through Resend's HTTP API. Skips quietly (no PII in logs) if not configured. */
async function send(mail: Mail) {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  if (!RESEND_API_KEY || !EMAIL_FROM) {
    console.warn(`[email] not configured; skipped "${mail.subject}"`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) console.error(`[email] send failed (${res.status}) for "${mail.subject}"`);
}

function itemsTable(order: OrderWithItems) {
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:4px 12px 4px 0">${escapeHtml(i.productCode)} ${escapeHtml(i.productName)} — ${escapeHtml(i.size)} × ${i.qty}</td><td align="right">${formatINR(i.unitPaise * i.qty)}</td></tr>`,
    )
    .join("");
  return `<table style="border-collapse:collapse;font-size:14px">${rows}
<tr><td style="padding:8px 12px 0 0">Shipping</td><td align="right">${order.shippingPaise ? formatINR(order.shippingPaise) : "Free"}</td></tr>
<tr><td style="padding:4px 12px 0 0"><b>Total</b></td><td align="right"><b>${formatINR(order.totalPaise)}</b></td></tr></table>`;
}

function itemsText(order: OrderWithItems) {
  return order.items.map((i) => `- ${i.productCode} ${i.productName} ${i.size} x${i.qty}`).join("\n");
}

function wrap(body: string) {
  return `<div style="font-family:Inter,Arial,Helvetica,sans-serif;color:#111;max-width:520px">
<p style="font-weight:700;letter-spacing:.04em">${escapeHtml(site.name.toUpperCase())}</p>${body}
<p style="color:#555;font-size:12px;margin-top:24px">${escapeHtml(site.name)} · ${escapeHtml(siteHost())}</p></div>`;
}

export async function sendOrderConfirmation(order: OrderWithItems) {
  const url = `${env().NEXT_PUBLIC_SITE_URL}/order/${order.publicId}`;
  const delivery =
    order.deliveryMethod === "pickup" ? `${site.pickupLabel ?? "Pickup"}. We'll WhatsApp you when it's ready.` : "We'll send you the tracking link when it ships.";
  await send({
    to: order.email,
    subject: `Order ${order.number} confirmed`,
    html: wrap(`<p>Hi ${escapeHtml(order.customerName)}, thank you! Your order <b>${escapeHtml(order.number)}</b> is confirmed.</p>
${itemsTable(order)}<p>${escapeHtml(delivery)}</p><p><a href="${escapeHtml(url)}">View your order</a></p>`),
    text: `Hi ${order.customerName}, your order ${order.number} is confirmed.\n\n${itemsText(order)}\nTotal: ${formatINR(order.totalPaise)}\n\n${delivery}\n${url}`,
  });
}

export async function sendOwnerNewOrder(order: OrderWithItems) {
  const owner = env().OWNER_EMAIL;
  if (!owner) return;
  const url = `${env().NEXT_PUBLIC_SITE_URL}/admin/orders/${order.id}`;
  const addr = order.address
    ? `${order.address.line1}, ${order.address.line2 ? order.address.line2 + ", " : ""}${order.address.city}, ${order.address.state} ${order.address.pincode}`
    : (site.pickupLabel ?? "Pickup");
  const warning = order.stockIssue ? "<p style=\"color:#b00020\"><b>Stock issue:</b> paid after the hold expired and stock ran short. Check before printing.</p>" : "";
  await send({
    to: owner,
    subject: `${order.stockIssue ? "[STOCK ISSUE] " : ""}New order ${order.number} — ${formatINR(order.totalPaise)}`,
    html: wrap(`${warning}<p><b>${escapeHtml(order.customerName)}</b> · ${escapeHtml(order.phone)} · ${escapeHtml(order.email)}</p>
<p>${escapeHtml(addr)}</p>${order.note ? `<p>Note: ${escapeHtml(order.note)}</p>` : ""}${itemsTable(order)}<p><a href="${escapeHtml(url)}">Open in admin</a></p>`),
    text: `New order ${order.number}\n${order.customerName} ${order.phone} ${order.email}\n${addr}\n${itemsText(order)}\nTotal ${formatINR(order.totalPaise)}\n${url}`,
  });
}

export async function sendShipped(order: OrderWithItems) {
  const track = order.trackingUrl;
  await send({
    to: order.email,
    subject: `Order ${order.number} has shipped`,
    html: wrap(`<p>Hi ${escapeHtml(order.customerName)}, your order <b>${escapeHtml(order.number)}</b> is on its way.</p>
${track ? `<p><a href="${escapeHtml(track)}">Track your parcel</a></p>` : ""}<p>Care tip: wash inside out in cold water, no tumble dry, don't iron on the print.</p>`),
    text: `Your order ${order.number} has shipped.${track ? `\nTrack: ${track}` : ""}`,
  });
}
