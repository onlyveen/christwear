import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Terms" };

// TODO(owner): review with your CA or a lawyer before launch.
export default function TermsPage() {
  return (
    <ContentPage title="Terms and conditions" updated="TODO(owner): date">
      <p>These terms apply to purchases on {site.domain}, operated by TODO(owner): your legal name, TODO(owner): address.</p>
      <h2>Orders and pricing</h2>
      <p>Prices are in Indian Rupees. An order is confirmed only after payment succeeds. We may cancel and fully refund an order if an item can&apos;t be produced.</p>
      <h2>Pre-orders</h2>
      <p>Pre-order items are printed after the pre-order closes and ship by the date shown. If we can&apos;t meet that date, we&apos;ll tell you and offer a refund.</p>
      <h2>Payments</h2>
      <p>Payments are processed by Razorpay. We never see or store your card or UPI details.</p>
      <h2>Designs</h2>
      <p>All designs and lettering are our own. Please don&apos;t reproduce them commercially without permission.</p>
      <h2>Exchanges and refunds</h2>
      <p>See our exchanges and refunds policy.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Courts in Bengaluru, Karnataka have jurisdiction.</p>
    </ContentPage>
  );
}
