export default function FaqPage() {
  const faqs = [
    { q: 'How long does shipping take?', a: 'Orders ship within 24–48 hours and arrive in 3–5 business days across India.' },
    { q: 'Is shipping free?', a: 'Yes, shipping is complimentary on all orders above ₹999.' },
    { q: 'How do returns and exchanges work?', a: 'You can request a return or size exchange within 7 days of delivery from your Order Detail page.' },
    { q: 'Is Cash on Delivery available?', a: 'Yes, COD is available on orders up to ₹5,000.' },
  ];
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="font-display text-4xl font-semibold text-ink-primary">Frequently Asked Questions</h1>
      <div className="mt-8 space-y-6">
        {faqs.map((f) => (
          <div key={f.q} className="border-b border-line-subtle pb-5">
            <h2 className="font-semibold text-ink-primary">{f.q}</h2>
            <p className="mt-1.5 text-sm text-ink-secondary">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
