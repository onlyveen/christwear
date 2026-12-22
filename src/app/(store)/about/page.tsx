import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Our story" };

// TODO(owner): rewrite in your own words, with your name and a photo.
export default function AboutPage() {
  return (
    <ContentPage title="Our story">
      <p className="wordmark text-3xl leading-tight">Wear the word.</p>
      <p>
        {site.name} started with a simple idea: the words we hold onto in Telugu and English deserve to be worn
        with the same care they were written with. Every design is hand-lettered, one word at a time.
      </p>
      <h2>Made to order</h2>
      <p>We print in small batches based on pre-orders, so nothing is wasted and every tee is checked before it ships.</p>
      <h2>Who&apos;s behind it</h2>
      <p>TODO(owner): a few lines about you, your church community and why you started this.</p>
    </ContentPage>
  );
}
