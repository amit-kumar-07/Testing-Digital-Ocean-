import { z } from 'zod';
import { UserRole, BookingStatus, QueueEntryType, QueueEntryStatus, SalonStatus, DayOfWeek, MessageType, LoyaltyTierName } from './enums';
export declare const phoneSchema: z.ZodString;
export declare const sendOtpSchema: z.ZodObject<{
    phone: z.ZodString;
    role: z.ZodNativeEnum<typeof UserRole>;
}, "strip", z.ZodTypeAny, {
    phone: string;
    role: UserRole;
}, {
    phone: string;
    role: UserRole;
}>;
export declare const verifyOtpSchema: z.ZodObject<{
    phone: z.ZodString;
    code: z.ZodString;
    role: z.ZodNativeEnum<typeof UserRole>;
}, "strip", z.ZodTypeAny, {
    phone: string;
    role: UserRole;
    code: string;
}, {
    phone: string;
    role: UserRole;
    code: string;
}>;
export declare const refreshTokenSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
}, {
    refreshToken: string;
}>;
export declare const tokenPairSchema: z.ZodObject<{
    accessToken: z.ZodString;
    refreshToken: z.ZodString;
    expiresIn: z.ZodNumber;
    userId: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodNativeEnum<typeof UserRole>>;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
    accessToken: string;
    expiresIn: number;
    role?: UserRole | undefined;
    userId?: string | undefined;
}, {
    refreshToken: string;
    accessToken: string;
    expiresIn: number;
    role?: UserRole | undefined;
    userId?: string | undefined;
}>;
export declare const userBaseSchema: z.ZodObject<{
    id: z.ZodString;
    phone: z.ZodString;
    role: z.ZodNativeEnum<typeof UserRole>;
    createdAt: z.ZodDate;
    updatedAt: z.ZodDate;
}, "strip", z.ZodTypeAny, {
    phone: string;
    role: UserRole;
    id: string;
    createdAt: Date;
    updatedAt: Date;
}, {
    phone: string;
    role: UserRole;
    id: string;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare const customerProfileSchema: z.ZodObject<{
    id: z.ZodString;
    userId: z.ZodString;
    firstName: z.ZodString;
    lastName: z.ZodString;
    avatarUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    dateOfBirth: z.ZodOptional<z.ZodNullable<z.ZodDate>>;
}, "strip", z.ZodTypeAny, {
    userId: string;
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null | undefined;
    email?: string | null | undefined;
    dateOfBirth?: Date | null | undefined;
}, {
    userId: string;
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null | undefined;
    email?: string | null | undefined;
    dateOfBirth?: Date | null | undefined;
}>;
export declare const updateCustomerProfileSchema: z.ZodObject<{
    firstName: z.ZodOptional<z.ZodString>;
    lastName: z.ZodOptional<z.ZodString>;
    avatarUrl: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    email: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    dateOfBirth: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodDate>>>;
}, "strip", z.ZodTypeAny, {
    firstName?: string | undefined;
    lastName?: string | undefined;
    avatarUrl?: string | null | undefined;
    email?: string | null | undefined;
    dateOfBirth?: Date | null | undefined;
}, {
    firstName?: string | undefined;
    lastName?: string | undefined;
    avatarUrl?: string | null | undefined;
    email?: string | null | undefined;
    dateOfBirth?: Date | null | undefined;
}>;
export declare const barberProfileSchema: z.ZodObject<{
    id: z.ZodString;
    userId: z.ZodString;
    salonId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    firstName: z.ZodString;
    lastName: z.ZodString;
    avatarUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    bio: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    yearsOfExperience: z.ZodOptional<z.ZodNumber>;
    isOwner: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    userId: string;
    id: string;
    firstName: string;
    lastName: string;
    isOwner: boolean;
    avatarUrl?: string | null | undefined;
    salonId?: string | null | undefined;
    bio?: string | null | undefined;
    yearsOfExperience?: number | undefined;
}, {
    userId: string;
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null | undefined;
    salonId?: string | null | undefined;
    bio?: string | null | undefined;
    yearsOfExperience?: number | undefined;
    isOwner?: boolean | undefined;
}>;
export declare const updateBarberProfileSchema: z.ZodObject<{
    firstName: z.ZodOptional<z.ZodString>;
    lastName: z.ZodOptional<z.ZodString>;
    avatarUrl: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    salonId: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    bio: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    yearsOfExperience: z.ZodOptional<z.ZodOptional<z.ZodNumber>>;
    isOwner: z.ZodOptional<z.ZodDefault<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    firstName?: string | undefined;
    lastName?: string | undefined;
    avatarUrl?: string | null | undefined;
    salonId?: string | null | undefined;
    bio?: string | null | undefined;
    yearsOfExperience?: number | undefined;
    isOwner?: boolean | undefined;
}, {
    firstName?: string | undefined;
    lastName?: string | undefined;
    avatarUrl?: string | null | undefined;
    salonId?: string | null | undefined;
    bio?: string | null | undefined;
    yearsOfExperience?: number | undefined;
    isOwner?: boolean | undefined;
}>;
export declare const salonSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    address: z.ZodString;
    city: z.ZodString;
    latitude: z.ZodNumber;
    longitude: z.ZodNumber;
    phone: z.ZodOptional<z.ZodString>;
    coverImageUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodNativeEnum<typeof SalonStatus>;
    ownerId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    status: SalonStatus;
    id: string;
    name: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
    ownerId: string;
    phone?: string | undefined;
    coverImageUrl?: string | null | undefined;
}, {
    status: SalonStatus;
    id: string;
    name: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
    ownerId: string;
    phone?: string | undefined;
    coverImageUrl?: string | null | undefined;
}>;
export declare const createSalonSchema: z.ZodObject<Omit<{
    id: z.ZodString;
    name: z.ZodString;
    address: z.ZodString;
    city: z.ZodString;
    latitude: z.ZodNumber;
    longitude: z.ZodNumber;
    phone: z.ZodOptional<z.ZodString>;
    coverImageUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodNativeEnum<typeof SalonStatus>;
    ownerId: z.ZodString;
}, "status" | "id" | "ownerId">, "strip", z.ZodTypeAny, {
    name: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
    phone?: string | undefined;
    coverImageUrl?: string | null | undefined;
}, {
    name: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
    phone?: string | undefined;
    coverImageUrl?: string | null | undefined;
}>;
export declare const operatingHoursSchema: z.ZodObject<{
    id: z.ZodString;
    salonId: z.ZodString;
    day: z.ZodNativeEnum<typeof DayOfWeek>;
    openTime: z.ZodString;
    closeTime: z.ZodString;
    isClosed: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    id: string;
    salonId: string;
    day: DayOfWeek;
    openTime: string;
    closeTime: string;
    isClosed: boolean;
}, {
    id: string;
    salonId: string;
    day: DayOfWeek;
    openTime: string;
    closeTime: string;
    isClosed?: boolean | undefined;
}>;
export declare const serviceSchema: z.ZodObject<{
    id: z.ZodString;
    salonId: z.ZodString;
    name: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    durationMinutes: z.ZodNumber;
    price: z.ZodNumber;
    currency: z.ZodDefault<z.ZodString>;
    isActive: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    id: string;
    salonId: string;
    name: string;
    durationMinutes: number;
    price: number;
    currency: string;
    isActive: boolean;
    description?: string | null | undefined;
}, {
    id: string;
    salonId: string;
    name: string;
    durationMinutes: number;
    price: number;
    description?: string | null | undefined;
    currency?: string | undefined;
    isActive?: boolean | undefined;
}>;
export declare const createServiceSchema: z.ZodObject<Omit<{
    id: z.ZodString;
    salonId: z.ZodString;
    name: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    durationMinutes: z.ZodNumber;
    price: z.ZodNumber;
    currency: z.ZodDefault<z.ZodString>;
    isActive: z.ZodDefault<z.ZodBoolean>;
}, "id" | "salonId">, "strip", z.ZodTypeAny, {
    name: string;
    durationMinutes: number;
    price: number;
    currency: string;
    isActive: boolean;
    description?: string | null | undefined;
}, {
    name: string;
    durationMinutes: number;
    price: number;
    description?: string | null | undefined;
    currency?: string | undefined;
    isActive?: boolean | undefined;
}>;
export declare const bookingSchema: z.ZodObject<{
    id: z.ZodString;
    customerId: z.ZodString;
    salonId: z.ZodString;
    barberId: z.ZodString;
    serviceId: z.ZodString;
    status: z.ZodNativeEnum<typeof BookingStatus>;
    scheduledAt: z.ZodDate;
    notes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    createdAt: z.ZodDate;
}, "strip", z.ZodTypeAny, {
    status: BookingStatus;
    id: string;
    createdAt: Date;
    salonId: string;
    customerId: string;
    barberId: string;
    serviceId: string;
    scheduledAt: Date;
    notes?: string | null | undefined;
}, {
    status: BookingStatus;
    id: string;
    createdAt: Date;
    salonId: string;
    customerId: string;
    barberId: string;
    serviceId: string;
    scheduledAt: Date;
    notes?: string | null | undefined;
}>;
export declare const createBookingSchema: z.ZodObject<{
    salonId: z.ZodString;
    barberId: z.ZodString;
    serviceId: z.ZodString;
    scheduledAt: z.ZodDate;
    notes: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    salonId: string;
    barberId: string;
    serviceId: string;
    scheduledAt: Date;
    notes?: string | undefined;
}, {
    salonId: string;
    barberId: string;
    serviceId: string;
    scheduledAt: Date;
    notes?: string | undefined;
}>;
export declare const cancelBookingSchema: z.ZodObject<{
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    reason?: string | undefined;
}, {
    reason?: string | undefined;
}>;
export declare const queueEntrySchema: z.ZodObject<{
    id: z.ZodString;
    salonId: z.ZodString;
    barberId: z.ZodString;
    customerId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    bookingId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    type: z.ZodNativeEnum<typeof QueueEntryType>;
    status: z.ZodNativeEnum<typeof QueueEntryStatus>;
    position: z.ZodNumber;
    customerName: z.ZodString;
    customerPhone: z.ZodOptional<z.ZodString>;
    serviceName: z.ZodString;
    estimatedWaitMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    calledAt: z.ZodOptional<z.ZodNullable<z.ZodDate>>;
    startedAt: z.ZodOptional<z.ZodNullable<z.ZodDate>>;
    completedAt: z.ZodOptional<z.ZodNullable<z.ZodDate>>;
    createdAt: z.ZodDate;
}, "strip", z.ZodTypeAny, {
    type: QueueEntryType;
    status: QueueEntryStatus;
    id: string;
    createdAt: Date;
    salonId: string;
    barberId: string;
    position: number;
    customerName: string;
    serviceName: string;
    customerId?: string | null | undefined;
    bookingId?: string | null | undefined;
    customerPhone?: string | undefined;
    estimatedWaitMinutes?: number | null | undefined;
    calledAt?: Date | null | undefined;
    startedAt?: Date | null | undefined;
    completedAt?: Date | null | undefined;
}, {
    type: QueueEntryType;
    status: QueueEntryStatus;
    id: string;
    createdAt: Date;
    salonId: string;
    barberId: string;
    position: number;
    customerName: string;
    serviceName: string;
    customerId?: string | null | undefined;
    bookingId?: string | null | undefined;
    customerPhone?: string | undefined;
    estimatedWaitMinutes?: number | null | undefined;
    calledAt?: Date | null | undefined;
    startedAt?: Date | null | undefined;
    completedAt?: Date | null | undefined;
}>;
export declare const addWalkInSchema: z.ZodObject<{
    barberId: z.ZodString;
    customerName: z.ZodString;
    customerPhone: z.ZodOptional<z.ZodString>;
    serviceId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    barberId: string;
    serviceId: string;
    customerName: string;
    customerPhone?: string | undefined;
}, {
    barberId: string;
    serviceId: string;
    customerName: string;
    customerPhone?: string | undefined;
}>;
export declare const callNextSchema: z.ZodObject<{
    queueEntryId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    queueEntryId: string;
}, {
    queueEntryId: string;
}>;
export declare const markNoShowSchema: z.ZodObject<{
    queueEntryId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    queueEntryId: string;
}, {
    queueEntryId: string;
}>;
export declare const skipCustomerSchema: z.ZodObject<{
    queueEntryId: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    queueEntryId: string;
    reason?: string | undefined;
}, {
    queueEntryId: string;
    reason?: string | undefined;
}>;
export declare const checkInSchema: z.ZodObject<{
    bookingId: z.ZodString;
    verificationCode: z.ZodString;
}, "strip", z.ZodTypeAny, {
    bookingId: string;
    verificationCode: string;
}, {
    bookingId: string;
    verificationCode: string;
}>;
export declare const chatMessageSchema: z.ZodObject<{
    id: z.ZodString;
    conversationId: z.ZodString;
    senderId: z.ZodString;
    type: z.ZodNativeEnum<typeof MessageType>;
    content: z.ZodString;
    createdAt: z.ZodDate;
    readAt: z.ZodOptional<z.ZodNullable<z.ZodDate>>;
}, "strip", z.ZodTypeAny, {
    type: MessageType;
    id: string;
    createdAt: Date;
    conversationId: string;
    senderId: string;
    content: string;
    readAt?: Date | null | undefined;
}, {
    type: MessageType;
    id: string;
    createdAt: Date;
    conversationId: string;
    senderId: string;
    content: string;
    readAt?: Date | null | undefined;
}>;
export declare const sendMessageSchema: z.ZodObject<{
    conversationId: z.ZodString;
    content: z.ZodString;
    type: z.ZodDefault<z.ZodNativeEnum<typeof MessageType>>;
}, "strip", z.ZodTypeAny, {
    type: MessageType;
    conversationId: string;
    content: string;
}, {
    conversationId: string;
    content: string;
    type?: MessageType | undefined;
}>;
export declare const broadcastSchema: z.ZodObject<{
    id: z.ZodString;
    salonId: z.ZodString;
    title: z.ZodString;
    message: z.ZodString;
    sentAt: z.ZodDate;
    recipientCount: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    message: string;
    id: string;
    salonId: string;
    title: string;
    sentAt: Date;
    recipientCount: number;
}, {
    message: string;
    id: string;
    salonId: string;
    title: string;
    sentAt: Date;
    recipientCount: number;
}>;
export declare const createBroadcastSchema: z.ZodObject<{
    title: z.ZodString;
    message: z.ZodString;
}, "strip", z.ZodTypeAny, {
    message: string;
    title: string;
}, {
    message: string;
    title: string;
}>;
export declare const reviewSchema: z.ZodObject<{
    id: z.ZodString;
    customerId: z.ZodString;
    barberId: z.ZodString;
    salonId: z.ZodString;
    bookingId: z.ZodString;
    rating: z.ZodNumber;
    comment: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    createdAt: z.ZodDate;
}, "strip", z.ZodTypeAny, {
    id: string;
    createdAt: Date;
    salonId: string;
    customerId: string;
    barberId: string;
    bookingId: string;
    rating: number;
    comment?: string | null | undefined;
}, {
    id: string;
    createdAt: Date;
    salonId: string;
    customerId: string;
    barberId: string;
    bookingId: string;
    rating: number;
    comment?: string | null | undefined;
}>;
export declare const createReviewSchema: z.ZodObject<{
    bookingId: z.ZodString;
    rating: z.ZodNumber;
    comment: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    bookingId: string;
    rating: number;
    comment?: string | undefined;
}, {
    bookingId: string;
    rating: number;
    comment?: string | undefined;
}>;
export declare const loyaltyAccountSchema: z.ZodObject<{
    id: z.ZodString;
    customerId: z.ZodString;
    salonId: z.ZodString;
    points: z.ZodNumber;
    tier: z.ZodNativeEnum<typeof LoyaltyTierName>;
    visits: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    id: string;
    salonId: string;
    customerId: string;
    points: number;
    tier: LoyaltyTierName;
    visits: number;
}, {
    id: string;
    salonId: string;
    customerId: string;
    points: number;
    tier: LoyaltyTierName;
    visits: number;
}>;
export declare const paginationQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
}, {
    page?: number | undefined;
    limit?: number | undefined;
}>;
export declare const paginatedResponseSchema: <T extends z.ZodTypeAny>(itemSchema: T) => z.ZodObject<{
    items: z.ZodArray<T, "many">;
    total: z.ZodNumber;
    page: z.ZodNumber;
    limit: z.ZodNumber;
    totalPages: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    items: T["_output"][];
    total: number;
    totalPages: number;
}, {
    page: number;
    limit: number;
    items: T["_input"][];
    total: number;
    totalPages: number;
}>;
export declare const apiErrorSchema: z.ZodObject<{
    statusCode: z.ZodNumber;
    message: z.ZodString;
    error: z.ZodOptional<z.ZodString>;
    details: z.ZodOptional<z.ZodArray<z.ZodObject<{
        field: z.ZodString;
        message: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        message: string;
        field: string;
    }, {
        message: string;
        field: string;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    message: string;
    statusCode: number;
    error?: string | undefined;
    details?: {
        message: string;
        field: string;
    }[] | undefined;
}, {
    message: string;
    statusCode: number;
    error?: string | undefined;
    details?: {
        message: string;
        field: string;
    }[] | undefined;
}>;
//# sourceMappingURL=schemas.d.ts.map