import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Privacy" };

// TODO(owner): review before launch.
export default function PrivacyPage() {
  return (
    <ContentPage title="Privacy policy" updated="TODO(owner): date">
      <h2>What we collect</h2>
      <ul>
        <li>Your name, phone, email and delivery address, to fulfil your order and contact you about it.</li>
        <li>Your email (and optionally phone) if you join the waitlist.</li>
        <li>Payment details are handled by Razorpay; we only receive a payment reference.</li>
        <li>A one-way hash of your IP address, used only to prevent abuse. We don&apos;t store IP addresses.</li>
        <li>Anonymous page-view analytics without cookies.</li>
      </ul>
      <h2>How we use it</h2>
      <p>Only to process orders, send order updates and, if you joined the waitlist, tell you about new drops. We never sell your data.</p>
      <h2>Who we share it with</h2>
      <p>Razorpay (payments), our courier (delivery address and phone), and our email provider (order emails).</p>
      <h2>Your choices</h2>
      <p>
        To see, correct or delete your data, email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>. We keep
        order records as long as tax law requires.
      </p>
    </ContentPage>
  );
}
