// TODO(owner): replace with real measurements from the supplier (in cm, garment laid flat).
export const SIZE_CHART = [
  { size: "S", chest: "TODO", length: "TODO", sleeve: "TODO" },
  { size: "M", chest: "TODO", length: "TODO", sleeve: "TODO" },
  { size: "L", chest: "TODO", length: "TODO", sleeve: "TODO" },
  { size: "XL", chest: "TODO", length: "TODO", sleeve: "TODO" },
  { size: "XXL", chest: "TODO", length: "TODO", sleeve: "TODO" },
];

export function SizeChart() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[320px] border-collapse text-left text-[13px]">
        <caption className="sr-only">Garment measurements in centimetres</caption>
        <thead>
          <tr className="border-b border-line">
            {["Size", "Chest (cm)", "Length (cm)", "Sleeve (cm)"].map((h) => (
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
              <td className="py-2 pr-4">{r.chest}</td>
              <td className="py-2 pr-4">{r.length}</td>
              <td className="py-2 pr-4">{r.sleeve}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[12px] text-muted">
        Tip: lay a tee you like flat and measure across the chest, armpit to armpit. Pick the closest size.
      </p>
    </div>
  );
}
