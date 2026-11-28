'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, formatINR } from '@/lib/api';

interface ReturnRow {
  id: string;
  status: string;
  reason: string;
  createdAt: string;
  order: { orderNumber: string; totalPaise: number };
}

export default function AdminReturnsPage() {
  const qc = useQueryClient();
  const { data: returns } = useQuery({
    queryKey: ['admin-returns'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: ReturnRow[] }>('/admin/returns');
      return res.data.data;
    },
  });

  const updateReturn = useMutation({
    mutationFn: ({ id, status, restoreInventory }: { id: string; status: string; restoreInventory?: boolean }) =>
      adminApi.patch(`/admin/returns/${id}/status`, { status, restoreInventory }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-returns'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Returns &amp; Exchanges</h1>
        <p className="text-sm text-slate-500">Approve returns, restore inventory, and track resolutions</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">Order #</th>
              <th className="px-6 py-3">Reason</th>
              <th className="px-6 py-3">Order Value</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {returns?.map((r) => (
              <tr key={r.id}>
                <td className="px-6 py-3 font-mono text-xs font-semibold">{r.order.orderNumber}</td>
                <td className="px-6 py-3">{r.reason}</td>
                <td className="px-6 py-3">{formatINR(r.order.totalPaise)}</td>
                <td className="px-6 py-3">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium">{r.status}</span>
                </td>
                <td className="flex gap-2 px-6 py-3">
                  <button
                    onClick={() => updateReturn.mutate({ id: r.id, status: 'APPROVED' })}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-100"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => updateReturn.mutate({ id: r.id, status: 'RECEIVED', restoreInventory: true })}
                    className="rounded bg-emerald-700 px-2.5 py-1 text-xs text-white"
                  >
                    Receive &amp; Restock
                  </button>
                  <button
                    onClick={() => updateReturn.mutate({ id: r.id, status: 'REJECTED' })}
                    className="rounded border border-red-300 px-2.5 py-1 text-xs text-red-700"
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
            {(!returns || returns.length === 0) && (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">No return requests yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
