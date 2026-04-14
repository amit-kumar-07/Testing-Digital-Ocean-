import { z } from 'zod';
import {
  UserRole,
  AuthProvider,
  BookingStatus,
  QueueEntryType,
  QueueEntryStatus,
  SalonStatus,
  DayOfWeek,
  MessageType,
  LoyaltyTierName,
  StaffRole,
  LeaveType,
  LeaveStatus,
} from './enums';

// ════════════════════════════════════════════════════════════
//  AUTH SCHEMAS
// ════════════════════════════════════════════════════════════

export const phoneSchema = z
  .string()
  .regex(/^\+[1-9]\d{7,14}$/, 'Invalid phone number (E.164 format)');

export const sendOtpSchema = z.object({
  phone: phoneSchema,
  role: z.nativeEnum(UserRole),
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z.string().length(4, 'OTP must be 4 digits'),
  role: z.nativeEnum(UserRole),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export const tokenPairSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number(),
  userId: z.string().optional(),
  role: z.nativeEnum(UserRole).optional(),
});

// ════════════════════════════════════════════════════════════
//  USER / PROFILE SCHEMAS
// ════════════════════════════════════════════════════════════

export const userBaseSchema = z.object({
  id: z.string().uuid(),
  phone: phoneSchema,
  role: z.nativeEnum(UserRole),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const customerProfileSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  avatarUrl: z.string().url().nullable().optional(),
  email: z.string().email().nullable().optional(),
  dateOfBirth: z.coerce.date().nullable().optional(),
});

export const updateCustomerProfileSchema = customerProfileSchema
  .omit({ id: true, userId: true })
  .partial();

export const barberProfileSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  salonId: z.string().uuid().nullable().optional(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  avatarUrl: z.string().url().nullable().optional(),
  bio: z.string().max(500).nullable().optional(),
  yearsOfExperience: z.number().int().min(0).optional(),
  isOwner: z.boolean().default(false),
  actsAsBarber: z.boolean().default(false),
  staffRole: z.nativeEnum(StaffRole).default(StaffRole.BARBER),
});

export const updateBarberProfileSchema = barberProfileSchema
  .omit({ id: true, userId: true })
  .partial();

// ════════════════════════════════════════════════════════════
//  SALON SCHEMAS
// ════════════════════════════════════════════════════════════

export const salonSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  address: z.string().min(1).max(200),
  city: z.string().min(1).max(100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  phone: phoneSchema.optional(),
  coverImageUrl: z.string().url().nullable().optional(),
  status: z.nativeEnum(SalonStatus),
  ownerId: z.string().uuid(),
});

export const createSalonSchema = salonSchema.omit({
  id: true,
  status: true,
  ownerId: true,
});

export const operatingHoursSchema = z.object({
  id: z.string().uuid(),
  salonId: z.string().uuid(),
  day: z.nativeEnum(DayOfWeek),
  openTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:MM format'),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:MM format'),
  isClosed: z.boolean().default(false),
});

// ════════════════════════════════════════════════════════════
//  SERVICE SCHEMAS
// ════════════════════════════════════════════════════════════

export const serviceSchema = z.object({
  id: z.string().uuid(),
  salonId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).nullable().optional(),
  durationMinutes: z.number().int().min(5).max(480),
  price: z.number().min(0),
  currency: z.string().length(3).default('SAR'),
  isActive: z.boolean().default(true),
});

export const createServiceSchema = serviceSchema.omit({
  id: true,
  salonId: true,
});

// ════════════════════════════════════════════════════════════
//  BOOKING SCHEMAS
// ════════════════════════════════════════════════════════════

export const bookingSchema = z.object({
  id: z.string().uuid(),
  customerId: z.string().uuid(),
  salonId: z.string().uuid(),
  barberId: z.string().uuid(),
  serviceId: z.string().uuid(),
  status: z.nativeEnum(BookingStatus),
  scheduledAt: z.coerce.date(),
  notes: z.string().max(500).nullable().optional(),
  createdAt: z.coerce.date(),
});

export const createBookingSchema = z.object({
  salonId: z.string().uuid(),
  barberId: z.string().uuid().optional(), // Optional — if omitted, backend auto-assigns
  serviceId: z.string().uuid(),
  scheduledAt: z.coerce.date(),
  notes: z.string().max(500).optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().max(500).optional(),
});

// ════════════════════════════════════════════════════════════
//  QUEUE SCHEMAS (MVP FOCUS)
// ════════════════════════════════════════════════════════════

export const queueEntrySchema = z.object({
  id: z.string().uuid(),
  salonId: z.string().uuid(),
  barberId: z.string().uuid(),
  customerId: z.string().uuid().nullable().optional(),
  bookingId: z.string().uuid().nullable().optional(),
  type: z.nativeEnum(QueueEntryType),
  status: z.nativeEnum(QueueEntryStatus),
  position: z.number().int().min(0),
  customerName: z.string().min(1).max(100),
  customerPhone: phoneSchema.optional(),
  serviceName: z.string().min(1),
  estimatedWaitMinutes: z.number().int().min(0).nullable().optional(),
  calledAt: z.coerce.date().nullable().optional(),
  startedAt: z.coerce.date().nullable().optional(),
  completedAt: z.coerce.date().nullable().optional(),
  createdAt: z.coerce.date(),
});

