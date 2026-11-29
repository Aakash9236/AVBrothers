'use client';

import Link from 'next/link';
import { X, Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCartStore } from '@/store/cart';
import { formatINR } from '@/lib/api';
import { PriceBreakdownCard } from '@/components/PriceBreakdownCard';

const FREE_SHIPPING_THRESHOLD = 99900; // ₹999

export function CartDrawer() {
  const { cart, isOpen, closeDrawer, updateQuantity, removeItem, applyCoupon, removeCoupon, isLoading } =
    useCartStore();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeDrawer]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setCouponError(msg || 'Invalid coupon code');
    }
  };

  const freeShippingThreshold = cart?.freeShippingThresholdPaise ?? FREE_SHIPPING_THRESHOLD;
  const afterDiscount = Math.max(0, (cart?.subtotalPaise ?? 0) - (cart?.discountPaise ?? 0));
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - afterDiscount);
  const progressPct = Math.min(100, Math.round((afterDiscount / Math.max(1, freeShippingThreshold)) * 100));

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-surface-primary shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line-subtle px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-ink-primary">
                Your Bag ({cart?.itemCount ?? 0})
              </h2>
              <button
                onClick={closeDrawer}
                aria-label="Close Cart"
                className="p-1 text-ink-secondary hover:text-ink-primary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart && cart.items.length > 0 && (
              <div className="border-b border-line-subtle bg-surface-secondary/70 px-6 py-3">
                <p className="text-[11px] font-medium text-ink-secondary">
                  {remainingForFreeShipping === 0
                    ? 'You have unlocked complimentary Pan-India shipping!'
                    : `Add ${formatINR(remainingForFreeShipping)} more for complimentary shipping`}
                </p>
                <div className="mt-1.5 h-1 w-full overflow-hidden bg-line-subtle">
                  <div
                    className="h-full bg-brand-700 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {!cart || cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="h-12 w-12 text-ink-muted" strokeWidth={1.2} />
                  <p className="mt-4 font-display text-lg text-ink-primary">Your bag is empty</p>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Explore our latest collections to find your fit.
                  </p>
                  <Link
                    href="/products"
                    onClick={closeDrawer}
                    className="mt-6 bg-brand-700 px-6 py-3 text-xs font-medium uppercase tracking-[0.12em] text-ink-inverse hover:bg-brand-800"
                  >
                    Shop Collection
                  </Link>
                </div>
              ) : (
                <div className="space-y-5">
                  {cart.items.map((item) => (
                    <div key={item.id} className="flex gap-4 border-b border-line-subtle pb-4">
                      <div className="h-24 w-20 flex-shrink-0 overflow-hidden bg-surface-secondary">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.productTitle} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-ink-muted">AV</div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex justify-between gap-2">
                            <Link
                              href={`/products/${item.productSlug}`}
                              onClick={closeDrawer}
                              className="text-sm font-medium text-ink-primary hover:underline"
                            >
                              {item.productTitle}
                            </Link>
                            <button
                              onClick={() => removeItem(item.id)}
                              disabled={isLoading}
                              aria-label="Remove item"
                              className="text-ink-muted hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs text-ink-secondary">{item.variantTitle}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center border border-line-default">
                            <button
                              onClick={() => item.quantity > 1 && updateQuantity(item.id, item.quantity - 1)}
                              disabled={isLoading || item.quantity <= 1}
                              aria-label="Decrease quantity"
                              className="px-2 py-1 text-ink-secondary disabled:opacity-40"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={isLoading || item.quantity >= item.quantityAvailable}
                              aria-label="Increase quantity"
                              className="px-2 py-1 text-ink-secondary disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-medium text-ink-primary">{formatINR(item.totalPaise)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart && cart.items.length > 0 && (
              <div className="border-t border-line-subtle bg-surface-secondary p-6">
                {cart.couponCode ? (
                  <div className="mb-4 flex items-center justify-between rounded-[2px] bg-brand-100 px-3 py-2 text-xs">
                    <span>
                      Coupon <strong>{cart.couponCode}</strong> applied
                    </span>
                    <button onClick={removeCoupon} className="text-red-700 underline">
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="mb-4">
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Coupon code (e.g. WELCOME10)"
                        aria-label="Coupon code"
                        className="flex-1 border border-line-default bg-white px-3 py-2 text-xs focus:border-brand-700 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isLoading || !couponInput.trim()}
                        className="bg-brand-900 px-4 py-2 text-xs font-medium uppercase tracking-wider text-white disabled:opacity-50"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && <p className="mt-1 text-xs text-red-700">{couponError}</p>}
                  </form>
                )}

                <PriceBreakdownCard cart={cart} compact />

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Link
                    href="/cart"
                    onClick={closeDrawer}
                    className="border border-brand-700 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-brand-700 hover:bg-brand-100"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={closeDrawer}
                    className="bg-brand-700 py-3.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-ink-inverse hover:bg-brand-900"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
