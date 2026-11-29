'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface StoreProfile {
  brandName: string;
  tagline: string;
  announcementBar: string;
  ceoName: string;
  seniorManagerName: string;
  contactPerson: string;
  phonePrimary: string;
  phoneSecondary: string;
  supportEmail: string;
  businessHours: string;
  hqTitle: string;
  hqAddress: string;
  warehouseTitle: string;
  warehouseAddress: string;
  manifestoEyebrow: string;
  manifestoTitle: string;
  manifestoBody: string;
}

export const FALLBACK_STORE_PROFILE: StoreProfile = {
  brandName: 'AV Brothers',
  tagline:
    'Architectural silhouettes and enduring essentials crafted in India from organic cottons, linen blends, and brushed wools.',
  announcementBar: 'Complimentary Pan-India Shipping Above ₹999 · Use Code WELCOME10',
  ceoName: 'Manoj Kumar Gupta',
  seniorManagerName: 'Vishal Gupta',
  contactPerson: 'Vishal Gupta',
  phonePrimary: '+91 9478607971',
  phoneSecondary: '+91 9888863063',
  supportEmail: 'concierge@avbrothers.in',
  businessHours: 'Monday – Saturday, 10:00 AM – 7:00 PM IST',
  hqTitle: 'AV Brothers Head Office (Punjab)',
  hqAddress: 'Aman Enclave, Near Swimming Pool, Meharban, Ludhiana, Punjab — 141007, India',
  warehouseTitle: 'AV Brothers Fulfillment Warehouse (UP)',
  warehouseAddress: 'Bardahiya Market, Khalilabad, Sant Kabir Nagar, Uttar Pradesh — 272175, India',
  manifestoEyebrow: 'The House of AV Brothers',
  manifestoTitle: 'Tailored for Permanence, Not Seasons',
  manifestoBody:
    'Every AV Brothers garment is cut from combed organic cottons, breathable Belgian-Indian linens, and brushed merino blends—finished with architectural precision.',
};

export function useStoreProfile() {
  const { data } = useQuery({
    queryKey: ['public-store-profile'],
    queryFn: async () => {
      const res = await api.get<{ data: StoreProfile }>('/pricing/store-profile');
      return res.data.data;
    },
    staleTime: 60_000,
  });

  return data ?? FALLBACK_STORE_PROFILE;
}
