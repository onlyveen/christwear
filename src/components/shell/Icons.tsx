// Small inline icons (no icon font, no external requests).
type P = { className?: string };

export const GridIcon = ({ className }: P) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
    <rect x="2" y="2" width="5" height="5" fill="currentColor" />
    <rect x="9" y="2" width="5" height="5" fill="currentColor" />
    <rect x="2" y="9" width="5" height="5" fill="currentColor" />
    <rect x="9" y="9" width="5" height="5" fill="currentColor" />
  </svg>
);

export const BagIcon = ({ className }: P) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
    <path d="M5 6V4.5a3 3 0 0 1 6 0V6" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <rect x="3" y="6" width="10" height="8" fill="currentColor" />
  </svg>
);

export const ArrowLeft = ({ className }: P) => (
  <svg viewBox="0 0 20 10" className={className} aria-hidden="true">
    <path d="M19 5H2M6 1 2 5l4 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

export const InstagramIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" />
  </svg>
);

export const WhatsAppIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M9 8.5c0 3.6 2.9 6.5 6.5 6.5l1-1.6-2-1-1 1a4 4 0 0 1-2.4-2.4l1-1-1-2Z" fill="currentColor" />
  </svg>
);

export const MailIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="m3 6 9 7 9-7" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);
