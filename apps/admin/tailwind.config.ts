import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#2E5490',
          600: '#1E3A5F',
          700: '#1a3050',
          900: '#0f1e33',
        },
        accent: {
          400: '#FCD34D',
          500: '#F59E0B',
          600: '#D97706',
        },
        seat: {
          available: '#22C55E',
          reserved: '#EF4444',
          selected: '#F59E0B',
          occupied: '#8B5CF6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
