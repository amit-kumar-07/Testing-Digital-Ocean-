// ════════════════════════════════════════════════════════════
//  Constants shared across the app
// ════════════════════════════════════════════════════════════

export const APP_NAME = 'Quick Cuts';

// ─── API Routes (used by mobile HTTP client) ────────────────
export const API_ROUTES = {
  // Auth
  SEND_OTP: '/auth/otp/send',
  VERIFY_OTP: '/auth/otp/verify',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  DELETE_ACCOUNT: '/auth/delete-account',

  // Customer profile
  CUSTOMER_PROFILE: '/customer/profile',
  CUSTOMER_EMAIL_SEND_OTP: '/customer/profile/email/send-otp',
  CUSTOMER_EMAIL_VERIFY: '/customer/profile/email/verify',

  // Barber profile
  BARBER_PROFILE: '/barber/profile',
  BARBER_EMAIL_SEND_OTP: '/barber/profile/email/send-otp',
  BARBER_EMAIL_VERIFY: '/barber/profile/email/verify',

  // Salons
  // Barber-only salon management
  MY_SALON: '/salon/my',
  CREATE_SALON: '/salon',
  MY_SALON_SERVICES: '/salon/my/services',
  MY_SALON_SERVICE_BY_ID: (serviceId: string) => `/salon/my/services/${serviceId}`,
  MY_SALON_STAFF: '/salon/my/staff',
  MY_SALON_STAFF_BY_ID: (staffId: string) => `/salon/my/staff/${staffId}`,
  MY_SALON_BOOKINGS: '/salon/my/bookings',
  // Public salon routes (customers)
  SALONS: '/salons',
  SALON_BY_ID: (id: string) => `/salons/${id}`,
  SALON_SERVICES: (salonId: string) => `/salons/${salonId}/services`,
  SALON_BARBERS: (salonId: string) => `/salons/${salonId}/barbers`,
  SALON_REVIEWS: (salonId: string) => `/salons/${salonId}/reviews`,
  SALON_AVAILABILITY: (salonId: string) => `/salons/${salonId}/availability`,

  // Bookings
  BOOKINGS: '/bookings',
  BOOKING_BY_ID: (id: string) => `/bookings/${id}`,
  BOOKING_CANCEL: (id: string) => `/bookings/${id}/cancel`,
  BOOKING_CHECK_IN: (id: string) => `/bookings/${id}/check-in`,

  // Queue
  QUEUE: (salonId: string) => `/salons/${salonId}/queue`,
  QUEUE_JOIN: (salonId: string) => `/salons/${salonId}/queue/join`,
  QUEUE_LEAVE: (salonId: string) => `/salons/${salonId}/queue/leave`,
  QUEUE_WALK_IN: (salonId: string) => `/salons/${salonId}/queue/walk-in`,
  QUEUE_CALL_NEXT: (salonId: string) => `/salons/${salonId}/queue/call-next`,
  QUEUE_NO_SHOW: (salonId: string) => `/salons/${salonId}/queue/no-show`,
  QUEUE_SKIP: (salonId: string) => `/salons/${salonId}/queue/skip`,
  QUEUE_COMPLETE: (salonId: string) => `/salons/${salonId}/queue/complete`,
  QUEUE_REASSIGN: (salonId: string) => `/salons/${salonId}/queue/reassign`,
  QUEUE_START: (salonId: string) => `/salons/${salonId}/queue/start`,
  QUEUE_SUMMARY: (salonId: string) => `/salons/${salonId}/queue/summary`,

  // Leave
  MY_SALON_LEAVE: '/salon/my/leave',
  MY_SALON_LEAVE_BY_ID: (leaveId: string) => `/salon/my/leave/${leaveId}`,
  MY_SALON_LEAVE_APPROVE: (leaveId: string) => `/salon/my/leave/${leaveId}/approve`,
  MY_SALON_LEAVE_REJECT: (leaveId: string) => `/salon/my/leave/${leaveId}/reject`,
  MY_SALON_LEAVE_CALENDAR: '/salon/my/leave/calendar',

  // Staff update
  MY_SALON_STAFF_UPDATE: (staffId: string) => `/salon/my/staff/${staffId}`,

  // Chat
  CONVERSATIONS: '/conversations',
  CONVERSATION_MESSAGES: (id: string) => `/conversations/${id}/messages`,

  // Broadcasts
  BROADCASTS: (salonId: string) => `/salons/${salonId}/broadcasts`,

  // Reviews
  REVIEWS: '/reviews',

  // Loyalty
  LOYALTY: '/loyalty',

  // Favorites
  FAVORITES: '/favorites',
  FAVORITE_IDS: '/favorites/ids',
  FAVORITE_ADD: (salonId: string) => `/favorites/${salonId}`,
  FAVORITE_REMOVE: (salonId: string) => `/favorites/${salonId}`,

  // Reviews
  REVIEWS_MY: '/reviews/my',
  REVIEWS_SALON: (salonId: string) => `/reviews/salon/${salonId}`,
  REVIEWS_BARBER: (barberId: string) => `/reviews/barber/${barberId}`,

  // Notifications
  NOTIFICATIONS: '/notifications',
  NOTIFICATIONS_BARBER: '/notifications/barber',
  NOTIFICATION_READ: (id: string) => `/notifications/${id}/read`,
  NOTIFICATIONS_READ_ALL: '/notifications/read-all',
  NOTIFICATIONS_CLEAR_ALL: '/notifications/clear-all',
  NOTIFICATION_DELETE: (id: string) => `/notifications/${id}`,
  NOTIFICATION_BARBER_READ: (id: string) => `/notifications/barber/${id}/read`,
  NOTIFICATIONS_BARBER_READ_ALL: '/notifications/barber/read-all',
  NOTIFICATIONS_BARBER_CLEAR_ALL: '/notifications/barber/clear-all',
  NOTIFICATION_BARBER_DELETE: (id: string) => `/notifications/barber/${id}`,
  NOTIFICATION_REGISTER_TOKEN: '/notifications/register-token',
  NOTIFICATION_PREFERENCES: '/notifications/preferences',

  // Upload
  UPLOAD_AVATAR: '/upload/avatar',
} as const;

// ─── Pagination defaults ────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// ─── OTP ────────────────────────────────────────────────────
export const OTP_LENGTH = 6;
export const OTP_EXPIRY_SECONDS = 300; // 5 minutes

// ─── Queue ──────────────────────────────────────────────────
export const MAX_QUEUE_SIZE = 50;
export const DEFAULT_SERVICE_DURATION_MINUTES = 30;
