// Single source of truth for brand and store settings.

export const site = {
  name: "The Christ Wear",
  /** Used when NEXT_PUBLIC_SITE_URL isn't set. */
  url: "https://thechristwear.com",
  tagline: "Be a Cool Christian",
  description: "Be a Cool Christian. Faith tees with scripture and bold, joyful designs. Made to order in India.",
  signOff: "Love from Vizag ❤️",
  // Accent for the social block and highlights: black, to match the ink buttons. (The logo keeps its own blue.)
  accent: "#111111",
  /** Without the @. Empty hides every Instagram link. */
  instagramHandle: "",
  /** Shipping for every order, in paise. 0 = free shipping. */
  shippingPaise: 0,
  /** A pickup option at checkout, e.g. "Pickup in Visakhapatnam". null = no pickup. */
  pickupLabel: null as string | null,
  // Payment hold: how long stock stays reserved while the customer pays.
  holdMinutes: 20,
  // Order limits (bigger group orders go through WhatsApp).
  maxQtyPerLine: 10,
  maxQtyPerOrder: 20,
  groupOrderMin: 20,
  /** Shown on the contact and privacy pages. Empty hides it (WhatsApp is the main contact). */
  supportEmail: "hello@thechristwear.com",
  /** Who runs the store, for the legal pages (Consumer Protection (E-Commerce) Rules, 2020). */
  owner: {
    name: "Sudha Rani",
    place: "Visakhapatnam, Andhra Pradesh",
  },
  grievanceOfficer: {
    name: "Sudha Rani",
    email: "grievance@thechristwear.com",
  },
  /** "Last updated" date on the policy pages. */
  policiesUpdated: "22 December 2026",
};

export type StoreMode = "coming_soon" | "live";

export function storeMode(): StoreMode {
  return process.env.NEXT_PUBLIC_STORE_MODE === "live" ? "live" : "coming_soon";
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || site.url).replace(/\/+$/, "");
}

export function siteHost(): string {
  return new URL(siteUrl()).host;
}

function whatsappDigits(): string {
  return (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
}

export function whatsappLink(message?: string): string | null {
  const number = whatsappDigits();
  if (!number) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number}${text}`;
}

/** "+91 89191 42151" for an Indian number, else "+<digits>". */
export function whatsappDisplay(): string | null {
  const n = whatsappDigits();
  if (!n) return null;
  if (n.length === 12 && n.startsWith("91")) return `+91 ${n.slice(2, 7)} ${n.slice(7)}`;
  return `+${n}`;
}

export function instagramLink(): string | null {
  return site.instagramHandle ? `https://instagram.com/${site.instagramHandle}` : null;
}
