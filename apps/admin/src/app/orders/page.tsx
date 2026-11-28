'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, formatINR } from '@/lib/api';

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  totalPaise: number;
  createdAt: string;
  user?: { name: string; email: string | null };
}

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  const { data: orders } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: AdminOrderRow[] }>('/admin/orders');
      return res.data.data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminApi.patch(`/admin/orders/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-orders'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
        <p className="text-sm text-slate-500">Process orders, update fulfillment status, and manage shipments</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">Order #</th>
              <th className="px-6 py-3">Customer</th>
              <th className="px-6 py-3">Method</th>
              <th className="px-6 py-3">Total</th>
              <th className="px-6 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {orders?.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-6 py-3 font-mono text-xs font-semibold">{o.orderNumber}</td>
                <td className="px-6 py-3">{o.user?.name || 'Guest'}</td>
                <td className="px-6 py-3 text-xs">{o.paymentMethod}</td>
                <td className="px-6 py-3 font-medium">{formatINR(o.totalPaise)}</td>
                <td className="px-6 py-3">
                  <select
                    value={o.status}
                    onChange={(e) => updateStatus.mutate({ id: o.id, status: e.target.value })}
                    className="rounded border border-slate-300 px-2 py-1 text-xs"
                  >
                    {['PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
