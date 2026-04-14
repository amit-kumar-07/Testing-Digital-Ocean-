// ════════════════════════════════════════════════════════════
//  Review Service
// ════════════════════════════════════════════════════════════

import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto';
import { NotificationService } from '../notification/notification.service';
import { NotificationType } from '@quick-cuts/shared';

@Injectable()
export class ReviewService {
  private readonly logger = new Logger(ReviewService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => NotificationService))
    private notifications: NotificationService,
  ) {}

  /** Submit a review for a booking */
  async createReview(userId: string, dto: CreateReviewDto) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    // Check if already reviewed
    const existing = await this.prisma.review.findUnique({
      where: { bookingId: dto.bookingId },
    });
    if (existing) throw new ConflictException('Booking already reviewed');

    const review = await this.prisma.review.create({
      data: {
        customerId: customer.id,
        barberId: dto.barberId,
        salonId: dto.salonId,
        bookingId: dto.bookingId,
        rating: dto.rating,
        comment: dto.comment,
      },
      include: {
        customer: true,
        barber: true,
      },
    });

    this.logger.log(`Review ${review.id} created by customer ${customer.id}`);

    // Notify barber: new review
    try {
      const customerName = `${customer.firstName} ${customer.lastName}`.trim();
      const stars = '★'.repeat(dto.rating);
      await this.notifications.createNotification({
        barberId: dto.barberId,
        type: NotificationType.REVIEW_RECEIVED,
        title: 'New Review',
        body: `${customerName} left a ${stars} review`,
        data: { reviewId: review.id, salonId: dto.salonId, rating: dto.rating },
      });
    } catch (e) { this.logger.warn('Failed to notify barber of new review', e); }

    return review;
  }

  /** Get reviews for a salon */
  async getSalonReviews(salonId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { salonId },
        include: {
          customer: { select: { firstName: true, lastName: true, avatarUrl: true } },
          barber: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.review.count({ where: { salonId } }),
    ]);

    // Calculate average
    const avg = await this.prisma.review.aggregate({
      where: { salonId },
      _avg: { rating: true },
    });

    return { items, total, averageRating: avg._avg.rating ?? 0, page, limit };
  }

  /** Get reviews for a barber */
  async getBarberReviews(barberId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { barberId },
        include: {
          customer: { select: { firstName: true, lastName: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.review.count({ where: { barberId } }),
    ]);

    const avg = await this.prisma.review.aggregate({
      where: { barberId },
      _avg: { rating: true },
    });

    return { items, total, averageRating: avg._avg.rating ?? 0, page, limit };
  }

  /** My reviews (customer) */
  async getMyReviews(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    return this.prisma.review.findMany({
      where: { customerId: customer.id },
      include: {
        barber: { select: { firstName: true, lastName: true } },
        salon: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
