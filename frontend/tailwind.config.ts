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
        primary: {
          50: '#FDF2F1',
          100: '#FBE0E0',
          600: '#C8232C',
          700: '#A81B24',
          800: '#7F141B',
        },
        secondary: {
          DEFAULT: '#FAF0EE',
          200: '#F6DDD8',
        },
        accent: {
          DEFAULT: '#22C55E',
          700: '#15803D',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F1F5F9',
        },
        ink: {
          900: '#0F172A',
          600: '#475569',
          400: '#94A3B8',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
        heading: ['var(--font-jakarta)', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.06), 0 4px 12px rgba(200,35,44,.06)',
        floating: '0 8px 24px rgba(15,23,42,.12)',
      },
    },
  },
  plugins: [],
};

export default config;
