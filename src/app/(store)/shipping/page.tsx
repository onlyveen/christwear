import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = { title: "Shipping" };

export default function ShippingPage() {
  return (
    <ContentPage title="Shipping" updated="TODO(owner): date">
      <ul>
        <li>Pre-orders ship by the date shown on the product page.</li>
        <li>In-stock items ship within 3–5 working days.</li>
        <li>We ship across India. Delivery usually takes 3–7 working days after dispatch.</li>
        <li>Shipping is a flat {formatINR(site.shippingPaise)} per order.</li>
        <li>{site.pickupLabel} is free; we&apos;ll WhatsApp you the pickup point and time.</li>
        <li>You&apos;ll get a tracking link by email when your order ships.</li>
      </ul>
    </ContentPage>
  );
}
