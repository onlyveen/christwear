// Generates simple placeholder tee images (transparent SVG). Replace with real photos.
import { writeFileSync } from "node:fs";

const tees = [
  { id: "cw-001", body: "#1c1c1c", rib: "#2a2a2a", ink: "#EDE8DF", word: "GRACE", ref: "2 COR 12:9" },
  { id: "cw-002", body: "#6B1F2A", rib: "#7a2833", ink: "#F1E9DC", word: "HOPE", ref: "ROM 5:5" },
];

const shape = (neckDip) =>
  `M195 40 Q250 ${neckDip} 305 40 L380 62 L460 170 L405 205 L365 182 L362 528 Q250 542 138 528 L135 182 L95 205 L40 170 L120 62 Z`;

function svg(t, side) {
  const front = side === "front";
  const dip = front ? 92 : 58;
  const print = front
    ? `<text x="250" y="270" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="58" letter-spacing="1" fill="${t.ink}">${t.word}</text>
       <text x="250" y="305" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="14" letter-spacing="6" fill="${t.ink}" opacity=".85">${t.ref}</text>`
    : `<text x="250" y="122" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="16" letter-spacing="5" fill="${t.ink}" opacity=".9">CW</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 560" width="1000" height="1120">
  <defs>
    <linearGradient id="shade" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".28"/>
      <stop offset=".18" stop-color="#000" stop-opacity="0"/>
      <stop offset=".82" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".28"/>
    </linearGradient>
    <linearGradient id="light" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".06"/>
      <stop offset="1" stop-color="#000" stop-opacity=".12"/>
    </linearGradient>
  </defs>
  <path d="${shape(dip)}" fill="${t.body}"/>
  <path d="${shape(dip)}" fill="url(#shade)"/>
  <path d="${shape(dip)}" fill="url(#light)"/>
  <path d="M195 40 Q250 ${dip} 305 40" fill="none" stroke="${t.rib}" stroke-width="10" stroke-linecap="round"/>
  <path d="M135 182 L138 528 M365 182 L362 528" stroke="#000" stroke-opacity=".18" stroke-width="2" fill="none"/>
  ${print}
</svg>`;
}

for (const t of tees) {
  for (const side of ["front", "back"]) {
    writeFileSync(`public/products/${t.id}-${side}.svg`, svg(t, side));
  }
}
console.log("placeholders written");
