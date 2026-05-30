/** @type {import('tailwindcss').Config} */

const palette = {
  rosewood: '#7C3B43',
  rosewoodDark: '#5E2C33',
  rosewoodDarker: '#462025',
  terracotta: '#B5705F',
  clayRose: '#DDA496',
  blush: '#E8D7CE',
  oat: '#EAD9CE',
  cream: '#F7F1E8',
  creamDeep: '#F0E7D9',
  ink: '#3D2A24',
  inkSoft: '#6B544B',
  inkFaint: '#937D72',
  line: '#DCC7B8',
  lineSoft: '#E8DECF',
  white: '#FFFFFF',
  success: '#6E8B6A',
  successBg: '#E4EADF',
  warning: '#C08A3E',
  warningBg: '#F3E8D4',
  danger: '#A8504A',
  dangerBg: '#F1DEDB',
};

export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rosewood: {
          DEFAULT: palette.rosewood,
          dark: palette.rosewoodDark,
          darker: palette.rosewoodDarker,
        },
        terracotta: palette.terracotta,
        'clay-rose': palette.clayRose,
        blush: palette.blush,
        oat: palette.oat,
        cream: {
          DEFAULT: palette.cream,
          deep: palette.creamDeep,
        },
        ink: {
          DEFAULT: palette.ink,
          soft: palette.inkSoft,
          faint: palette.inkFaint,
        },
        line: {
          DEFAULT: palette.line,
          soft: palette.lineSoft,
        },
        success: {
          DEFAULT: palette.success,
          bg: palette.successBg,
        },
        warn: {
          DEFAULT: palette.warning,
          bg: palette.warningBg,
        },
        danger: {
          DEFAULT: palette.danger,
          bg: palette.dangerBg,
        },
        primary: {
          DEFAULT: palette.rosewood,
          hover: palette.rosewoodDark,
          active: palette.rosewoodDarker,
        },
        accent: {
          DEFAULT: palette.terracotta,
          soft: palette.clayRose,
        },
        rating: {
          again: palette.danger,
          hard: palette.terracotta,
          good: palette.rosewood,
          easy: palette.success,
        },
      },
      fontFamily: {
        heading: ["'Fraunces Variable', 'Fraunces', Georgia, 'Times New Roman', serif"],
        body: ["'Inter Variable', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif"],
      },
      fontSize: {
        caption: '0.75rem',
        sm: '0.875rem',
        base: '1rem',
        h3: '1.25rem',
        h2: '1.5625rem',
        h1: '1.953rem',
        display: '2.441rem',
      },
      borderRadius: {
        sm: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
        pill: '9999px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(70, 32, 37, 0.06)',
        md: '0 4px 12px rgba(70, 32, 37, 0.08)',
        lg: '0 8px 24px rgba(70, 32, 37, 0.10)',
      },
    },
  },
  plugins: [],
}
