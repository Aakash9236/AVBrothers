'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';

interface InventoryRow {
  id: string;
  variantId: string;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  quantitySold: number;
  lowStockThreshold: number;
  variant: {
    sku: string;
    title: string;
    product: { title: string };
  };
}

export default function AdminInventoryPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: { items: InventoryRow[] } }>('/admin/inventory');
      return res.data.data.items;
    },
  });

  const adjust = useMutation({
    mutationFn: ({ variantId, quantity }: { variantId: string; quantity: number }) =>
      adminApi.patch(`/admin/inventory/${variantId}`, {
        quantity,
        type: 'IN',
        reason: 'Quick restock from Admin Panel',
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-inventory'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
        <p className="text-sm text-slate-500">Variant-level stock, reservations, and quick restock</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">SKU</th>
              <th className="px-6 py-3">Product / Variant</th>
              <th className="px-6 py-3">On Hand</th>
              <th className="px-6 py-3">Reserved</th>
              <th className="px-6 py-3">Available</th>
              <th className="px-6 py-3">Sold</th>
              <th className="px-6 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data?.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-6 py-3 font-mono text-xs">{row.variant.sku}</td>
                <td className="px-6 py-3">
                  <div className="font-medium text-slate-900">{row.variant.product.title}</div>
                  <div className="text-xs text-slate-500">{row.variant.title}</div>
                </td>
                <td className="px-6 py-3">{row.quantityOnHand}</td>
                <td className="px-6 py-3">{row.quantityReserved}</td>
                <td className="px-6 py-3 font-semibold">
                  <span className={row.quantityAvailable <= row.lowStockThreshold ? 'text-red-600' : 'text-emerald-700'}>
                    {row.quantityAvailable}
                  </span>
                </td>
                <td className="px-6 py-3">{row.quantitySold}</td>
                <td className="px-6 py-3">
                  <button
                    onClick={() => adjust.mutate({ variantId: row.variantId, quantity: 10 })}
                    className="rounded border border-slate-300 px-3 py-1 text-xs font-medium hover:bg-slate-100"
                  >
                    +10 Stock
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
