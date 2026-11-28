'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';

function CheckoutSuccessContent() {
  const params = useSearchParams();
  const orderNumber = params.get('orderNumber');

  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-700" strokeWidth={1.4} />
      <p className="mt-4 text-xs uppercase tracking-[0.22em] text-brand-500">Order Confirmed</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink-primary">
        Thank You for Your Order
      </h1>
      {orderNumber && (
        <p className="mt-3 font-mono text-sm font-semibold text-ink-primary">
          Order Reference: {orderNumber}
        </p>
      )}
      <p className="mt-3 text-sm text-ink-secondary">
        Your garments are being prepared at our atelier. You can track live fulfillment status from your account.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href={orderNumber ? `/account/orders/${orderNumber}` : '/account/orders'}
          className="bg-brand-700 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white"
        >
          View Order
        </Link>
        <Link
          href="/products"
          className="border border-brand-700 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-700"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm">Loading confirmation...</div>}>
      <CheckoutSuccessContent />
    </Suspense>
  );
}
