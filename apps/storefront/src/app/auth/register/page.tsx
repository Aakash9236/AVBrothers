'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const formStartedAt = useRef<number>(Date.now());

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const strength = useMemo(() => {
    const checks = [
      { label: 'At least 8 characters', ok: password.length >= 8 },
      { label: 'Uppercase letter (A–Z)', ok: /[A-Z]/.test(password) },
      { label: 'Lowercase letter (a–z)', ok: /[a-z]/.test(password) },
      { label: 'Number (0–9)', ok: /\d/.test(password) },
    ];
    return {
      checks,
      score: checks.filter((c) => c.ok).length,
    };
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (strength.score < 4) {
      setError('Please meet all password strength requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone.trim())) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        password,
        website,
        formStartedAt: formStartedAt.current,
      });
      setStep('otp');
      setCooldown(30);
      setInfo(`We sent a 6-digit verification code to ${email.trim().toLowerCase()}.`);
    } catch (err: unknown) {
      const msg = (
        err as { response?: { data?: { error?: { message?: string | string[] } } } }
      )?.response?.data?.error?.message;
      setError(
        Array.isArray(msg)
          ? msg[0] || 'Could not create account.'
          : msg || 'Could not create account. Please verify your details.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ data: { accessToken: string } }>('/auth/verify-registration', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      localStorage.setItem('av_access_token', res.data.data.accessToken);
      router.push('/account');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
        ?.message;
      setError(msg || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError('');
    try {
      await api.post('/auth/resend-verification', { email: email.trim().toLowerCase() });
      setCooldown(30);
      setInfo('A fresh 6-digit verification code has been sent.');
    } catch {
      setError('Please wait before requesting another code.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-500">
        <ShieldCheck className="h-4 w-4" />
        Verified Account Onboarding
      </div>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink-primary">
        {step === 'form' ? 'Create Account' : 'Verify Your Email'}
      </h1>
      <p className="mt-2 text-sm text-ink-secondary">
        {step === 'form'
          ? 'Join AV Brothers for effortless checkout, GST invoices & order tracking.'
          : 'Enter the 6-digit code sent to your inbox to activate your account.'}
      </p>

      {error && (
        <div className="mt-4 border border-red-300 bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}
      {info && (
        <div className="mt-4 border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800">
          {info}
        </div>
      )}

      {step === 'form' ? (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Anti-bot honeypot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full border border-line-default bg-white px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="mt-1.5 w-full border border-line-default bg-white px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
              Mobile Number (Optional · India)
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              placeholder="10-digit mobile for SMS updates"
              className="mt-1.5 w-full border border-line-default bg-white px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full border border-line-default bg-white px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {strength.checks.map((c) => (
                <div
                  key={c.label}
                  className={`flex items-center gap-1.5 text-[11px] ${
                    c.ok ? 'text-emerald-700' : 'text-ink-muted'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
              Confirm Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full border border-line-default bg-white px-3.5 py-2.5 text-sm focus:border-brand-700 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-700 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {loading ? 'Sending Verification Code...' : 'Continue & Verify Email'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
              6-Digit Verification Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit OTP"
              className="mt-1.5 w-full border border-line-default bg-white px-3.5 py-3 text-center font-mono text-lg tracking-[0.35em] focus:border-brand-700 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full bg-brand-700 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify & Activate Account'}
          </button>

          <div className="flex items-center justify-between text-xs text-ink-secondary">
            <button
              type="button"
              onClick={() => {
                setStep('form');
                setOtp('');
                setError('');
              }}
              className="underline hover:text-ink-primary"
            >
              Edit email
            </button>
            <button
              type="button"
              disabled={cooldown > 0}
              onClick={handleResend}
              className="underline hover:text-ink-primary disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
            </button>
          </div>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-secondary">
        Already have an account?{' '}
        <Link href="/auth/login" className="font-medium text-brand-600 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
