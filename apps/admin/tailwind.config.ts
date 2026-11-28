import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf8f0',
          100: '#f7f0e3',
          500: '#8b6914',
          700: '#3d2b1f',
          900: '#1a1209',
        },
      },
    },
  },
  plugins: [],
};

export default config;
