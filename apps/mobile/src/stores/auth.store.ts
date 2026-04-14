// ════════════════════════════════════════════════════════════
//  Auth Store — Zustand + MMKV persistence
// ════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { UserRole } from '@quick-cuts/shared';

// ─── MMKV Storage Adapter ─────────────────────────────────
const mmkv = new MMKV({ id: 'auth-store' });

const mmkvStorage: StateStorage = {
  getItem: (name: string) => mmkv.getString(name) ?? null,
  setItem: (name: string, value: string) => mmkv.set(name, value),
  removeItem: (name: string) => mmkv.delete(name),
};

export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  role: UserRole | null;
  phone: string | null;
  firstName: string | null;
  lastName: string | null;
  isAuthenticated: boolean;
  isOnboarded: boolean;

  // Barber identity — populated after salon fetch
  barberProfileId: string | null;
  salonId: string | null;

  setTokens: (access: string, refresh: string) => void;
  setUser: (userId: string, role: UserRole, phone: string) => void;
  setProfileName: (firstName: string, lastName?: string) => void;
  setOnboarded: (value: boolean) => void;
  setBarberIdentity: (barberProfileId: string | null, salonId: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      userId: null,
      role: null,
      phone: null,
      firstName: null,
      lastName: null,
      isAuthenticated: false,
      isOnboarded: false,
      barberProfileId: null,
      salonId: null,

      setTokens: (access, refresh) =>
        set({ accessToken: access, refreshToken: refresh, isAuthenticated: true }),

      setUser: (userId, role, phone) =>
        set({ userId, role, phone }),

      setProfileName: (firstName, lastName) =>
        set({ firstName, lastName: lastName ?? null }),

      setOnboarded: (value) =>
        set({ isOnboarded: value }),

      setBarberIdentity: (barberProfileId, salonId) =>
        set({ barberProfileId, salonId }),

      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          userId: null,
          role: null,
          phone: null,
          firstName: null,
          lastName: null,
          isAuthenticated: false,
          isOnboarded: false,
          barberProfileId: null,
          salonId: null,
        }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);