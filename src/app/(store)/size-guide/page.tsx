import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { SizeChart } from "@/components/SizeChart";

export const metadata: Metadata = { title: "Size guide" };

export default function SizeGuidePage() {
  return (
    <ContentPage title="Size guide">
      <p>All tees are a regular unisex fit in 200 GSM pre-shrunk cotton. Measurements are of the garment laid flat.</p>
      <div className="mt-6 max-w-xl">
        <SizeChart />
      </div>
      <h2>Between sizes?</h2>
      <p>Size up for a relaxed fit. If it doesn&apos;t fit, you get one free size exchange within 7 days (unworn, unwashed).</p>
    </ContentPage>
  );
}
