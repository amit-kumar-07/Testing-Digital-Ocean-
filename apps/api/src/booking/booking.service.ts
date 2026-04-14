// ════════════════════════════════════════════════════════════
//  Booking Service — business logic for customer bookings
// ════════════════════════════════════════════════════════════

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto';
import { NotificationService } from '../notification/notification.service';
import { NotificationType } from '@quick-cuts/shared';

/** Day-of-week short names matching BarberProfile.workingDays (e.g. "Mon", "Tue") */
const DAY_SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Full day names for user-facing messages */
const DAY_FULL_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Parse "HH:MM" → minutes since midnight */
function parseHHMM(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** Format minutes since midnight → "HH:MM" */
function fmtHHMM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => NotificationService))
    private notifications: NotificationService,
  ) {}

  // ════════════════════════════════════════════════════════════
  //  Availability — dynamic slot generation
  // ════════════════════════════════════════════════════════════

  /**
   * Get available time slots for a salon on a given date.
   * - If barberId is supplied, return slots for that barber only.
   * - If barberId is absent ("Any Available"), aggregate across all barbers:
   *   a slot is available if *any* barber has it free.
   *   We also return which barberId would be assigned per slot (least-booked).
   */
  async getAvailability(
    salonId: string,
    date: string, // "YYYY-MM-DD"
    serviceId: string,
    barberId?: string,
    totalDurationOverride?: number,
  ) {
    // 1. Validate salon & service
    const [salon, service] = await Promise.all([
      this.prisma.salon.findUnique({ where: { id: salonId } }),
      this.prisma.service.findUnique({ where: { id: serviceId } }),
    ]);
    if (!salon) throw new NotFoundException('Salon not found');
    if (!service) throw new NotFoundException('Service not found');

    // Use totalDurationOverride (for multi-service) or single service duration
    const duration = totalDurationOverride && totalDurationOverride > 0
      ? totalDurationOverride
      : service.durationMinutes;
    const dateObj = new Date(date + 'T00:00:00');
    const dayName = DAY_SHORT_NAMES[dateObj.getDay()]; // e.g. "Mon"
    const dayFullName = DAY_FULL_NAMES[dateObj.getDay()];

    // 2. Get barber(s)
    let barbers: any[];
    if (barberId) {
      const b = await this.prisma.barberProfile.findUnique({ where: { id: barberId } });
      if (!b || b.salonId !== salonId) throw new NotFoundException('Barber not found in salon');
      barbers = [b];
    } else {
      barbers = await this.prisma.barberProfile.findMany({
        where: { salonId, isAvailable: true },
      });
    }

    if (barbers.length === 0) {
      return { date, serviceId, duration, barbers: [], slots: [] };
    }

    // 3. Get approved leave requests covering this date
    const dayStart = new Date(date + 'T00:00:00');
    const dayEnd = new Date(date + 'T23:59:59');
    const leaves = await this.prisma.leaveRequest.findMany({
      where: {
        salonId,
        status: 'APPROVED',
        startDate: { lte: dayEnd },
        endDate: { gte: dayStart },
      },
      select: { barberId: true },
    });
    const onLeaveIds = new Set(leaves.map(l => l.barberId));

    // 4. Get existing confirmed/checked-in bookings for this date
    const bookings = await this.prisma.booking.findMany({
      where: {
        salonId,
        scheduledAt: { gte: dayStart, lte: dayEnd },
        status: { in: ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'PENDING'] },
      },
      select: { barberId: true, scheduledAt: true, totalDuration: true, service: { select: { durationMinutes: true } } },
    });

    // Map: barberId → array of busy intervals [startMin, endMin]
    const busyMap = new Map<string, Array<[number, number]>>();
    for (const bk of bookings) {
      const bkStart = bk.scheduledAt.getHours() * 60 + bk.scheduledAt.getMinutes();
      const bkEnd = bkStart + (bk.totalDuration ?? bk.service?.durationMinutes ?? duration);
      if (!busyMap.has(bk.barberId)) busyMap.set(bk.barberId, []);
      busyMap.get(bk.barberId)!.push([bkStart, bkEnd]);
    }

    // 5. Build per-barber slot arrays
    type SlotInfo = { time: string; available: boolean; barberId?: string };
    const allSlotTimes = new Set<string>();
    const barberSlots = new Map<string, Map<string, boolean>>(); // barberId → { time → available }

    const workingBarbers = barbers.filter(b => {
      if (onLeaveIds.has(b.id)) return false;
      if (!b.workingDays?.includes(dayName)) return false;
      if (!b.startTime || !b.endTime) return false;
      return true;
    });

    for (const b of workingBarbers) {
      const start = parseHHMM(b.startTime!);
      const end = parseHHMM(b.endTime!);
      const busyIntervals = busyMap.get(b.id) ?? [];
      const slotMap = new Map<string, boolean>();

      for (let t = start; t + duration <= end; t += duration) {
        const timeStr = fmtHHMM(t);
        allSlotTimes.add(timeStr);

        // Check if this slot overlaps any busy interval
        const slotEnd = t + duration;
        const hasConflict = busyIntervals.some(
          ([bs, be]) => t < be && slotEnd > bs,
        );
        slotMap.set(timeStr, !hasConflict);
      }
      barberSlots.set(b.id, slotMap);
    }

    // 6. Build aggregated result
    const sortedTimes = Array.from(allSlotTimes).sort();

    if (barberId) {
      // Single barber mode
      const slotMap = barberSlots.get(barberId);
      const slots: SlotInfo[] = sortedTimes.map(time => ({
        time,
        available: slotMap?.get(time) ?? false,
      }));
      return {
        date,
        serviceId,
        duration,
        barberId,
        barberWorking: workingBarbers.some(b => b.id === barberId),
        slots,
      };
    }

    // "Any Available" mode — slot is available if any barber has it free
    // We pick the best barber per slot (the one with the fewest bookings that day)
    const barberBookingCount = new Map<string, number>();
    for (const b of workingBarbers) {
      barberBookingCount.set(b.id, busyMap.get(b.id)?.length ?? 0);
    }

    const slots: SlotInfo[] = sortedTimes.map(time => {
      // Find all barbers free at this slot
      const freeBarbers = workingBarbers.filter(b => {
        const slotMap = barberSlots.get(b.id);
        return slotMap?.get(time) === true;
      });

      if (freeBarbers.length === 0) {
        return { time, available: false };
      }

      // Pick barber with least bookings (load balancing)
      freeBarbers.sort((a, b) => (barberBookingCount.get(a.id) ?? 0) - (barberBookingCount.get(b.id) ?? 0));
      return {
        time,
        available: true,
        barberId: freeBarbers[0].id,
      };
    });

    return {
      date,
      serviceId,
      duration,
      barberId: null,
      barberWorking: workingBarbers.length > 0,
      barbers: workingBarbers.map(b => ({
        id: b.id,
        firstName: b.firstName,
        lastName: b.lastName,
        workingDays: b.workingDays,
        startTime: b.startTime,
        endTime: b.endTime,
      })),
      slots,
    };
  }

  /** Create a new booking (scheduled appointment - no queue entry created) */
  async createBooking(userId: string, dto: CreateBookingDto) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    // Check if customer already has an active booking or queue entry
    const [existingBooking, existingQueueEntry] = await Promise.all([
      this.prisma.booking.findFirst({
        where: {
          customerId: customer.id,
          status: { in: ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'] },
        },
      }),
      this.prisma.queueEntry.findFirst({
        where: {
          customerId: customer.id,
          status: { in: ['WAITING', 'CALLED', 'IN_CHAIR'] },
        },
      }),
    ]);

    if (existingBooking) {
      throw new BadRequestException('You already have an active appointment. Please complete or cancel it first.');
    }
    if (existingQueueEntry) {
      throw new BadRequestException('You are already in a queue. Please complete or cancel it first.');
    }

    const scheduledAt = new Date(dto.scheduledAt);
    const now = new Date();

    // ── Validate: scheduledAt must be in the future ──
    if (scheduledAt <= now) {
      throw new BadRequestException('Scheduled time must be in the future.');
    }

    // ── Resolve service IDs (multi-service support) ──
    const allServiceIds = (dto.serviceIds && dto.serviceIds.length > 0)
      ? dto.serviceIds
      : [dto.serviceId];

    // ── Validate salon & all services ──
    const salon = await this.prisma.salon.findUnique({ where: { id: dto.salonId } });
    if (!salon) throw new NotFoundException('Salon not found');

    const allServices = await this.prisma.service.findMany({
      where: { id: { in: allServiceIds } },
    });
    if (allServices.length !== allServiceIds.length) {
      throw new NotFoundException('One or more services not found');
    }

    // Order services in the same order as allServiceIds
    const orderedServices = allServiceIds.map(id => allServices.find(s => s.id === id)!);
    const totalDuration = orderedServices.reduce((sum, s) => sum + s.durationMinutes, 0);

    const dayName = DAY_SHORT_NAMES[scheduledAt.getDay()];
    const dayFullName = DAY_FULL_NAMES[scheduledAt.getDay()];
    const slotStart = scheduledAt.getHours() * 60 + scheduledAt.getMinutes();
    const slotEnd = slotStart + totalDuration;

    // ── Date range for conflict checking ──
    const dateStr = scheduledAt.toISOString().split('T')[0];
    const dayStart = new Date(dateStr + 'T00:00:00');
    const dayEnd = new Date(dateStr + 'T23:59:59');

    // ── Get leaves for this date ──
    const leaveRequests = await this.prisma.leaveRequest.findMany({
      where: {
        salonId: dto.salonId,
        status: 'APPROVED',
        startDate: { lte: dayEnd },
        endDate: { gte: dayStart },
      },
      select: { barberId: true },
    });
    const onLeaveIds = new Set(leaveRequests.map(l => l.barberId));

    // ── Resolve barber ──
    let barberId: string;

    if (dto.barberId) {
      // Specific barber requested — validate
      const barber = await this.prisma.barberProfile.findUnique({ where: { id: dto.barberId } });
      if (!barber || barber.salonId !== dto.salonId) throw new NotFoundException('Barber not found');

      if (onLeaveIds.has(barber.id)) {
        throw new BadRequestException('This barber is on leave on the selected date.');
      }
      if (!barber.workingDays?.includes(dayName)) {
        throw new BadRequestException(`Barber doesn't work on ${dayFullName}.`);
      }
      if (barber.startTime && barber.endTime) {
        const wStart = parseHHMM(barber.startTime);
        const wEnd = parseHHMM(barber.endTime);
        if (slotStart < wStart || slotEnd > wEnd) {
          throw new BadRequestException(`Selected time is outside barber's working hours (${barber.startTime}-${barber.endTime}).`);
        }
      }

      // Check time conflict — find ALL bookings for this barber on this day
      const conflicts = await this.prisma.booking.findMany({
        where: {
          barberId: barber.id,
          scheduledAt: { gte: dayStart, lte: dayEnd },
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'PENDING'] },
        },
        include: { service: { select: { durationMinutes: true } } },
      });
      for (const conflict of conflicts) {
        const cStart = conflict.scheduledAt.getHours() * 60 + conflict.scheduledAt.getMinutes();
        const cEnd = cStart + (conflict.totalDuration ?? conflict.service?.durationMinutes ?? totalDuration);
        if (slotStart < cEnd && slotEnd > cStart) {
          throw new BadRequestException('This time slot is already booked for the selected barber.');
        }
      }

      barberId = barber.id;
    } else {
      // "Any Available" — auto-assign least-booked barber who is free at this slot
      const allBarbers = await this.prisma.barberProfile.findMany({
        where: { salonId: dto.salonId, isAvailable: true },
      });

      // Filter to barbers working on this day, not on leave, and within working hours
      const eligible = allBarbers.filter(b => {
        if (onLeaveIds.has(b.id)) return false;
        if (!b.workingDays?.includes(dayName)) return false;
        if (!b.startTime || !b.endTime) return false;
        const wStart = parseHHMM(b.startTime);
        const wEnd = parseHHMM(b.endTime);
        return slotStart >= wStart && slotEnd <= wEnd;
      });

      if (eligible.length === 0) {
        throw new BadRequestException('No barbers are available at the selected time.');
      }

      // Get all bookings for eligible barbers on this date to find conflicts
      const dayBookings = await this.prisma.booking.findMany({
        where: {
          salonId: dto.salonId,
          barberId: { in: eligible.map(b => b.id) },
          scheduledAt: { gte: dayStart, lte: dayEnd },
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'PENDING'] },
        },
        include: { service: { select: { durationMinutes: true } } },
      });

      // Build busy intervals per barber
      const busyMap = new Map<string, Array<[number, number]>>();
      for (const bk of dayBookings) {
        const bkStart = bk.scheduledAt.getHours() * 60 + bk.scheduledAt.getMinutes();
        const bkEnd = bkStart + (bk.totalDuration ?? bk.service?.durationMinutes ?? totalDuration);
        if (!busyMap.has(bk.barberId)) busyMap.set(bk.barberId, []);
        busyMap.get(bk.barberId)!.push([bkStart, bkEnd]);
      }

      // Find barbers free at this slot (using total duration for all services)
      const freeBarbers = eligible.filter(b => {
        const intervals = busyMap.get(b.id) ?? [];
        return !intervals.some(([bs, be]) => slotStart < be && slotEnd > bs);
      });

      if (freeBarbers.length === 0) {
        throw new BadRequestException('All barbers are booked at the selected time.');
      }

      // Pick barber with fewest bookings (load balancing)
      freeBarbers.sort((a, b) => (busyMap.get(a.id)?.length ?? 0) - (busyMap.get(b.id)?.length ?? 0));
      barberId = freeBarbers[0].id;
      this.logger.log(`Auto-assigned barber ${freeBarbers[0].firstName} for scheduled booking`);
    }

    // ── Create ONE booking + N BookingService rows in a transaction ──
    const verificationCode = Math.floor(1000 + Math.random() * 9000).toString();
    const totalPrice = orderedServices.reduce((sum, s) => sum + (s.price ?? 0), 0);

    const booking = await this.prisma.$transaction(async (tx) => {
      // 1. Create single booking (serviceId = first service for backward compat)
      const bk = await tx.booking.create({
        data: {
          customerId: customer.id,
          salonId: dto.salonId,
          barberId,
          serviceId: orderedServices[0].id,
          scheduledAt,
          totalDuration,
          totalPrice,
          notes: dto.notes,
          verificationCode,
          status: 'CONFIRMED',
        },
      });

      // 2. Create BookingService junction rows
      for (let i = 0; i < orderedServices.length; i++) {
        const svc = orderedServices[i];
        await tx.bookingService.create({
          data: {
            bookingId: bk.id,
            serviceId: svc.id,
            serviceName: svc.name,
            durationMinutes: svc.durationMinutes,
            price: svc.price ?? 0,
            displayOrder: i,
          },
        });
        this.logger.log(`BookingService created: ${svc.name} (${svc.durationMinutes}min) order=${i}`);
      }

      // 3. Return full booking with relations
      return tx.booking.findUnique({
        where: { id: bk.id },
        include: {
          salon: true,
          barber: true,
          service: true,
          bookingServices: {
            include: { service: true },
            orderBy: { displayOrder: 'asc' },
          },
        },
      });
    });

    this.logger.log(`Booking ${booking!.id} created with ${orderedServices.length} service(s), totalDuration=${totalDuration}min, code=${verificationCode}`);

    // Attach convenience fields for frontend backward compat
    const result = booking as any;
    result.allServiceNames = orderedServices.map(s => s.name);
    result.totalDuration = totalDuration;

    // Notify barber: new booking
    try {
      const scheduledTime = scheduledAt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const scheduledDate = scheduledAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const customerName = `${customer.firstName} ${customer.lastName}`.trim();
      await this.notifications.createNotification({
        barberId,
        type: NotificationType.BOOKING_CONFIRMED,
        title: 'New Booking',
        body: `${customerName} booked for ${scheduledDate} at ${scheduledTime}`,
        data: { bookingId: booking!.id, salonId: dto.salonId, customerId: customer.id },
      });
    } catch (e) { this.logger.warn('Failed to notify barber of new booking', e); }

    return result;
  }

  /** List customer bookings (including active queue entries without bookings) */
  async getMyBookings(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    // Get all bookings
    const bookings = await this.prisma.booking.findMany({
      where: { customerId: customer.id },
      include: {
        salon: true,
        barber: true,
        service: true,
        queueEntry: true,
        bookingServices: {
          include: { service: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    });

    // Get active queue entries that don't have a booking (queue-first flow)
    const activeQueueEntries = await this.prisma.queueEntry.findMany({
      where: {
        customerId: customer.id,
        bookingId: null, // No parent booking
        status: { in: ['WAITING', 'CALLED', 'IN_CHAIR'] },
      },
      include: {
        salon: true,
        barber: true,
        service: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Convert active queue entries to booking-like objects for consistency
    const queueAsBookings = activeQueueEntries.map((qe) => ({
      id: `queue-${qe.id}`, // Prefix to differentiate
      customerId: qe.customerId,
      salonId: qe.salonId,
      barberId: qe.barberId,
      serviceId: qe.serviceId,
      scheduledAt: qe.createdAt,
      status: 'PENDING' as const, // Queue is pending
      createdAt: qe.createdAt,
      updatedAt: qe.updatedAt,
      salon: qe.salon,
      barber: qe.barber,
      service: qe.service,
      queueEntry: {
        id: qe.id,
        status: qe.status,
        position: qe.position,
        estimatedWaitMinutes: qe.estimatedWaitMinutes,
        createdAt: qe.createdAt,
      },
    }));

    // Combine and return: active queue entries first, then bookings
    return [...queueAsBookings, ...bookings];
  }

  /** Get a single booking */
  async getBookingById(userId: string, bookingId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        salon: true,
        barber: true,
        service: true,
        review: true,
        bookingServices: {
          include: { service: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });
    if (!booking || booking.customerId !== customer.id) {
      throw new NotFoundException('Booking not found');
    }
    return booking;
  }

  /** Cancel a booking */
  async cancelBooking(userId: string, bookingId: string, reason?: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { queueEntry: true },
    });
    if (!booking || booking.customerId !== customer.id) {
      throw new NotFoundException('Booking not found');
    }
    if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(booking.status)) {
      throw new BadRequestException('Booking cannot be cancelled');
    }

    // If there's a linked queue entry that hasn't started yet, remove it
    if (booking.queueEntry && ['WAITING', 'CALLED'].includes(booking.queueEntry.status)) {
      await this.prisma.queueEntry.update({
        where: { id: booking.queueEntry.id },
        data: { status: 'SKIPPED', skipReason: 'Booking cancelled by customer' },
      });
      this.logger.log(`Cancelled linked queue entry ${booking.queueEntry.id} for booking ${bookingId}`);
    }

    const cancelled = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'CANCELLED',
        cancellationReason: reason,
      },
      include: {
        salon: true,
        barber: true,
        service: true,
        bookingServices: {
          include: { service: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });

    // Notify barber: booking cancelled
    try {
      const customerName = `${customer.firstName} ${customer.lastName}`.trim();
      const dateStr = booking.scheduledAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      await this.notifications.createNotification({
        barberId: booking.barberId,
        type: NotificationType.BOOKING_CANCELLED,
        title: 'Booking Cancelled',
        body: `${customerName} cancelled their ${dateStr} booking`,
        data: { bookingId, salonId: booking.salonId, customerId: customer.id },
      });
    } catch (e) { this.logger.warn('Failed to notify barber of booking cancellation', e); }

    return cancelled;
  }

  /** Check in to a booking — creates a queue entry so the barber dashboard sees it */
  async checkIn(userId: string, bookingId: string, verificationCode?: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { service: true, queueEntry: true, bookingServices: { orderBy: { displayOrder: 'asc' } } },
    });
    if (!booking || booking.customerId !== customer.id) {
      throw new NotFoundException('Booking not found');
    }
    if (booking.status !== 'CONFIRMED') {
      throw new BadRequestException('Booking is not in a checkable state');
    }

    // Build combined service name from bookingServices (or fallback to single service)
    const combinedServiceName = booking.bookingServices.length > 0
      ? booking.bookingServices.map(bs => bs.serviceName).join(', ')
      : (booking.service?.name ?? 'Service');

    // If no queue entry exists yet, create one with PRIORITY positioning (before walk-ins)
    if (!booking.queueEntry) {
      await this.prisma.$transaction(async (tx) => {
        // ── 1. Max position among ALL active entries (including IN_CHAIR) ──
        const maxPosEntry = await tx.queueEntry.findFirst({
          where: {
            salonId: booking.salonId,
            status: { in: ['WAITING', 'CALLED', 'IN_CHAIR'] },
          },
          orderBy: { position: 'desc' },
          select: { position: true },
        });
        const maxPosition = maxPosEntry?.position ?? 0;

        // ── 2. Get WAITING/CALLED entries for insertion logic ──
        const waitingEntries = await tx.queueEntry.findMany({
          where: {
            salonId: booking.salonId,
            status: { in: ['WAITING', 'CALLED'] },
          },
          orderBy: { position: 'asc' },
          include: {
            booking: { select: { scheduledAt: true, totalDuration: true } },
          },
        });

        // ── 3. Find correct insertion position ──
        let targetPosition: number;

        if (waitingEntries.length === 0) {
          targetPosition = maxPosition + 1;
        } else {
          let insertIndex = waitingEntries.length;

          for (let i = 0; i < waitingEntries.length; i++) {
            const entry = waitingEntries[i];
            if (entry.type === 'WALK_IN') {
              insertIndex = i;
              break;
            }
            if (entry.type === 'BOOKING' && entry.booking?.scheduledAt) {
              if (entry.booking.scheduledAt.getTime() > booking.scheduledAt.getTime()) {
                insertIndex = i;
                break;
              }
            }
          }

          if (insertIndex === 0) {
            targetPosition = waitingEntries[0].position;
          } else if (insertIndex >= waitingEntries.length) {
            targetPosition = waitingEntries[waitingEntries.length - 1].position + 1;
          } else {
            targetPosition = waitingEntries[insertIndex].position;
          }
        }

        // ── 4. Shift entries at or after target position ──
        const entriesToShift = waitingEntries.filter(e => e.position >= targetPosition);
        const bookingDuration = booking.totalDuration
          ?? booking.service?.durationMinutes
          ?? 30;

        for (let i = entriesToShift.length - 1; i >= 0; i--) {
          const entry = entriesToShift[i];
          await tx.queueEntry.update({
            where: { id: entry.id },
            data: {
              position: entry.position + 1,
              estimatedWaitMinutes: (entry.estimatedWaitMinutes ?? 0) + bookingDuration,
            },
          });
        }

        // ── 5. Calculate real estimated wait from barber's IN_CHAIR service ──
        let estimatedWaitMinutes = 0;

        const barberInChair = await tx.queueEntry.findFirst({
          where: {
            salonId: booking.salonId,
            barberId: booking.barberId,
            status: 'IN_CHAIR',
          },
          include: {
            service: { select: { durationMinutes: true } },
            booking: { select: { totalDuration: true } },
          },
        });

        if (barberInChair?.startedAt) {
          const serviceMinutes = barberInChair.booking?.totalDuration
            ?? barberInChair.service?.durationMinutes
            ?? 30;
          const elapsedMs = Date.now() - barberInChair.startedAt.getTime();
          const elapsedMinutes = elapsedMs / 60_000;
          estimatedWaitMinutes = Math.max(0, Math.ceil(serviceMinutes - elapsedMinutes));
        }

        // Add wait from WAITING entries ahead of this booking (same barber)
        const aheadEntries = waitingEntries.filter(
          e => e.position < targetPosition && e.type === 'BOOKING',
        );
        for (const ahead of aheadEntries) {
          estimatedWaitMinutes += (ahead.booking as any)?.totalDuration ?? 30;
        }

        // ── 6. Create the queue entry ──
        const customerName = `${customer.firstName} ${customer.lastName}`.trim();

        await tx.queueEntry.create({
          data: {
            salonId: booking.salonId,
            barberId: booking.barberId,
            customerId: booking.customerId,
            bookingId: booking.id,
            serviceId: booking.serviceId,
            type: 'BOOKING',
            status: 'WAITING',
            position: targetPosition,
            customerName: customerName || 'Customer',
            serviceName: combinedServiceName,
            estimatedWaitMinutes,
          },
        });

        this.logger.log(
          `Manual check-in: created queue entry for booking ${bookingId} ` +
          `at PRIORITY position ${targetPosition} (shifted ${entriesToShift.length} entries, wait ~${estimatedWaitMinutes} min)`,
        );
      });
    }

    const checkedIn = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CHECKED_IN' },
      include: {
        salon: true,
        barber: true,
        service: true,
        bookingServices: {
          include: { service: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });

    // Notify barber: customer checked in
    try {
      const customerName = `${customer.firstName} ${customer.lastName}`.trim();
      await this.notifications.createNotification({
        barberId: booking.barberId,
        type: NotificationType.BOOKING_CHECKED_IN,
        title: 'Customer Checked In',
        body: `${customerName} has arrived for their appointment`,
        data: { bookingId, salonId: booking.salonId, customerId: customer.id },
      });
    } catch (e) { this.logger.warn('Failed to notify barber of check-in', e); }

    return checkedIn;
  }

  /** Get upcoming bookings for a salon (barber dashboard) */
  async getSalonBookings(userId: string, dateStr?: string) {
    // Find the barber's salon
    const barber = await this.prisma.barberProfile.findFirst({
      where: { userId },
    });
    if (!barber || !barber.salonId) return [];

    // Default to today
    const targetDate = dateStr ? new Date(dateStr) : new Date();
    const dayStart = new Date(targetDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(targetDate);
    dayEnd.setHours(23, 59, 59, 999);

    const bookings = await this.prisma.booking.findMany({
      where: {
        salonId: barber.salonId,
        scheduledAt: { gte: dayStart, lte: dayEnd },
        status: { in: ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'PENDING'] },
      },
      include: {
        salon: true,
        barber: true,
        service: true,
        bookingServices: {
          include: { service: true },
          orderBy: { displayOrder: 'asc' },
        },
        customer: {
          include: {
            user: { select: { phone: true } },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return bookings;
  }
}
