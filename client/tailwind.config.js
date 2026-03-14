/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#111111', // Deep Black
        secondary: '#F5F5F7', // Light Gray
        accent: '#111111', // Accent is black in Noir theme
        background: '#FFFFFF', // Pure White
        surface: '#FAFAFA', // Subtle Off-White
        divider: '#EAEAEC', // Clean Divider
        'divider-subtle': '#F2F2F4',
        neutral: {
          50: '#FAFAFA',
          100: '#F5F5F7',
          200: '#EEEEF2',
          300: '#D1D1D6',
          400: '#8E8E93',
          500: '#636366',
          600: '#48484A',
          700: '#3A3A3C',
          800: '#2C2C2E',
          900: '#111111',
        }
      },
      fontFamily: {
        sans: ['"Inter"', '"Outfit"', 'system-ui', 'sans-serif'],
      },
      lineHeight: {
        relaxed: '1.7',
      },
      borderWidth: {
        '0.5': '0.5px',
      },
      borderRadius: {
        'card': '12px',
        'input': '8px',
      },
      boxShadow: {
        none: 'none',
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
      },



    },
  },
  plugins: [],
}
// Last synced: 2026-03-14T17:58:00Z - Forcing Ultra-Noir refresh