export const addWalkInSchema = z.object({
  barberId: z.string().uuid().optional(),
  customerName: z.string().min(1).max(100),
  customerPhone: phoneSchema.optional(),
  serviceId: z.string().uuid(),
});

// Customer joins queue (no booking yet - booking created when service starts)
export const joinQueueSchema = z.object({
  barberId: z.string().uuid().optional(), // Optional - if not provided, first available barber is assigned
  serviceId: z.string().uuid(),
  serviceIds: z.array(z.string().uuid()).optional(), // Optional array for multi-service
});

export const callNextSchema = z.object({
  queueEntryId: z.string().uuid(),
});

export const markNoShowSchema = z.object({
  queueEntryId: z.string().uuid(),
});

export const skipCustomerSchema = z.object({
  queueEntryId: z.string().uuid(),
  reason: z.string().max(500).optional(),
});

export const reassignQueueEntrySchema = z.object({
  queueEntryId: z.string().uuid(),
  toBarberId: z.string().uuid(),
});

export const checkInSchema = z.object({
  bookingId: z.string().uuid(),
  verificationCode: z.string().length(6),
});

export const startServiceSchema = z.object({
  queueEntryId: z.string().uuid(),
});

export const completeServiceSchema = z.object({
  queueEntryId: z.string().uuid(),
});

// ════════════════════════════════════════════════════════════
//  CHAT SCHEMAS
// ════════════════════════════════════════════════════════════

export const chatMessageSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid(),
  type: z.nativeEnum(MessageType),
  content: z.string().min(1).max(2000),
  createdAt: z.coerce.date(),
  readAt: z.coerce.date().nullable().optional(),
});

export const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1).max(2000),
  type: z.nativeEnum(MessageType).default(MessageType.TEXT),
});

export const broadcastSchema = z.object({
  id: z.string().uuid(),
  salonId: z.string().uuid(),
  title: z.string().min(1).max(100),
  message: z.string().min(1).max(2000),
  sentAt: z.coerce.date(),
  recipientCount: z.number().int().min(0),
});

export const createBroadcastSchema = z.object({
  title: z.string().min(1).max(100),
  message: z.string().min(1).max(2000),
});

// ════════════════════════════════════════════════════════════
//  REVIEW SCHEMAS
// ════════════════════════════════════════════════════════════

export const reviewSchema = z.object({
  id: z.string().uuid(),
  customerId: z.string().uuid(),
  barberId: z.string().uuid(),
  salonId: z.string().uuid(),
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).nullable().optional(),
  createdAt: z.coerce.date(),
});

export const createReviewSchema = z.object({
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

// ════════════════════════════════════════════════════════════
//  LOYALTY SCHEMAS
// ════════════════════════════════════════════════════════════

export const loyaltyAccountSchema = z.object({
  id: z.string().uuid(),
  customerId: z.string().uuid(),
  salonId: z.string().uuid(),
  points: z.number().int().min(0),
  tier: z.nativeEnum(LoyaltyTierName),
  visits: z.number().int().min(0),
});

// ════════════════════════════════════════════════════════════
//  PAGINATION / API RESPONSE SCHEMAS
// ════════════════════════════════════════════════════════════

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const paginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number().int(),
    page: z.number().int(),
    limit: z.number().int(),
    totalPages: z.number().int(),
  });

export const apiErrorSchema = z.object({
  statusCode: z.number().int(),
  message: z.string(),
  error: z.string().optional(),
  details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
});

// ════════════════════════════════════════════════════════════
//  LEAVE REQUEST SCHEMAS
// ════════════════════════════════════════════════════════════

export const leaveRequestSchema = z.object({
  id: z.string().uuid(),
  barberId: z.string().uuid(),
  salonId: z.string().uuid(),
  type: z.nativeEnum(LeaveType),
  status: z.nativeEnum(LeaveStatus),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().max(500).nullable().optional(),
  reviewedBy: z.string().uuid().nullable().optional(),
  reviewNote: z.string().max(500).nullable().optional(),
  reviewedAt: z.coerce.date().nullable().optional(),
  createdAt: z.coerce.date(),
});

export const createLeaveRequestSchema = z.object({
  type: z.nativeEnum(LeaveType),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().max(500).optional(),
});

export const reviewLeaveRequestSchema = z.object({
  note: z.string().max(500).optional(),
});

export const updateStaffSchema = z.object({
  staffRole: z.nativeEnum(StaffRole).optional(),
  isAvailable: z.boolean().optional(),
  specialties: z.array(z.string()).optional(),
  workingDays: z.array(z.string()).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});
