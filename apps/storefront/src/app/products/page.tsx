'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '@/lib/api';
import { ProductCard, ProductCardData } from '@/components/ProductCard';

interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  children?: CategoryNode[];
}

interface FilterAttribute {
  id: string;
  name: string;
  slug: string;
  type: string;
  values: { id: string; value: string; colorHex: string | null }[];
}

interface ProductsResponse {
  data: ProductCardData[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

function ProductsCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [size, setSize] = useState(searchParams.get('size') || '');
  const [color, setColor] = useState(searchParams.get('color') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [inStock, setInStock] = useState(searchParams.get('inStock') === 'true');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const newArrival = searchParams.get('newArrival') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const bestSeller = searchParams.get('bestSeller') === 'true';

  useEffect(() => {
    setCategory(searchParams.get('category') || '');
    setSize(searchParams.get('size') || '');
    setColor(searchParams.get('color') || '');
    setSort(searchParams.get('sort') || 'newest');
    setQ(searchParams.get('q') || '');
    setInStock(searchParams.get('inStock') === 'true');
    setPage(Number(searchParams.get('page')) || 1);
  }, [searchParams]);

  const updateUrl = (overrides: Record<string, string | boolean | number | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(overrides).forEach(([k, v]) => {
      if (v === '' || v === false || v === null || v === undefined) next.delete(k);
      else next.set(k, String(v));
    });
    router.replace(`/products?${next.toString()}`, { scroll: false });
  };

  const { data: categories } = useQuery({
    queryKey: ['public-categories'],
    queryFn: async () => {
      const res = await api.get<{ data: CategoryNode[] }>('/categories');
      return res.data.data;
    },
  });

  const { data: attributes } = useQuery({
    queryKey: ['filter-attributes'],
    queryFn: async () => {
      const res = await api.get<{ data: FilterAttribute[] }>('/attributes?filterable=true');
      return res.data.data;
    },
  });

  const { data: catalog, isLoading } = useQuery({
    queryKey: ['products-list', category, size, color, sort, q, inStock, page, newArrival, featured, bestSeller],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (size) params.set('size', size);
      if (color) params.set('color', color);
      if (sort) params.set('sort', sort);
      if (q) params.set('q', q);
      if (inStock) params.set('inStock', 'true');
      if (newArrival) params.set('newArrival', 'true');
      if (featured) params.set('featured', 'true');
      if (bestSeller) params.set('bestSeller', 'true');
      params.set('page', String(page));
      params.set('limit', '12');
      const res = await api.get<ProductsResponse>(`/products?${params.toString()}`);
      return res.data;
    },
  });

  const flatCategories: { name: string; slug: string }[] = [];
  categories?.forEach((c) => {
    flatCategories.push({ name: c.name, slug: c.slug });
    c.children?.forEach((sub) => flatCategories.push({ name: `${c.name} / ${sub.name}`, slug: sub.slug }));
  });

  const sizeAttr = attributes?.find((a) => a.slug === 'size');
  const colorAttr = attributes?.find((a) => a.slug === 'color');

  const clearAll = () => {
    router.replace('/products', { scroll: false });
  };

  const hasFilters = !!(category || size || color || q || inStock || newArrival || featured || bestSeller);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="border-b border-line-subtle pb-6 sm:pb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-brand-500">AV Brothers Catalog</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-primary sm:text-4xl">
          {category
            ? category.replace(/-/g, ' ').toUpperCase()
            : newArrival
              ? 'New Arrivals'
              : bestSeller
                ? 'Best Sellers'
                : featured
                  ? 'Featured Edit'
                  : 'All Garments'}
        </h1>
        {catalog?.meta && (
          <p className="mt-1 text-xs text-ink-muted">{catalog.meta.total} pieces available</p>
        )}
      </div>

      {/* Filter Bar */}
      <div className="my-6 flex flex-col gap-3 border-b border-line-subtle pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              updateUrl({ q: e.target.value, page: 1 });
            }}
            placeholder="Search garments..."
            aria-label="Search garments"
            className="col-span-2 min-h-[40px] w-full border border-line-default bg-white px-3.5 py-2 text-xs focus:border-brand-900 focus:outline-none sm:w-52"
          />

          <select
            value={category}
            onChange={(e) => updateUrl({ category: e.target.value, page: 1 })}
            aria-label="Filter by category"
            className="min-h-[40px] border border-line-default bg-white px-3 py-2 text-xs focus:border-brand-900 focus:outline-none"
          >
            <option value="">All Categories</option>
            {flatCategories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <select
            value={size}
            onChange={(e) => updateUrl({ size: e.target.value, page: 1 })}
            aria-label="Filter by size"
            className="min-h-[40px] border border-line-default bg-white px-3 py-2 text-xs focus:border-brand-900 focus:outline-none"
          >
            <option value="">All Sizes</option>
            {(sizeAttr?.values ?? ['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((v) => ({ id: v, value: v }))).map((s) => (
              <option key={s.id} value={s.value}>{s.value}</option>
            ))}
          </select>

          {colorAttr && (
            <select
              value={color}
              onChange={(e) => updateUrl({ color: e.target.value, page: 1 })}
              aria-label="Filter by color"
              className="min-h-[40px] border border-line-default bg-white px-3 py-2 text-xs focus:border-brand-900 focus:outline-none"
            >
              <option value="">All Colors</option>
              {colorAttr.values.map((c) => (
                <option key={c.id} value={c.value}>{c.value}</option>
              ))}
            </select>
          )}

          <label className="flex cursor-pointer items-center gap-2 border border-line-default bg-white px-3 py-2 text-xs">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => updateUrl({ inStock: e.target.checked, page: 1 })}
            />
            <span>In Stock Only</span>
          </label>
        </div>

        <select
          value={sort}
          onChange={(e) => updateUrl({ sort: e.target.value, page: 1 })}
          aria-label="Sort products"
          className="min-h-[40px] border border-line-default bg-white px-3 py-2 text-xs focus:border-brand-900 focus:outline-none"
        >
          <option value="newest">Sort: Newest</option>
          <option value="popular">Sort: Popular</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {/* Active Filter Chips */}
      {hasFilters && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {category && (
            <button
              onClick={() => updateUrl({ category: null, page: 1 })}
              className="inline-flex items-center gap-1 bg-surface-secondary px-3 py-1 text-xs text-ink-primary"
            >
              Category: {category} <X className="h-3 w-3" />
            </button>
          )}
          {size && (
            <button
              onClick={() => updateUrl({ size: null, page: 1 })}
              className="inline-flex items-center gap-1 bg-surface-secondary px-3 py-1 text-xs text-ink-primary"
            >
              Size: {size} <X className="h-3 w-3" />
            </button>
          )}
          {color && (
            <button
              onClick={() => updateUrl({ color: null, page: 1 })}
              className="inline-flex items-center gap-1 bg-surface-secondary px-3 py-1 text-xs text-ink-primary"
            >
              Color: {color} <X className="h-3 w-3" />
            </button>
          )}
          {q && (
            <button
              onClick={() => updateUrl({ q: null, page: 1 })}
              className="inline-flex items-center gap-1 bg-surface-secondary px-3 py-1 text-xs text-ink-primary"
            >
              Search: &ldquo;{q}&rdquo; <X className="h-3 w-3" />
            </button>
          )}
          <button onClick={clearAll} className="ml-2 text-xs font-medium text-brand-600 underline">
            Clear All
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[3/4] animate-pulse bg-surface-secondary" />
              <div className="h-3 w-2/3 animate-pulse bg-surface-secondary" />
              <div className="h-3 w-1/3 animate-pulse bg-surface-secondary" />
            </div>
          ))}
        </div>
      ) : catalog?.data && catalog.data.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {catalog.data.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {catalog.meta.totalPages > 1 && (
            <div className="mt-14 flex items-center justify-center gap-3">
              <button
                disabled={page <= 1}
                onClick={() => updateUrl({ page: page - 1 })}
                className="border border-line-default px-5 py-2.5 text-xs uppercase tracking-wider disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-ink-secondary">
                Page {page} of {catalog.meta.totalPages}
              </span>
              <button
                disabled={page >= catalog.meta.totalPages}
                onClick={() => updateUrl({ page: page + 1 })}
                className="border border-line-default px-5 py-2.5 text-xs uppercase tracking-wider disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="py-20 text-center">
          <p className="font-display text-xl text-ink-primary">No garments match your filters</p>
          <button
            onClick={clearAll}
            className="mt-4 border border-brand-700 px-6 py-2.5 text-xs uppercase tracking-wider text-brand-700"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-6 py-12 text-sm text-ink-secondary">Loading catalog...</div>}>
      <ProductsCatalogContent />
    </Suspense>
  );
}
