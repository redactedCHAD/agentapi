// packages/dashboard/tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./pages/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#010102', panel: '#0f1011', elevated: '#191a1b',
        brand: '#5e6ad2', 'brand-accent': '#7170ff', 'brand-hover': '#828fff',
        text: '#f7f8f8', 'text-sec': '#d0d6e0', 'text-muted': '#8a8f98', 'text-dim': '#62666d',
        border: 'rgba(255,255,255,0.08)', 'border-subtle': 'rgba(255,255,255,0.05)',
        green: '#10b981',
      },
      fontFamily: { sans: ['Inter', '-apple-system', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'monospace'] },
    },
  },
  plugins: [],
};
