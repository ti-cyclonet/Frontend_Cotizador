import type { Config } from 'tailwindcss'

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--fuente)', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Marca Kotiza (tomados del logo)
        tinta: { DEFAULT: '#132D46', 900: '#0B1D2F', 700: '#1E3F5F', 500: '#3A5A7A' },
        cian: { DEFAULT: '#08B4D6', 50: '#E6F8FC', 100: '#C7EFF7', 600: '#0794B0', 700: '#06758C' },
        chispa: { DEFAULT: '#FE5F38', 50: '#FFF0EB', 600: '#E44A24' },
        fondo: '#F4F7FB',
        linea: '#E3EAF2',
        suave: '#5B6B80',
      },
      borderRadius: {
        xl2: '1.25rem',
        xl3: '1.75rem',
      },
      boxShadow: {
        tarjeta: '0 1px 2px rgba(19,45,70,.04), 0 8px 24px -12px rgba(19,45,70,.14)',
        elevada: '0 2px 4px rgba(19,45,70,.04), 0 24px 48px -20px rgba(19,45,70,.28)',
        cian: '0 10px 30px -10px rgba(8,180,214,.55)',
      },
      keyframes: {
        flotar: { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(0,-18px,0) scale(1.04)' } },
        brillo: { '0%': { transform: 'translateX(-120%)' }, '100%': { transform: 'translateX(220%)' } },
      },
      animation: {
        flotar: 'flotar 14s ease-in-out infinite',
        brillo: 'brillo 2.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
