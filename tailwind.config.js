/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/index.html', './client/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#FAFAF7',
        'bg-alt': '#F1F4EF',
        card: '#FFFFFF',
        ink: '#20242A',
        muted: '#737B80',
        accent: '#6C63FF',
        coral: '#FF795B',
        mint: '#A8DCC8',
        lavender: '#EAE8FF',
        peach: '#FFF0E9',
        line: '#E8E9E5',
      },
      fontFamily: {
        sora: ['Sora', 'system-ui', 'sans-serif'],
        manrope: ['Manrope', 'system-ui', 'sans-serif'],
        outfit: ['Outfit', 'system-ui', 'sans-serif'],
        grotesk: ['"Space Grotesk"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(32,36,42,0.04), 0 12px 32px -18px rgba(32,36,42,0.25)',
        lift: '0 18px 48px -22px rgba(32,36,42,0.35)',
        glow: '0 22px 60px -28px rgba(108,99,255,0.55)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(-6px)' },
          '50%': { transform: 'translateY(6px)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        marquee: 'marquee 32s linear infinite',
        float: 'float 7s ease-in-out infinite',
        fadeUp: 'fadeUp 0.5s ease-out both',
        shimmer: 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
