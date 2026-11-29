'use client';

import { Building2, Clock, Mail, MapPin, Phone, User } from 'lucide-react';
import { useStoreProfile } from '@/lib/useStoreProfile';

export default function ContactPage() {
  const profile = useStoreProfile();

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-14 sm:px-6 sm:py-20">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-500">Client Care</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-primary sm:text-4xl">
          Contact {profile.brandName}
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Reach out for order support, sizing advice, bulk inquiries, or wholesale partnerships.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="space-y-4 border border-line-subtle bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            Direct Contact
          </h2>
          <div className="space-y-3 text-sm text-ink-secondary">
            <p className="flex items-center gap-2.5 font-medium text-ink-primary">
              <User className="h-4 w-4 text-brand-500" />
              Contact Person: {profile.contactPerson}
            </p>
            <p className="flex flex-wrap items-center gap-2 font-mono text-xs sm:text-sm">
              <Phone className="h-4 w-4 text-brand-500" />
              <a href={`tel:${profile.phonePrimary.replace(/\s+/g, '')}`} className="hover:underline">
                {profile.phonePrimary}
              </a>
              <span>/</span>
              <a href={`tel:${profile.phoneSecondary.replace(/\s+/g, '')}`} className="hover:underline">
                {profile.phoneSecondary}
              </a>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-brand-500" />
              {profile.supportEmail}
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-brand-500" />
              {profile.businessHours}
            </p>
          </div>
        </div>

        <div className="space-y-4 border border-line-subtle bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            Leadership &amp; Locations
          </h2>
          <div className="space-y-3 text-sm text-ink-secondary">
            <p className="text-xs font-medium text-ink-primary">
              CEO &amp; Founder: {profile.ceoName}
            </p>
            <div className="flex items-start gap-2.5">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <div>
                <p className="font-medium text-ink-primary">{profile.hqTitle}</p>
                <p className="text-xs leading-relaxed">{profile.hqAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <div>
                <p className="font-medium text-ink-primary">{profile.warehouseTitle}</p>
                <p className="text-xs leading-relaxed">{profile.warehouseAddress}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
