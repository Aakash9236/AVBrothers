/**
 * AV Brothers Enterprise Design System — Canonical Tokens
 */
export const AV_TOKENS = {
  brand: {
    name: 'AV Brothers',
    monogram: 'AV',
  },
  colors: {
    obsidian: '#0F0E0C',
    espresso: '#1A1209',
    ivory: '#FAF8F4',
    alabaster: '#F3EFE8',
    sand: '#E8E0D4',
    champagneGold: '#C5A059',
    deepBronze: '#8C6B32',
    inkPrimary: '#141210',
    inkSecondary: '#5A4F44',
    inkMuted: '#8D8072',
    success: '#15803D',
    warning: '#B45309',
    danger: '#B91C1C',
    info: '#1D4ED8',
  },
  typography: {
    display: "'Playfair Display', Georgia, serif",
    sans: "'Inter', system-ui, -apple-system, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  motion: {
    easeOutExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
    durationFast: '150ms',
    durationBase: '280ms',
    durationSlow: '520ms',
  },
} as const;
