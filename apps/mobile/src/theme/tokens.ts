// ════════════════════════════════════════════════════════════
//  Quick Cuts — Design Tokens (Stitch-accurate)
//  Colors, spacing, radius, typography, shadows, blur
// ════════════════════════════════════════════════════════════

export const colors = {
  // ─── Primary palette ─────────────────────────────────────
  primary: '#3CBCB0',       // premium teal from Stitch
  primaryLight: '#5CD6CA',
  primaryDark: '#2D8F85',
  primaryGlow: 'rgba(60, 188, 176, 0.4)',

  // ─── Accent ──────────────────────────────────────────────
  accent: '#00D4FF',        // cyan accent (barber dashboard)
  accentLight: '#4DE5FF',
  accentGlow: 'rgba(0, 212, 255, 0.5)',
  whatsapp: '#25D366',
  gold: '#FFD700',
  purple: '#8B5CF6',
  orange: '#F97316',

  // ─── Gradients (for LinearGradient) ──────────────────────
  gradientPrimary: ['#3CBCB0', '#2D968B'] as const,
  gradientAccent: ['#00D4FF', '#0891B2'] as const,
  gradientPurple: ['#8B5CF6', '#6D28D9'] as const,
  gradientOrange: ['#F97316', '#EA580C'] as const,
  gradientGold: ['#FFD700', '#F59E0B'] as const,
  gradientDark: ['rgba(24, 40, 43, 0.7)', 'rgba(15, 32, 35, 0.9)'] as const,

  // ─── Backgrounds ─────────────────────────────────────────
  bgPrimary: '#121212',     // primary page background
  bgDark: '#121212',        // main dark background
  bgDarkAlt: '#0F2023',     // darker variant (barber)
  bgSurface: '#1E1E1E',     // card surface
  bgSurfaceDark: '#18282B', // barber surface
  bgSurfaceHighlight: '#1E3236', // highlighted surface
  bgLight: '#F5F8F8',       // light mode bg
  bgCard: 'rgba(255,255,255,0.08)',
  bgGlass: 'rgba(255,255,255,0.12)',
  bgGlassDark: 'rgba(24, 40, 43, 0.95)',
  bgGlassBorder: 'rgba(255,255,255,0.18)',
  bgGlassBorderLight: 'rgba(255,255,255,0.1)',
  bgOverlay: 'rgba(0,0,0,0.5)',

  // ─── Text ────────────────────────────────────────────────
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.7)',
  textTertiary: 'rgba(255,255,255,0.45)',
  textMuted: '#94A3B8',     // slate-400
  textDark: '#1A1A2E',
  textDarkSecondary: '#64748B',

  // ─── Status ──────────────────────────────────────────────
  success: '#22C55E',       // green-500
  successLight: '#4ADE80', 
  successBg: 'rgba(34, 197, 94, 0.1)',
  warning: '#F59E0B',       // amber-500
  warningBg: 'rgba(245, 158, 11, 0.1)',
  error: '#EF4444',         // red-500
  errorBg: 'rgba(239, 68, 68, 0.1)',
  info: '#3B82F6',          // blue-500
  infoStatusBg: 'rgba(59, 130, 246, 0.1)',

  // ─── Nav ─────────────────────────────────────────────────
  navActive: '#3CBCB0',
  navInactive: 'rgba(255,255,255,0.5)',
  navBadge: '#EF4444',

  // ─── Cards / Surfaces ────────────────────────────────────
  cardBg: 'rgba(42, 52, 71, 0.5)',
  modalCardBg: 'rgba(30, 41, 59, 0.95)',
  inputBg: '#2a3447',
  inputBorder: 'rgba(255,255,255,0.06)',
  headerBg: 'rgba(16, 31, 34, 0.8)',
  chipBg: '#2a3447',
  chipText: 'rgba(255,255,255,0.7)',
  infoBg: 'rgba(13, 18, 31, 0.50)',
  mapBg: '#0e1b1e',

  // ─── Subtle backgrounds & borders ────────────────────────
  subtleBg: 'rgba(255,255,255,0.05)',
  subtleBorder: 'rgba(255,255,255,0.08)',
  subtleFill: 'rgba(255,255,255,0.1)',
  inactiveStars: 'rgba(255,255,255,0.15)',

  // ─── Misc ────────────────────────────────────────────────
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  divider: 'rgba(255,255,255,0.1)',
  border: 'rgba(255,255,255,0.05)',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 40,
  xxxxxl: 48,
} as const;

export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  pill: 9999,
} as const;

export const typography = {
  // Headings
  h1: { fontSize: 28, fontWeight: '800' as const, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontWeight: '700' as const, lineHeight: 30, letterSpacing: -0.3 },
  h3: { fontSize: 20, fontWeight: '700' as const, lineHeight: 26 },
  h4: { fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  // Body
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  bodyBold: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  bodySm: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodySmBold: { fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  // Caption / Small
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
  captionBold: { fontSize: 12, fontWeight: '700' as const, lineHeight: 16 },
  small: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 }, // alias for caption
  // Labels
  label: { fontSize: 11, fontWeight: '600' as const, lineHeight: 14, letterSpacing: 0.5 },
  tiny: { fontSize: 10, fontWeight: '700' as const, lineHeight: 12, letterSpacing: 0.5 },
  micro: { fontSize: 9, fontWeight: '700' as const, lineHeight: 12 },
} as const;

export const shadow = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  glow: {
    shadowColor: '#3CBCB0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  glowStrong: {
    shadowColor: '#3CBCB0',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 8,
  },
  navGlow: {
    shadowColor: '#13C8EC',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 10,
  },
} as const;

export const blur = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
} as const;

export const glass = {
  /** Standard glassmorphism card */
  card: {
    backgroundColor: colors.bgGlass,
    borderWidth: 1,
    borderColor: colors.bgGlassBorder,
  },
  /** Dark glass panel (nav, modals) */
  panel: {
    backgroundColor: colors.bgGlassDark,
    borderWidth: 1,
    borderColor: colors.bgGlassBorderLight,
  },
  /** Glass pill for bottom nav */
  pill: {
    backgroundColor: 'rgba(24, 40, 43, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  /** Glass input field */
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
} as const;

export const animation = {
  fast: 150,
  normal: 300,
  slow: 500,
  verySlow: 800,
} as const;

export const iconSize = {
  xs: 16,
  sm: 20,
  md: 24,
  lg: 28,
  xl: 32,
  xxl: 40,
} as const;

export const hitSlop = {
  sm: { top: 8, right: 8, bottom: 8, left: 8 },
  md: { top: 12, right: 12, bottom: 12, left: 12 },
  lg: { top: 16, right: 16, bottom: 16, left: 16 },
} as const;

// ─── Theme object for convenience ──────────────────────────
export const theme = {
  colors,
  spacing,
  borderRadius,
  typography,
  shadow,
  blur,
  glass,
  animation,
  iconSize,
  hitSlop,
} as const;

export default theme;
