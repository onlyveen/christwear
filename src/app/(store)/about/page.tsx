import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Our story" };

// TODO(owner): rewrite in your own words, with your name and a photo.
export default function AboutPage() {
  return (
    <ContentPage title="Our story">
      <p className="wordmark text-3xl leading-tight">{site.tagline}.</p>
      <p>
        {site.name} started with a simple idea: faith doesn&apos;t have to be hidden away. It can be bold, joyful and
        worn every day. Every design carries a word of scripture or a reminder of whose we are.
      </p>
      <h2>Made to order</h2>
      <p>We print in small batches based on pre-orders, so nothing is wasted and every tee is checked before it ships.</p>
      <h2>Who&apos;s behind it</h2>
      <p>TODO(owner): a few lines about you, your church community and why you started this.</p>
    </ContentPage>
  );
}
