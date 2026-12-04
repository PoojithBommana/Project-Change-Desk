/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#2a3038',
        navy: '#2c3a4a',
        mist: '#f6f3ee',
        line: '#e6e0d6',
        gold: '#8d6b3f',
      },
      fontFamily: {
        sans: ['Figtree', 'sans-serif'],
        display: ['Fraunces', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(44, 36, 24, 0.04), 0 12px 32px rgba(44, 36, 24, 0.05)',
      },
    },
  },
  plugins: [],
};
