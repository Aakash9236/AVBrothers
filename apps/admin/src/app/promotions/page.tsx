'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';

export default function AdminPromotionsPage() {
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [value, setValue] = useState(10);

  const { data: coupons } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => {
      const res = await adminApi.get<{
        data: { id: string; code: string; type: string; value: number; usageCount: number; isActive: boolean }[];
      }>('/admin/coupons');
      return res.data.data;
    },
  });

  const { data: offers } = useQuery({
    queryKey: ['admin-offers'],
    queryFn: async () => {
      const res = await adminApi.get<{
        data: { id: string; name: string; type: string; value: number; appliesTo: string; isActive: boolean }[];
      }>('/admin/offers');
      return res.data.data;
    },
  });

  const createCoupon = useMutation({
    mutationFn: () =>
      adminApi.post('/admin/coupons', { code: code.toUpperCase(), type: 'PERCENTAGE', value }),
    onSuccess: () => {
      setCode('');
      qc.invalidateQueries({ queryKey: ['admin-coupons'] });
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Offers &amp; Coupons</h1>
        <p className="text-sm text-slate-500">Manage promotional campaigns and discount codes</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createCoupon.mutate();
        }}
        className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 bg-white p-5"
      >
        <div>
          <label className="text-xs font-medium text-slate-600">Coupon Code</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="FESTIVE15"
            className="mt-1 rounded border border-slate-300 px-3 py-2 text-sm uppercase"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">Discount (%)</label>
          <input
            type="number"
            min={1}
            max={90}
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="mt-1 w-28 rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="rounded bg-brand-700 px-5 py-2 text-sm font-medium text-white">
          + Create Coupon
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Coupons</h2>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {coupons?.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-3">
                <div>
                  <span className="font-mono font-semibold text-slate-900">{c.code}</span>
                  <span className="ml-2 text-xs text-slate-500">Used {c.usageCount}×</span>
                </div>
                <span className="rounded bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  {c.value}% OFF
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Automatic Offers</h2>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {offers?.map((o) => (
              <li key={o.id} className="flex items-center justify-between py-3">
                <div>
                  <span className="font-medium text-slate-900">{o.name}</span>
                  <span className="ml-2 text-xs text-slate-500">{o.appliesTo}</span>
                </div>
                <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs">{o.type}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
