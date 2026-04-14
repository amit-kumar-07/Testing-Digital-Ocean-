// ════════════════════════════════════════════════════════════
//  Route names — single source of truth for navigation
// ════════════════════════════════════════════════════════════

export const Routes = {
  // ─── Auth ──────────────────────────────────────────────────
  AUTH: {
    LOGIN: 'Auth/Login' as const,
    OTP: 'Auth/OTP' as const,
    ROLE_SELECT: 'Auth/RoleSelect' as const,
  },

  // ─── Customer ─────────────────────────────────────────────
  CUSTOMER: {
    TABS: 'Customer/Tabs' as const,
    HOME: 'Customer/Home' as const,
    EXPLORE: 'Customer/Explore' as const,
    BOOKINGS: 'Customer/Bookings' as const,
    MESSAGES: 'Customer/Messages' as const,
    PROFILE: 'Customer/Profile' as const,
    // Stack screens
    SALON_DETAIL: 'Customer/SalonDetail' as const,
    BARBER_PROFILE: 'Customer/BarberProfile' as const,
    SELECT_BARBER: 'Customer/SelectBarber' as const,
    CONFIRM_BOOKING: 'Customer/ConfirmBooking' as const,
    BOOKING_CONFIRMED: 'Customer/BookingConfirmed' as const,
    BOOKING_DETAIL: 'Customer/BookingDetail' as const,
    LIVE_QUEUE: 'Customer/LiveQueue' as const,
    LIVE_QUEUE_TICKET: 'Customer/LiveQueueTicket' as const,
    CHECK_IN: 'Customer/CheckIn' as const,
    NEARBY_SALONS: 'Customer/NearbySalons' as const,
    ALL_BARBERS: 'Customer/AllBarbers' as const,
    CHAT: 'Customer/Chat' as const,
    RATE_REVIEW: 'Customer/RateReview' as const,
    MY_REVIEWS: 'Customer/MyReviews' as const,
    LOYALTY: 'Customer/Loyalty' as const,
    NOTIFICATIONS: 'Customer/Notifications' as const,
    SETTINGS: 'Customer/Settings' as const,
    ONBOARDING: 'Customer/Onboarding' as const,
    FAVORITE_SALONS: 'Customer/FavoriteSalons' as const,
    NOTIFICATION_SETTINGS: 'Customer/NotificationSettings' as const,
    PRIVACY_SETTINGS: 'Customer/PrivacySettings' as const,
    APP_PREFERENCES: 'Customer/AppPreferences' as const,
    ACCOUNT_DELETION: 'Customer/AccountDeletion' as const,
  },

  // ─── Barber ───────────────────────────────────────────────
  BARBER: {
    TABS: 'Barber/Tabs' as const,
    DASHBOARD: 'Barber/Dashboard' as const,
    QUEUE: 'Barber/Queue' as const,
    ANALYTICS: 'Barber/Analytics' as const,
    MESSAGES: 'Barber/Messages' as const,
    PROFILE: 'Barber/Profile' as const,
    // Stack screens
    SALON_SETUP: 'Barber/SalonSetup' as const,
    ADD_BARBER: 'Barber/AddBarber' as const,
    LIVE_QUEUE: 'Barber/LiveQueue' as const,
    ADD_WALK_IN: 'Barber/AddWalkIn' as const,
    CALL_NEXT: 'Barber/CallNext' as const,
    CHECK_IN: 'Barber/CheckIn' as const,
    SERVICE_TIMER: 'Barber/ServiceTimer' as const,
    NEXT_CUSTOMER: 'Barber/NextCustomer' as const,
    SKIP_CUSTOMER: 'Barber/SkipCustomer' as const,
    NO_SHOW: 'Barber/NoShow' as const,
    CONFIRM_SKIP: 'Barber/ConfirmSkip' as const,
    CONFIRM_NO_SHOW: 'Barber/ConfirmNoShow' as const,
    STAFF_MANAGEMENT: 'Barber/StaffManagement' as const,
    STAFF_DETAIL: 'Barber/StaffDetail' as const,
    LEAVE_CALENDAR: 'Barber/LeaveCalendar' as const,
    REQUEST_LEAVE: 'Barber/RequestLeave' as const,
    LEAVE_REQUESTS: 'Barber/LeaveRequests' as const,
    BROADCAST: 'Barber/Broadcast' as const,
    CHAT: 'Barber/Chat' as const,
    REVIEWS: 'Barber/Reviews' as const,
    REVENUE: 'Barber/Revenue' as const,
    NOTIFICATIONS: 'Barber/Notifications' as const,
    SETTINGS: 'Barber/Settings' as const,
    PRIVACY_SETTINGS: 'Barber/PrivacySettings' as const,
    APP_PREFERENCES: 'Barber/AppPreferences' as const,
    ONBOARDING: 'Barber/Onboarding' as const,
    ALL_BOOKINGS: 'Barber/AllBookings' as const,
  },
} as const;
