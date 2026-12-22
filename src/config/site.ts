// Single source of truth for brand and store settings.
// The brand name is pending a trademark check — change it here only.

export const site = {
  name: "The Christ Wear",
  domain: "christwearindia.com",
  tagline: "Be a Cool Christian",
  description: "Be a Cool Christian. Faith tees with scripture and bold, joyful designs. Made to order in India.",
  // Accent for the social block and highlights: black, to match the ink buttons. (The logo keeps its own blue.)
  accent: "#111111",
  instagramHandle: "christwearindia",
  // Flat shipping fee for "Ship to me", in paise (₹60).
  shippingPaise: 6000,
  pickupLabel: "Pickup in Bengaluru",
  // Payment hold: how long stock stays reserved while the customer pays.
  holdMinutes: 20,
  // Order limits (bigger group orders go through WhatsApp).
  maxQtyPerLine: 10,
  maxQtyPerOrder: 20,
  groupOrderMin: 20,
  // Contact shown on /contact (TODO(owner): fill in).
  supportEmail: "hello@christwearindia.com",
  grievanceOfficer: {
    name: "TODO(owner): full name",
    email: "grievance@christwearindia.com",
  },
} as const;

export type StoreMode = "coming_soon" | "live";

export function storeMode(): StoreMode {
  return process.env.NEXT_PUBLIC_STORE_MODE === "live" ? "live" : "coming_soon";
}

export function whatsappLink(message?: string): string | null {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  if (!number) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number}${text}`;
}

export function instagramLink(): string {
  return `https://instagram.com/${site.instagramHandle}`;
}
