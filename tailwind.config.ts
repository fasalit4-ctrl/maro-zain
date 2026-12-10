import type { Config } from 'tailwindcss';

/**
 * Colors resolve to the semantic CSS variables declared in app/globals.css
 * (primitive → semantic → component). Components only ever use the semantic names.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}', './data/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' },
      screens: { '2xl': '1280px' },
    },
    extend: {
      screens: {
        /** Matches the canvas camera: landscape-ish viewports get side-by-side story beats. */
        wide: { raw: '(min-aspect-ratio: 9/10)' },
      },
      colors: {
        void: token('void'),
        surface: {
          DEFAULT: token('surface'),
          raised: token('surface-raised'),
          sunken: token('surface-sunken'),
        },
        line: token('line'),
        ink: token('ink'),
        primary: {
          DEFAULT: token('primary'),
          strong: token('primary-strong'),
          soft: token('primary-soft'),
          on: token('on-primary'),
        },
        hibiscus: {
          DEFAULT: token('hibiscus'),
          soft: token('hibiscus-soft'),
        },
        whatsapp: {
          DEFAULT: token('whatsapp'),
          on: token('on-whatsapp'),
        },
        success: token('success'),
        danger: token('danger'),
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'var(--font-cairo)', 'system-ui', 'sans-serif'],
        arabic: ['var(--font-cairo)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        latin: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        pill: '999px',
      },
      boxShadow: {
        glow: '0 0 0 1px rgb(var(--primary) / 0.25), 0 12px 40px -12px rgb(var(--primary) / 0.55)',
        card: '0 1px 0 0 rgb(255 255 255 / 0.04) inset, 0 24px 48px -24px rgb(0 0 0 / 0.8)',
        float: '0 20px 60px -15px rgb(0 0 0 / 0.9), 0 0 0 1px rgb(255 255 255 / 0.08)',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'in-quick': 'cubic-bezier(0.4, 0, 1, 1)',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-120%) skewX(-20deg)' },
          '60%, 100%': { transform: 'translateX(220%) skewX(-20deg)' },
        },
        drift: {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '33%': { transform: 'translate3d(6%,-4%,0) scale(1.08)' },
          '66%': { transform: 'translate3d(-5%,5%,0) scale(0.95)' },
        },
        'drift-slow': {
          '0%, 100%': { transform: 'translate3d(0,0,0) rotate(0deg)' },
          '50%': { transform: 'translate3d(-6%,3%,0) rotate(8deg)' },
        },
        'scroll-cue': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(200%)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.18)' },
          '100%': { transform: 'scale(1)' },
        },
        'pulse-dot': {
          '0%': { transform: 'scale(1)', opacity: '0.7' },
          '100%': { transform: 'scale(2.6)', opacity: '0' },
        },
        /** One-shot ring that bursts out of a button after a successful tap (add to order). */
        'ring-burst': {
          '0%': { transform: 'scale(1)', opacity: '0.65' },
          '100%': { transform: 'scale(1.75)', opacity: '0' },
        },
        /** Number roll for quantities / counters. */
        tick: {
          '0%': { transform: 'translateY(45%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        /** "+1" that floats off the add button. */
        'float-up': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '100%': { transform: 'translateY(-34px)', opacity: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 3.2s ease-in-out infinite',
        drift: 'drift 22s ease-in-out infinite',
        'drift-slow': 'drift-slow 30s ease-in-out infinite',
        'scroll-cue': 'scroll-cue 1.8s cubic-bezier(0.65, 0, 0.35, 1) infinite',
        pop: 'pop 320ms cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-dot': 'pulse-dot 1.6s cubic-bezier(0, 0, 0.2, 1) infinite',
        'ring-burst': 'ring-burst 620ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
        tick: 'tick 260ms cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-up': 'fade-up 420ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'float-up': 'float-up 650ms ease-out forwards',
      },
    },
  },
  plugins: [],
};

export default config;
