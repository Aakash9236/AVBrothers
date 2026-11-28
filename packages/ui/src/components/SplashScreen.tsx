'use client';

import React, { useEffect, useState } from 'react';
import { AvBrandMark } from './AvLogo';

export interface SplashScreenProps {
  /** Session storage key so splash plays once per browser session */
  storageKey?: string;
  /** Minimum display duration in ms */
  durationMs?: number;
  subtitle?: string;
  forceShow?: boolean;
}

/**
 * World-class animated splash screen for AV Brothers.
 * Plays once per session with smooth geometric crest reveal & exit fade.
 */
export function SplashScreen({
  storageKey = 'av_brothers_splash_seen',
  durationMs = 1350,
  subtitle = 'ARCHITECTURAL APPAREL · EST. INDIA',
  forceShow = false,
}: SplashScreenProps) {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced && !forceShow) return;

    const alreadySeen = sessionStorage.getItem(storageKey);
    if (alreadySeen && !forceShow) return;

    setVisible(true);
    sessionStorage.setItem(storageKey, '1');

    const exitTimer = setTimeout(() => setExiting(true), durationMs - 320);
    const hideTimer = setTimeout(() => setVisible(false), durationMs);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [durationMs, forceShow, storageKey]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading AV Brothers"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0F0E0C] text-[#FAF8F4] transition-opacity duration-300 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle architectural radial glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(197,160,89,0.22) 0%, rgba(15,14,12,0) 60%)',
        }}
      />

      <div className="relative flex flex-col items-center">
        <div className="animate-[pulse_1.8s_ease-in-out_infinite]">
          <AvBrandMark size={72} theme="gold" />
        </div>

        <h1
          className="mt-6 text-2xl font-semibold uppercase tracking-[0.34em] text-[#FAF8F4] sm:text-3xl"
          style={{ fontFamily: 'var(--font-playfair, Georgia, serif)' }}
        >
          AV BROTHERS
        </h1>

        <p className="mt-2.5 text-[10px] font-medium uppercase tracking-[0.3em] text-[#C5A059]">
          {subtitle}
        </p>

        {/* Precision progress bar */}
        <div className="mt-8 h-[1.5px] w-44 overflow-hidden bg-white/15">
          <div
            className="h-full bg-[#C5A059] transition-all duration-1000 ease-out"
            style={{ width: exiting ? '100%' : '88%' }}
          />
        </div>
      </div>
    </div>
  );
}
