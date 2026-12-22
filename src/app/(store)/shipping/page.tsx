import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = { title: "Shipping" };

export default function ShippingPage() {
  return (
    <ContentPage title="Shipping" updated={site.policiesUpdated}>
      <ul>
        <li>
          {site.shippingPaise === 0
            ? "Shipping is free on every order, anywhere in India."
            : `Shipping is a flat ${formatINR(site.shippingPaise)} per order, anywhere in India.`}
        </li>
        <li>Pre-orders are printed after the pre-order closes. If a date is shown on the design, it ships by then.</li>
        <li>In-stock items ship within 3–5 working days.</li>
        <li>Delivery usually takes 3–7 working days after dispatch.</li>
        {site.pickupLabel && <li>{site.pickupLabel} is free; we&apos;ll WhatsApp you the pickup point and time.</li>}
        <li>We&apos;ll send you the tracking link when your order ships.</li>
      </ul>
    </ContentPage>
  );
}
