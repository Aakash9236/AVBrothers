'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';

interface ReviewRow {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  product: { title: string };
  user: { name: string };
}

export default function AdminReviewsPage() {
  const qc = useQueryClient();
  const { data: reviews } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => {
      const res = await adminApi.get<{ data: ReviewRow[] }>('/admin/reviews');
      return res.data.data;
    },
  });

  const moderate = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'PUBLISHED' | 'REJECTED' }) =>
      adminApi.patch(`/admin/reviews/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-reviews'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Review Moderation</h1>
        <p className="text-sm text-slate-500">Approve or reject verified customer reviews</p>
      </div>

      <div className="space-y-3">
        {reviews?.map((rev) => (
          <div key={rev.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5">
            <div>
              <p className="text-xs text-slate-500">{rev.product.title} · by {rev.user.name} · {rev.rating}★</p>
              <h3 className="font-semibold text-slate-900">{rev.title || '(No headline)'}</h3>
              {rev.body && <p className="mt-1 text-sm text-slate-600">{rev.body}</p>}
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-100 px-2.5 py-1 text-xs font-medium">{rev.status}</span>
              <button
                onClick={() => moderate.mutate({ id: rev.id, status: 'PUBLISHED' })}
                className="rounded bg-emerald-700 px-3 py-1.5 text-xs text-white"
              >
                Publish
              </button>
              <button
                onClick={() => moderate.mutate({ id: rev.id, status: 'REJECTED' })}
                className="rounded border border-red-300 px-3 py-1.5 text-xs text-red-700"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
        {(!reviews || reviews.length === 0) && (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No customer reviews submitted yet.
          </div>
        )}
      </div>
    </div>
  );
}
