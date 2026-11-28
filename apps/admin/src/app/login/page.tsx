'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import { AvLogo } from '@av/ui';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@avbrand.com');
  const [password, setPassword] = useState('');
  const [partialToken, setPartialToken] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.post<{
        data: { requires2fa: boolean; partialToken?: string; accessToken?: string };
      }>('/auth/admin/login', { email, password });

      if (res.data.data.requires2fa && res.data.data.partialToken) {
        setPartialToken(res.data.data.partialToken);
      } else if (res.data.data.accessToken) {
        localStorage.setItem('av_admin_token', res.data.data.accessToken);
        router.push('/');
      }
    } catch {
      setError('Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.post<{ data: { accessToken: string } }>('/auth/admin/verify-totp', {
        partialToken,
        totpCode,
      });
      localStorage.setItem('av_admin_token', res.data.data.accessToken);
      router.push('/');
    } catch {
      setError('Invalid 2FA code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <AvLogo size="md" theme="dark" subtitle="Control Center" />
        <p className="mt-3 text-sm text-slate-500">Sign in to AV Brothers Business Control Center</p>

        {error && <div className="mt-4 rounded bg-red-50 p-3 text-xs text-red-700">{error}</div>}

        {!partialToken ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-brand-700 py-2.5 text-sm font-medium text-white hover:bg-brand-900 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyTotp} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-700">2FA Authenticator Code</label>
              <input
                type="text"
                required
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6-digit code"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-center text-lg tracking-widest focus:border-brand-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-brand-700 py-2.5 text-sm font-medium text-white hover:bg-brand-900"
            >
              Verify &amp; Enter
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
