import { z } from 'zod';
import * as schemas from './schemas';

// ════════════════════════════════════════════════════════════
//  Inferred Types from Zod Schemas
//  Single source of truth — used by both API and Mobile
// ════════════════════════════════════════════════════════════

// ─── Auth ───────────────────────────────────────────────────
export type SendOtpDto = z.infer<typeof schemas.sendOtpSchema>;
export type VerifyOtpDto = z.infer<typeof schemas.verifyOtpSchema>;
export type RefreshTokenDto = z.infer<typeof schemas.refreshTokenSchema>;
export type TokenPair = z.infer<typeof schemas.tokenPairSchema>;

// ─── User / Profile ────────────────────────────────────────
export type User = z.infer<typeof schemas.userBaseSchema>;
export type CustomerProfile = z.infer<typeof schemas.customerProfileSchema>;
export type UpdateCustomerProfileDto = z.infer<typeof schemas.updateCustomerProfileSchema>;
export type BarberProfile = z.infer<typeof schemas.barberProfileSchema>;
export type UpdateBarberProfileDto = z.infer<typeof schemas.updateBarberProfileSchema>;

// ─── Salon ──────────────────────────────────────────────────
export type Salon = z.infer<typeof schemas.salonSchema>;
export type CreateSalonDto = z.infer<typeof schemas.createSalonSchema>;
export type OperatingHours = z.infer<typeof schemas.operatingHoursSchema>;

// ─── Service ────────────────────────────────────────────────
export type Service = z.infer<typeof schemas.serviceSchema>;
export type CreateServiceDto = z.infer<typeof schemas.createServiceSchema>;

// ─── Booking ────────────────────────────────────────────────
export type Booking = z.infer<typeof schemas.bookingSchema>;
export type CreateBookingDto = z.infer<typeof schemas.createBookingSchema>;
export type CancelBookingDto = z.infer<typeof schemas.cancelBookingSchema>;

// ─── Queue ──────────────────────────────────────────────────
export type QueueEntry = z.infer<typeof schemas.queueEntrySchema>;
export type AddWalkInDto = z.infer<typeof schemas.addWalkInSchema>;
export type CallNextDto = z.infer<typeof schemas.callNextSchema>;
export type MarkNoShowDto = z.infer<typeof schemas.markNoShowSchema>;
export type SkipCustomerDto = z.infer<typeof schemas.skipCustomerSchema>;
export type CheckInDto = z.infer<typeof schemas.checkInSchema>;
export type ReassignQueueEntryDto = z.infer<typeof schemas.reassignQueueEntrySchema>;

// ─── Leave ─────────────────────────────────────────────
export type LeaveRequest = z.infer<typeof schemas.leaveRequestSchema>;
export type CreateLeaveRequestDto = z.infer<typeof schemas.createLeaveRequestSchema>;
export type ReviewLeaveRequestDto = z.infer<typeof schemas.reviewLeaveRequestSchema>;
export type UpdateStaffDto = z.infer<typeof schemas.updateStaffSchema>;

// ─── Chat ───────────────────────────────────────────────────
export type ChatMessage = z.infer<typeof schemas.chatMessageSchema>;
export type SendMessageDto = z.infer<typeof schemas.sendMessageSchema>;
export type Broadcast = z.infer<typeof schemas.broadcastSchema>;
export type CreateBroadcastDto = z.infer<typeof schemas.createBroadcastSchema>;

// ─── Review ─────────────────────────────────────────────────
export type Review = z.infer<typeof schemas.reviewSchema>;
export type CreateReviewDto = z.infer<typeof schemas.createReviewSchema>;

// ─── Loyalty ────────────────────────────────────────────────
export type LoyaltyAccount = z.infer<typeof schemas.loyaltyAccountSchema>;

// ─── Pagination / API ───────────────────────────────────────
export type PaginationQuery = z.infer<typeof schemas.paginationQuerySchema>;
export type ApiError = z.infer<typeof schemas.apiErrorSchema>;

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── JWT Payload (used in API guards) ──────────────────────
export interface JwtPayload {
  sub: string;        // user ID
  role: string;       // UserRole
  phone: string;
  iat?: number;
  exp?: number;
}

// ─── Socket auth handshake ─────────────────────────────────
export interface SocketAuthPayload {
  token: string;
}
