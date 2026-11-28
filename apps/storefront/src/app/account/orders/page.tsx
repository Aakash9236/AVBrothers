'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '@/lib/api';

interface OrderItem {
  id: string;
  productTitle: string;
  variantTitle: string;
  quantity: number;
  totalPaise: number;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  totalPaise: number;
  createdAt: string;
  items: OrderItem[];
}

export default function OrdersPage() {
  const { data: orders, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: async () => {
      const res = await api.get<{ data: Order[] }>('/orders');
      return res.data.data;
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink-primary">Order History</h1>
      {isLoading ? (
        <p className="mt-6 text-sm text-ink-secondary">Loading orders...</p>
      ) : orders && orders.length > 0 ? (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.orderNumber}`}
              className="block border border-line-subtle bg-white p-6 transition-colors hover:border-brand-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-4">
                <div>
                  <span className="font-mono text-sm font-semibold text-ink-primary">{order.orderNumber}</span>
                  <span className="ml-3 text-xs text-ink-muted">
                    {new Date(order.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="bg-brand-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-800">
                    {order.status}
                  </span>
                  <span className="font-semibold text-ink-primary">{formatINR(order.totalPaise)}</span>
                </div>
              </div>
              <div className="mt-4 space-y-1 text-sm text-ink-secondary">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {item.productTitle} ({item.variantTitle}) × {item.quantity}
                    </span>
                    <span>{formatINR(item.totalPaise)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs font-medium text-brand-600">View Details &amp; Tracking →</p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-sm text-ink-secondary">You have not placed any orders yet.</p>
      )}
    </div>
  );
}
