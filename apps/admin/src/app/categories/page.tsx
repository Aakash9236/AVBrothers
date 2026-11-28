'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';

export default function AdminCategoriesPage() {
  const qc = useQueryClient();
  const [catName, setCatName] = useState('');
  const [parentId, setParentId] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const res = await adminApi.get<{
        data: { id: string; name: string; slug: string; level: number; parent?: { name: string } }[];
      }>('/admin/categories');
      return res.data.data;
    },
  });

  const { data: attributes } = useQuery({
    queryKey: ['admin-attributes'],
    queryFn: async () => {
      const res = await adminApi.get<{
        data: { id: string; name: string; type: string; values: { id: string; value: string }[] }[];
      }>('/admin/attributes');
      return res.data.data;
    },
  });

  const createCategory = useMutation({
    mutationFn: () =>
      adminApi.post('/admin/categories', { name: catName, parentId: parentId || null }),
    onSuccess: () => {
      setCatName('');
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Categories &amp; Dynamic Attributes</h1>
        <p className="text-sm text-slate-500">Introduce new clothing categories and attributes without code changes</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createCategory.mutate();
        }}
        className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 bg-white p-5"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-medium text-slate-600">Category Name</label>
          <input
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="e.g. Winter Wear, High-Neck, Suits"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="w-52">
          <label className="text-xs font-medium text-slate-600">Parent Category (optional)</label>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Root Category</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="rounded bg-brand-700 px-5 py-2 text-sm font-medium text-white">
          + Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Category Hierarchy</h2>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {categories?.map((c) => (
              <li key={c.id} className="flex justify-between py-2.5">
                <span className="font-medium">
                  {'— '.repeat(c.level)}
                  {c.name}
                </span>
                <span className="font-mono text-xs text-slate-400">{c.slug}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Product Attributes</h2>
          <div className="mt-4 space-y-4">
            {attributes?.map((a) => (
              <div key={a.id} className="border-b border-slate-100 pb-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900">{a.name}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs">{a.type}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {a.values.map((v) => (
                    <span key={v.id} className="rounded border border-slate-200 px-2 py-0.5 text-xs text-slate-600">
                      {v.value}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
