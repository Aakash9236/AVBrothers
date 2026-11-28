'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, formatINR } from '@/lib/api';

interface ProductRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  category: { id: string; name: string };
  variants: { id: string; sku: string; sellingPricePaise: number; inventory?: { quantityAvailable: number } }[];
}

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<'DRAFT' | 'ACTIVE'>('ACTIVE');

  const { data: products, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: ProductRow[] }>('/admin/products?limit=50');
      return res.data.data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: { id: string; name: string }[] }>('/admin/categories');
      return res.data.data;
    },
  });

  const createProduct = useMutation({
    mutationFn: () => adminApi.post('/admin/products', { title, categoryId, status }),
    onSuccess: () => {
      setTitle('');
      qc.invalidateQueries({ queryKey: ['admin-products'] });
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Products</h1>
        <p className="text-sm text-slate-500">Create products and click any product to manage images, variants, and SEO</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createProduct.mutate();
        }}
        className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 bg-white p-5"
      >
        <div className="min-w-[200px] flex-1">
          <label className="text-xs font-medium text-slate-600">Product Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. AV Structured Merino Polo"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="w-52">
          <label className="text-xs font-medium text-slate-600">Category</label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select category...</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="w-36">
          <label className="text-xs font-medium text-slate-600">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'ACTIVE')}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="ACTIVE">ACTIVE</option>
            <option value="DRAFT">DRAFT</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={createProduct.isPending}
          className="rounded bg-brand-700 px-5 py-2 text-sm font-medium text-white hover:bg-brand-900"
        >
          {createProduct.isPending ? 'Creating...' : '+ Add Product'}
        </button>
      </form>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">Title</th>
              <th className="px-6 py-3">Category</th>
              <th className="px-6 py-3">Variants</th>
              <th className="px-6 py-3">Price</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {isLoading ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
            ) : (
              products?.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-medium text-slate-900">{p.title}</td>
                  <td className="px-6 py-3 text-slate-600">{p.category?.name}</td>
                  <td className="px-6 py-3">{p.variants?.length ?? 0}</td>
                  <td className="px-6 py-3">
                    {p.variants?.[0] ? formatINR(p.variants[0].sellingPricePaise) : '—'}
                  </td>
                  <td className="px-6 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium">{p.status}</span>
                  </td>
                  <td className="px-6 py-3">
                    <Link href={`/products/${p.id}`} className="text-xs font-semibold text-brand-700 underline">
                      Edit &amp; Variants
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
