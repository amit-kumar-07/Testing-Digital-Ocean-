// ════════════════════════════════════════════════════════════
//  Customer API service — all customer-facing HTTP calls
// ════════════════════════════════════════════════════════════

import { apiClient } from './api';
import { API_ROUTES } from '@quick-cuts/shared';

// ─── Salons ────────────────────────────────────────────────

export const fetchSalons = (page = 1, limit = 20) =>
  apiClient.get<{
    items: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>(API_ROUTES.SALONS, { params: { page, limit } });

export const fetchSalonById = (id: string) =>
  apiClient.get(API_ROUTES.SALON_BY_ID(id));

// ─── Availability ──────────────────────────────────────────

/** Fetch dynamic time slots for a salon on a given date */
export const fetchAvailability = (params: {
  salonId: string;
  date: string;       // "YYYY-MM-DD"
  serviceId: string;
  barberId?: string;  // omit for "Any Available"
  totalDuration?: number; // sum of all selected services' durations (for multi-service)
}) =>
  apiClient.get(API_ROUTES.SALON_AVAILABILITY(params.salonId), {
    params: {
      date: params.date,
      serviceId: params.serviceId,
      ...(params.barberId ? { barberId: params.barberId } : {}),
      ...(params.totalDuration ? { totalDuration: params.totalDuration } : {}),
    },
  });

// ─── Bookings ──────────────────────────────────────────────

// Create a scheduled appointment (future date - no queue entry)
export const createBooking = (data: {
  salonId: string;
  barberId?: string;  // optional — backend auto-assigns if omitted
  serviceId: string;
  serviceIds?: string[]; // optional — for multi-service bookings
  scheduledAt: string;
  notes?: string;
}) => apiClient.post(API_ROUTES.BOOKINGS, data);

// Join live queue (today - just queue entry, booking created when service starts)
export const joinQueue = (data: {
  salonId: string;
  barberId?: string;
  serviceId: string;
  serviceIds?: string[];
}) => apiClient.post(API_ROUTES.QUEUE_JOIN(data.salonId), {
  ...(data.barberId && { barberId: data.barberId }),
  serviceId: data.serviceId,
  ...(data.serviceIds && data.serviceIds.length > 1 && { serviceIds: data.serviceIds }),
});

// Leave/cancel queue entry
export const leaveQueue = (salonId: string) =>
  apiClient.post(API_ROUTES.QUEUE_LEAVE(salonId), {});

export const fetchMyBookings = () =>
  apiClient.get(API_ROUTES.BOOKINGS);

export const fetchBookingById = (id: string) =>
  apiClient.get(API_ROUTES.BOOKING_BY_ID(id));

export const cancelBooking = (id: string, reason?: string) =>
  apiClient.post(API_ROUTES.BOOKING_CANCEL(id), { reason });

export const checkInBooking = (id: string, verificationCode?: string) =>
  apiClient.post(API_ROUTES.BOOKING_CHECK_IN(id), { verificationCode });

// ─── Reviews ───────────────────────────────────────────────

export const submitReview = (data: {
  bookingId: string;
  barberId: string;
  salonId: string;
  rating: number;
  comment?: string;
}) => apiClient.post(API_ROUTES.REVIEWS, data);

export const fetchMyReviews = () =>
  apiClient.get(API_ROUTES.REVIEWS_MY);

export const fetchSalonReviews = (salonId: string, page = 1) =>
  apiClient.get(API_ROUTES.REVIEWS_SALON(salonId), { params: { page } });

export const fetchBarberReviews = (barberId: string, page = 1) =>
  apiClient.get(API_ROUTES.REVIEWS_BARBER(barberId), { params: { page } });

// ─── Favorites ─────────────────────────────────────────────

export const fetchFavorites = () =>
  apiClient.get(API_ROUTES.FAVORITES);

export const fetchFavoriteIds = () =>
  apiClient.get(API_ROUTES.FAVORITE_IDS);

export const addFavorite = (salonId: string) =>
  apiClient.post(API_ROUTES.FAVORITE_ADD(salonId));

export const removeFavorite = (salonId: string) =>
  apiClient.delete(API_ROUTES.FAVORITE_REMOVE(salonId));

// ─── Notifications ─────────────────────────────────────────

export const fetchNotifications = (page = 1, limit = 30) =>
  apiClient.get(API_ROUTES.NOTIFICATIONS, { params: { page, limit } });

export const markNotificationRead = (id: string) =>
  apiClient.post(API_ROUTES.NOTIFICATION_READ(id));

export const markAllNotificationsRead = () =>
  apiClient.post(API_ROUTES.NOTIFICATIONS_READ_ALL);

// ─── Loyalty ───────────────────────────────────────────────

export const fetchLoyaltySummary = () =>
  apiClient.get(API_ROUTES.LOYALTY);

// ─── Queue (public) ────────────────────────────────────────

export const fetchLiveQueue = (salonId: string, barberId?: string) =>
  apiClient.get(API_ROUTES.QUEUE(salonId), {
    params: barberId ? { barberId } : undefined,
  });

// ─── Salon Bookings (barber dashboard) ─────────────────────

/** Fetch upcoming bookings for the barber's salon on a given date */
export const fetchSalonBookings = (date?: string) =>
  apiClient.get(API_ROUTES.MY_SALON_BOOKINGS, {
    params: date ? { date } : undefined,
  });
