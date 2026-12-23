/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/ui/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // GD Dairy Baseline Palette
        gd: {
          blue: '#0079BF',
          pale: '#E1F3FF',
          ink: '#101C29',
          muted: '#53667A',
          line: '#DCE6EE',
          canvas: '#F5F8FB',
          white: '#FFFFFF',
          green: '#176B49',
          red: '#A52939',
        },
        brand: {
          50: '#F5F8FB',
          100: '#E1F3FF',
          200: '#BAE3FF',
          300: '#7CC8FA',
          400: '#38ACF2',
          500: '#0079BF',
          600: '#0068A6',
          700: '#005487',
          800: '#00436B',
          900: '#101C29',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Mukta', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      borderRadius: {
        'card': '18px',
        'pill': '28px',
        'chip': '24px',
        'field': '12px',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        float: 'float 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
