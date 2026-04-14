// ════════════════════════════════════════════════════════════
//  Service Timer Store — Per-entry timer map (Zustand + MMKV)
//  Supports multiple barbers serving customers simultaneously
//  Each timer keyed by queueEntryId, persisted across app kills
// ════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';

// ─── MMKV Storage Adapter ─────────────────────────────────
const mmkv = new MMKV({ id: 'service-timers' });

const mmkvStorage: StateStorage = {
  getItem: (name: string) => mmkv.getString(name) ?? null,
  setItem: (name: string, value: string) => mmkv.set(name, value),
  removeItem: (name: string) => mmkv.delete(name),
};

// ─── Types ────────────────────────────────────────────────

export interface TimerCustomer {
  id: string;
  customerName: string;
  service: string;
  duration: string;          // e.g. '20 min'
  avatarUrl: string;
  queueEntryId?: string;     // to update queue status on complete
  type?: 'BOOKING' | 'WALK_IN';
}

export interface TimerEntry {
  customer: TimerCustomer;
  barberId: string;
  startTimestamp: number;     // Date.now() when timer started
  pausedAt: number;           // Date.now() when paused (0 if running)
  totalPausedMs: number;      // accumulated pause duration in ms
  isPaused: boolean;
}

export interface ServiceTimerState {
  // ─── State ──────────────────────────────
  timers: Record<string, TimerEntry>;   // keyed by queueEntryId

  // ─── Actions ────────────────────────────
  startTimer: (entryId: string, barberId: string, customer: TimerCustomer) => void;
  pauseTimer: (entryId: string) => void;
  resumeTimer: (entryId: string) => void;
  completeTimer: (entryId: string) => { elapsed: number; customer: TimerCustomer | null };
  resetTimer: (entryId: string) => void;
  resetAll: () => void;

  // ─── Computed ───────────────────────────
  getElapsedSeconds: (entryId: string) => number;
  getDurationSeconds: (entryId: string) => number;
  getTimerForBarber: (barberId: string) => { entryId: string; timer: TimerEntry } | null;
  getActiveTimerCount: () => number;
  getAllActiveTimers: () => Array<{ entryId: string; timer: TimerEntry }>;

  // ─── Legacy compat (for FloatingTimerBanner / single-barber) ──
  /** @deprecated use per-entry methods */
  isActive: boolean;
  /** @deprecated use per-entry methods */
  isPaused: boolean;
  /** @deprecated use per-entry methods */
  customer: TimerCustomer | null;
}

// ─── Helpers ──────────────────────────────────────────────

function parseDuration(durationStr: string): number {
  const match = durationStr.match(/(\d+)/);
  return match ? parseInt(match[1], 10) * 60 : 1800;
}

function getElapsedForTimer(timer: TimerEntry): number {
  if (!timer.startTimestamp) return 0;
  const now = timer.isPaused ? timer.pausedAt : Date.now();
  const rawMs = now - timer.startTimestamp - timer.totalPausedMs;
  return Math.max(0, Math.floor(rawMs / 1000));
}

// ─── Store ────────────────────────────────────────────────

export const useServiceTimerStore = create<ServiceTimerState>()(
  persist(
    (set, get) => ({
      timers: {},

      // Legacy compat — derived from first active timer
      isActive: false,
      isPaused: false,
      customer: null,

      startTimer: (entryId: string, barberId: string, customer: TimerCustomer) => {
        set((state: ServiceTimerState) => {
          const timers = {
            ...state.timers,
            [entryId]: {
              customer,
              barberId,
              startTimestamp: Date.now(),
              pausedAt: 0,
              totalPausedMs: 0,
              isPaused: false,
            },
          };
          return {
            timers,
            isActive: true,
            isPaused: false,
            customer,
          };
        });
      },

      pauseTimer: (entryId: string) => {
        set((state: ServiceTimerState) => {
          const timer = state.timers[entryId];
          if (!timer || timer.isPaused) return state;
          const timers = {
            ...state.timers,
            [entryId]: { ...timer, isPaused: true, pausedAt: Date.now() },
          };
          // Update legacy fields if this is the first timer
          const entries = Object.keys(timers);
          const firstEntry = entries.length > 0 ? timers[entries[0]] : null;
          return {
            timers,
            isPaused: firstEntry?.isPaused ?? false,
          };
        });
      },

      resumeTimer: (entryId: string) => {
        set((state: ServiceTimerState) => {
          const timer = state.timers[entryId];
          if (!timer || !timer.isPaused || !timer.pausedAt) return state;
          const pauseDuration = Date.now() - timer.pausedAt;
          const timers = {
            ...state.timers,
            [entryId]: {
              ...timer,
              isPaused: false,
              pausedAt: 0,
              totalPausedMs: timer.totalPausedMs + pauseDuration,
            },
          };
          const entries = Object.keys(timers);
          const firstEntry = entries.length > 0 ? timers[entries[0]] : null;
          return {
            timers,
            isPaused: firstEntry?.isPaused ?? false,
          };
        });
      },

      completeTimer: (entryId: string) => {
        const state = get();
        const timer = state.timers[entryId];
        if (!timer) return { elapsed: 0, customer: null };

        const elapsed = getElapsedForTimer(timer);
        const customer = timer.customer;

        set((state2: ServiceTimerState) => {
          const { [entryId]: _, ...rest } = state2.timers;
          const remaining = Object.keys(rest);
          const firstRemaining = remaining.length > 0 ? rest[remaining[0]] : null;
          return {
            timers: rest,
            isActive: remaining.length > 0,
            isPaused: firstRemaining?.isPaused ?? false,
            customer: firstRemaining?.customer ?? null,
          };
        });

        return { elapsed, customer };
      },

      resetTimer: (entryId: string) => {
        set((state: ServiceTimerState) => {
          const { [entryId]: _, ...rest } = state.timers;
          const remaining = Object.keys(rest);
          const firstRemaining = remaining.length > 0 ? rest[remaining[0]] : null;
          return {
            timers: rest,
            isActive: remaining.length > 0,
            isPaused: firstRemaining?.isPaused ?? false,
            customer: firstRemaining?.customer ?? null,
          };
        });
      },

      resetAll: () => {
        set({ timers: {}, isActive: false, isPaused: false, customer: null });
      },

      getElapsedSeconds: (entryId: string) => {
        const timer = get().timers[entryId];
        if (!timer) return 0;
        return getElapsedForTimer(timer);
      },

      getDurationSeconds: (entryId: string) => {
        const timer = get().timers[entryId];
        if (!timer?.customer) return 1800;
        return parseDuration(timer.customer.duration);
      },

      getTimerForBarber: (barberId: string) => {
        const { timers } = get();
        for (const [entryId, timer] of Object.entries(timers) as [string, TimerEntry][]) {
          if (timer.barberId === barberId) return { entryId, timer };
        }
        return null;
      },

      getActiveTimerCount: () => Object.keys(get().timers).length,

      getAllActiveTimers: () => {
        const { timers } = get();
        return Object.entries(timers).map(([entryId, timer]) => ({ entryId, timer }));
      },
    }),
    {
      name: 'service-timers-storage',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({ timers: state.timers } as any),
      onRehydrateStorage: () => {
        return (state: any) => {
          if (!state) return;
          // Rehydrate legacy compat fields from persisted timers
          const entries = Object.keys(state.timers);
          if (entries.length > 0) {
            const first = state.timers[entries[0]];
            state.isActive = true;
            state.isPaused = first.isPaused;
            state.customer = first.customer;
          } else {
            state.isActive = false;
            state.isPaused = false;
            state.customer = null;
          }
        };
      },
    },
  ),
);
