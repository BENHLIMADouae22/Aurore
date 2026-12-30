/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: { 50: '#FDFAF7', 100: '#FAF4EE', 200: '#F3E9E0', 300: '#E8D9CC' },
        blush: { 50: '#FDF5F6', 100: '#FBEAEC', 200: '#F4D3D7', 300: '#E9B3B9', 400: '#DA8F98', 500: '#C87680', 600: '#A85B66' },
        lavender: { 50: '#F7F4FD', 100: '#F0ECFA', 200: '#DED5F1', 300: '#C4B5E4', 400: '#A793D2', 500: '#8B75BC', 600: '#6F5AA0' },
        peach: { 50: '#FEF8F2', 100: '#FDEDE0', 200: '#F9D6BC', 300: '#F2B98F', 400: '#E89A66', 500: '#D77E45' },
        plum: { 300: '#9A6E92', 400: '#7A4C72', 500: '#5F3A59', 600: '#4A2C46', 700: '#382035', 800: '#281725', 900: '#1B0F19' },
        sage: { 200: '#DCE8DF', 300: '#B9D2C0', 400: '#8FB79B', 500: '#6B9A79' },
      },
      fontFamily: {
        display: ['"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', 'Georgia', 'ui-serif', 'serif'],
        sans: ['"Avenir Next"', 'Avenir', '"Segoe UI"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"SF Mono"', 'ui-monospace', 'Menlo', 'monospace'],
      },
      borderRadius: { xl2: '1.375rem', xl3: '1.75rem' },
      boxShadow: {
        soft: '0 1px 2px rgba(56,32,53,0.04), 0 8px 24px -12px rgba(56,32,53,0.16)',
        lift: '0 2px 4px rgba(56,32,53,0.05), 0 18px 40px -20px rgba(56,32,53,0.28)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.55)',
      },
      backgroundImage: {
        'aurore': 'linear-gradient(135deg, #FBEAEC 0%, #F0ECFA 48%, #FDEDE0 100%)',
        'aurore-dark': 'linear-gradient(135deg, #2C1A2A 0%, #241C33 52%, #33202A 100%)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'none' } },
        'pop': { '0%': { transform: 'scale(0.85)', opacity: '0' }, '60%': { transform: 'scale(1.04)' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        'breathe': { '0%,100%': { transform: 'scale(1)', opacity: '0.75' }, '50%': { transform: 'scale(1.06)', opacity: '1' } },
        'rise': { '0%': { transform: 'translateY(0) scale(0.6)', opacity: '0' }, '25%': { opacity: '1' }, '100%': { transform: 'translateY(-120px) scale(1)', opacity: '0' } },
        'shimmer': { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: {
        'fade-up': 'fade-up .45s cubic-bezier(.22,.9,.28,1) both',
        'pop': 'pop .35s cubic-bezier(.22,1.2,.36,1) both',
        'breathe': 'breathe 4.5s ease-in-out infinite',
        'rise': 'rise 2.4s ease-out forwards',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
};
