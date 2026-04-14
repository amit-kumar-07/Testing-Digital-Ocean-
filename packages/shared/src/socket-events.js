"use strict";
// ════════════════════════════════════════════════════════════
//  Socket.IO Event Contracts
//  Shared between NestJS gateway and React Native client
// ════════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientEvent = exports.ServerEvent = exports.SOCKET_ROOMS = void 0;
// ─── Room naming conventions ────────────────────────────────
// salon:{salonId}      — all barbers + customers in that salon
// customer:{customerId} — personal channel for a customer
// barber:{barberId}    — personal channel for a barber
// conversation:{id}    — chat room
exports.SOCKET_ROOMS = {
    salon: (salonId) => `salon:${salonId}`,
    customer: (customerId) => `customer:${customerId}`,
    barber: (barberId) => `barber:${barberId}`,
    conversation: (conversationId) => `conversation:${conversationId}`,
};
// ─── Server → Client events ────────────────────────────────
var ServerEvent;
(function (ServerEvent) {
    // Queue
    ServerEvent["QUEUE_UPDATED"] = "queue:updated";
    ServerEvent["QUEUE_ENTRY_CALLED"] = "queue:entry:called";
    ServerEvent["QUEUE_ENTRY_COMPLETED"] = "queue:entry:completed";
    ServerEvent["QUEUE_ENTRY_NO_SHOW"] = "queue:entry:noShow";
    ServerEvent["QUEUE_ENTRY_SKIPPED"] = "queue:entry:skipped";
    ServerEvent["QUEUE_POSITION_CHANGED"] = "queue:position:changed";
    // Booking
    ServerEvent["BOOKING_CONFIRMED"] = "booking:confirmed";
    ServerEvent["BOOKING_CANCELLED"] = "booking:cancelled";
    ServerEvent["BOOKING_CHECKED_IN"] = "booking:checkedIn";
    // Chat
    ServerEvent["MESSAGE_RECEIVED"] = "message:received";
    ServerEvent["MESSAGE_READ"] = "message:read";
    ServerEvent["TYPING_START"] = "typing:start";
    ServerEvent["TYPING_STOP"] = "typing:stop";
    // Notifications
    ServerEvent["NOTIFICATION"] = "notification";
    // Connection
    ServerEvent["ERROR"] = "error";
})(ServerEvent || (exports.ServerEvent = ServerEvent = {}));
// ─── Client → Server events ────────────────────────────────
var ClientEvent;
(function (ClientEvent) {
    // Queue
    ClientEvent["JOIN_SALON_QUEUE"] = "queue:join";
    ClientEvent["LEAVE_SALON_QUEUE"] = "queue:leave";
    ClientEvent["CALL_NEXT"] = "queue:callNext";
    ClientEvent["MARK_NO_SHOW"] = "queue:markNoShow";
    ClientEvent["SKIP_CUSTOMER"] = "queue:skipCustomer";
    ClientEvent["COMPLETE_SERVICE"] = "queue:completeService";
    ClientEvent["ADD_WALK_IN"] = "queue:addWalkIn";
    // Chat
    ClientEvent["JOIN_CONVERSATION"] = "chat:joinConversation";
    ClientEvent["LEAVE_CONVERSATION"] = "chat:leaveConversation";
    ClientEvent["SEND_MESSAGE"] = "chat:sendMessage";
    ClientEvent["MARK_READ"] = "chat:markRead";
    ClientEvent["TYPING"] = "chat:typing";
    // Presence
    ClientEvent["JOIN_ROOM"] = "room:join";
    ClientEvent["LEAVE_ROOM"] = "room:leave";
})(ClientEvent || (exports.ClientEvent = ClientEvent = {}));
//# sourceMappingURL=socket-events.js.map