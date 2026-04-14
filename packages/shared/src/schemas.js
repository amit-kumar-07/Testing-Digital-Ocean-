"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiErrorSchema = exports.paginatedResponseSchema = exports.paginationQuerySchema = exports.loyaltyAccountSchema = exports.createReviewSchema = exports.reviewSchema = exports.createBroadcastSchema = exports.broadcastSchema = exports.sendMessageSchema = exports.chatMessageSchema = exports.checkInSchema = exports.skipCustomerSchema = exports.markNoShowSchema = exports.callNextSchema = exports.addWalkInSchema = exports.queueEntrySchema = exports.cancelBookingSchema = exports.createBookingSchema = exports.bookingSchema = exports.createServiceSchema = exports.serviceSchema = exports.operatingHoursSchema = exports.createSalonSchema = exports.salonSchema = exports.updateBarberProfileSchema = exports.barberProfileSchema = exports.updateCustomerProfileSchema = exports.customerProfileSchema = exports.userBaseSchema = exports.tokenPairSchema = exports.refreshTokenSchema = exports.verifyOtpSchema = exports.sendOtpSchema = exports.phoneSchema = void 0;
const zod_1 = require("zod");
const enums_1 = require("./enums");
// ════════════════════════════════════════════════════════════
//  AUTH SCHEMAS
// ════════════════════════════════════════════════════════════
exports.phoneSchema = zod_1.z
    .string()
    .regex(/^\+[1-9]\d{7,14}$/, 'Invalid phone number (E.164 format)');
exports.sendOtpSchema = zod_1.z.object({
    phone: exports.phoneSchema,
    role: zod_1.z.nativeEnum(enums_1.UserRole),
});
exports.verifyOtpSchema = zod_1.z.object({
    phone: exports.phoneSchema,
    code: zod_1.z.string().length(4, 'OTP must be 4 digits'),
    role: zod_1.z.nativeEnum(enums_1.UserRole),
});
exports.refreshTokenSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(1),
});
exports.tokenPairSchema = zod_1.z.object({
    accessToken: zod_1.z.string(),
    refreshToken: zod_1.z.string(),
    expiresIn: zod_1.z.number(),
    userId: zod_1.z.string().optional(),
    role: zod_1.z.nativeEnum(enums_1.UserRole).optional(),
});
// ════════════════════════════════════════════════════════════
//  USER / PROFILE SCHEMAS
// ════════════════════════════════════════════════════════════
exports.userBaseSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    phone: exports.phoneSchema,
    role: zod_1.z.nativeEnum(enums_1.UserRole),
    createdAt: zod_1.z.coerce.date(),
    updatedAt: zod_1.z.coerce.date(),
});
exports.customerProfileSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    userId: zod_1.z.string().uuid(),
    firstName: zod_1.z.string().min(1).max(50),
    lastName: zod_1.z.string().min(1).max(50),
    avatarUrl: zod_1.z.string().url().nullable().optional(),
    email: zod_1.z.string().email().nullable().optional(),
    dateOfBirth: zod_1.z.coerce.date().nullable().optional(),
});
exports.updateCustomerProfileSchema = exports.customerProfileSchema
    .omit({ id: true, userId: true })
    .partial();
exports.barberProfileSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    userId: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid().nullable().optional(),
    firstName: zod_1.z.string().min(1).max(50),
    lastName: zod_1.z.string().min(1).max(50),
    avatarUrl: zod_1.z.string().url().nullable().optional(),
    bio: zod_1.z.string().max(500).nullable().optional(),
    yearsOfExperience: zod_1.z.number().int().min(0).optional(),
    isOwner: zod_1.z.boolean().default(false),
});
exports.updateBarberProfileSchema = exports.barberProfileSchema
    .omit({ id: true, userId: true })
    .partial();
