'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, formatINR } from '@/lib/api';

interface Attr {
  id: string;
  name: string;
  slug: string;
  values: { id: string; value: string }[];
}

interface AdminProductDetail {
  id: string;
  title: string;
  shortDescription: string | null;
  description: string | null;
  coverImageUrl: string | null;
  status: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  images: { id: string; url: string; isCover: boolean }[];
  variants: {
    id: string;
    sku: string;
    title: string;
    mrpPaise: number;
    sellingPricePaise: number;
    inventory?: { quantityAvailable: number };
  }[];
}

export default function AdminProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const { data: product } = useQuery({
    queryKey: ['admin-product', id],
    queryFn: async () => {
      const res = await adminApi.get<{ data: AdminProductDetail }>(`/admin/products/${id}`);
      return res.data.data;
    },
  });

  const { data: attrs } = useQuery({
    queryKey: ['admin-attributes'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: Attr[] }>('/admin/attributes');
      return res.data.data;
    },
  });

  const [title, setTitle] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [sku, setSku] = useState('');
  const [mrpRupees, setMrpRupees] = useState(2999);
  const [priceRupees, setPriceRupees] = useState(2499);
  const [stock, setStock] = useState(25);
  const [sizeValId, setSizeValId] = useState('');
  const [colorValId, setColorValId] = useState('');

  useEffect(() => {
    if (product) {
      setTitle(product.title);
      setShortDesc(product.shortDescription || '');
      setCoverUrl(product.coverImageUrl || '');
      setStatus(product.status);
    }
  }, [product]);

  const sizeAttr = attrs?.find((a) => a.slug === 'size');
  const colorAttr = attrs?.find((a) => a.slug === 'color');

  const updateProduct = useMutation({
    mutationFn: () =>
      adminApi.put(`/admin/products/${id}`, {
        title,
        shortDescription: shortDesc,
        coverImageUrl: coverUrl || undefined,
        status,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-product', id] }),
  });

  const addVariant = useMutation({
    mutationFn: () => {
      const attributes = [];
      if (colorAttr && colorValId) attributes.push({ attributeId: colorAttr.id, attributeValueId: colorValId });
      if (sizeAttr && sizeValId) attributes.push({ attributeId: sizeAttr.id, attributeValueId: sizeValId });
      return adminApi.post(`/admin/products/${id}/variants`, {
        sku,
        mrpPaise: mrpRupees * 100,
        sellingPricePaise: priceRupees * 100,
        initialStock: stock,
        attributes,
      });
    },
    onSuccess: () => {
      setSku('');
      qc.invalidateQueries({ queryKey: ['admin-product', id] });
    },
  });

  if (!product) return <div className="text-sm text-slate-500">Loading product...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/products" className="text-xs text-slate-500 underline">← Back to Products</Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{product.title}</h1>
        </div>
      </div>

      {/* Product Metadata Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateProduct.mutate();
        }}
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-6"
      >
        <h2 className="text-base font-semibold text-slate-900">Product Details &amp; Media</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-slate-600">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm">
              <option value="ACTIVE">ACTIVE</option>
              <option value="DRAFT">DRAFT</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-600">Short Description</label>
            <input value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-600">Cover Image URL</label>
            <input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>
        <button type="submit" className="rounded bg-brand-700 px-5 py-2 text-sm font-medium text-white">
          {updateProduct.isPending ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Add Variant Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addVariant.mutate();
        }}
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-6"
      >
        <h2 className="text-base font-semibold text-slate-900">Add Variant / SKU</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
          <div className="col-span-2 sm:col-span-1">
            <label className="text-xs font-medium text-slate-600">SKU</label>
            <input required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="AV-SKU-M" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
          {colorAttr && (
            <div>
              <label className="text-xs font-medium text-slate-600">Color</label>
              <select required value={colorValId} onChange={(e) => setColorValId(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm">
                <option value="">Select</option>
                {colorAttr.values.map((v) => <option key={v.id} value={v.id}>{v.value}</option>)}
              </select>
            </div>
          )}
          {sizeAttr && (
            <div>
              <label className="text-xs font-medium text-slate-600">Size</label>
              <select required value={sizeValId} onChange={(e) => setSizeValId(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm">
                <option value="">Select</option>
                {sizeAttr.values.map((v) => <option key={v.id} value={v.id}>{v.value}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-slate-600">MRP (₹)</label>
            <input type="number" required value={mrpRupees} onChange={(e) => setMrpRupees(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Selling (₹)</label>
            <input type="number" required value={priceRupees} onChange={(e) => setPriceRupees(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Initial Stock</label>
            <input type="number" required value={stock} onChange={(e) => setStock(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>
        <button type="submit" className="rounded bg-slate-900 px-5 py-2 text-sm font-medium text-white">
          + Add Variant
        </button>
      </form>

      {/* Existing Variants Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">SKU</th>
              <th className="px-6 py-3">Variant</th>
              <th className="px-6 py-3">MRP</th>
              <th className="px-6 py-3">Selling Price</th>
              <th className="px-6 py-3">Available Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {product.variants.map((v) => (
              <tr key={v.id}>
                <td className="px-6 py-3 font-mono text-xs">{v.sku}</td>
                <td className="px-6 py-3">{v.title}</td>
                <td className="px-6 py-3">{formatINR(v.mrpPaise)}</td>
                <td className="px-6 py-3 font-medium">{formatINR(v.sellingPricePaise)}</td>
                <td className="px-6 py-3">{v.inventory?.quantityAvailable ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
