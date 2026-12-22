const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format an integer amount in paise as INR, e.g. 59900 -> "₹599". */
export function formatINR(paise: number): string {
  if (!Number.isInteger(paise)) throw new Error("Amounts must be integer paise");
  return paise % 100 === 0 ? inr.format(paise / 100) : inrPaise.format(paise / 100);
}
