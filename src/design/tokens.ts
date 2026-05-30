/**
 * Design tokens — "Rosewood Latte" (owner-approved, M6).
 *
 * Single source of truth for color, type, spacing, radius, shadow.
 * Both the app and tailwind.config read from here. Do NOT hard-code
 * hex values, font sizes, or spacing in components — reference these
 * (or the Tailwind classes generated from them) so the look stays
 * consistent and retunable from one place.
 *
 * Palette intent: muted maroon-brown anchor, terracotta rose accent,
 * oat-milk / cream paper. Low saturation for long study sessions.
 */

// ── Raw palette ─────────────────────────────────────────────
// Named by hue, not by role. Components should prefer `semantic` below.
export const palette = {
  rosewood: '#7C3B43', // primary anchor (maroon-brown)
  rosewoodDark: '#5E2C33', // pressed / hover-dark
  rosewoodDarker: '#462025', // strongest text-on-light accent
  terracotta: '#B5705F', // secondary accent
  clayRose: '#DDA496', // soft accent / highlights
  blush: '#E8D7CE', // subtle fills, selected states
  oat: '#EAD9CE', // card/raised surface tint
  cream: '#F7F1E8', // app background (paper)
  creamDeep: '#F0E7D9', // alt background band

  // neutrals / ink (warm-tinted, not pure gray)
  ink: '#3D2A24', // primary text
  inkSoft: '#6B544B', // secondary text
  inkFaint: '#937D72', // tertiary text / placeholders
  line: '#DCC7B8', // borders / dividers
  lineSoft: '#E8DECF', // faint dividers
  white: '#FFFFFF',

  // status (kept muted to fit the palette)
  success: '#6E8B6A', // synced / correct
  successBg: '#E4EADF',
  warning: '#C08A3E', // sum-check warning / not-synced
  warningBg: '#F3E8D4',
  danger: '#A8504A', // destructive / incorrect
  dangerBg: '#F1DEDB',
} as const;

// ── Semantic roles ──────────────────────────────────────────
// This is what components SHOULD reference. If you retune the palette,
// only these mappings and the raw palette change — not every component.
export const color = {
  bg: palette.cream, // app background
  bgAlt: palette.creamDeep, // alternating sections
  surface: palette.white, // cards, modals, inputs
  surfaceRaised: palette.oat, // raised panels, deck tiles

  textPrimary: palette.ink,
  textSecondary: palette.inkSoft,
  textTertiary: palette.inkFaint,
  textOnAccent: palette.white, // text on rosewood/terracotta fills

  primary: palette.rosewood, // primary buttons, active nav, focus
  primaryHover: palette.rosewoodDark,
  primaryActive: palette.rosewoodDarker,
  accent: palette.terracotta, // type labels, secondary emphasis
  accentSoft: palette.clayRose,
  selected: palette.blush, // selected option, current step

  border: palette.line,
  borderSoft: palette.lineSoft,

  // FSRS rating buttons — distinct but on-palette.
  // (Again is the danger-tinted one; Easy the success-tinted one.)
  ratingAgain: palette.danger,
  ratingHard: palette.terracotta,
  ratingGood: palette.rosewood,
  ratingEasy: palette.success,

  // study feedback
  correct: palette.success,
  correctBg: palette.successBg,
  incorrect: palette.danger,
  incorrectBg: palette.dangerBg,

  // sync / warning states
  synced: palette.success,
  notSynced: palette.warning,
  notSyncedBg: palette.warningBg,
  warn: palette.warning,
  warnBg: palette.warningBg,
} as const;

// ── Typography ──────────────────────────────────────────────
// Headings: Fraunces (soft serif, the "cute but intentional" character).
// Body/UI: Inter. Both load via @fontsource or a <link> — see M6 prompt.
export const font = {
  heading: "'Fraunces', Georgia, 'Times New Roman', serif",
  body: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
} as const;

// Type scale — 1.25 (major third) ratio, rem units, 16px base.
export const fontSize = {
  caption: '0.75rem', // 12px
  small: '0.875rem', // 14px
  body: '1rem', // 16px
  h3: '1.25rem', // 20px
  h2: '1.5625rem', // 25px
  h1: '1.953rem', // ~31px
  display: '2.441rem', // ~39px (study card prompt, optional)
} as const;

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
} as const;

export const lineHeight = {
  tight: 1.2, // headings
  snug: 1.4, // sub-heads
  normal: 1.6, // body
} as const;

// ── Spacing ─────────────────────────────────────────────────
// 4px base scale. Reference by step, not raw px.
export const space = {
  0: '0',
  1: '0.25rem', // 4
  2: '0.5rem', // 8
  3: '0.75rem', // 12
  4: '1rem', // 16
  6: '1.5rem', // 24
  8: '2rem', // 32
  12: '3rem', // 48
  16: '4rem', // 64
} as const;

// ── Radius ──────────────────────────────────────────────────
export const radius = {
  sm: '0.5rem', // 8 — inputs, small buttons
  md: '0.75rem', // 12 — cards (default)
  lg: '1rem', // 16 — modals, large panels
  pill: '9999px',
} as const;

// ── Shadow ──────────────────────────────────────────────────
// Soft, warm-tinted. Avoid harsh gray drop shadows.
export const shadow = {
  sm: '0 1px 2px rgba(70, 32, 37, 0.06)',
  md: '0 4px 12px rgba(70, 32, 37, 0.08)',
  lg: '0 8px 24px rgba(70, 32, 37, 0.10)',
} as const;

// Convenience bundle.
export const tokens = {
  palette,
  color,
  font,
  fontSize,
  fontWeight,
  lineHeight,
  space,
  radius,
  shadow,
} as const;

export type Tokens = typeof tokens;
