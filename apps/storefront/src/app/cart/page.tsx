'use client';

import Link from 'next/link';
import { Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { formatINR } from '@/lib/api';
import { PriceBreakdownCard } from '@/components/PriceBreakdownCard';

export default function CartPage() {
  const { cart, updateQuantity, removeItem, isLoading } = useCartStore();

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-ink-muted" strokeWidth={1.2} />
        <h1 className="mt-4 font-display text-3xl text-ink-primary">Your Bag is Empty</h1>
        <p className="mt-2 text-sm text-ink-secondary">Discover tailored essentials crafted for modern living.</p>
        <Link
          href="/products"
          className="mt-6 inline-block bg-brand-700 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink-primary">Shopping Bag ({cart.itemCount})</h1>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cart.items.map((item) => (
            <div key={item.id} className="flex gap-5 border border-line-subtle bg-white p-4">
              <div className="h-28 w-24 flex-shrink-0 overflow-hidden bg-surface-secondary">
                {item.imageUrl && (
                  <img src={item.imageUrl} alt={item.productTitle} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex justify-between">
                  <div>
                    <Link href={`/products/${item.productSlug}`} className="font-medium text-ink-primary hover:underline">
                      {item.productTitle}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-secondary">{item.variantTitle} · SKU: {item.sku}</p>
                  </div>
                  <button
                    onClick={() => removeItem(item.id)}
                    disabled={isLoading}
                    aria-label="Remove item"
                    className="text-ink-muted hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center border border-line-default">
                    <button
                      onClick={() => item.quantity > 1 && updateQuantity(item.id, item.quantity - 1)}
                      disabled={isLoading || item.quantity <= 1}
                      className="px-2.5 py-1.5"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="px-3 text-xs font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={isLoading || item.quantity >= item.quantityAvailable}
                      className="px-2.5 py-1.5"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="font-semibold text-ink-primary">{formatINR(item.totalPaise)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4">
          <div className="border border-line-subtle bg-surface-secondary p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-ink-primary">Price Details</h2>
            <div className="mt-4">
              <PriceBreakdownCard cart={cart} />
            </div>
            <Link
              href="/checkout"
              className="mt-6 block w-full bg-brand-700 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-900"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
