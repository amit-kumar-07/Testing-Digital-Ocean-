// ─── User / Auth Enums ──────────────────────────────────────
export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  BARBER = 'BARBER',
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
}

export enum AuthProvider {
  PHONE = 'PHONE',
  GOOGLE = 'GOOGLE',
  APPLE = 'APPLE',
}

// ─── Booking / Queue Enums ──────────────────────────────────
export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CHECKED_IN = 'CHECKED_IN',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

export enum QueueEntryType {
  BOOKING = 'BOOKING',
  WALK_IN = 'WALK_IN',
}

export enum QueueEntryStatus {
  WAITING = 'WAITING',
  CALLED = 'CALLED',
  IN_CHAIR = 'IN_CHAIR',
  COMPLETED = 'COMPLETED',
  SKIPPED = 'SKIPPED',
  NO_SHOW = 'NO_SHOW',
}

// ─── Salon / Service Enums ──────────────────────────────────
export enum SalonStatus {
  ONBOARDING = 'ONBOARDING',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum DayOfWeek {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}

// ─── Chat / Notification Enums ──────────────────────────────
export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  SYSTEM = 'SYSTEM',
  BROADCAST = 'BROADCAST',
}

export enum NotificationType {
  // Queue (customer-facing)
  QUEUE_JOINED = 'QUEUE_JOINED',
  QUEUE_LEFT = 'QUEUE_LEFT',
  QUEUE_WALK_IN = 'QUEUE_WALK_IN',
  QUEUE_CALLED = 'QUEUE_CALLED',
  QUEUE_NO_SHOW = 'QUEUE_NO_SHOW',
  QUEUE_SKIPPED = 'QUEUE_SKIPPED',
  QUEUE_REASSIGNED = 'QUEUE_REASSIGNED',
  SERVICE_STARTED = 'SERVICE_STARTED',
  SERVICE_COMPLETED = 'SERVICE_COMPLETED',

  // Booking
  BOOKING_CONFIRMED = 'BOOKING_CONFIRMED',
  BOOKING_CANCELLED = 'BOOKING_CANCELLED',
  BOOKING_CHECKED_IN = 'BOOKING_CHECKED_IN',

  // Review
  REVIEW_RECEIVED = 'REVIEW_RECEIVED',

  // Loyalty
  LOYALTY_POINTS_EARNED = 'LOYALTY_POINTS_EARNED',
  LOYALTY_TIER_UPGRADE = 'LOYALTY_TIER_UPGRADE',

  // Staff
  STAFF_ADDED = 'STAFF_ADDED',
  STAFF_REMOVED = 'STAFF_REMOVED',

  // Leave
  LEAVE_REQUESTED = 'LEAVE_REQUESTED',
  LEAVE_APPROVED = 'LEAVE_APPROVED',
  LEAVE_REJECTED = 'LEAVE_REJECTED',

  // Chat / Broadcast
  CHAT_MESSAGE = 'CHAT_MESSAGE',
  BROADCAST = 'BROADCAST',
}

// ─── Staff / Leave Enums ────────────────────────────────────
export enum StaffRole {
  OWNER = 'OWNER',
  MANAGER = 'MANAGER',
  BARBER = 'BARBER',
}

export enum LeaveType {
  SICK = 'SICK',
  PERSONAL = 'PERSONAL',
  VACATION = 'VACATION',
  EMERGENCY = 'EMERGENCY',
  OTHER = 'OTHER',
}

export enum LeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

// ─── Review / Loyalty Enums ─────────────────────────────────
export enum LoyaltyTierName {
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
  PLATINUM = 'PLATINUM',
}
