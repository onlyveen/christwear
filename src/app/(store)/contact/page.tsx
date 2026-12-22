import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { instagramLink, site, whatsappLink } from "@/config/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const wa = whatsappLink("Hi! I have a question.");
  return (
    <ContentPage title="Contact">
      <p>The fastest way to reach us is WhatsApp. We usually reply within a day.</p>
      <ul>
        {wa && (
          <li>
            WhatsApp: <a href={wa} target="_blank" rel="noopener noreferrer">message us</a>
          </li>
        )}
        <li>
          Email: <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
        </li>
        <li>
          Instagram: <a href={instagramLink()} target="_blank" rel="noopener noreferrer">@{site.instagramHandle}</a>
        </li>
      </ul>
      <h2>Group and church orders</h2>
      <p>Ordering {site.groupOrderMin} or more for a fellowship, youth group, choir or VBS? Message us on WhatsApp for group pricing.</p>
      <h2>Grievance officer</h2>
      <p>
        {site.grievanceOfficer.name} · <a href={`mailto:${site.grievanceOfficer.email}`}>{site.grievanceOfficer.email}</a>
        <br />
        We acknowledge complaints within 48 hours and aim to resolve them within 30 days.
      </p>
    </ContentPage>
  );
}
