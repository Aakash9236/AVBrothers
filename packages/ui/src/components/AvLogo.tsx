import React from 'react';
import { clsx } from 'clsx';

export interface AvLogoProps {
  variant?: 'horizontal' | 'stacked' | 'mark' | 'wordmark';
  theme?: 'dark' | 'light' | 'gold';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  subtitle?: string;
  className?: string;
}

const MARK_SIZES = {
  sm: 26,
  md: 34,
  lg: 44,
  xl: 68,
};

const TEXT_SIZES = {
  sm: 'text-[13px] tracking-[0.26em]',
  md: 'text-[16px] tracking-[0.3em]',
  lg: 'text-[20px] tracking-[0.32em]',
  xl: 'text-[24px] tracking-[0.36em]',
};

/**
 * AV Brothers v3 — Pure Solid Geometric Monolith:
 * High-fashion, zero-clutter interlocking 'A' and 'V' silhouette
 * sculpted with razor-sharp solid polygons & negative-space balance.
 */
export function AvBrandMark({
  size = 34,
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
      {/* Solid 'A' Left & Apex Pillar */}
      <path
        d="M8 50L24.5 12H30.5L40 34.5H33.5L27.5 19.5L15 50H8Z"
        fill={primary}
      />
      {/* Precision Tailored Crossbar */}
      <path d="M18.5 36.5H29.5L27.8 41H16.8L18.5 36.5Z" fill={accent} />
      {/* Interlocking Solid 'V' Counter-Pillar */}
      <path
        d="M27.5 29.5H34L40.5 44.5L50.5 12H57L43.5 52H37.5L27.5 29.5Z"
        fill={accent}
      />
    </svg>
  );
}

export function AvLogo({
  variant = 'horizontal',
  theme = 'dark',
  size = 'md',
  subtitle,
  className,
}: AvLogoProps) {
  const textColor =
    theme === 'light'
      ? 'text-[#FAF8F4]'
      : theme === 'gold'
        ? 'text-[#C5A059]'
        : 'text-[#0F0E0C]';

  const subColor =
    theme === 'light' ? 'text-[#C5A059]' : 'text-[#8C6B32]';

  if (variant === 'mark') {
    return <AvBrandMark size={MARK_SIZES[size]} theme={theme} className={className} />;
  }

  return (
    <div
      className={clsx(
        'inline-flex select-none items-center',
        variant === 'stacked' ? 'flex-col gap-2.5 text-center' : 'gap-3',
        className,
      )}
    >
      {variant !== 'wordmark' && (
        <AvBrandMark size={MARK_SIZES[size]} theme={theme} />
      )}
      <div className="flex flex-col leading-none">
        <span
          className={clsx(
            'font-semibold uppercase',
            TEXT_SIZES[size],
            textColor,
          )}
          style={{ fontFamily: 'var(--font-playfair, Georgia, serif)' }}
        >
          AV BROTHERS
        </span>
        {subtitle && (
          <span
            className={clsx(
              'mt-1.5 text-[9px] font-medium uppercase tracking-[0.32em]',
              subColor,
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
