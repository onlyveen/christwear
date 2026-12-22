import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Exchanges & refunds" };

export default function RefundsPage() {
  return (
    <ContentPage title="Exchanges & refunds" updated={site.policiesUpdated}>
      <h2>Exchanges & replacements</h2>
      <ul>
        <li>Damaged, misprinted or wrong size sent? Message us a photo within 7 days and we&apos;ll replace it free.</li>
        <li>
          Need a different size? One exchange within 7 days of delivery, unworn and unwashed, subject to stock. You send
          the tee back; we ship the new size free.
        </li>
        <li>Print issue within 30 days of normal washing? We&apos;ll replace it.</li>
        <li>Every tee is made to order, so we can&apos;t accept returns for a change of mind.</li>
      </ul>
      <h2>Refunds</h2>
      <p>
        Refunds are issued only if a replacement isn&apos;t available, to the original payment method. Once approved,
        refunds are processed within 5–7 working days; your bank may take a few more days to show it.
      </p>
      <h2>Cancellations</h2>
      <p>You can cancel a pre-order for a full refund until it is printed. Message us on WhatsApp with your order number.</p>
    </ContentPage>
  );
}
