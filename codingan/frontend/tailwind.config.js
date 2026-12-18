/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        /* Apple & Material 3 Synchronized Roles */
        sys: {
          bg: 'rgb(var(--sys-bg) / <alpha-value>)',
          'bg-alt': 'rgb(var(--sys-bg-alt) / <alpha-value>)',
          surface: 'rgb(var(--sys-surface) / <alpha-value>)',
          'surface-elevated': 'rgb(var(--sys-surface-elevated) / <alpha-value>)',
          'surface-overlay': 'rgb(var(--sys-surface-overlay) / <alpha-value>)',
          border: 'rgb(var(--sys-border) / <alpha-value>)',
          text: 'rgb(var(--sys-text) / <alpha-value>)',
          'text-sec': 'rgb(var(--sys-text-secondary) / <alpha-value>)',
          'text-ter': 'rgb(var(--sys-text-tertiary) / <alpha-value>)',
        },
        brand: {
          50:  '#FFFBEB',
          100: '#FFF3C4',
          200: '#FFE88A',
          300: '#FFDB5C',
          400: '#FFD13F',
          500: '#FFC933',
          600: '#F2B21A',
          700: '#CC8F0B',
          800: '#8F6410',
          900: '#5C410F',
          950: '#2E1F06',
        },
        accent: {
          indigo:  '#FFC933',
          violet:  '#FFB020',
          purple:  '#FF9F1C',
          pink:    '#FF8A3D',
          rose:    '#FF6B5A',
          orange:  '#F97316',
          cyan:    '#5BC0FF',
          emerald: '#34D399',
          amber:   '#FBBF24',
        },

        /* Palet lama (indigo/violet/purple/pink) dipetakan ke palet malam: emas dan oranye hangat. */
        indigo: { 50:'#FFFBEB',100:'#FFF3C4',200:'#FFE88A',300:'#FFDB5C',400:'#FFD13F',500:'#FFC933',600:'#F2B21A',700:'#CC8F0B',800:'#8F6410',900:'#5C410F',950:'#2E1F06' },
        violet: { 50:'#FFFBEB',100:'#FFF3C4',200:'#FFE88A',300:'#FFDB5C',400:'#FFD13F',500:'#FFC933',600:'#F2B21A',700:'#CC8F0B',800:'#8F6410',900:'#5C410F',950:'#2E1F06' },
        purple: { 50:'#FFFBEB',100:'#FFF3C4',200:'#FFE88A',300:'#FFDB5C',400:'#FFD13F',500:'#FFC933',600:'#F2B21A',700:'#CC8F0B',800:'#8F6410',900:'#5C410F',950:'#2E1F06' },
        fuchsia: { 50:'#FFF4ED',100:'#FFE5D3',200:'#FFCBA6',300:'#FFAB70',400:'#FF8A3D',500:'#F5701A',600:'#D95A0B',700:'#B04509',800:'#8A380F',900:'#6E3010',950:'#3B1606' },
        pink: { 50:'#FFF4ED',100:'#FFE5D3',200:'#FFCBA6',300:'#FFAB70',400:'#FF8A3D',500:'#F5701A',600:'#D95A0B',700:'#B04509',800:'#8A380F',900:'#6E3010',950:'#3B1606' },
        /* Backward Compatibility */
        primary: {
          DEFAULT: 'rgb(255 201 51 / <alpha-value>)',
          50:  '#FFFBEB',
          100:  '#FFF3C4',
          200:  '#FFE88A',
          300:  '#FFDB5C',
          400:  '#FFD13F',
          500:  '#FFC933',
          600:  '#F2B21A',
          700:  '#CC8F0B',
          800:  '#8F6410',
          900:  '#5C410F',
          950:  '#2E1F06',
        },
        secondary:    'rgb(255 176 32 / <alpha-value>)',
        surface:      'rgb(var(--md-sys-color-surface, 18 18 23) / <alpha-value>)',
        'surface-c':  'rgb(var(--md-sys-color-surface-container, 26 26 32) / <alpha-value>)',
        'surface-h':  'rgb(var(--md-sys-color-surface-container-h, 33 33 40) / <alpha-value>)',
        background:   'rgb(var(--md-sys-color-background, 10 10 13) / <alpha-value>)',
        'on-surface':  'rgb(var(--md-sys-color-on-surface, 250 250 250) / <alpha-value>)',
        'on-variant':  'rgb(var(--md-sys-color-on-surface-variant, 161 161 170) / <alpha-value>)',
      },

      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          'system-ui',
          'sans-serif',
        ],
        display: [
          'Plus Jakarta Sans',
          'Inter',
          '-apple-system',
          '"SF Pro Display"',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'SF Mono', 'Menlo', 'monospace'],
      },

      fontSize: {
        'display-xl': ['5rem', { lineHeight: '1.05', letterSpacing: '-0.04em', fontWeight: '900' }],
        'display-lg': ['4rem', { lineHeight: '1.08', letterSpacing: '-0.035em', fontWeight: '800' }],
        'display-md': ['3rem', { lineHeight: '1.1', letterSpacing: '-0.03em', fontWeight: '800' }],
        'display-sm': ['2.25rem', { lineHeight: '1.15', letterSpacing: '-0.025em', fontWeight: '700' }],
        'heading-lg': ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '700' }],
        'heading-md': ['1.375rem', { lineHeight: '1.25', letterSpacing: '-0.015em', fontWeight: '700' }],
        'heading-sm': ['1.125rem', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
        'body-lg':    ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        'body-md':    ['0.9375rem', { lineHeight: '1.6', fontWeight: '400' }],
        'body-sm':    ['0.8125rem', { lineHeight: '1.5', fontWeight: '400' }],
        'caption':    ['0.6875rem', { lineHeight: '1.4', letterSpacing: '0.02em', fontWeight: '600' }],
      },

      boxShadow: {
        'glass-xs':     '0 1px 2px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.1)',
        'glass-sm':     '0 2px 8px -1px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.12)',
        'glass-md':     '0 8px 24px -4px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.15)',
        'glass-lg':     '0 20px 48px -8px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.2)',
        'glass-xl':     '0 32px 64px -12px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.25)',
        'frosted-glow': '0 0 40px -8px rgba(255,201,51,0.35)',
        'brand-glow':   '0 8px 32px -4px rgba(255,201,51,0.5)',
        'brand-glow-lg':'0 16px 48px -8px rgba(255,201,51,0.4)',
      },

      borderRadius: {
        '2xl': '18px',
        '3xl': '24px',
        '4xl': '32px',
        'pill': '9999px',
      },

      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
        '34': '8.5rem',
      },

      transitionTimingFunction: {
        'apple-spring': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'apple-smooth': 'cubic-bezier(0.25, 1, 0.5, 1)',
        'apple-bounce': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },

      transitionDuration: {
        '280': '280ms',
        '350': '350ms',
        '400': '400ms',
      },

      keyframes: {
        'orbit': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '25%': { transform: 'translate(30px, -40px) scale(1.05)' },
          '50%': { transform: 'translate(-20px, 20px) scale(0.95)' },
          '75%': { transform: 'translate(40px, 30px) scale(1.02)' },
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% center' },
          '50%': { backgroundPosition: '100% center' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255,201,51,0.15)' },
          '50%': { boxShadow: '0 0 50px rgba(255,201,51,0.3)' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },

      animation: {
        'orbit': 'orbit 20s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 4s ease-in-out infinite',
        'float': 'float 5s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        'slide-up': 'slide-up 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 400ms ease both',
      },

      backdropBlur: {
        'xs': '4px',
        '3xl': '64px',
      },
    },
  },
  plugins: [],
};
