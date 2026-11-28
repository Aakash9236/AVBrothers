import React from 'react';
import { clsx } from 'clsx';

/**
 * Archived v1 Octagon Crest Logo for AV Brothers (preserved per user request).
 */
export function AvBrandMarkLegacy({
  size = 32,
  theme = 'dark',
  className,
}: {
  size?: number;
  theme?: 'dark' | 'light' | 'gold';
  className?: string;
}) {
  const stroke =
    theme === 'light' ? '#FAF8F4' : theme === 'gold' ? '#C5A059' : '#141210';
  const accent = theme === 'gold' ? '#FAF8F4' : '#C5A059';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14 4H34L44 14V34L34 44H14L4 34V14L14 4Z"
        stroke={stroke}
        strokeWidth="1.75"
      />
      <path
        d="M13 33L21.5 14L27.5 27.5"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M16.5 26.5H24.5" stroke={accent} strokeWidth="1.8" />
      <path
        d="M21 18L27.5 33L35.5 14"
        stroke={accent}
        strokeWidth="2.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function AvLogoLegacy({
  theme = 'dark',
  className,
}: {
  theme?: 'dark' | 'light' | 'gold';
  className?: string;
}) {
  return (
    <div className={clsx('inline-flex items-center gap-3', className)}>
      <AvBrandMarkLegacy size={32} theme={theme} />
      <span className="font-serif text-base font-semibold uppercase tracking-[0.22em]">
        AV BROTHERS
      </span>
    </div>
  );
}
