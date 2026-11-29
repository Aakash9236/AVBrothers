import { Building2, Clock, Mail, MapPin, Phone, User } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 space-y-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-500">Client Care</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-primary sm:text-4xl">
          Contact AV Brothers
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
            <p className="flex items-center gap-2.5 text-ink-primary font-medium">
              <User className="h-4 w-4 text-brand-500" />
              Contact Person: Vishal Gupta (Senior Manager)
            </p>
            <p className="flex items-center gap-2.5 font-mono text-xs sm:text-sm">
              <Phone className="h-4 w-4 text-brand-500" />
              <a href="tel:+919478607971" className="hover:underline">+91 9478607971</a>
              <span>/</span>
              <a href="tel:+919888863063" className="hover:underline">+91 9888863063</a>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-brand-500" />
              concierge@avbrothers.in
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-brand-500" />
              Monday – Saturday, 10:00 AM – 7:00 PM IST
            </p>
          </div>
        </div>

        <div className="space-y-4 border border-line-subtle bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-500">
            Leadership &amp; Locations
          </h2>
          <div className="space-y-3 text-sm text-ink-secondary">
            <p className="text-xs font-medium text-ink-primary">
              CEO &amp; Founder: Manoj Kumar Gupta
            </p>
            <div className="flex items-start gap-2.5">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <div>
                <p className="font-medium text-ink-primary">Headquarters (Punjab)</p>
                <p className="text-xs leading-relaxed">
                  Aman Enclave, Near Swimming Pool, Meharban, Ludhiana, Punjab — 141007
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <div>
                <p className="font-medium text-ink-primary">Warehouse (Uttar Pradesh)</p>
                <p className="text-xs leading-relaxed">
                  Bardahiya Market, Khalilabad, Sant Kabir Nagar, Uttar Pradesh — 272175
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
