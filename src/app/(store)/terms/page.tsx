import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/ContentPage";
import { site, siteHost } from "@/config/site";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <ContentPage title="Terms and conditions" updated={site.policiesUpdated}>
      <p>
        These terms apply to purchases on {siteHost()} ({site.name}), run by {site.owner.name}, {site.owner.place}.
      </p>
      <h2>Orders and pricing</h2>
      <p>
        Prices are in Indian Rupees and include all charges shown at checkout. An order is confirmed only after payment
        succeeds. We may cancel and fully refund an order if an item can&apos;t be produced.
      </p>
      <h2>Pre-orders</h2>
      <p>
        Pre-order items are printed after the pre-order closes and ship by the date shown, if one is shown. If we
        can&apos;t meet a date we&apos;ve given, we&apos;ll tell you and offer a refund.
      </p>
      <h2>Payments</h2>
      <p>Payments are processed by Razorpay. We never see or store your card or UPI details.</p>
      <h2>Designs</h2>
      <p>All designs are our own. Please don&apos;t reproduce them commercially without permission.</p>
      <h2>Exchanges and refunds</h2>
      <p>
        See our <Link href="/refunds">exchanges and refunds policy</Link>.
      </p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Courts in Visakhapatnam, Andhra Pradesh have jurisdiction.</p>
    </ContentPage>
  );
}
