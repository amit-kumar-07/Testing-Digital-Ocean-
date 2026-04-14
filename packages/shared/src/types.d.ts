import { z } from 'zod';
import * as schemas from './schemas';
export type SendOtpDto = z.infer<typeof schemas.sendOtpSchema>;
export type VerifyOtpDto = z.infer<typeof schemas.verifyOtpSchema>;
export type RefreshTokenDto = z.infer<typeof schemas.refreshTokenSchema>;
export type TokenPair = z.infer<typeof schemas.tokenPairSchema>;
export type User = z.infer<typeof schemas.userBaseSchema>;
export type CustomerProfile = z.infer<typeof schemas.customerProfileSchema>;
export type UpdateCustomerProfileDto = z.infer<typeof schemas.updateCustomerProfileSchema>;
export type BarberProfile = z.infer<typeof schemas.barberProfileSchema>;
export type UpdateBarberProfileDto = z.infer<typeof schemas.updateBarberProfileSchema>;
export type Salon = z.infer<typeof schemas.salonSchema>;
export type CreateSalonDto = z.infer<typeof schemas.createSalonSchema>;
export type OperatingHours = z.infer<typeof schemas.operatingHoursSchema>;
export type Service = z.infer<typeof schemas.serviceSchema>;
export type CreateServiceDto = z.infer<typeof schemas.createServiceSchema>;
export type Booking = z.infer<typeof schemas.bookingSchema>;
export type CreateBookingDto = z.infer<typeof schemas.createBookingSchema>;
export type CancelBookingDto = z.infer<typeof schemas.cancelBookingSchema>;
export type QueueEntry = z.infer<typeof schemas.queueEntrySchema>;
export type AddWalkInDto = z.infer<typeof schemas.addWalkInSchema>;
export type CallNextDto = z.infer<typeof schemas.callNextSchema>;
export type MarkNoShowDto = z.infer<typeof schemas.markNoShowSchema>;
export type SkipCustomerDto = z.infer<typeof schemas.skipCustomerSchema>;
export type CheckInDto = z.infer<typeof schemas.checkInSchema>;
export type ChatMessage = z.infer<typeof schemas.chatMessageSchema>;
export type SendMessageDto = z.infer<typeof schemas.sendMessageSchema>;
export type Broadcast = z.infer<typeof schemas.broadcastSchema>;
export type CreateBroadcastDto = z.infer<typeof schemas.createBroadcastSchema>;
export type Review = z.infer<typeof schemas.reviewSchema>;
export type CreateReviewDto = z.infer<typeof schemas.createReviewSchema>;
export type LoyaltyAccount = z.infer<typeof schemas.loyaltyAccountSchema>;
export type PaginationQuery = z.infer<typeof schemas.paginationQuerySchema>;
export type ApiError = z.infer<typeof schemas.apiErrorSchema>;
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
export interface JwtPayload {
    sub: string;
    role: string;
    phone: string;
    iat?: number;
    exp?: number;
}
export interface SocketAuthPayload {
    token: string;
}
//# sourceMappingURL=types.d.ts.map