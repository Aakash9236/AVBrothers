'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ProductCard, ProductCardData } from '@/components/ProductCard';

export default function WishlistPage() {
  const { data: items, isLoading } = useQuery({
    queryKey: ['my-wishlist'],
    queryFn: async () => {
      const res = await api.get<{ data: { id: string; product: ProductCardData }[] }>('/wishlist');
      return res.data.data;
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink-primary">Your Wishlist</h1>
      {isLoading ? (
        <p className="mt-6 text-sm text-ink-secondary">Loading wishlist...</p>
      ) : items && items.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
          {items.map((w) => (
            <ProductCard key={w.id} product={w.product} />
          ))}
        </div>
      ) : (
        <p className="mt-6 text-sm text-ink-secondary">Your wishlist is empty.</p>
      )}
    </div>
  );
}
