/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Fraunces', 'serif'],
        sans: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        raised: 'var(--raised)',
        border: 'var(--border)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        faint: 'var(--faint)',
        accent: {
          DEFAULT: 'var(--accent)',
          strong: 'var(--accent-strong)',
          soft: 'var(--accent-soft)',
        },
        correct: {
          DEFAULT: 'var(--correct)',
          soft: 'var(--correct-soft)',
        },
        incorrect: {
          DEFAULT: 'var(--incorrect)',
          soft: 'var(--incorrect-soft)',
        },
        stimulus: 'var(--stimulus-bg)',
      },
      boxShadow: {
        soft: '0 1px 3px var(--shadow)',
        raised: '0 4px 16px var(--shadow)',
      },
    },
  },
  plugins: [],
}
