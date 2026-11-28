import React from 'react';
import { clsx } from 'clsx';

/**
 * Archived v2 Corner-Bracket Ligature Logo for AV Brothers.
 */
export function AvBrandMarkV2({
  size = 36,
  theme = 'dark',
  className,
}: {
  size?: number;
  theme?: 'dark' | 'light' | 'gold';
  className?: string;
}) {
  const primary =
    theme === 'light' ? '#FAF8F4' : theme === 'gold' ? '#C5A059' : '#0F0E0C';
  const accent = theme === 'gold' ? '#FAF8F4' : '#C5A059';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 20V10H22M42 10H52V20M52 44V54H42M22 54H12V44"
        stroke={accent}
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path d="M16 47L28.5 16L36 34.5" stroke={primary} strokeWidth="3.2" />
      <path d="M28 29.5L35.5 47L48 16" stroke={accent} strokeWidth="3.2" />
      <path d="M32 28L35.5 32L32 36L28.5 32L32 28Z" fill={primary} stroke={accent} strokeWidth="1.2" />
    </svg>
  );
}

export function AvLogoV2({
  theme = 'dark',
  className,
}: {
  theme?: 'dark' | 'light' | 'gold';
  className?: string;
}) {
  return (
    <div className={clsx('inline-flex items-center gap-3', className)}>
      <AvBrandMarkV2 size={32} theme={theme} />
      <span className="font-serif text-base font-semibold uppercase tracking-[0.22em]">
        AV BROTHERS
      </span>
    </div>
  );
}
