import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf8f0',
          100: '#f7f0e3',
          200: '#edd9bb',
          300: '#d4a853',
          400: '#c08c35',
          500: '#8b6914',
          600: '#6b500f',
          700: '#3d2b1f',
          800: '#2a1d14',
          900: '#1a1209',
        },
        surface: {
          primary: '#fdfaf6',
          secondary: '#f4ede3',
          tertiary: '#ede4d8',
          inverse: '#1a1209',
        },
        ink: {
          primary: '#1a1209',
          secondary: '#5c4a3a',
          muted: '#9c8878',
          inverse: '#fdfaf6',
        },
        line: {
          subtle: '#ede4d8',
          default: '#d4c4b4',
          strong: '#9c8878',
        },
      },
      fontFamily: {
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
