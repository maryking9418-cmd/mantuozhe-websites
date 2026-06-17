/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        bg: { 0: '#05050f', 1: '#0a0a1a', 2: '#12122a' },
        neon: { blue: '#00d4ff', purple: '#7c3aed', cyan: '#06b6d4', pink: '#ec4899', green: '#10b981' }
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans SC', 'system-ui', 'sans-serif']
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'shift': 'shift 6s ease-in-out infinite'
      },
      keyframes: {
        shift: {
          '0%, 100%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' }
        }
      }
    }
  },
  plugins: []
};
