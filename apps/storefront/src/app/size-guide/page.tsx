export default function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="font-display text-4xl font-semibold text-ink-primary">Size Guide</h1>
      <p className="mt-2 text-sm text-ink-secondary">All measurements are in inches for standard AV Brothers tailored &amp; relaxed fits.</p>
      <div className="mt-8 overflow-x-auto border border-line-subtle bg-white text-sm">
        <table className="w-full text-left">
          <thead className="border-b border-line-default bg-surface-secondary text-xs uppercase">
            <tr><th className="p-3">Size</th><th className="p-3">Chest</th><th className="p-3">Waist</th><th className="p-3">Shoulder</th></tr>
          </thead>
          <tbody className="divide-y divide-line-subtle">
            {[['XS','36','28–29','16.5'],['S','38','30–31','17.2'],['M','40','32–33','18.0'],['L','42','34–35','18.8'],['XL','44','36–37','19.5'],['XXL','46','38–40','20.2']].map((r) => (
              <tr key={r[0]}><td className="p-3 font-semibold">{r[0]}</td><td className="p-3">{r[1]}</td><td className="p-3">{r[2]}</td><td className="p-3">{r[3]}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
