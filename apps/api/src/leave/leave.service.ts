// ════════════════════════════════════════════════════════════
//  Leave Service — business logic for leave management
// ════════════════════════════════════════════════════════════

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveRequestDto, ReviewLeaveDto } from './dto';
import { NotificationService } from '../notification/notification.service';
import { NotificationType } from '@quick-cuts/shared';

@Injectable()
export class LeaveService {
  private readonly logger = new Logger(LeaveService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => NotificationService))
    private notifications: NotificationService,
  ) {}

  // ─── Helper: get barber + salon with ownership check ─────

  private async getBarberWithSalon(userId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');
    return barber;
  }

  private async requireOwnerOrManager(userId: string) {
    const barber = await this.getBarberWithSalon(userId);
    if (barber.staffRole !== 'OWNER' && barber.staffRole !== 'MANAGER') {
      throw new ForbiddenException('Only owner or manager can perform this action');
    }
    return barber;
  }

  // ─── Create leave request (any staff) ────────────────────

  async createLeaveRequest(userId: string, dto: CreateLeaveRequestDto) {
    const barber = await this.getBarberWithSalon(userId);

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (endDate < startDate) {
      throw new BadRequestException('End date must be after start date');
    }

    // Check for overlapping approved/pending leaves
    const overlap = await this.prisma.leaveRequest.findFirst({
      where: {
        barberId: barber.id,
        status: { in: ['PENDING', 'APPROVED'] },
        OR: [
          { startDate: { lte: endDate }, endDate: { gte: startDate } },
        ],
      },
    });

    if (overlap) {
      throw new BadRequestException('You already have a leave request overlapping these dates');
    }

    const leave = await this.prisma.leaveRequest.create({
      data: {
        barberId: barber.id,
        salonId: barber.salonId!,
        type: dto.type,
        startDate,
        endDate,
        reason: dto.reason,
      },
      include: {
        barber: { select: { firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    this.logger.log(`Leave request created by ${barber.firstName} ${barber.lastName}`);

    // Notify salon owner about new leave request
    try {
      await this.notifications.notifySalonOwner(
        barber.salonId!,
        NotificationType.LEAVE_REQUESTED,
        'New Leave Request',
        `${barber.firstName} ${barber.lastName} requested leave`,
        { leaveId: leave.id },
      );
    } catch (e) { this.logger.warn('Failed to send leave request notification', e); }

    return leave;
  }

  // ─── List leave requests ─────────────────────────────────

  async getLeaveRequests(userId: string, status?: string) {
    const barber = await this.getBarberWithSalon(userId);

    const isOwnerOrManager = barber.staffRole === 'OWNER' || barber.staffRole === 'MANAGER';

    const where: any = {
      salonId: barber.salonId!,
    };

    // Only owner/manager sees all; staff sees only their own
    if (!isOwnerOrManager) {
      where.barberId = barber.id;
    }

    if (status) {
      where.status = status.toUpperCase();
    }

    return this.prisma.leaveRequest.findMany({
      where,
      include: {
        barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, staffRole: true } },
        reviewer: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── Approve leave (owner/manager only) ──────────────────

  async approveLeave(userId: string, leaveId: string, dto: ReviewLeaveDto) {
    const reviewer = await this.requireOwnerOrManager(userId);

    const leave = await this.prisma.leaveRequest.findUnique({
      where: { id: leaveId },
    });

    if (!leave || leave.salonId !== reviewer.salonId) {
      throw new NotFoundException('Leave request not found');
    }

    if (leave.status !== 'PENDING') {
      throw new BadRequestException('Leave request is not pending');
    }

    const updated = await this.prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        status: 'APPROVED',
        reviewedBy: reviewer.id,
        reviewNote: dto.note,
        reviewedAt: new Date(),
      },
      include: {
        barber: { select: { firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    this.logger.log(`Leave approved for ${updated.barber.firstName} by ${reviewer.firstName}`);

    // Notify the barber that leave was approved
    try {
      await this.notifications.createNotification({
        barberId: leave.barberId,
        type: NotificationType.LEAVE_APPROVED,
        title: 'Leave Approved',
        body: `Your leave request has been approved`,
        data: { leaveId: leave.id },
      });
    } catch (e) { this.logger.warn('Failed to send leave approved notification', e); }

    return updated;
  }

  // ─── Reject leave (owner/manager only) ──────────────────

  async rejectLeave(userId: string, leaveId: string, dto: ReviewLeaveDto) {
    const reviewer = await this.requireOwnerOrManager(userId);

    const leave = await this.prisma.leaveRequest.findUnique({
      where: { id: leaveId },
    });

    if (!leave || leave.salonId !== reviewer.salonId) {
      throw new NotFoundException('Leave request not found');
    }

    if (leave.status !== 'PENDING') {
      throw new BadRequestException('Leave request is not pending');
    }

    const updated = await this.prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        status: 'REJECTED',
        reviewedBy: reviewer.id,
        reviewNote: dto.note,
        reviewedAt: new Date(),
      },
      include: {
        barber: { select: { firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    this.logger.log(`Leave rejected for ${updated.barber.firstName} by ${reviewer.firstName}`);

    // Notify the barber that leave was rejected
    try {
      await this.notifications.createNotification({
        barberId: leave.barberId,
        type: NotificationType.LEAVE_REJECTED,
        title: 'Leave Rejected',
        body: `Your leave request has been rejected${dto.note ? ': ' + dto.note : ''}`,
        data: { leaveId: leave.id },
      });
    } catch (e) { this.logger.warn('Failed to send leave rejected notification', e); }

    return updated;
  }

  // ─── Cancel pending leave (own request only) ─────────────

  async cancelLeave(userId: string, leaveId: string) {
    const barber = await this.getBarberWithSalon(userId);

    const leave = await this.prisma.leaveRequest.findUnique({
      where: { id: leaveId },
    });

    if (!leave) throw new NotFoundException('Leave request not found');
    if (leave.barberId !== barber.id) {
      throw new ForbiddenException('You can only cancel your own leave requests');
    }
    if (leave.status !== 'PENDING') {
      throw new BadRequestException('Only pending requests can be cancelled');
    }

    await this.prisma.leaveRequest.delete({
      where: { id: leaveId },
    });

    return { message: 'Leave request cancelled' };
  }

  // ─── Leave calendar (for a date range) ───────────────────

  async getLeaveCalendar(userId: string, startDate?: string, endDate?: string) {
    const barber = await this.getBarberWithSalon(userId);

    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate
      ? new Date(endDate)
      : new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days ahead

    return this.prisma.leaveRequest.findMany({
      where: {
        salonId: barber.salonId!,
        status: { in: ['APPROVED', 'PENDING'] },
        OR: [
          { startDate: { lte: end }, endDate: { gte: start } },
        ],
      },
      include: {
        barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
      orderBy: { startDate: 'asc' },
    });
  }

  // ─── Check if a barber is currently on leave ─────────────

  async isBarberOnLeave(barberId: string): Promise<boolean> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const activeLeave = await this.prisma.leaveRequest.findFirst({
      where: {
        barberId,
        status: 'APPROVED',
        startDate: { lte: endOfDay },
        endDate: { gte: today },
      },
    });

    return !!activeLeave;
  }
}
