/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#093057',
          deep: '#0a1628',
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#b3c5dd',
          300: '#7d9bbf',
          400: '#486fa0',
          500: '#2a4f7a',
          600: '#1a3a5e',
          700: '#093057',
          800: '#072845',
          900: '#051e35',
        },
        gold: {
          DEFAULT: '#e89809',
          light: '#fef3c7',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        sky: {
          dark: '#0c4a6e',
          light: '#e0f2fe',
        },
      },
      fontFamily: {
        heading: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        secondary: ['Roboto', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        cta: '40px',
      },
      boxShadow: {
        gold: '0 4px 14px rgba(232, 152, 9, 0.35)',
        'gold-lg': '0 8px 32px rgba(232, 152, 9, 0.2)',
      },
    },
  },
  plugins: [],
};
