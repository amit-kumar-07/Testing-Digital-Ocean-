// ════════════════════════════════════════════════════════════
//  Queue Store — Unified queue: Appointments + Walk-ins
//  Smart ordering by scheduledAt for bookings & position for walk-ins
//  Per-barber filtering for multi-barber salons
// ════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { QueueEntryStatus, QueueEntryType } from '@quick-cuts/shared';
import {
  fetchQueueEntries,
  apiCallNext as apiCallNextHttp,
  apiStartService as apiStartServiceHttp,
  apiCompleteService as apiCompleteServiceHttp,
  apiMarkNoShow as apiMarkNoShowHttp,
  apiSkipCustomer as apiSkipCustomerHttp,
  apiAddWalkIn as apiAddWalkInHttp,
  apiReassignEntry as apiReassignEntryHttp,
  fetchQueueStats as fetchQueueStatsHttp,
  QueueEntryResponse,
  QueueDailyStats,
} from '../services/queue.api';
import { resolveImageUrl } from '../utils/resolveImageUrl';

// Extended queue entry for frontend use (superset of shared QueueEntry)
export interface QueueEntryLocal {
  id: string;
  position: number;
  customerName: string;
  serviceName: string;
  status: QueueEntryStatus;
  type: QueueEntryType;           // BOOKING or WALK_IN
  estimatedWaitMinutes: number;
  barberId: string | null;
  barberName: string | null;
  barberAvatar: string | null;
  customerAvatar: string;
  customerPhone?: string;
  bookingId?: string | null;       // linked booking (for appointments)
  scheduledAt?: string | null;     // ISO date for appointment time
  customerId?: string | null;
  serviceDurationMinutes: number;  // actual service duration from the service record
  totalDurationMinutes?: number;   // total duration for multi-service entries
  servicePrice?: number;           // price from the service record
  bookingServices?: Array<{ name: string; durationMinutes: number; price: number }>;
}

export interface BarberQueueSummary {
  barberId: string;
  barberName: string;
  barberAvatar: string | null;
  count: number;
  isOnLeave?: boolean;
}

export interface QueueState {
  entries: QueueEntryLocal[];
  totalWaiting: number;
  estimatedWaitMinutes: number;
  isLoading: boolean;

  // ─── Daily stats ────────────────────────
  dailyStats: QueueDailyStats;

  // ─── Barber filter ──────────────────────
  selectedBarberId: string;  // 'all' or a specific barber ID

  // ─── Setters ────────────────────────────
  setQueue: (entries: QueueEntryLocal[], totalWaiting: number, estimatedWait: number) => void;
  setLoading: (v: boolean) => void;
  setSelectedBarber: (barberId: string) => void;
  reset: () => void;

  // ─── Local queue actions (optimistic) ───
  updateEntryStatus: (entryId: string, status: QueueEntryStatus) => void;
  removeEntry: (entryId: string) => void;
  addEntry: (entry: QueueEntryLocal) => void;
  reassignEntry: (entryId: string, toBarberId: string, toBarberName: string, toBarberAvatar: string | null) => void;

  // ─── API-backed async actions ───────────
  fetchQueue: (salonId: string, barberId?: string) => Promise<void>;
  fetchStats: (salonId: string) => Promise<void>;
  apiCallNext: (salonId: string, queueEntryId: string) => Promise<void>;
  apiStartService: (salonId: string, queueEntryId: string) => Promise<void>;
  apiCompleteService: (salonId: string, queueEntryId: string) => Promise<void>;
  apiMarkNoShow: (salonId: string, queueEntryId: string) => Promise<void>;
  apiSkipCustomer: (salonId: string, queueEntryId: string, reason?: string) => Promise<void>;
  apiAddWalkIn: (salonId: string, body: { barberId?: string; customerName: string; customerPhone?: string; serviceId: string }) => Promise<void>;
  apiReassign: (salonId: string, queueEntryId: string, toBarberId: string) => Promise<void>;

  // ─── Computed helpers ───────────────────
  getNextWaiting: () => QueueEntryLocal | null;
  getActiveEntries: () => QueueEntryLocal[];
  getFilteredEntries: () => QueueEntryLocal[];
  getBarberQueueCounts: () => BarberQueueSummary[];
}

