// Measurements from our printer, in inches (chest also in cm).
export const SIZE_CHART = [
  { size: "XS", chestIn: "36", chestCm: "91.5", length: "25–26", shoulder: "16", sleeve: "7.5–8" },
  { size: "S", chestIn: "38", chestCm: "96.5", length: "26–27", shoulder: "17", sleeve: "8–8.5" },
  { size: "M", chestIn: "40", chestCm: "101.5", length: "27–28", shoulder: "17.5–18", sleeve: "8.5–9" },
  { size: "L", chestIn: "42", chestCm: "106.5", length: "28–29", shoulder: "18–19", sleeve: "9–9.5" },
  { size: "XL", chestIn: "44", chestCm: "112", length: "29–30", shoulder: "18.5–20", sleeve: "9.5–10" },
  { size: "XXL", chestIn: "46", chestCm: "117", length: "30–31", shoulder: "19–21", sleeve: "10–10.5" },
  { size: "3XL", chestIn: "48", chestCm: "122", length: "31", shoulder: "20–22", sleeve: "10.5" },
];

const HEADERS = ["Size", "Chest (in)", "Chest (cm)", "Length (in)", "Shoulder (in)", "Sleeve (in)"];

export function SizeChart() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-left text-[13px] tabular-nums">
        <caption className="sr-only">Garment measurements in inches, chest also in centimetres</caption>
        <thead>
          <tr className="border-b border-line">
            {HEADERS.map((h) => (
              <th key={h} scope="col" className="label py-2 pr-4 font-normal text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SIZE_CHART.map((r) => (
            <tr key={r.size} className="border-b border-line">
              <th scope="row" className="py-2 pr-4 font-semibold">
                {r.size}
              </th>
              <td className="py-2 pr-4">{r.chestIn}</td>
              <td className="py-2 pr-4">{r.chestCm}</td>
              <td className="py-2 pr-4">{r.length}</td>
              <td className="py-2 pr-4">{r.shoulder}</td>
              <td className="py-2 pr-4">{r.sleeve}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[12px] text-muted">
        Chest is the measurement all the way around. Tip: lay a tee that fits you flat, measure across the chest from
        armpit to armpit, double it, and pick the closest size.
      </p>
    </div>
  );
}
