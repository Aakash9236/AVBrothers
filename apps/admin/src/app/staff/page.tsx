'use client';

import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';

export default function AdminStaffPage() {
  const { data: staff } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: async () => {
      const res = await adminApi.get<{
        data: { id: string; name: string; email: string; isActive: boolean; roles: { role: { name: string } }[] }[];
      }>('/admin/staff');
      return res.data.data;
    },
  });

  const { data: logs } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => {
      const res = await adminApi.get<{
        data: { items: { id: string; action: string; resource: string; createdAt: string; adminUser?: { name: string } }[] };
      }>('/admin/audit-logs');
      return res.data.data.items;
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Staff &amp; Audit Logs</h1>
        <p className="text-sm text-slate-500">RBAC staff accounts and administrative audit trail</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Admin Staff</h2>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {staff?.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.email}</p>
                </div>
                <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-medium">
                  {s.roles.map((r) => r.role.name).join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Recent Audit Logs</h2>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {logs?.map((l) => (
              <li key={l.id} className="flex items-center justify-between py-2.5 text-xs">
                <span>
                  <strong>{l.adminUser?.name || 'System'}</strong> · {l.action} on <code>{l.resource}</code>
                </span>
                <span className="text-slate-400">{new Date(l.createdAt).toLocaleString('en-IN')}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