/** Map backend queue entry to frontend local shape */
function mapResponseToLocal(r: QueueEntryResponse): QueueEntryLocal {
  // Resolve relative avatar URLs to full HTTP URLs
  const customerAvatarResolved = resolveImageUrl(r.customer?.avatarUrl);
  const barberAvatarResolved = resolveImageUrl(r.barber?.avatarUrl);
  
  return {
    id: r.id,
    position: r.position,
    customerName: r.customerName,
    serviceName: r.serviceName,
    status: r.status as QueueEntryStatus,
    type: r.type as QueueEntryType,
    estimatedWaitMinutes: r.estimatedWaitMinutes ?? 0,
    barberId: r.barberId,
    barberName: r.barber ? `${r.barber.firstName} ${r.barber.lastName}` : null,
    barberAvatar: barberAvatarResolved ?? (r.barber ? `https://ui-avatars.com/api/?name=${encodeURIComponent(r.barber.firstName + '+' + (r.barber.lastName || ''))}&background=1a3a3f&color=3cbcb0&size=150` : null),
    customerAvatar: customerAvatarResolved ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(r.customerName || 'C')}&background=1a3a3f&color=3cbcb0&size=150`,
    customerPhone: r.customerPhone || r.customer?.user?.phone,
    bookingId: r.bookingId,
    customerId: r.customerId,
    scheduledAt: r.booking?.scheduledAt ?? null,
    serviceDurationMinutes: r.totalDurationMinutes ?? r.service?.durationMinutes ?? r.booking?.totalDuration ?? 30,
    totalDurationMinutes: r.totalDurationMinutes ?? undefined,
    servicePrice: r.service?.price ?? 0,
    bookingServices: r.booking?.bookingServices?.map((bs: any) => ({
      name: bs.service?.name ?? bs.name ?? 'Service',
      durationMinutes: bs.service?.durationMinutes ?? bs.durationMinutes ?? 30,
      price: bs.service?.price ?? bs.price ?? 0,
    })) ?? [],
  };
}

export const useQueueStore = create<QueueState>((set, get) => ({
  entries: [],
  totalWaiting: 0,
  estimatedWaitMinutes: 0,
  isLoading: false,
  dailyStats: { cutsDone: 0, revenue: 0, avgServiceTime: 0, weeklyActivity: [0, 0, 0, 0, 0, 0, 0] },
  selectedBarberId: 'all',

  setQueue: (entries, totalWaiting, estimatedWaitMinutes) =>
    set({ entries, totalWaiting, estimatedWaitMinutes, isLoading: false }),

  setLoading: (isLoading) => set({ isLoading }),

  setSelectedBarber: (selectedBarberId) => set({ selectedBarberId }),

  reset: () =>
    set({ entries: [], totalWaiting: 0, estimatedWaitMinutes: 0, isLoading: false, selectedBarberId: 'all' }),

  updateEntryStatus: (entryId, status) =>
    set(state => {
      const entries = state.entries.map(e =>
        e.id === entryId ? { ...e, status } : e,
      );
      const totalWaiting = entries.filter(
        e => e.status === QueueEntryStatus.WAITING,
      ).length;
      return { entries, totalWaiting };
    }),

  removeEntry: (entryId) =>
    set(state => {
      const entries = state.entries.filter(e => e.id !== entryId);
      const totalWaiting = entries.filter(
        e => e.status === QueueEntryStatus.WAITING,
      ).length;
      return { entries, totalWaiting };
    }),

  addEntry: (entry) =>
    set(state => {
      const entries = [...state.entries, entry];
      const totalWaiting = entries.filter(
        e => e.status === QueueEntryStatus.WAITING,
      ).length;
      return { entries, totalWaiting };
    }),

  reassignEntry: (entryId, toBarberId, toBarberName, toBarberAvatar) =>
    set(state => {
      const entries = state.entries.map(e =>
        e.id === entryId
          ? { ...e, barberId: toBarberId, barberName: toBarberName, barberAvatar: toBarberAvatar }
          : e,
      );
      return { entries };
    }),

  // ─── API-backed async actions ──────────────────────────────

  fetchQueue: async (salonId, barberId) => {
    set({ isLoading: true });
    try {
      const raw = await fetchQueueEntries(salonId, barberId);
      const entries: QueueEntryLocal[] = raw.map(mapResponseToLocal);
      const totalWaiting = entries.filter(e => e.status === QueueEntryStatus.WAITING).length;
      // Use the max per-entry wait (= wait for last person in longest queue)
      const waitingEntries = entries.filter(e => e.status === QueueEntryStatus.WAITING);
      const estimatedWaitMinutes = waitingEntries.length > 0
        ? Math.max(...waitingEntries.map(e => e.estimatedWaitMinutes ?? 0))
        : 0;
      set({ entries, totalWaiting, estimatedWaitMinutes, isLoading: false });
    } catch (err) {
      console.error('[QueueStore] fetchQueue failed:', err);
      set({ isLoading: false });
    }
  },

  fetchStats: async (salonId) => {
    try {
      const stats = await fetchQueueStatsHttp(salonId);
      set({ dailyStats: stats });
    } catch (err) {
      console.error('[QueueStore] fetchStats failed:', err);
    }
  },

  apiCallNext: async (salonId, queueEntryId) => {
    // Optimistic update
    get().updateEntryStatus(queueEntryId, QueueEntryStatus.CALLED);
    try {
      await apiCallNextHttp(salonId, queueEntryId);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Unknown error';
      console.error('[QueueStore] apiCallNext failed:', msg, 'entryId:', queueEntryId);
      // Revert — re-fetch
      get().fetchQueue(salonId);
    }
  },

  apiStartService: async (salonId, queueEntryId) => {
    get().updateEntryStatus(queueEntryId, QueueEntryStatus.IN_CHAIR);
    try {
      await apiStartServiceHttp(salonId, queueEntryId);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Unknown error';
      console.error('[QueueStore] apiStartService failed:', msg, 'entryId:', queueEntryId);
      get().fetchQueue(salonId);
    }
  },

  apiCompleteService: async (salonId, queueEntryId) => {
    get().updateEntryStatus(queueEntryId, QueueEntryStatus.COMPLETED);
    try {
      await apiCompleteServiceHttp(salonId, queueEntryId);
    } catch (err) {
      console.error('[QueueStore] apiCompleteService failed:', err);
      get().fetchQueue(salonId);
    }
  },

  apiMarkNoShow: async (salonId, queueEntryId) => {
    get().updateEntryStatus(queueEntryId, QueueEntryStatus.NO_SHOW);
    try {
      await apiMarkNoShowHttp(salonId, queueEntryId);
    } catch (err) {
      console.error('[QueueStore] apiMarkNoShow failed:', err);
      get().fetchQueue(salonId);
    }
  },

  apiSkipCustomer: async (salonId, queueEntryId, reason) => {
    get().updateEntryStatus(queueEntryId, QueueEntryStatus.SKIPPED);
    try {
      await apiSkipCustomerHttp(salonId, queueEntryId, reason);
    } catch (err) {
      console.error('[QueueStore] apiSkipCustomer failed:', err);
      get().fetchQueue(salonId);
    }
  },

  apiAddWalkIn: async (salonId, body) => {
    set({ isLoading: true });
    try {
      await apiAddWalkInHttp(salonId, body);
      // Re-fetch to get server-assigned position & ID
      await get().fetchQueue(salonId);
    } catch (err) {
      console.error('[QueueStore] apiAddWalkIn failed:', err);
      set({ isLoading: false });
    }
  },

  apiReassign: async (salonId, queueEntryId, toBarberId) => {
    try {
      const result = await apiReassignEntryHttp(salonId, queueEntryId, toBarberId);
      const local = mapResponseToLocal(result);
      get().reassignEntry(queueEntryId, local.barberId!, local.barberName!, local.barberAvatar);
    } catch (err) {
      console.error('[QueueStore] apiReassign failed:', err);
      get().fetchQueue(salonId);
    }
  },

  getNextWaiting: () => {
    const { entries, selectedBarberId } = get();
    let waiting = entries.filter(e => e.status === QueueEntryStatus.WAITING);

    // Apply barber filter
    if (selectedBarberId !== 'all') {
      waiting = waiting.filter(e => e.barberId === selectedBarberId);
    }

    if (waiting.length === 0) return null;

    // Sort: appointments by scheduledAt, then walk-ins by position
    const sorted = [...waiting].sort((a, b) => {
      const aIsAppt = a.type === QueueEntryType.BOOKING && a.scheduledAt;
      const bIsAppt = b.type === QueueEntryType.BOOKING && b.scheduledAt;

      if (aIsAppt && !bIsAppt) {
        const aTime = new Date(a.scheduledAt!).getTime();
        if (aTime <= Date.now()) return -1;
      }
      if (!aIsAppt && bIsAppt) {
        const bTime = new Date(b.scheduledAt!).getTime();
        if (bTime <= Date.now()) return 1;
      }
      if (aIsAppt && bIsAppt) {
        return new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime();
      }

      return a.position - b.position;
    });

    return sorted[0];
  },

  getActiveEntries: () => {
    const { entries } = get();
    return entries.filter(e =>
      e.status === QueueEntryStatus.WAITING ||
      e.status === QueueEntryStatus.CALLED ||
      e.status === QueueEntryStatus.IN_CHAIR,
    );
  },

  getFilteredEntries: () => {
    const { entries, selectedBarberId } = get();
    const active = entries.filter(e =>
      e.status === QueueEntryStatus.WAITING ||
      e.status === QueueEntryStatus.CALLED ||
      e.status === QueueEntryStatus.IN_CHAIR,
    );
    if (selectedBarberId === 'all') return active;
    return active.filter(e => e.barberId === selectedBarberId);
  },

  getBarberQueueCounts: () => {
    const { entries } = get();
    const active = entries.filter(e =>
      e.status === QueueEntryStatus.WAITING ||
      e.status === QueueEntryStatus.CALLED ||
      e.status === QueueEntryStatus.IN_CHAIR,
    );

    const map = new Map<string, BarberQueueSummary>();
    for (const e of active) {
      if (!e.barberId) continue;
      const existing = map.get(e.barberId);
      if (existing) {
        existing.count++;
      } else {
        map.set(e.barberId, {
          barberId: e.barberId,
          barberName: e.barberName || 'Unknown',
          barberAvatar: e.barberAvatar,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  },
}));
