'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';

interface CustomerRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { orders: number };
}

export default function AdminCustomersPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: { items: CustomerRow[] } }>('/admin/customers');
      return res.data.data.items;
    },
  });

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.patch(`/admin/customers/${id}/status`, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-customers'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
        <p className="text-sm text-slate-500">Registered customer directory and account status</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Contact</th>
              <th className="px-6 py-3">Orders</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data?.map((c) => (
              <tr key={c.id}>
                <td className="px-6 py-3 font-medium text-slate-900">{c.name}</td>
                <td className="px-6 py-3 text-xs text-slate-600">{c.email || c.phone}</td>
                <td className="px-6 py-3">{c._count.orders}</td>
                <td className="px-6 py-3">
                  <span className={`rounded px-2 py-0.5 text-xs ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {c.isActive ? 'Active' : 'Suspended'}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <button
                    onClick={() => toggle.mutate({ id: c.id, isActive: !c.isActive })}
                    className="rounded border border-slate-300 px-3 py-1 text-xs hover:bg-slate-100"
                  >
                    {c.isActive ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
