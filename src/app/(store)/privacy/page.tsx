import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site, whatsappDisplay, whatsappLink } from "@/config/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  const wa = whatsappLink("Hi! A question about my data.");
  return (
    <ContentPage title="Privacy policy" updated={site.policiesUpdated}>
      <h2>What we collect</h2>
      <ul>
        <li>Your name, phone, email and delivery address, to fulfil your order and contact you about it.</li>
        <li>Your email (and optionally phone) if you join the waitlist.</li>
        <li>Payment details are handled by Razorpay; we only receive a payment reference.</li>
        <li>A one-way hash of your IP address, used only to prevent abuse. We don&apos;t store IP addresses.</li>
        <li>Anonymous page-view analytics without cookies.</li>
      </ul>
      <h2>How we use it</h2>
      <p>
        Only to process orders, send order updates and, if you joined the waitlist, tell you about new drops. We never
        sell your data.
      </p>
      <h2>Who we share it with</h2>
      <p>Razorpay (payments) and our courier (delivery address and phone).</p>
      <h2>Your choices</h2>
      <p>
        To see, correct or delete your data,{" "}
        {site.supportEmail ? (
          <>
            email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
          </>
        ) : wa ? (
          <>
            message us on{" "}
            <a href={wa} target="_blank" rel="noopener noreferrer">
              WhatsApp ({whatsappDisplay()})
            </a>
          </>
        ) : (
          "contact us"
        )}
        . We keep order records as long as tax law requires.
      </p>
    </ContentPage>
  );
}
