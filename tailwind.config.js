/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        berry: {
          10: '#FFF0F7',
          20: '#FFD0E7',
          60: '#E24F97',
          70: '#C03479',
          80: '#9E1E5D',
          primary: '#B81E5B',
          dark: '#33061C',
        },
        emerald: {
          10: '#F0FFF8',
          20: '#D0FFE8',
          80: '#1E9E61',
          100: '#035A30',
        },
        obsidian: {
          base: '#0A0B12',
          muted: '#161922',
          border: '#242938',
        },
        blueAction: {
          DEFAULT: '#1890FF',
          bg: '#EFF6FF',
        },
        brandAmber: {
          DEFAULT: '#D97706',
          bg: '#FEF3C7',
        },
        brandRed: {
          DEFAULT: '#DC2626',
          bg: '#FEE2E2',
        },
        surface: '#FFFFFF',
        'bg-main': '#F8FAFC',
        'border-card': '#E2E8F0',
      },
      fontFamily: {
        sans: ['Estedad', 'Vazirmatn', 'system-ui', 'sans-serif'],
      },
      animation: {
        'spin-slow': 'spin 20s linear infinite',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.08)',
        'luxury': '0 10px 30px -5px rgba(226, 79, 151, 0.15)',
        'card': '0 2px 10px 0 rgba(0, 0, 0, 0.04)',
        'card-hover': '0 12px 24px -4px rgba(0, 0, 0, 0.08)',
      },
    },
  },
  plugins: [],
};
