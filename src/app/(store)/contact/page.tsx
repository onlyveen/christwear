import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { instagramLink, site, whatsappDisplay, whatsappLink } from "@/config/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const wa = whatsappLink("Hi! I have a question.");
  const waNumber = whatsappDisplay();
  const ig = instagramLink();
  const groupWa = whatsappLink(`Hi! I'd like to place a group order (${site.groupOrderMin}+ tees).`);
  return (
    <ContentPage title="Contact">
      <p>The fastest way to reach us is WhatsApp.</p>
      <ul>
        {wa && (
          <li>
            WhatsApp:{" "}
            <a href={wa} target="_blank" rel="noopener noreferrer">
              {waNumber}
            </a>
          </li>
        )}
        {site.supportEmail && (
          <li>
            Email: <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
          </li>
        )}
        {ig && (
          <li>
            Instagram:{" "}
            <a href={ig} target="_blank" rel="noopener noreferrer">
              @{site.instagramHandle}
            </a>
          </li>
        )}
      </ul>
      <h2>Group and church orders</h2>
      <p>
        Ordering {site.groupOrderMin} or more for a fellowship, youth group, choir or VBS?{" "}
        {groupWa ? (
          <a href={groupWa} target="_blank" rel="noopener noreferrer">
            Message us on WhatsApp
          </a>
        ) : (
          "Message us on WhatsApp"
        )}{" "}
        for group pricing.
      </p>
      <h2>Who runs this store</h2>
      <p>
        {site.name} is run by {site.owner.name}, {site.owner.place}.
      </p>
      <h2>Grievance officer</h2>
      <p>
        {site.grievanceOfficer.name}
        {waNumber && <> · WhatsApp or call {waNumber}</>}
        {site.grievanceOfficer.email && (
          <>
            {" "}
            · <a href={`mailto:${site.grievanceOfficer.email}`}>{site.grievanceOfficer.email}</a>
          </>
        )}
        <br />
        We acknowledge complaints within 48 hours and aim to resolve them within 30 days.
      </p>
    </ContentPage>
  );
}
