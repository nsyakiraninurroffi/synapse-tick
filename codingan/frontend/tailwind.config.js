/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: 'rgb(var(--night) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        wash: 'rgb(var(--wash) / <alpha-value>)',
        cobalt: { DEFAULT: 'rgb(var(--cobalt) / <alpha-value>)', dark: 'rgb(var(--cobalt-dark) / <alpha-value>)', soft: 'rgb(var(--cobalt-soft) / <alpha-value>)', deep: 'rgb(var(--cobalt-deep) / <alpha-value>)' },
        marigold: { DEFAULT: 'rgb(var(--marigold) / <alpha-value>)', soft: 'rgb(var(--marigold-soft) / <alpha-value>)' },
        leaf: { DEFAULT: 'rgb(var(--leaf) / <alpha-value>)', soft: 'rgb(var(--leaf-soft) / <alpha-value>)', deep: 'rgb(var(--leaf-deep) / <alpha-value>)' },
        brick: { DEFAULT: 'rgb(var(--brick) / <alpha-value>)', soft: 'rgb(var(--brick-soft) / <alpha-value>)', deep: 'rgb(var(--brick-deep) / <alpha-value>)' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
