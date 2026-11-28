'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';

interface CmsSection {
  id: string;
  type: string;
  title: string | null;
  subtitle: string | null;
  sortOrder: number;
  isVisible: boolean;
}

export default function AdminCmsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [type, setType] = useState('PROMO_BANNER');

  const { data: sections } = useQuery({
    queryKey: ['admin-cms-sections'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: CmsSection[] }>('/admin/cms/sections');
      return res.data.data;
    },
  });

  const createSection = useMutation({
    mutationFn: () => adminApi.post('/admin/cms/sections', { type, title, isVisible: true }),
    onSuccess: () => {
      setTitle('');
      qc.invalidateQueries({ queryKey: ['admin-cms-sections'] });
    },
  });

  const toggleVisibility = useMutation({
    mutationFn: ({ id, isVisible }: { id: string; isVisible: boolean }) =>
      adminApi.put(`/admin/cms/sections/${id}`, { isVisible }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-cms-sections'] }),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Homepage CMS</h1>
        <p className="text-sm text-slate-500">Dynamically manage storefront sections, banners, and visibility</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createSection.mutate();
        }}
        className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 bg-white p-5"
      >
        <div>
          <label className="text-xs font-medium text-slate-600">Section Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1 rounded border border-slate-300 px-3 py-2 text-sm"
          >
            {['HERO_BANNER', 'PROMO_BANNER', 'FEATURED_CATEGORIES', 'FEATURED_PRODUCTS', 'NEW_ARRIVALS', 'TRENDING'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-medium text-slate-600">Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Winter Capsule 2026"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="rounded bg-brand-700 px-5 py-2 text-sm font-medium text-white">
          + Add Section
        </button>
      </form>

      <div className="space-y-3">
        {sections?.map((s) => (
          <div
            key={s.id}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-5"
          >
            <div>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs">{s.type}</span>
              <h3 className="mt-1 font-semibold text-slate-900">{s.title || '(Untitled)'}</h3>
              {s.subtitle && <p className="text-xs text-slate-500">{s.subtitle}</p>}
            </div>
            <button
              onClick={() => toggleVisibility.mutate({ id: s.id, isVisible: !s.isVisible })}
              className={`rounded px-3 py-1.5 text-xs font-medium ${
                s.isVisible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {s.isVisible ? 'Visible' : 'Hidden'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
