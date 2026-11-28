'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, formatINR } from '@/lib/api';
import { useToastStore } from '@/store/toast';
import { Button } from '@/components/ui/Button';

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  createdAt: string;
  items: {
    id: string;
    productTitle: string;
    variantTitle: string;
    sku: string;
    quantity: number;
    totalPaise: number;
  }[];
  timeline: { id: string; status: string; note: string | null; createdAt: string }[];
  shipments: { id: string; courierName: string | null; awbCode: string | null; status: string }[];
}

export default function OrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const [returnReason, setReturnReason] = useState('Size / Fit Issue');

  const { data: order, isLoading } = useQuery({
    queryKey: ['order-detail', orderNumber],
    queryFn: async () => {
      const res = await api.get<{ data: OrderDetail }>(`/orders/${orderNumber}`);
      return res.data.data;
    },
  });

  const cancelOrder = useMutation({
    mutationFn: () => api.post(`/orders/${order?.id}/cancel`, { reason: 'Cancelled by customer' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order-detail', orderNumber] });
      showToast('Order cancelled', 'info');
    },
    onError: () => showToast('Order cannot be cancelled at this stage', 'error'),
  });

  const requestReturn = useMutation({
    mutationFn: () =>
      api.post('/returns', {
        orderId: order?.id,
        reason: returnReason,
        items: (order?.items ?? []).map((i) => ({ orderItemId: i.id, quantity: i.quantity })),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order-detail', orderNumber] });
      showToast('Return request submitted', 'success');
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      showToast(msg || 'Could not submit return request', 'error');
    },
  });

  if (isLoading) return <div className="mx-auto max-w-4xl px-6 py-16 text-sm">Loading order...</div>;
  if (!order) return <div className="mx-auto max-w-4xl px-6 py-16 font-display text-2xl">Order not found</div>;

  const canCancel = ['PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING'].includes(order.status);
  const canReturn = order.status === 'DELIVERED';

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line-subtle pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Order Detail</p>
          <h1 className="mt-1 font-mono text-2xl font-bold text-ink-primary">{order.orderNumber}</h1>
          <p className="mt-1 text-xs text-ink-muted">
            Placed on {new Date(order.createdAt).toLocaleString('en-IN')} · {order.paymentMethod} ({order.paymentStatus})
          </p>
        </div>
        <span className="bg-brand-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-800">
          {order.status}
        </span>
      </div>

      {/* Items */}
      <div className="mt-8 border border-line-subtle bg-white p-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-primary">Items</h2>
        <div className="mt-4 divide-y divide-line-subtle text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between py-3">
              <div>
                <p className="font-medium text-ink-primary">{item.productTitle}</p>
                <p className="text-xs text-ink-secondary">
                  {item.variantTitle} · SKU: {item.sku} · Qty: {item.quantity}
                </p>
              </div>
              <span className="font-semibold">{formatINR(item.totalPaise)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-1 border-t border-line-default pt-4 text-sm">
          <div className="flex justify-between text-ink-secondary">
            <span>Subtotal</span>
            <span>{formatINR(order.subtotalPaise)}</span>
          </div>
          {order.discountPaise > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span>-{formatINR(order.discountPaise)}</span>
            </div>
          )}
          <div className="flex justify-between text-ink-secondary">
            <span>Shipping</span>
            <span>{order.shippingPaise === 0 ? 'Complimentary' : formatINR(order.shippingPaise)}</span>
          </div>
          <div className="flex justify-between pt-2 font-semibold">
            <span>Total</span>
            <span>{formatINR(order.totalPaise)}</span>
          </div>
        </div>
      </div>

      {/* Timeline & Shipments */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="border border-line-subtle bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-primary">Order Timeline</h2>
          <ul className="mt-4 space-y-3 text-xs">
            {order.timeline.map((t) => (
              <li key={t.id} className="border-l-2 border-brand-700 pl-3">
                <p className="font-semibold text-ink-primary">{t.status}</p>
                {t.note && <p className="text-ink-secondary">{t.note}</p>}
                <p className="text-ink-muted">{new Date(t.createdAt).toLocaleString('en-IN')}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-line-subtle bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-primary">Actions</h2>
          <div className="mt-4 space-y-4">
            {canCancel && (
              <Button variant="danger" size="sm" loading={cancelOrder.isPending} onClick={() => cancelOrder.mutate()}>
                Cancel Order
              </Button>
            )}
            {canReturn && (
              <div className="space-y-3">
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full border border-line-default px-3 py-2 text-xs"
                >
                  <option value="Size / Fit Issue">Size / Fit Issue</option>
                  <option value="Quality / Defect">Quality / Defect</option>
                  <option value="Wrong Item Delivered">Wrong Item Delivered</option>
                  <option value="Changed Mind">Changed Mind</option>
                </select>
                <Button size="sm" loading={requestReturn.isPending} onClick={() => requestReturn.mutate()}>
                  Request Return
                </Button>
              </div>
            )}
            {!canCancel && !canReturn && (
              <p className="text-xs text-ink-secondary">No self-service actions available at this stage.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
