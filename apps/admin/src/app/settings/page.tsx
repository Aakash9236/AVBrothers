'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@av/ui';
import { Building2, Check, IndianRupee, Layers, Shield, Truck } from 'lucide-react';
import { adminApi } from '@/lib/api';

interface MarketplaceChannelConfig {
  code: 'DIRECT' | 'FLIPKART' | 'MEESHO' | 'AMAZON';
  name: string;
  enabled: boolean;
  commissionPercent: number;
  packagingFeePaise: number;
  skuPrefix: string;
}

interface BillingConfig {
  platformFeePaise: number;
  platformFeeWaiverThresholdPaise: number;
  codFeePaise: number;
  freeShippingThresholdPaise: number;
  flatShippingRatePaise: number;
  codEnabled: boolean;
  maxCodOrderValuePaise: number;
  lowValueGstPercent: number;
  highValueGstPercent: number;
  gstThresholdPaise: number;
  showMrpSavings: boolean;
  channels: MarketplaceChannelConfig[];
}

interface StoreProfileConfig {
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

export default function AdminSettingsPage() {
  const qc = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState<BillingConfig | null>(null);
  const [profile, setProfile] = useState<StoreProfileConfig | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-billing-config'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: BillingConfig }>('/admin/pricing/billing-config');
      return res.data.data;
    },
    retry: false,
  });

  const { data: profileData } = useQuery({
    queryKey: ['admin-store-profile'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: StoreProfileConfig }>('/admin/pricing/store-profile');
      return res.data.data;
    },
    retry: false,
  });

  useEffect(() => {
    if (data && !form) setForm(data);
  }, [data, form]);

  useEffect(() => {
    if (profileData && !profile) setProfile(profileData);
  }, [profileData, profile]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (form) {
        await adminApi.put('/admin/pricing/billing-config', form);
      }
      if (profile) {
        await adminApi.put('/admin/pricing/store-profile', profile);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-billing-config'] });
      qc.invalidateQueries({ queryKey: ['admin-store-profile'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  if (isError) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Please <a href="/login" className="font-semibold underline">sign in as Admin</a> to manage store &amp; billing rules.
      </div>
    );
  }

  if (isLoading || !form || !profile) {
    return <p className="text-sm text-slate-500">Loading dynamic store &amp; billing configuration...</p>;
  }

  const updateChannel = (idx: number, patch: Partial<MarketplaceChannelConfig>) => {
    setForm((prev) => {
      if (!prev) return prev;
      const next = [...prev.channels];
      next[idx] = { ...next[idx]!, ...patch };
      return { ...prev, channels: next };
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C6B32]">
            {profile.brandName} Governance
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Store Identity, Billing, GST &amp; Channel Controls
          </h1>
          <p className="text-sm text-slate-500">
            Dynamically manage leadership, addresses, contact numbers, announcement bar, fees, GST slabs, and channels.
          </p>
        </div>
        {saved && (
          <Badge variant="success" dot>
            <Check className="h-3 w-3" /> All settings saved to database
          </Badge>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
        className="space-y-6"
      >
        {/* Dynamic Store Identity, Leadership & Locations */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#8C6B32]" />
            <h2 className="text-base font-semibold text-slate-900">
              Store Identity, Leadership, Contact &amp; Locations (Dynamic)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Brand Name
              </label>
              <input
                type="text"
                value={profile.brandName}
                onChange={(e) => setProfile({ ...profile, brandName: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                CEO &amp; Founder
              </label>
              <input
                type="text"
                value={profile.ceoName}
                onChange={(e) => setProfile({ ...profile, ceoName: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Senior Manager
              </label>
              <input
                type="text"
                value={profile.seniorManagerName}
                onChange={(e) => setProfile({ ...profile, seniorManagerName: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Contact Person
              </label>
              <input
                type="text"
                value={profile.contactPerson}
                onChange={(e) => setProfile({ ...profile, contactPerson: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Primary Phone
              </label>
              <input
                type="text"
                value={profile.phonePrimary}
                onChange={(e) => setProfile({ ...profile, phonePrimary: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Secondary Phone
              </label>
              <input
                type="text"
                value={profile.phoneSecondary}
                onChange={(e) => setProfile({ ...profile, phoneSecondary: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Support Email
              </label>
              <input
                type="email"
                value={profile.supportEmail}
                onChange={(e) => setProfile({ ...profile, supportEmail: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Header Announcement Bar
              </label>
              <input
                type="text"
                value={profile.announcementBar}
                onChange={(e) => setProfile({ ...profile, announcementBar: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Headquarters Address
              </label>
              <input
                type="text"
                value={profile.hqAddress}
                onChange={(e) => setProfile({ ...profile, hqAddress: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Warehouse Address
              </label>
              <input
                type="text"
                value={profile.warehouseAddress}
                onChange={(e) => setProfile({ ...profile, warehouseAddress: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Fees & Shipping */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-[#8C6B32]" />
              <h2 className="text-base font-semibold text-slate-900">
                Checkout Fees &amp; Delivery Rules
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Platform Fee (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(form.platformFeePaise / 100)}
                  onChange={(e) =>
                    setForm({ ...form, platformFeePaise: Number(e.target.value || 0) * 100 })
                  }
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Waive Platform Fee Above (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(form.platformFeeWaiverThresholdPaise / 100)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      platformFeeWaiverThresholdPaise: Number(e.target.value || 0) * 100,
                    })
                  }
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Free Shipping Above (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(form.freeShippingThresholdPaise / 100)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      freeShippingThresholdPaise: Number(e.target.value || 0) * 100,
                    })
                  }
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Flat Delivery Fee (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(form.flatShippingRatePaise / 100)}
                  onChange={(e) =>
                    setForm({ ...form, flatShippingRatePaise: Number(e.target.value || 0) * 100 })
                  }
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  COD Handling Fee (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(form.codFeePaise / 100)}
                  onChange={(e) =>
                    setForm({ ...form, codFeePaise: Number(e.target.value || 0) * 100 })
                  }
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Max COD Order Value (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(form.maxCodOrderValuePaise / 100)}
                  onChange={(e) =>
                    setForm({ ...form, maxCodOrderValuePaise: Number(e.target.value || 0) * 100 })
                  }
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <label className="flex cursor-pointer items-center justify-between text-sm">
                <span className="font-medium text-slate-800">Enable Cash on Delivery (COD)</span>
                <input
                  type="checkbox"
                  checked={form.codEnabled}
                  onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[#0F0E0C]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-sm">
                <span className="font-medium text-slate-800">Show MRP Savings Banner</span>
                <input
                  type="checkbox"
                  checked={form.showMrpSavings}
                  onChange={(e) => setForm({ ...form, showMrpSavings: e.target.checked })}
                  className="h-4 w-4 accent-[#0F0E0C]"
                />
              </label>
            </div>
          </div>

          {/* GST Slabs */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#8C6B32]" />
              <h2 className="text-base font-semibold text-slate-900">
                Apparel GST Tax Policy (India)
              </h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  GST Slab Threshold (₹ per garment)
                </label>
                <input
                  type="number"
                  min={0}
                  value={Math.round(form.gstThresholdPaise / 100)}
                  onChange={(e) =>
                    setForm({ ...form, gstThresholdPaise: Number(e.target.value || 0) * 100 })
                  }
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    GST ≤ Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={form.lowValueGstPercent}
                    onChange={(e) =>
                      setForm({ ...form, lowValueGstPercent: Number(e.target.value || 0) })
                    }
                    className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    GST &gt; Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={form.highValueGstPercent}
                    onChange={(e) =>
                      setForm({ ...form, highValueGstPercent: Number(e.target.value || 0) })
                    }
                    className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <p className="rounded bg-slate-50 p-3 text-xs text-slate-600">
                Intra-state orders (Maharashtra) split tax into CGST + SGST (50/50). Inter-state orders apply IGST (100%).
              </p>
            </div>
          </div>
        </div>

        {/* Marketplace Channels (Flipkart, Meesho, Amazon, Direct) */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#8C6B32]" />
            <h2 className="text-base font-semibold text-slate-900">
              Sales Channels (Direct, Flipkart, Meesho, Amazon)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Enabled</th>
                  <th className="px-4 py-3">Commission (%)</th>
                  <th className="px-4 py-3">Packaging Fee (₹)</th>
                  <th className="px-4 py-3">SKU Prefix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {form.channels.map((ch, idx) => (
                  <tr key={ch.code}>
                    <td className="px-4 py-3 font-medium text-slate-900">{ch.name}</td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={ch.enabled}
                        onChange={(e) => updateChannel(idx, { enabled: e.target.checked })}
                        className="h-4 w-4 accent-[#0F0E0C]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={ch.commissionPercent}
                        onChange={(e) =>
                          updateChannel(idx, { commissionPercent: Number(e.target.value || 0) })
                        }
                        className="w-24 rounded border border-slate-200 px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        value={Math.round(ch.packagingFeePaise / 100)}
                        onChange={(e) =>
                          updateChannel(idx, {
                            packagingFeePaise: Number(e.target.value || 0) * 100,
                          })
                        }
                        className="w-24 rounded border border-slate-200 px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={ch.skuPrefix}
                        onChange={(e) => updateChannel(idx, { skuPrefix: e.target.value })}
                        className="w-28 rounded border border-slate-200 px-2.5 py-1 font-mono text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Shield className="h-3.5 w-3.5" /> Persisted in PostgreSQL (`site_settings`) &amp; applied live across Storefront
          </span>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="rounded-md bg-[#0F0E0C] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saveMutation.isPending ? 'Saving...' : 'Save All Dynamic Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
