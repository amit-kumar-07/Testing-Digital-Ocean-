"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoyaltyTierName = exports.NotificationType = exports.MessageType = exports.DayOfWeek = exports.SalonStatus = exports.QueueEntryStatus = exports.QueueEntryType = exports.BookingStatus = exports.AuthProvider = exports.UserRole = void 0;
// ─── User / Auth Enums ──────────────────────────────────────
var UserRole;
(function (UserRole) {
    UserRole["CUSTOMER"] = "CUSTOMER";
    UserRole["BARBER"] = "BARBER";
    UserRole["OWNER"] = "OWNER";
    UserRole["ADMIN"] = "ADMIN";
})(UserRole || (exports.UserRole = UserRole = {}));
var AuthProvider;
(function (AuthProvider) {
    AuthProvider["PHONE"] = "PHONE";
    AuthProvider["GOOGLE"] = "GOOGLE";
    AuthProvider["APPLE"] = "APPLE";
})(AuthProvider || (exports.AuthProvider = AuthProvider = {}));
// ─── Booking / Queue Enums ──────────────────────────────────
var BookingStatus;
(function (BookingStatus) {
    BookingStatus["PENDING"] = "PENDING";
    BookingStatus["CONFIRMED"] = "CONFIRMED";
    BookingStatus["CHECKED_IN"] = "CHECKED_IN";
    BookingStatus["IN_PROGRESS"] = "IN_PROGRESS";
    BookingStatus["COMPLETED"] = "COMPLETED";
    BookingStatus["CANCELLED"] = "CANCELLED";
    BookingStatus["NO_SHOW"] = "NO_SHOW";
})(BookingStatus || (exports.BookingStatus = BookingStatus = {}));
var QueueEntryType;
(function (QueueEntryType) {
    QueueEntryType["BOOKING"] = "BOOKING";
    QueueEntryType["WALK_IN"] = "WALK_IN";
})(QueueEntryType || (exports.QueueEntryType = QueueEntryType = {}));
var QueueEntryStatus;
(function (QueueEntryStatus) {
    QueueEntryStatus["WAITING"] = "WAITING";
    QueueEntryStatus["CALLED"] = "CALLED";
    QueueEntryStatus["IN_CHAIR"] = "IN_CHAIR";
    QueueEntryStatus["COMPLETED"] = "COMPLETED";
    QueueEntryStatus["SKIPPED"] = "SKIPPED";
    QueueEntryStatus["NO_SHOW"] = "NO_SHOW";
})(QueueEntryStatus || (exports.QueueEntryStatus = QueueEntryStatus = {}));
// ─── Salon / Service Enums ──────────────────────────────────
var SalonStatus;
(function (SalonStatus) {
    SalonStatus["ONBOARDING"] = "ONBOARDING";
    SalonStatus["ACTIVE"] = "ACTIVE";
    SalonStatus["SUSPENDED"] = "SUSPENDED";
})(SalonStatus || (exports.SalonStatus = SalonStatus = {}));
var DayOfWeek;
(function (DayOfWeek) {
    DayOfWeek["MONDAY"] = "MONDAY";
    DayOfWeek["TUESDAY"] = "TUESDAY";
    DayOfWeek["WEDNESDAY"] = "WEDNESDAY";
    DayOfWeek["THURSDAY"] = "THURSDAY";
    DayOfWeek["FRIDAY"] = "FRIDAY";
    DayOfWeek["SATURDAY"] = "SATURDAY";
    DayOfWeek["SUNDAY"] = "SUNDAY";
})(DayOfWeek || (exports.DayOfWeek = DayOfWeek = {}));
// ─── Chat / Notification Enums ──────────────────────────────
var MessageType;
(function (MessageType) {
    MessageType["TEXT"] = "TEXT";
    MessageType["IMAGE"] = "IMAGE";
    MessageType["SYSTEM"] = "SYSTEM";
    MessageType["BROADCAST"] = "BROADCAST";
})(MessageType || (exports.MessageType = MessageType = {}));
var NotificationType;
(function (NotificationType) {
    NotificationType["BOOKING_CONFIRMED"] = "BOOKING_CONFIRMED";
    NotificationType["BOOKING_CANCELLED"] = "BOOKING_CANCELLED";
    NotificationType["QUEUE_CALLED"] = "QUEUE_CALLED";
    NotificationType["QUEUE_UPDATED"] = "QUEUE_UPDATED";
    NotificationType["CHAT_MESSAGE"] = "CHAT_MESSAGE";
    NotificationType["BROADCAST"] = "BROADCAST";
    NotificationType["REVIEW_RECEIVED"] = "REVIEW_RECEIVED";
    NotificationType["LOYALTY_REWARD"] = "LOYALTY_REWARD";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
// ─── Review / Loyalty Enums ─────────────────────────────────
var LoyaltyTierName;
(function (LoyaltyTierName) {
    LoyaltyTierName["BRONZE"] = "BRONZE";
    LoyaltyTierName["SILVER"] = "SILVER";
    LoyaltyTierName["GOLD"] = "GOLD";
    LoyaltyTierName["PLATINUM"] = "PLATINUM";
})(LoyaltyTierName || (exports.LoyaltyTierName = LoyaltyTierName = {}));
//# sourceMappingURL=enums.js.map