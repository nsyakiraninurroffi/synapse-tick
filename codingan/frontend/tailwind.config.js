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
        fg: 'rgb(var(--sys-text) / <alpha-value>)',
        'accent-ink': 'rgb(var(--accent-ink) / <alpha-value>)',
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
          50:  '#FDF7E3',
          100: '#FBEDC0',
          200: '#F8DD85',
          300: '#F4CB45',
          400: '#EFB90F',
          500: '#EAAA00',
          600: '#CF9500',
          700: '#9C7000',
          800: '#755400',
          900: '#4F3900',
          950: '#2A1E00',
        },
        accent: {
          indigo:  '#EAAA00',
          violet:  '#CF9500',
          purple:  '#CF9500',
          pink:    '#EAAA00',
          rose:    '#EAAA00',
          orange:  '#F4CB45',
          cyan:    '#5BC0FF',
          emerald: '#34D399',
          amber:   '#FBBF24',
        },

        /* Palet lama (indigo/violet/purple/pink) dipetakan ke satu aksen marigold. */
        indigo: { 50:'#FDF7E3',100:'#FBEDC0',200:'#F8DD85',300:'#F4CB45',400:'#EFB90F',500:'#EAAA00',600:'#CF9500',700:'#9C7000',800:'#755400',900:'#4F3900',950:'#2A1E00' },
        violet: { 50:'#FDF7E3',100:'#FBEDC0',200:'#F8DD85',300:'#F4CB45',400:'#EFB90F',500:'#EAAA00',600:'#CF9500',700:'#9C7000',800:'#755400',900:'#4F3900',950:'#2A1E00' },
        purple: { 50:'#FDF7E3',100:'#FBEDC0',200:'#F8DD85',300:'#F4CB45',400:'#EFB90F',500:'#EAAA00',600:'#CF9500',700:'#9C7000',800:'#755400',900:'#4F3900',950:'#2A1E00' },
        fuchsia: { 50:'#FDF7E3',100:'#FBEDC0',200:'#F8DD85',300:'#F4CB45',400:'#EFB90F',500:'#EAAA00',600:'#CF9500',700:'#9C7000',800:'#755400',900:'#4F3900',950:'#2A1E00' },
        pink: { 50:'#FDF7E3',100:'#FBEDC0',200:'#F8DD85',300:'#F4CB45',400:'#EFB90F',500:'#EAAA00',600:'#CF9500',700:'#9C7000',800:'#755400',900:'#4F3900',950:'#2A1E00' },
        /* Warna dekoratif lama (biru, langit, cyan, teal) dinetralkan: hanya marigold yang beraksen. */
        blue: { 50:'#FAFAF9',100:'#F5F5F4',200:'#E7E5E4',300:'#D6D3D1',400:'#A8A29E',500:'#78716C',600:'#57534E',700:'#44403C',800:'#292524',900:'#1C1917',950:'#0C0A09' },
        sky: { 50:'#FAFAF9',100:'#F5F5F4',200:'#E7E5E4',300:'#D6D3D1',400:'#A8A29E',500:'#78716C',600:'#57534E',700:'#44403C',800:'#292524',900:'#1C1917',950:'#0C0A09' },
        cyan: { 50:'#FAFAF9',100:'#F5F5F4',200:'#E7E5E4',300:'#D6D3D1',400:'#A8A29E',500:'#78716C',600:'#57534E',700:'#44403C',800:'#292524',900:'#1C1917',950:'#0C0A09' },
        teal: { 50:'#FAFAF9',100:'#F5F5F4',200:'#E7E5E4',300:'#D6D3D1',400:'#A8A29E',500:'#78716C',600:'#57534E',700:'#44403C',800:'#292524',900:'#1C1917',950:'#0C0A09' },
        /* Backward Compatibility */
        primary: {
          DEFAULT: 'rgb(234 170 0 / <alpha-value>)',
          50:  '#FDF7E3',
          100:  '#FBEDC0',
          200:  '#F8DD85',
          300:  '#F4CB45',
          400:  '#EFB90F',
          500:  '#EAAA00',
          600:  '#CF9500',
          700:  '#9C7000',
          800:  '#755400',
          900:  '#4F3900',
          950:  '#2A1E00',
        },
        secondary:    'rgb(207 149 0 / <alpha-value>)',
        surface:      'rgb(var(--md-sys-color-surface, 18 18 23) / <alpha-value>)',
        'surface-c':  'rgb(var(--md-sys-color-surface-container, 26 26 32) / <alpha-value>)',
        'surface-h':  'rgb(var(--md-sys-color-surface-container-h, 33 33 40) / <alpha-value>)',
        background:   'rgb(var(--md-sys-color-background, 10 10 13) / <alpha-value>)',
        'on-surface':  'rgb(var(--md-sys-color-on-surface, 250 250 250) / <alpha-value>)',
        'on-variant':  'rgb(var(--md-sys-color-on-surface-variant, 161 161 170) / <alpha-value>)',
      },

      fontFamily: {
        sans: ['"Hanken Grotesk"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Barlow Condensed"', '"Arial Narrow"', 'sans-serif'],
        mono: ['ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
      },

      fontSize: {
        'display-xl': ['5rem', { lineHeight: '1.05', letterSpacing: '0', fontWeight: '700' }],
        'display-lg': ['4rem', { lineHeight: '1.08', letterSpacing: '0', fontWeight: '700' }],
        'display-md': ['3rem', { lineHeight: '1.1', letterSpacing: '0', fontWeight: '700' }],
        'display-sm': ['2.25rem', { lineHeight: '1.15', letterSpacing: '0', fontWeight: '700' }],
        'heading-lg': ['1.75rem', { lineHeight: '1.2', letterSpacing: '0', fontWeight: '700' }],
        'heading-md': ['1.375rem', { lineHeight: '1.25', letterSpacing: '0', fontWeight: '700' }],
        'heading-sm': ['1.125rem', { lineHeight: '1.3', letterSpacing: '0', fontWeight: '600' }],
        'body-lg':    ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        'body-md':    ['0.9375rem', { lineHeight: '1.6', fontWeight: '400' }],
        'body-sm':    ['0.8125rem', { lineHeight: '1.5', fontWeight: '400' }],
        'caption':    ['0.75rem', { lineHeight: '1.4', letterSpacing: '0', fontWeight: '500' }],
      },

      boxShadow: {
        sm: '0 1px 2px rgba(0,0,0,0.45)',
        DEFAULT: '0 1px 3px rgba(0,0,0,0.5)',
        md: '0 2px 8px rgba(0,0,0,0.45)',
        lg: '0 6px 20px rgba(0,0,0,0.5)',
        xl: '0 10px 30px rgba(0,0,0,0.55)',
        '2xl': '0 14px 40px rgba(0,0,0,0.6)',
        'glass-xs': 'none', 'glass-sm': 'none', 'glass-md': '0 2px 8px rgba(0,0,0,0.45)',
        'glass-lg': '0 6px 20px rgba(0,0,0,0.5)', 'glass-xl': '0 10px 30px rgba(0,0,0,0.55)',
        'frosted-glow': 'none', 'brand-glow': 'none', 'brand-glow-lg': 'none',
      },

      borderRadius: {
        sm: '3px', DEFAULT: '4px', md: '5px', lg: '6px', xl: '8px',
        '2xl': '12px', '3xl': '14px', '4xl': '16px', pill: '9999px',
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
        'slide-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      },

      animation: {
        'slide-up': 'slide-up 240ms ease-out both',
        'fade-in': 'fade-in 200ms ease both',
      },
    },
  },
  plugins: [],
};
