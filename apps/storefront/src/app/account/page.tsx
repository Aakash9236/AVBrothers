'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface UserProfile {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
}

export default function AccountPage() {
  const router = useRouter();
  const { data: user, isError } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await api.get<{ data: UserProfile }>('/users/me');
      return res.data.data;
    },
    retry: false,
  });

  if (isError) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl text-ink-primary">Your Account</h1>
        <p className="mt-2 text-sm text-ink-secondary">Please sign in to view your orders, wishlist, and addresses.</p>
        <Link
          href="/auth/login"
          className="mt-6 inline-block bg-brand-700 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex items-center justify-between border-b border-line-subtle pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Client Profile</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink-primary">
            Welcome, {user?.name || 'Guest'}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">{user?.email || user?.phone}</p>
        </div>
        <button
          onClick={() => {
            localStorage.removeItem('av_access_token');
            router.push('/');
          }}
          className="border border-line-default px-4 py-2 text-xs uppercase tracking-wider text-ink-secondary hover:border-brand-700"
        >
          Sign Out
        </button>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/account/orders" className="border border-line-subtle bg-white p-6 hover:border-brand-700">
          <h2 className="font-display text-xl font-semibold text-ink-primary">Orders</h2>
          <p className="mt-2 text-sm text-ink-secondary">Track shipments, cancel, or request returns.</p>
        </Link>
        <Link href="/account/addresses" className="border border-line-subtle bg-white p-6 hover:border-brand-700">
          <h2 className="font-display text-xl font-semibold text-ink-primary">Addresses</h2>
          <p className="mt-2 text-sm text-ink-secondary">Manage your saved delivery locations.</p>
        </Link>
        <Link href="/account/wishlist" className="border border-line-subtle bg-white p-6 hover:border-brand-700">
          <h2 className="font-display text-xl font-semibold text-ink-primary">Wishlist</h2>
          <p className="mt-2 text-sm text-ink-secondary">Your saved pieces and curated favorites.</p>
        </Link>
        <Link href="/checkout" className="border border-line-subtle bg-white p-6 hover:border-brand-700">
          <h2 className="font-display text-xl font-semibold text-ink-primary">Checkout</h2>
          <p className="mt-2 text-sm text-ink-secondary">Complete your current order.</p>
        </Link>
      </div>
    </div>
  );
}
