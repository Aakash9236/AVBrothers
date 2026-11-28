'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <h1 className="font-display text-3xl font-semibold text-ink-primary">Reset Password</h1>
      <p className="mt-2 text-sm text-ink-secondary">
        Enter your email address and we will send a 6-digit verification code.
      </p>

      {sent ? (
        <div className="mt-6 border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-900">
          If an account exists for <strong>{email}</strong>, a reset OTP has been sent.
          <div className="mt-4">
            <Link
              href={`/auth/reset-password?email=${encodeURIComponent(email)}`}
              className="font-semibold underline"
            >
              Enter OTP &amp; New Password →
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" loading={loading} className="w-full">
            Send Reset Code
          </Button>
        </form>
      )}
    </div>
  );
}