// ════════════════════════════════════════════════════════════
//  SALON SCHEMAS
// ════════════════════════════════════════════════════════════
exports.salonSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    name: zod_1.z.string().min(1).max(100),
    address: zod_1.z.string().min(1).max(200),
    city: zod_1.z.string().min(1).max(100),
    latitude: zod_1.z.number().min(-90).max(90),
    longitude: zod_1.z.number().min(-180).max(180),
    phone: exports.phoneSchema.optional(),
    coverImageUrl: zod_1.z.string().url().nullable().optional(),
    status: zod_1.z.nativeEnum(enums_1.SalonStatus),
    ownerId: zod_1.z.string().uuid(),
});
exports.createSalonSchema = exports.salonSchema.omit({
    id: true,
    status: true,
    ownerId: true,
});
exports.operatingHoursSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid(),
    day: zod_1.z.nativeEnum(enums_1.DayOfWeek),
    openTime: zod_1.z.string().regex(/^\d{2}:\d{2}$/, 'HH:MM format'),
    closeTime: zod_1.z.string().regex(/^\d{2}:\d{2}$/, 'HH:MM format'),
    isClosed: zod_1.z.boolean().default(false),
});
// ════════════════════════════════════════════════════════════
//  SERVICE SCHEMAS
// ════════════════════════════════════════════════════════════
exports.serviceSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid(),
    name: zod_1.z.string().min(1).max(100),
    description: zod_1.z.string().max(500).nullable().optional(),
    durationMinutes: zod_1.z.number().int().min(5).max(480),
    price: zod_1.z.number().min(0),
    currency: zod_1.z.string().length(3).default('SAR'),
    isActive: zod_1.z.boolean().default(true),
});
exports.createServiceSchema = exports.serviceSchema.omit({
    id: true,
    salonId: true,
});
// ════════════════════════════════════════════════════════════
//  BOOKING SCHEMAS
// ════════════════════════════════════════════════════════════
exports.bookingSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    customerId: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid(),
    barberId: zod_1.z.string().uuid(),
    serviceId: zod_1.z.string().uuid(),
    status: zod_1.z.nativeEnum(enums_1.BookingStatus),
    scheduledAt: zod_1.z.coerce.date(),
    notes: zod_1.z.string().max(500).nullable().optional(),
    createdAt: zod_1.z.coerce.date(),
});
exports.createBookingSchema = zod_1.z.object({
    salonId: zod_1.z.string().uuid(),
    barberId: zod_1.z.string().uuid(),
    serviceId: zod_1.z.string().uuid(),
    scheduledAt: zod_1.z.coerce.date(),
    notes: zod_1.z.string().max(500).optional(),
});
exports.cancelBookingSchema = zod_1.z.object({
    reason: zod_1.z.string().max(500).optional(),
});
// ════════════════════════════════════════════════════════════
//  QUEUE SCHEMAS (MVP FOCUS)
// ════════════════════════════════════════════════════════════
exports.queueEntrySchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid(),
    barberId: zod_1.z.string().uuid(),
    customerId: zod_1.z.string().uuid().nullable().optional(),
    bookingId: zod_1.z.string().uuid().nullable().optional(),
    type: zod_1.z.nativeEnum(enums_1.QueueEntryType),
    status: zod_1.z.nativeEnum(enums_1.QueueEntryStatus),
    position: zod_1.z.number().int().min(0),
    customerName: zod_1.z.string().min(1).max(100),
    customerPhone: exports.phoneSchema.optional(),
    serviceName: zod_1.z.string().min(1),
    estimatedWaitMinutes: zod_1.z.number().int().min(0).nullable().optional(),
    calledAt: zod_1.z.coerce.date().nullable().optional(),
    startedAt: zod_1.z.coerce.date().nullable().optional(),
    completedAt: zod_1.z.coerce.date().nullable().optional(),
    createdAt: zod_1.z.coerce.date(),
});
exports.addWalkInSchema = zod_1.z.object({
    barberId: zod_1.z.string().uuid(),
    customerName: zod_1.z.string().min(1).max(100),
    customerPhone: exports.phoneSchema.optional(),
    serviceId: zod_1.z.string().uuid(),
});
exports.callNextSchema = zod_1.z.object({
    queueEntryId: zod_1.z.string().uuid(),
});
exports.markNoShowSchema = zod_1.z.object({
    queueEntryId: zod_1.z.string().uuid(),
});
exports.skipCustomerSchema = zod_1.z.object({
    queueEntryId: zod_1.z.string().uuid(),
    reason: zod_1.z.string().max(500).optional(),
});
exports.checkInSchema = zod_1.z.object({
    bookingId: zod_1.z.string().uuid(),
    verificationCode: zod_1.z.string().length(6),
});
// ════════════════════════════════════════════════════════════
//  CHAT SCHEMAS
// ════════════════════════════════════════════════════════════
exports.chatMessageSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    conversationId: zod_1.z.string().uuid(),
    senderId: zod_1.z.string().uuid(),
    type: zod_1.z.nativeEnum(enums_1.MessageType),
    content: zod_1.z.string().min(1).max(2000),
    createdAt: zod_1.z.coerce.date(),
    readAt: zod_1.z.coerce.date().nullable().optional(),
});
exports.sendMessageSchema = zod_1.z.object({
    conversationId: zod_1.z.string().uuid(),
    content: zod_1.z.string().min(1).max(2000),
    type: zod_1.z.nativeEnum(enums_1.MessageType).default(enums_1.MessageType.TEXT),
});
exports.broadcastSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid(),
    title: zod_1.z.string().min(1).max(100),
    message: zod_1.z.string().min(1).max(2000),
    sentAt: zod_1.z.coerce.date(),
    recipientCount: zod_1.z.number().int().min(0),
});
exports.createBroadcastSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).max(100),
    message: zod_1.z.string().min(1).max(2000),
});
// ════════════════════════════════════════════════════════════
//  REVIEW SCHEMAS
// ════════════════════════════════════════════════════════════
exports.reviewSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    customerId: zod_1.z.string().uuid(),
    barberId: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid(),
    bookingId: zod_1.z.string().uuid(),
    rating: zod_1.z.number().int().min(1).max(5),
    comment: zod_1.z.string().max(1000).nullable().optional(),
    createdAt: zod_1.z.coerce.date(),
});
exports.createReviewSchema = zod_1.z.object({
    bookingId: zod_1.z.string().uuid(),
    rating: zod_1.z.number().int().min(1).max(5),
    comment: zod_1.z.string().max(1000).optional(),
});
// ════════════════════════════════════════════════════════════
//  LOYALTY SCHEMAS
// ════════════════════════════════════════════════════════════
exports.loyaltyAccountSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    customerId: zod_1.z.string().uuid(),
    salonId: zod_1.z.string().uuid(),
    points: zod_1.z.number().int().min(0),
    tier: zod_1.z.nativeEnum(enums_1.LoyaltyTierName),
    visits: zod_1.z.number().int().min(0),
});
// ════════════════════════════════════════════════════════════
//  PAGINATION / API RESPONSE SCHEMAS
// ════════════════════════════════════════════════════════════
exports.paginationQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
const paginatedResponseSchema = (itemSchema) => zod_1.z.object({
    items: zod_1.z.array(itemSchema),
    total: zod_1.z.number().int(),
    page: zod_1.z.number().int(),
    limit: zod_1.z.number().int(),
    totalPages: zod_1.z.number().int(),
});
exports.paginatedResponseSchema = paginatedResponseSchema;
exports.apiErrorSchema = zod_1.z.object({
    statusCode: zod_1.z.number().int(),
    message: zod_1.z.string(),
    error: zod_1.z.string().optional(),
    details: zod_1.z.array(zod_1.z.object({ field: zod_1.z.string(), message: zod_1.z.string() })).optional(),
});
//# sourceMappingURL=schemas.js.map