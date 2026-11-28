'use client';

import { Sparkles } from 'lucide-react';
import { formatINR } from '@/lib/api';
import type { CartSummaryUI } from '@/store/cart';

export function PriceBreakdownCard({
  cart,
  paymentMethod,
  compact = false,
}: {
  cart: CartSummaryUI;
  paymentMethod?: 'COD' | 'RAZORPAY_UPI';
  compact?: boolean;
}) {
  const totalMrp = cart.totalMrpPaise ?? cart.subtotalPaise;
  const mrpDiscount = cart.mrpDiscountPaise ?? Math.max(0, totalMrp - cart.subtotalPaise);
  const platformFee = cart.platformFeePaise ?? 0;
  const codFee = paymentMethod === 'COD' ? (cart.codFeePaise ?? 0) : 0;
  const flatShipping = cart.flatShippingRatePaise ?? 9900;
  const payableTotal = cart.totalPaise + codFee;
  const totalSavings =
    cart.totalSavingsPaise ??
    mrpDiscount + cart.discountPaise + (cart.shippingPaise === 0 ? flatShipping : 0);

  return (
    <div className="space-y-3">
      <div className={`space-y-2 ${compact ? 'text-xs' : 'text-sm'}`}>
        <div className="flex justify-between text-ink-secondary">
          <span>Price ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})</span>
          <span>{formatINR(totalMrp)}</span>
        </div>

        {mrpDiscount > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>Discount on MRP</span>
            <span>−{formatINR(mrpDiscount)}</span>
          </div>
        )}

        {(cart.offerDiscountPaise ?? 0) > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>Offer Discount</span>
            <span>−{formatINR(cart.offerDiscountPaise)}</span>
          </div>
        )}

        {(cart.couponDiscountPaise ?? 0) > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>Coupon ({cart.couponCode})</span>
            <span>−{formatINR(cart.couponDiscountPaise)}</span>
          </div>
        )}

        {platformFee > 0 && (
          <div className="flex justify-between text-ink-secondary">
            <span>Platform Fee</span>
            <span>{formatINR(platformFee)}</span>
          </div>
        )}

        {codFee > 0 && (
          <div className="flex justify-between text-ink-secondary">
            <span>COD Handling Fee</span>
            <span>{formatINR(codFee)}</span>
          </div>
        )}

        <div className="flex justify-between text-ink-secondary">
          <span>Delivery Charges</span>
          <span>
            {cart.shippingPaise === 0 ? (
              <span className="inline-flex items-center gap-1.5">
                {flatShipping > 0 && (
                  <span className="text-ink-muted line-through">{formatINR(flatShipping)}</span>
                )}
                <span className="font-semibold text-emerald-700">FREE</span>
              </span>
            ) : (
              formatINR(cart.shippingPaise)
            )}
          </span>
        </div>

        {(cart.estimatedGstPaise ?? 0) > 0 && (
          <div className="flex justify-between text-[11px] text-ink-muted">
            <span>Incl. Apparel GST (5% / 12%)</span>
            <span>{formatINR(cart.estimatedGstPaise ?? 0)}</span>
          </div>
        )}

        <div className="flex justify-between border-t border-line-default pt-2.5 text-base font-semibold text-ink-primary">
          <span>Total Amount</span>
          <span>{formatINR(payableTotal)}</span>
        </div>
      </div>

      {totalSavings > 0 && (
        <div className="flex items-center gap-2 rounded bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
          <span>You will save {formatINR(totalSavings)} on this order</span>
        </div>
      )}
    </div>
  );
}
