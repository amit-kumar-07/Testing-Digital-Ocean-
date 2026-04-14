// ════════════════════════════════════════════════════════════
//  Queue API Service — HTTP calls for queue operations
// ════════════════════════════════════════════════════════════

import { apiClient } from './api';
import { API_ROUTES } from '@quick-cuts/shared';

export interface QueueEntryResponse {
  id: string;
  salonId: string;
  barberId: string;
  customerId?: string | null;
  bookingId?: string | null;
  type: string;
  status: string;
  position: number;
  customerName: string;
  customerPhone?: string;
  serviceName: string;
  estimatedWaitMinutes: number | null;
  totalDurationMinutes?: number | null;
  calledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  barber?: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  customer?: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    user?: { phone: string };
  };
  booking?: {
    scheduledAt: string | null;
    totalDuration: number | null;
    bookingServices?: Array<{
      service?: { name: string; durationMinutes: number; price: number };
      name?: string;
      durationMinutes?: number;
      price?: number;
    }>;
  } | null;
  service?: {
    id: string;
    durationMinutes: number;
    price?: number;
  } | null;
}

// ─── Fetch queue entries ────────────────────────────────────
export async function fetchQueueEntries(
  salonId: string,
  barberId?: string,
): Promise<QueueEntryResponse[]> {
  const params = barberId ? { barberId } : {};
  const { data } = await apiClient.get(API_ROUTES.QUEUE(salonId), { params });
  return data;
}

// ─── Add walk-in ────────────────────────────────────────────
export async function apiAddWalkIn(
  salonId: string,
  body: { barberId?: string; customerName: string; customerPhone?: string; serviceId: string },
): Promise<QueueEntryResponse> {
  const { data } = await apiClient.post(API_ROUTES.QUEUE_WALK_IN(salonId), body);
  return data;
}

// ─── Call next ──────────────────────────────────────────────
export async function apiCallNext(
  salonId: string,
  queueEntryId: string,
): Promise<QueueEntryResponse> {
  const { data } = await apiClient.post(API_ROUTES.QUEUE_CALL_NEXT(salonId), { queueEntryId });
  return data;
}

// ─── Start service (CALLED → IN_CHAIR) ─────────────────────
export async function apiStartService(
  salonId: string,
  queueEntryId: string,
): Promise<QueueEntryResponse> {
  const { data } = await apiClient.post(API_ROUTES.QUEUE_START(salonId), { queueEntryId });
  return data;
}

// ─── Mark no-show ───────────────────────────────────────────
export async function apiMarkNoShow(
  salonId: string,
  queueEntryId: string,
): Promise<QueueEntryResponse> {
  const { data } = await apiClient.post(API_ROUTES.QUEUE_NO_SHOW(salonId), { queueEntryId });
  return data;
}

// ─── Skip customer ──────────────────────────────────────────
export async function apiSkipCustomer(
  salonId: string,
  queueEntryId: string,
  reason?: string,
): Promise<QueueEntryResponse> {
  const { data } = await apiClient.post(API_ROUTES.QUEUE_SKIP(salonId), { queueEntryId, reason });
  return data;
}

// ─── Complete service ───────────────────────────────────────
export async function apiCompleteService(
  salonId: string,
  queueEntryId: string,
): Promise<QueueEntryResponse> {
  const { data } = await apiClient.post(API_ROUTES.QUEUE_COMPLETE(salonId), { queueEntryId });
  return data;
}

// ─── Reassign entry ─────────────────────────────────────────
export async function apiReassignEntry(
  salonId: string,
  queueEntryId: string,
  toBarberId: string,
): Promise<QueueEntryResponse> {
  const { data } = await apiClient.post(API_ROUTES.QUEUE_REASSIGN(salonId), {
    queueEntryId,
    toBarberId,
  });
  return data;
}

// ─── Daily stats ────────────────────────────────────────────
export interface QueueDailyStats {
  cutsDone: number;
  revenue: number;
  avgServiceTime: number;    // minutes
  weeklyActivity: number[];   // Mon–Sun counts
}

export async function fetchQueueStats(salonId: string): Promise<QueueDailyStats> {
  const { data } = await apiClient.get(`${API_ROUTES.QUEUE(salonId)}/stats`);
  return data;
}
