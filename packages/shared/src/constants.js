"use strict";
// ════════════════════════════════════════════════════════════
//  Constants shared across the app
// ════════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SERVICE_DURATION_MINUTES = exports.MAX_QUEUE_SIZE = exports.OTP_EXPIRY_SECONDS = exports.OTP_LENGTH = exports.MAX_PAGE_SIZE = exports.DEFAULT_PAGE_SIZE = exports.API_ROUTES = exports.APP_NAME = void 0;
exports.APP_NAME = 'Quick Cuts';
// ─── API Routes (used by mobile HTTP client) ────────────────
exports.API_ROUTES = {
    // Auth
    SEND_OTP: '/auth/otp/send',
    VERIFY_OTP: '/auth/otp/verify',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    // Customer profile
    CUSTOMER_PROFILE: '/customer/profile',
    // Barber profile
    BARBER_PROFILE: '/barber/profile',
    // Salons
    SALONS: '/salons',
    SALON_BY_ID: (id) => `/salons/${id}`,
    SALON_SERVICES: (salonId) => `/salons/${salonId}/services`,
    SALON_BARBERS: (salonId) => `/salons/${salonId}/barbers`,
    SALON_REVIEWS: (salonId) => `/salons/${salonId}/reviews`,
    // Bookings
    BOOKINGS: '/bookings',
    BOOKING_BY_ID: (id) => `/bookings/${id}`,
    BOOKING_CANCEL: (id) => `/bookings/${id}/cancel`,
    BOOKING_CHECK_IN: (id) => `/bookings/${id}/check-in`,
    // Queue
    QUEUE: (salonId) => `/salons/${salonId}/queue`,
    QUEUE_WALK_IN: (salonId) => `/salons/${salonId}/queue/walk-in`,
    QUEUE_CALL_NEXT: (salonId) => `/salons/${salonId}/queue/call-next`,
    QUEUE_NO_SHOW: (salonId) => `/salons/${salonId}/queue/no-show`,
    QUEUE_SKIP: (salonId) => `/salons/${salonId}/queue/skip`,
    QUEUE_COMPLETE: (salonId) => `/salons/${salonId}/queue/complete`,
    QUEUE_STATS: (salonId) => `/salons/${salonId}/queue/stats`,
    // Chat
    CONVERSATIONS: '/conversations',
    CONVERSATION_MESSAGES: (id) => `/conversations/${id}/messages`,
    // Broadcasts
    BROADCASTS: (salonId) => `/salons/${salonId}/broadcasts`,
    // Reviews
    REVIEWS: '/reviews',
    // Loyalty
    LOYALTY: '/loyalty',
    // Notifications
    NOTIFICATIONS: '/notifications',
};
// ─── Pagination defaults ────────────────────────────────────
exports.DEFAULT_PAGE_SIZE = 20;
exports.MAX_PAGE_SIZE = 100;
// ─── OTP ────────────────────────────────────────────────────
exports.OTP_LENGTH = 6;
exports.OTP_EXPIRY_SECONDS = 300; // 5 minutes
// ─── Queue ──────────────────────────────────────────────────
exports.MAX_QUEUE_SIZE = 50;
exports.DEFAULT_SERVICE_DURATION_MINUTES = 30;
//# sourceMappingURL=constants.js.map