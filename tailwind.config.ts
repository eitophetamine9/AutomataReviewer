import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        surface2: 'rgb(var(--c-surface2) / <alpha-value>)',
        border: 'rgb(var(--c-border) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        subtle: 'rgb(var(--c-subtle) / <alpha-value>)',
        invertbg: 'rgb(var(--c-invert-bg) / <alpha-value>)',
        invertink: 'rgb(var(--c-invert-ink) / <alpha-value>)',
        mint: 'rgb(var(--c-mint) / <alpha-value>)',
        amberx: 'rgb(var(--c-amber) / <alpha-value>)',
        rosex: 'rgb(var(--c-rose) / <alpha-value>)',
        cyanx: 'rgb(var(--c-cyan) / <alpha-value>)',
        purplex: 'rgb(var(--c-purple) / <alpha-value>)'
      }
    }
  },
  plugins: []
} satisfies Config;
