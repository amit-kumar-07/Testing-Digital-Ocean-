import type { QueueEntry, ChatMessage } from './types';
export declare const SOCKET_ROOMS: {
    readonly salon: (salonId: string) => string;
    readonly customer: (customerId: string) => string;
    readonly barber: (barberId: string) => string;
    readonly conversation: (conversationId: string) => string;
};
export declare enum ServerEvent {
    QUEUE_UPDATED = "queue:updated",
    QUEUE_ENTRY_CALLED = "queue:entry:called",
    QUEUE_ENTRY_COMPLETED = "queue:entry:completed",
    QUEUE_ENTRY_NO_SHOW = "queue:entry:noShow",
    QUEUE_ENTRY_SKIPPED = "queue:entry:skipped",
    QUEUE_POSITION_CHANGED = "queue:position:changed",
    BOOKING_CONFIRMED = "booking:confirmed",
    BOOKING_CANCELLED = "booking:cancelled",
    BOOKING_CHECKED_IN = "booking:checkedIn",
    MESSAGE_RECEIVED = "message:received",
    MESSAGE_READ = "message:read",
    TYPING_START = "typing:start",
    TYPING_STOP = "typing:stop",
    NOTIFICATION = "notification",
    ERROR = "error"
}
export declare enum ClientEvent {
    JOIN_SALON_QUEUE = "queue:join",
    LEAVE_SALON_QUEUE = "queue:leave",
    CALL_NEXT = "queue:callNext",
    MARK_NO_SHOW = "queue:markNoShow",
    SKIP_CUSTOMER = "queue:skipCustomer",
    COMPLETE_SERVICE = "queue:completeService",
    ADD_WALK_IN = "queue:addWalkIn",
    JOIN_CONVERSATION = "chat:joinConversation",
    LEAVE_CONVERSATION = "chat:leaveConversation",
    SEND_MESSAGE = "chat:sendMessage",
    MARK_READ = "chat:markRead",
    TYPING = "chat:typing",
    JOIN_ROOM = "room:join",
    LEAVE_ROOM = "room:leave"
}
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
//# sourceMappingURL=socket-events.d.ts.map