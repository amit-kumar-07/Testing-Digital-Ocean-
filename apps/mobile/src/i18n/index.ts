// ════════════════════════════════════════════════════════════
//  i18n — Translation hook
// ════════════════════════════════════════════════════════════

import { useCallback, useMemo } from 'react';
import { useThemeStore, type AppLanguage } from '../stores/theme.store';
import en, { type TranslationKey } from './en';
import hi from './hi';

// Translation map lookup
const translations: Record<string, Record<string, string>> = { en, hi };

/**
 * Returns a `t()` function scoped to the current language.
 * Unsupported languages fall back to English.
 */
export function useTranslation() {
  const language = useThemeStore((s) => s.language);

  const dict = useMemo(
    () => translations[language] ?? en,
    [language],
  );

  const t = useCallback(
    (key: TranslationKey, fallback?: string): string =>
      (dict as any)[key] ?? (en as any)[key] ?? fallback ?? key,
    [dict],
  );

  return { t, language };
}

export type { TranslationKey };
