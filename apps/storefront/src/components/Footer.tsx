'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useToastStore } from '@/store/toast';
import { AvLogo } from '@av/ui';

export function Footer() {
  const [email, setEmail] = useState('');
  const showToast = useToastStore((s) => s.show);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast('Subscribed to AV Brothers private previews.', 'success');
    setEmail('');
  };

  return (
    <footer className="border-t border-line-subtle bg-[#0F0E0C] text-ink-inverse">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <AvLogo size="md" theme="light" subtitle="Architectural Apparel" />
          <p className="mt-4 text-sm leading-relaxed text-brand-200/80">
            Architectural silhouettes and enduring essentials crafted in India from organic cottons,
            linen blends, and brushed wools.
          </p>
          <form onSubmit={handleSubscribe} className="mt-6 flex max-w-sm">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Join our private list (email)"
              aria-label="Newsletter email"
              className="flex-1 border border-brand-700 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder:text-brand-200/60 focus:border-brand-300 focus:outline-none"
            />
            <button
              type="submit"
              className="bg-brand-300 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-900 transition-colors hover:bg-brand-200"
            >
              Join
            </button>
          </form>
        </div>

        <div className="md:col-span-2">
          <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-300">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-brand-100/80">
            <li><Link href="/products?newArrival=true" className="hover:text-white">New Arrivals</Link></li>
            <li><Link href="/products?featured=true" className="hover:text-white">Featured</Link></li>
            <li><Link href="/products?bestSeller=true" className="hover:text-white">Best Sellers</Link></li>
            <li><Link href="/products" className="hover:text-white">All Garments</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-300">Client Care</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-brand-100/80">
            <li><Link href="/account/orders" className="hover:text-white">Track Order</Link></li>
            <li><Link href="/returns-policy" className="hover:text-white">Returns &amp; Exchanges</Link></li>
            <li><Link href="/size-guide" className="hover:text-white">Size Guide</Link></li>
            <li><Link href="/faq" className="hover:text-white">FAQs</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-300">House of AV Brothers</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-brand-100/80">
            <li><Link href="/about" className="hover:text-white">Our Craft</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-brand-200/75">
            CEO &amp; Founder: Manoj Kumar Gupta · Senior Manager: Vishal Gupta
          </p>
          <p className="mt-1.5 text-xs text-brand-200/70">
            +91 9478607971 · +91 9888863063 · concierge@avbrothers.in
          </p>
          <p className="mt-1.5 text-[11px] text-brand-200/60">
            HQ: Aman Enclave, Meharban, Ludhiana, Punjab 141007 · Warehouse: Bardahiya Market, Khalilabad, UP 272175
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 px-6 py-6 text-center text-xs text-brand-200/60">
        © {new Date().getFullYear()} AV Brothers. All rights reserved.
      </div>
    </footer>
  );
}
