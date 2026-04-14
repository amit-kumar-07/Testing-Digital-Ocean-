// ════════════════════════════════════════════════════════════
//  useAdaptivePalette — Adapts a dark-mode color palette
//  for light mode by mapping background, text, and glass colors.
//  Used by screens that define their own local palette (const C).
// ════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useThemeStore } from '../stores/theme.store';

// ─── Dark background hex → light equivalent ────────────────
const BG_HEX_MAP: Record<string, string> = {
  '#0a0e1a': '#F5F7FA',
  '#0f172a': '#F5F7FA',
  '#101f22': '#F0F5F5',
  '#0f1419': '#F5F7FA',
  '#121212': '#F5F7FA',
  '#0F2023': '#EDF2F3',
  '#0e1b1e': '#E8ECEF',
  '#0f1e21': '#EDF2F3',
  '#0e2025': '#EDF2F3',
};

// ─── Dark surface / card hex → light equivalent ────────────
const SURFACE_HEX_MAP: Record<string, string> = {
  '#131b2c': '#FFFFFF',
  '#18282b': '#FFFFFF',
  '#1c2527': '#FFFFFF',
  '#1a2332': '#FFFFFF',
  '#1E1E1E': '#FFFFFF',
  '#1e1e1e': '#FFFFFF',
  '#1E3236': '#F0F4F5',
  '#1e3236': '#F0F4F5',
  '#2a3447': '#F0F2F5',
  '#1E2A3A': '#FFFFFF',
};

// ─── Text color mapping ────────────────────────────────────
const TEXT_MAP: Record<string, string> = {
  '#fff': '#1F2937',
  '#FFF': '#1F2937',
  '#ffffff': '#1F2937',
  '#FFFFFF': '#1F2937',
  '#d1d5db': '#374151',
  '#D1D5DB': '#374151',
  '#9ca3af': '#6B7280',
  '#9CA3AF': '#6B7280',
  '#6b7280': '#9CA3AF',
  '#6B7280': '#9CA3AF',
  '#4b5563': '#9CA3AF',
  '#4B5563': '#9CA3AF',
  '#374151': '#D1D5DB',
};

// ─── Key-name rules (which keys should get which mapping) ──
const BG_KEY_RE = /^bg$|^mapBg$/i;
const SURFACE_KEY_RE = /^(surface|card|cardBg|modalSheetBg|imgPlaceholder)$/i;
const TEXT_KEY_RE = /^(white|gray\d+|slateFg|text|label)$/i;
const GLASS_KEY_RE = /glass|border|white\d+|slateIcon|overlay/i;

/**
 * Detect any dark rgba(R,G,B,α) where R,G,B < 100 (dark-mode tints)
 */
function isDarkRgba(v: string): boolean {
  const m = v.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/);
  if (!m) return false;
  const [r, g, b] = [parseInt(m[1]), parseInt(m[2]), parseInt(m[3])];
  return r < 100 && g < 100 && b < 100;
}

/**
 * Convert dark rgba to light-friendly equivalent
 */
function adaptDarkRgba(v: string): string | null {
  const m = v.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/);
  if (!m) return null;
  const alpha = parseFloat(m[4]);
  // High-alpha dark overlays → white frosted glass for light mode
  if (alpha > 0.3) {
    const lightAlpha = Math.min(alpha * 1.3, 0.9).toFixed(2);
    return `rgba(255, 255, 255, ${lightAlpha})`;
  }
  // Low-alpha dark tints → subtle black on white
  const lightAlpha = Math.min(alpha * 0.12, 0.1).toFixed(2);
  return `rgba(0, 0, 0, ${lightAlpha})`;
}

/**
 * Adapt a single color value for light mode.
 */
function lightValue(key: string, value: string): string {
  // 1. Background keys — map hex backgrounds
  if (BG_KEY_RE.test(key)) {
    return BG_HEX_MAP[value] || SURFACE_HEX_MAP[value] || '#F5F7FA';
  }

  // 2. Surface / card keys
  if (SURFACE_KEY_RE.test(key)) {
    return SURFACE_HEX_MAP[value] || BG_HEX_MAP[value] || '#FFFFFF';
  }

  // 3. Text keys
  if (TEXT_KEY_RE.test(key)) {
    return TEXT_MAP[value] || value;
  }

  // 4. Glass / border keys
  if (GLASS_KEY_RE.test(key)) {
    // White alpha → dark alpha
    if (isWhiteAlpha(value)) {
      return adaptWhiteAlpha(value) || value;
    }
    // Dark rgba → light subtle
    if (isDarkRgba(value)) {
      return adaptDarkRgba(value) || value;
    }
    return SURFACE_HEX_MAP[value] || value;
  }

  // 5. Value-based fallback: known dark background hexes
  if (BG_HEX_MAP[value]) return BG_HEX_MAP[value];
  if (SURFACE_HEX_MAP[value]) return SURFACE_HEX_MAP[value];
  if (TEXT_MAP[value]) return TEXT_MAP[value];

  // 6. rgba(255,255,255,...) anywhere → adapt automatically
  if (isWhiteAlpha(value)) {
    return adaptWhiteAlpha(value) || value;
  }

  // 7. Dark rgba values → adapt
  if (isDarkRgba(value)) {
    return adaptDarkRgba(value) || value;
  }

  // 8. Everything else (primary, accent, status colors) stays unchanged
  return value;
}

/** Detect rgba(255,255,255, alpha) */
function isWhiteAlpha(v: string): boolean {
  return /^rgba\(\s*255\s*,\s*255\s*,\s*255\s*,/.test(v);
}

/** Convert rgba(255,255,255, alpha) → rgba(0,0,0, scaled_alpha) */
function adaptWhiteAlpha(v: string): string | null {
  const m = v.match(/^rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([\d.]+)\s*\)$/);
  if (!m) return null;
  const alpha = parseFloat(m[1]);
  const lightAlpha = Math.min(alpha * 1.2, 0.15).toFixed(2);
  return `rgba(0, 0, 0, ${lightAlpha})`;
}

/**
 * Hook: takes a dark-mode palette object and returns a themed version.
 * In dark mode, returns the original. In light mode, adapts colors.
 */
export function useAdaptivePalette<T extends Record<string, string>>(
  darkPalette: T,
): T {
  const isDark = useThemeStore((s) => s.isDark);

  return useMemo(() => {
    if (isDark) return darkPalette;

    const result = { ...darkPalette } as Record<string, string>;
    for (const key of Object.keys(result)) {
      result[key] = lightValue(key, result[key]);
    }
    return result as T;
  }, [isDark, darkPalette]);
}
