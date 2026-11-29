'use client';

import Link from 'next/link';
import { Building2, MapPin, Phone, UserCheck } from 'lucide-react';
import { useStoreProfile } from '@/lib/useStoreProfile';

export default function AboutPage() {
  const profile = useStoreProfile();

  return (
    <div className="mx-auto max-w-4xl space-y-12 px-4 py-14 sm:px-6 sm:py-20">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-500">
          House of {profile.brandName}
        </p>
        <h1 className="font-display text-3xl font-semibold text-ink-primary sm:text-5xl">
          Our Craft &amp; Leadership
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">{profile.tagline}</p>
      </div>

      {/* Leadership */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="border border-line-subtle bg-surface-secondary/60 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            <UserCheck className="h-4 w-4" /> CEO &amp; Founder
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold text-ink-primary">
            {profile.ceoName}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            Founder &amp; Chief Executive Officer leading {profile.brandName}’s vision of modern
            Indian luxury apparel and pan-India manufacturing excellence.
          </p>
        </div>

        <div className="border border-line-subtle bg-surface-secondary/60 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            <UserCheck className="h-4 w-4" /> Senior Manager
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold text-ink-primary">
            {profile.seniorManagerName}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            Senior Manager overseeing operations, wholesale &amp; retail partnerships, and client
            care across India.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-primary">
            <Phone className="h-3.5 w-3.5 text-brand-500" /> {profile.phonePrimary} ·{' '}
            {profile.phoneSecondary}
          </p>
        </div>
      </div>

      {/* Addresses */}
      <div className="grid grid-cols-1 gap-6 border-t border-line-subtle pt-10 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            <Building2 className="h-4 w-4" /> Headquarters
          </div>
          <p className="text-sm font-medium text-ink-primary">{profile.hqTitle}</p>
          <p className="text-sm leading-relaxed text-ink-secondary">{profile.hqAddress}</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            <MapPin className="h-4 w-4" /> Fulfillment Warehouse
          </div>
          <p className="text-sm font-medium text-ink-primary">{profile.warehouseTitle}</p>
          <p className="text-sm leading-relaxed text-ink-secondary">{profile.warehouseAddress}</p>
        </div>
      </div>

      <div>
        <Link
          href="/contact"
          className="inline-block bg-brand-900 px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-brand-700"
        >
          Contact Our Team
        </Link>
      </div>
    </div>
  );
}
