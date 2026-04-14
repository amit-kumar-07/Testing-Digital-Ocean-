// ════════════════════════════════════════════════════════════
//  Socket.IO Event Contracts
//  Shared between NestJS gateway and React Native client
// ════════════════════════════════════════════════════════════

import type { QueueEntry, ChatMessage } from './types';

// ─── Room naming conventions ────────────────────────────────
// salon:{salonId}      — all barbers + customers in that salon
// customer:{customerId} — personal channel for a customer
// barber:{barberId}    — personal channel for a barber
// conversation:{id}    — chat room

export const SOCKET_ROOMS = {
  salon: (salonId: string) => `salon:${salonId}`,
  customer: (customerId: string) => `customer:${customerId}`,
  barber: (barberId: string) => `barber:${barberId}`,
  conversation: (conversationId: string) => `conversation:${conversationId}`,
} as const;

// ─── Server → Client events ────────────────────────────────
export enum ServerEvent {
  // Queue
  QUEUE_UPDATED = 'queue:updated',
  QUEUE_ENTRY_CALLED = 'queue:entry:called',
  QUEUE_ENTRY_COMPLETED = 'queue:entry:completed',
  QUEUE_ENTRY_STARTED = 'queue:entry:started',
  QUEUE_ENTRY_NO_SHOW = 'queue:entry:noShow',
  QUEUE_ENTRY_SKIPPED = 'queue:entry:skipped',
  QUEUE_POSITION_CHANGED = 'queue:position:changed',

  // Booking
  BOOKING_CONFIRMED = 'booking:confirmed',
  BOOKING_CANCELLED = 'booking:cancelled',
  BOOKING_CHECKED_IN = 'booking:checkedIn',
  BOOKING_DELAYED = 'booking:delayed',

  // Chat
  MESSAGE_RECEIVED = 'message:received',
  MESSAGE_READ = 'message:read',
  TYPING_START = 'typing:start',
  TYPING_STOP = 'typing:stop',

  // Notifications
  NOTIFICATION = 'notification',

  // Connection
  ERROR = 'error',
}

// ─── Client → Server events ────────────────────────────────
export enum ClientEvent {
  // Queue
  JOIN_SALON_QUEUE = 'queue:join',
  LEAVE_SALON_QUEUE = 'queue:leave',
  CALL_NEXT = 'queue:callNext',
  MARK_NO_SHOW = 'queue:markNoShow',
  SKIP_CUSTOMER = 'queue:skipCustomer',
  COMPLETE_SERVICE = 'queue:completeService',
  ADD_WALK_IN = 'queue:addWalkIn',

  // Customer personal room
  JOIN_CUSTOMER_ROOM = 'customer:join',
  LEAVE_CUSTOMER_ROOM = 'customer:leave',

  // Barber personal room
  JOIN_BARBER_ROOM = 'barber:join',
  LEAVE_BARBER_ROOM = 'barber:leave',

  // Chat
  JOIN_CONVERSATION = 'chat:joinConversation',
  LEAVE_CONVERSATION = 'chat:leaveConversation',
  SEND_MESSAGE = 'chat:sendMessage',
  MARK_READ = 'chat:markRead',
  TYPING = 'chat:typing',

  // Presence
  JOIN_ROOM = 'room:join',
  LEAVE_ROOM = 'room:leave',
}

// ─── Event payload types ───────────────────────────────────
export interface QueueUpdatedPayload {
  salonId: string;
  entries: QueueEntry[];
  totalWaiting: number;
  estimatedWaitMinutes: number;
}

export interface QueuePositionPayload {
  customerId: string;
  position: number;
  estimatedWaitMinutes: number;
}

export interface MessageReceivedPayload {
  message: ChatMessage;
}

export interface TypingPayload {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

export interface NotificationPayload {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  createdAt: string;
}

export interface BookingDelayedPayload {
  customerId: string;
  bookingId: string;
  originalScheduledAt: string;  // ISO date
  estimatedStartAt: string;     // ISO date
  delayMinutes: number;
  barberName: string;
  reason: string;
}

// Service started/completed payloads for customer real-time updates
export interface ServiceStartedPayload {
  queueEntryId: string;
  customerId: string;
  salonId: string;
  salonName: string;
  barberId: string;
  barberName: string;
  barberAvatar: string | null;
  serviceName: string;
  startedAt: string; // ISO date string
  estimatedDurationMinutes: number;
}

export interface ServiceCompletedPayload {
  queueEntryId: string;
  bookingId: string | null;
  customerId: string;
  salonId: string;
  salonName: string;
  barberId: string;
  barberName: string;
  barberAvatar: string | null;
  serviceName: string;
  completedAt: string; // ISO date string
}
