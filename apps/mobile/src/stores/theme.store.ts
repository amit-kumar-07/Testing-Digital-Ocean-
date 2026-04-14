// ════════════════════════════════════════════════════════════
//  Theme & Language Store — Zustand + AsyncStorage persistence
// ════════════════════════════════════════════════════════════

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Supported languages ───────────────────────────────────
export type AppLanguage = 'en' | 'hi' | 'bn' | 'ta' | 'te' | 'mr' | 'gu' | 'kn' | 'ml' | 'pa';

export const LANGUAGES: { code: AppLanguage; label: string; native: string }[] = [
  { code: 'en', label: 'English',    native: 'English' },
  { code: 'hi', label: 'Hindi',      native: 'हिन्दी' },
  { code: 'bn', label: 'Bengali',    native: 'বাংলা' },
  { code: 'ta', label: 'Tamil',      native: 'தமிழ்' },
  { code: 'te', label: 'Telugu',     native: 'తెలుగు' },
  { code: 'mr', label: 'Marathi',    native: 'मराठी' },
  { code: 'gu', label: 'Gujarati',   native: 'ગુજરાતી' },
  { code: 'kn', label: 'Kannada',    native: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam',  native: 'മലയാളം' },
  { code: 'pa', label: 'Punjabi',    native: 'ਪੰਜਾਬੀ' },
];

// ─── Storage Keys ──────────────────────────────────────────
const STORAGE_KEY_DARK = '@theme_isDark';
const STORAGE_KEY_LANG = '@theme_language';

// ─── Store Interface ───────────────────────────────────────
export interface ThemeState {
  isDark: boolean;
  language: AppLanguage;
  hydrated: boolean;

  setDark: (value: boolean) => void;
  toggleDark: () => void;
  setLanguage: (lang: AppLanguage) => void;
  hydrate: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  isDark: true,
  language: 'en',
  hydrated: false,

  setDark: (value) => {
    set({ isDark: value });
    AsyncStorage.setItem(STORAGE_KEY_DARK, JSON.stringify(value));
  },

  toggleDark: () => {
    const next = !get().isDark;
    set({ isDark: next });
    AsyncStorage.setItem(STORAGE_KEY_DARK, JSON.stringify(next));
  },

  setLanguage: (lang) => {
    set({ language: lang });
    AsyncStorage.setItem(STORAGE_KEY_LANG, lang);
  },

  hydrate: async () => {
    try {
      const [darkStr, lang] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY_DARK),
        AsyncStorage.getItem(STORAGE_KEY_LANG),
      ]);
      set({
        isDark: darkStr !== null ? JSON.parse(darkStr) : true,
        language: (lang as AppLanguage) || 'en',
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },
}));
