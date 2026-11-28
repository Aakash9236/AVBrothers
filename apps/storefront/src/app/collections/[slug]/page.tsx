'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ProductCard, ProductCardData } from '@/components/ProductCard';

interface CollectionDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  products: { product: ProductCardData }[];
}

export default function CollectionPage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: collection, isLoading } = useQuery({
    queryKey: ['collection', slug],
    queryFn: async () => {
      const res = await api.get<{ data: CollectionDetail }>(`/collections/${slug}`);
      return res.data.data;
    },
  });

  if (isLoading) {
    return <div className="mx-auto max-w-7xl px-6 py-16 text-sm text-ink-secondary">Loading collection...</div>;
  }

  if (!collection) {
    return <div className="mx-auto max-w-7xl px-6 py-16 font-display text-2xl">Collection not found</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="border-b border-line-subtle pb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-brand-500">AV Brothers Collection</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-ink-primary">{collection.name}</h1>
        {collection.description && (
          <p className="mt-3 max-w-2xl text-sm text-ink-secondary">{collection.description}</p>
        )}
      </div>

      <div className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
        {collection.products.map((item) => (
          <ProductCard key={item.product.id} product={item.product} />
        ))}
      </div>
    </div>
  );
}
