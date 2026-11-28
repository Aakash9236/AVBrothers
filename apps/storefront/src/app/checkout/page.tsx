'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, formatINR } from '@/lib/api';
import { useCartStore } from '@/store/cart';
import { useToastStore } from '@/store/toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PriceBreakdownCard } from '@/components/PriceBreakdownCard';

interface Address {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { cart, fetchCart } = useCartStore();
  const showToast = useToastStore((s) => s.show);

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'RAZORPAY_UPI'>('COD');
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [error, setError] = useState('');

  const [newAddr, setNewAddr] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
  });

  const { data: addresses, isError: authError } = useQuery({
    queryKey: ['user-addresses'],
    queryFn: async () => {
      const res = await api.get<{ data: Address[] }>('/users/me/addresses');
      if (res.data.data.length > 0 && !selectedAddressId) {
        setSelectedAddressId(res.data.data[0]!.id);
      }
      return res.data.data;
    },
    retry: false,
  });

  const addAddressMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ data: Address }>('/users/me/addresses', {
        ...newAddr,
        isDefault: !addresses?.length,
      });
      return res.data.data;
    },
    onSuccess: (created) => {
      setSelectedAddressId(created.id);
      setShowAddAddress(false);
      setNewAddr({ fullName: '', phone: '', addressLine1: '', city: '', state: '', pincode: '' });
      qc.invalidateQueries({ queryKey: ['user-addresses'] });
      showToast('Shipping address saved', 'success');
    },
    onError: () => showToast('Please check address fields (10-digit phone, 6-digit pincode)', 'error'),
  });

  const loadRazorpaySdk = () =>
    new Promise<boolean>((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const placeOrder = useMutation({
    mutationFn: async () => {
      const res = await api.post<{
        data: {
          order: { orderNumber: string; totalPaise: number };
          razorpayOrder: { id: string; amount: number; currency: string } | null;
        };
      }>('/checkout/place-order', {
        addressId: selectedAddressId,
        paymentMethod,
      });
      return res.data.data;
    },
    onSuccess: async (payload) => {
      const { order, razorpayOrder } = payload;

      if (paymentMethod === 'COD' || !razorpayOrder) {
        await fetchCart();
        router.push(`/checkout/success?orderNumber=${encodeURIComponent(order.orderNumber)}`);
        return;
      }

      const rzpKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      if (!rzpKey || rzpKey.includes('xxxx') || razorpayOrder.id.startsWith('order_test_')) {
        await fetchCart();
        showToast('Order created in Razorpay test mode (configure live key for modal)', 'info');
        router.push(`/checkout/success?orderNumber=${encodeURIComponent(order.orderNumber)}&pendingPayment=true`);
        return;
      }

      const loaded = await loadRazorpaySdk();
      if (!loaded || !window.Razorpay) {
        setError('Unable to load Razorpay payment gateway. Please retry.');
        return;
      }

      const rzp = new window.Razorpay({
        key: rzpKey,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'AV Brothers',
        description: `Order ${order.orderNumber}`,
        order_id: razorpayOrder.id,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            await fetchCart();
            router.push(`/checkout/success?orderNumber=${encodeURIComponent(order.orderNumber)}`);
          } catch {
            setError('Payment verification failed. Please contact support with your order number.');
          }
        },
        theme: { color: '#3D2B1F' },
      });
      rzp.open();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      setError(msg || 'Could not place order. Please ensure you are signed in.');
    },
  });

  if (authError) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl text-ink-primary">Sign In to Checkout</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Sign in or create an account to save your delivery address and track your order.
        </p>
        <Link
          href="/auth/login"
          className="mt-6 inline-block bg-brand-700 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink-primary">Checkout</h1>

      {error && (
        <div className="mt-4 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          {/* Shipping Address */}
          <div className="border border-line-subtle bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-ink-primary">
                1. Shipping Address
              </h2>
              <button
                type="button"
                onClick={() => setShowAddAddress(!showAddAddress)}
                className="text-xs font-medium text-brand-600 underline"
              >
                {showAddAddress ? 'Cancel' : '+ Add New Address'}
              </button>
            </div>

            {showAddAddress && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addAddressMutation.mutate();
                }}
                className="mt-4 grid grid-cols-1 gap-3 border border-line-subtle bg-surface-primary p-4 sm:grid-cols-2"
              >
                <Input
                  label="Full Name"
                  required
                  value={newAddr.fullName}
                  onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                />
                <Input
                  label="Phone (10 digits)"
                  required
                  value={newAddr.phone}
                  onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Address Line 1"
                    required
                    value={newAddr.addressLine1}
                    onChange={(e) => setNewAddr({ ...newAddr, addressLine1: e.target.value })}
                  />
                </div>
                <Input
                  label="City"
                  required
                  value={newAddr.city}
                  onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                />
                <Input
                  label="State"
                  required
                  value={newAddr.state}
                  onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                />
                <Input
                  label="Pincode"
                  required
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                />
                <div className="flex items-end">
                  <Button type="submit" loading={addAddressMutation.isPending} className="w-full">
                    Save Address
                  </Button>
                </div>
              </form>
            )}

            {addresses && addresses.length > 0 ? (
              <div className="mt-4 space-y-3">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start gap-3 border p-4 ${
                      selectedAddressId === addr.id ? 'border-brand-700 bg-brand-50' : 'border-line-default'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1"
                    />
                    <div className="text-sm">
                      <p className="font-medium text-ink-primary">
                        {addr.fullName} · {addr.phone}
                      </p>
                      <p className="text-ink-secondary">
                        {addr.addressLine1}, {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              !showAddAddress && (
                <p className="mt-4 text-sm text-ink-secondary">
                  No saved addresses yet. Click &ldquo;+ Add New Address&rdquo; above.
                </p>
              )
            )}
          </div>

          {/* Payment Method */}
          <div className="border border-line-subtle bg-white p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-ink-primary">
              2. Payment Method
            </h2>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center gap-3 border border-line-default p-4 text-sm">
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'RAZORPAY_UPI'}
                  onChange={() => setPaymentMethod('RAZORPAY_UPI')}
                />
                <span>Online Payment (UPI, Cards, NetBanking via Razorpay)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-3 border border-line-default p-4 text-sm">
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                />
                <span>Cash on Delivery (COD)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="border border-line-subtle bg-surface-secondary p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-ink-primary">
              Order Summary
            </h2>
            <div className="mt-4 space-y-3 border-b border-line-default pb-4 text-sm">
              {cart?.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span className="text-ink-secondary">
                    {item.productTitle} × {item.quantity}
                  </span>
                  <span className="font-medium">{formatINR(item.totalPaise)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              {cart && <PriceBreakdownCard cart={cart} paymentMethod={paymentMethod} />}
            </div>

            <Button
              onClick={() => placeOrder.mutate()}
              loading={placeOrder.isPending}
              disabled={!selectedAddressId || !cart?.items.length}
              className="mt-6 w-full"
              size="lg"
            >
              {paymentMethod === 'COD' ? 'Place COD Order' : 'Pay & Complete Order'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
