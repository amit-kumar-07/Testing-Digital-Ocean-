// ════════════════════════════════════════════════════════════
//  useTheme — Returns themed colors based on dark/light mode
// ════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useThemeStore } from '../stores/theme.store';
import { colors as darkColors } from '../theme/tokens';

// ─── Light color overrides ─────────────────────────────────
const lightOverrides = {
  bgPrimary: '#F5F7FA',
  bgDark: '#F5F7FA',
  bgDarkAlt: '#EDF0F3',
  bgSurface: '#FFFFFF',
  bgSurfaceDark: '#F0F4F4',
  bgSurfaceHighlight: '#E8F0F0',
  bgLight: '#F5F8F8',
  bgCard: 'rgba(0,0,0,0.03)',
  bgGlass: 'rgba(0,0,0,0.04)',
  bgGlassDark: 'rgba(255,255,255,0.95)',
  bgGlassBorder: 'rgba(0,0,0,0.08)',
  bgGlassBorderLight: 'rgba(0,0,0,0.05)',
  bgOverlay: 'rgba(0,0,0,0.3)',

  textPrimary: '#111827',
  textSecondary: 'rgba(17,24,39,0.7)',
  textTertiary: 'rgba(17,24,39,0.4)',
  textMuted: '#64748B',

  navInactive: 'rgba(17,24,39,0.4)',

  divider: 'rgba(0,0,0,0.08)',
  border: 'rgba(0,0,0,0.05)',

  gradientDark: ['rgba(245,247,250,0.8)', 'rgba(237,240,243,0.95)'] as readonly [string, string],

  // ─── Cards / Surfaces (light) ──────────────────────────
  cardBg: 'rgba(0, 0, 0, 0.04)',
  modalCardBg: '#FFFFFF',
  inputBg: '#F0F2F5',
  inputBorder: 'rgba(0,0,0,0.1)',
  headerBg: '#F5F7FA',
  chipBg: '#E8EDF2',
  chipText: '#374151',
  infoBg: 'rgba(0, 0, 0, 0.04)',
  mapBg: '#E8ECEF',

  // ─── Subtle backgrounds & borders (light) ──────────────
  subtleBg: 'rgba(0,0,0,0.04)',
  subtleBorder: 'rgba(0,0,0,0.08)',
  subtleFill: 'rgba(0,0,0,0.06)',
  inactiveStars: 'rgba(0,0,0,0.15)',
} as const;

// ─── Merged light palette ──────────────────────────────────
const lightColors: typeof darkColors = {
  ...darkColors,
  ...lightOverrides,
} as any;

export type ThemeColors = typeof darkColors;

export function useTheme() {
  const isDark = useThemeStore((s) => s.isDark);

  const colors = useMemo<ThemeColors>(
    () => (isDark ? darkColors : lightColors),
    [isDark],
  );

  return { colors, isDark };
}
