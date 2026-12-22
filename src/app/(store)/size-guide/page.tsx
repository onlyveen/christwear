import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { SizeChart } from "@/components/SizeChart";

export const metadata: Metadata = { title: "Size guide" };

export default function SizeGuidePage() {
  return (
    <ContentPage title="Size guide">
      <p>Garment measurements, in inches unless marked. Each design page lists the sizes it comes in.</p>
      <div className="mt-6 max-w-2xl">
        <SizeChart />
      </div>
      <h2>Between sizes?</h2>
      <p>
        Size up for a relaxed fit. If it doesn&apos;t fit, you can exchange it once within 7 days of delivery (unworn,
        unwashed); we ship the new size free.
      </p>
    </ContentPage>
  );
}
