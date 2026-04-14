import { Injectable, NotFoundException, BadRequestException, Logger, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { QueueEntryStatus, QueueEntryType, NotificationType } from '@quick-cuts/shared';
import type { QueueEntry } from '@quick-cuts/shared';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private loyalty: LoyaltyService,
    @Inject(forwardRef(() => NotificationService))
    private notifications: NotificationService,
  ) {}

  // ─── Constants ───────────────────────────────────────────

  /**
   * Barber rest/cleanup time between services (minutes).
   * Covers sweeping hair, sanitizing tools, resetting station.
   * Industry standard for quick-service barbershops: 3 min.
   */
  static readonly BUFFER_MINUTES = 3;

  // ─── Per-barber wait calculation ─────────────────────────

  /**
   * Calculate estimated wait for a NEW customer joining a specific barber's queue.
   * Dynamic: sums actual service durations of each person ahead + buffer time.
   *
   * Components:
   *  1. Remaining time of barber's current IN_CHAIR service + buffer
   *  2. For each WAITING/CALLED entry: their actual service duration + buffer
   */
  async calculateBarberWait(salonId: string, barberId: string): Promise<{
    waitMinutes: number;
    nextPosition: number;
    waitingCount: number;
  }> {
    const inChairEntry = await this.prisma.queueEntry.findFirst({
      where: { salonId, barberId, status: QueueEntryStatus.IN_CHAIR },
      include: {
        service: { select: { durationMinutes: true } },
        booking: { select: { totalDuration: true } },
      },
    });

    let waitMinutes = 0;
    let highestPosition = 0;

    if (inChairEntry) {
      highestPosition = inChairEntry.position;
      if (inChairEntry.startedAt) {
        const serviceDuration = inChairEntry.totalDurationMinutes
          ?? inChairEntry.booking?.totalDuration
          ?? inChairEntry.service?.durationMinutes ?? 30;
        const elapsedMinutes = (Date.now() - inChairEntry.startedAt.getTime()) / 60_000;
        waitMinutes += Math.max(0, Math.ceil(serviceDuration - elapsedMinutes));
      }
      waitMinutes += QueueService.BUFFER_MINUTES; // barber cleanup after current service
    }

    const barberEntries = await this.prisma.queueEntry.findMany({
      where: {
        salonId,
        barberId,
        status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED] },
      },
      orderBy: { position: 'asc' },
      include: {
        service: { select: { durationMinutes: true } },
        booking: { select: { totalDuration: true } },
      },
    });

    for (const entry of barberEntries) {
      const duration = entry.totalDurationMinutes
        ?? entry.booking?.totalDuration
        ?? entry.service?.durationMinutes ?? 30;
      waitMinutes += duration + QueueService.BUFFER_MINUTES;
      if (entry.position > highestPosition) highestPosition = entry.position;
    }

    return {
      waitMinutes,
      nextPosition: highestPosition + 1,
      waitingCount: barberEntries.length,
    };
  }

  /**
   * Build structured queue summary with per-barber breakdown for broadcasts.
   * Each barber's wait is dynamically calculated from actual service durations.
   */
  async getQueueSummary(salonId: string) {
    const entries = await this.getQueue(salonId);

    const barberMap = new Map<string, {
      barberId: string;
      barberName: string;
      barberAvatar: string | null;
      currentlyServing: { customerName: string; serviceName: string; startedAt: Date | null } | null;
      waitingCount: number;
      estimatedWaitForNew: number;
    }>();

    for (const entry of entries as any[]) {
      if (!barberMap.has(entry.barberId)) {
        barberMap.set(entry.barberId, {
          barberId: entry.barberId,
          barberName: `${entry.barber?.firstName ?? ''} ${entry.barber?.lastName ?? ''}`.trim(),
          barberAvatar: entry.barber?.avatarUrl ?? null,
          currentlyServing: null,
          waitingCount: 0,
          estimatedWaitForNew: 0,
        });
      }
      const data = barberMap.get(entry.barberId)!;
      if (entry.status === QueueEntryStatus.IN_CHAIR) {
        data.currentlyServing = {
          customerName: entry.customerName,
          serviceName: entry.serviceName,
          startedAt: entry.startedAt,
        };
      } else {
        data.waitingCount++;
      }
    }

    for (const [barberId] of barberMap) {
      const { waitMinutes } = await this.calculateBarberWait(salonId, barberId);
      barberMap.get(barberId)!.estimatedWaitForNew = waitMinutes;
    }

    const perBarber = Array.from(barberMap.values());
    const totalWaiting = entries.filter(
      (e: any) => e.status === QueueEntryStatus.WAITING || e.status === QueueEntryStatus.CALLED,
    ).length;
    const totalInChair = entries.filter(
      (e: any) => e.status === QueueEntryStatus.IN_CHAIR,
    ).length;
    // Minimum barber wait = best "join now" estimate for customers
    const minWaitForNew = perBarber.length > 0
      ? Math.min(...perBarber.map(b => b.estimatedWaitForNew))
      : 0;

    return { salonId, entries, totalWaiting, totalInChair, estimatedWaitMinutes: minWaitForNew, perBarber };
  }

  /**
   * Check if the salon is currently open based on operating hours.
   * Returns true if open, false if closed.
   * If no operating hours configured, assumes open.
   */
  async isSalonOpen(salonId: string): Promise<boolean> {
    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const now = new Date();
    const todayName = days[now.getDay()];

    const hours = await this.prisma.operatingHours.findUnique({
      where: { salonId_day: { salonId, day: todayName as any } },
    });

    // No operating hours configured for today → assume open
    if (!hours) return true;

    // Explicitly marked as closed
    if (hours.isClosed) return false;

    // Check time range
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (hours.openTime && hours.closeTime) {
      return currentTime >= hours.openTime && currentTime <= hours.closeTime;
    }

    return true;
  }

  /** Get all active queue entries for a salon, optionally filtered by barberId */
  async getQueue(salonId: string, barberId?: string) {
    const where: any = {
      salonId,
      status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED, QueueEntryStatus.IN_CHAIR] },
    };
    if (barberId) {
      where.barberId = barberId;
    }
    const entries = await this.prisma.queueEntry.findMany({
      where,
      orderBy: { position: 'asc' },
      include: {
        barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        customer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, user: { select: { phone: true } } } },
        booking: { select: { scheduledAt: true, totalDuration: true, bookingServices: { include: { service: true } } } },
        service: { select: { id: true, name: true, durationMinutes: true, price: true } },
      },
    });

    // Dynamically compute per-entry estimated wait based on people ahead in same barber's queue
    const barberGroups = new Map<string, typeof entries>();
    for (const e of entries) {
      if (!e.barberId) continue;
      if (!barberGroups.has(e.barberId)) barberGroups.set(e.barberId, []);
      barberGroups.get(e.barberId)!.push(e);
    }

    for (const [, group] of barberGroups) {
      // Sort by position ascending
      group.sort((a, b) => a.position - b.position);
      let cumulativeWait = 0;
      for (const entry of group) {
        if (entry.status === QueueEntryStatus.IN_CHAIR) {
          // Currently being served — wait = 0 for them
          (entry as any).estimatedWaitMinutes = 0;
          // Add remaining time to cumulative for those behind
          if (entry.startedAt) {
            const duration = entry.totalDurationMinutes ?? entry.booking?.totalDuration ?? entry.service?.durationMinutes ?? 30;
            const elapsed = (Date.now() - entry.startedAt.getTime()) / 60_000;
            cumulativeWait += Math.max(0, Math.ceil(duration - elapsed)) + QueueService.BUFFER_MINUTES;
          }
        } else {
          // WAITING / CALLED — wait = cumulative
          (entry as any).estimatedWaitMinutes = cumulativeWait;
          const duration = entry.totalDurationMinutes ?? entry.booking?.totalDuration ?? entry.service?.durationMinutes ?? 30;
          cumulativeWait += duration + QueueService.BUFFER_MINUTES;
        }
      }
    }

    return entries;
  }

  /** Start service for a called customer (CALLED → IN_CHAIR with startedAt) */
  async startService(salonId: string, queueEntryId: string) {
    const entry = await this.prisma.queueEntry.findUnique({
      where: { id: queueEntryId },
      include: { service: true },
    });

    if (!entry || entry.salonId !== salonId) {
      throw new NotFoundException('Queue entry not found');
    }
    // Allow both CALLED and WAITING → IN_CHAIR (barber may scan before explicitly calling)
    if (entry.status !== QueueEntryStatus.CALLED && entry.status !== QueueEntryStatus.WAITING) {
      throw new BadRequestException('Customer must be in CALLED or WAITING status to start service');
    }

    // Guard: reject if the assigned barber already has someone IN_CHAIR
    if (entry.barberId) {
      const barberBusy = await this.prisma.queueEntry.findFirst({
        where: {
          salonId,
          barberId: entry.barberId,
          status: QueueEntryStatus.IN_CHAIR,
          id: { not: queueEntryId },
        },
      });
      if (barberBusy) {
        throw new BadRequestException(
          'This barber is already serving another customer. Complete or reassign the current service first.',
        );
      }

      // Guard: only allow starting service for the first WAITING/CALLED customer for this barber
      if (entry.status === QueueEntryStatus.WAITING) {
        const firstWaiting = await this.prisma.queueEntry.findFirst({
          where: {
            salonId,
            barberId: entry.barberId,
            status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED] },
          },
          orderBy: { position: 'asc' },
        });
        if (firstWaiting && firstWaiting.id !== queueEntryId) {
          throw new BadRequestException(
            'This customer is not first in line for this barber. Please serve the customers ahead first.',
          );
        }
      }
    }

    // Create booking if queue entry doesn't have one yet (for customer queue joins)
    let bookingId = entry.bookingId;
    if (!bookingId && entry.customerId && entry.barberId && entry.serviceId) {
      const verificationCode = Math.floor(1000 + Math.random() * 9000).toString();
      const booking = await this.prisma.booking.create({
        data: {
          customerId: entry.customerId,
          salonId: entry.salonId,
          barberId: entry.barberId,
          serviceId: entry.serviceId,
          scheduledAt: new Date(), // Service starting now
          verificationCode,
          status: 'IN_PROGRESS',
        },
      });
      bookingId = booking.id;
      this.logger.log(`Booking ${booking.id} created for queue entry ${queueEntryId} at service start`);
    }

    const result = await this.prisma.queueEntry.update({
      where: { id: queueEntryId },
      data: {
        status: QueueEntryStatus.IN_CHAIR,
        startedAt: new Date(),
        bookingId, // Link the booking if just created
      },
      include: {
        salon: { select: { id: true, name: true } },
        barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        service: { select: { id: true, name: true, durationMinutes: true } },
        customer: { select: { id: true, firstName: true, lastName: true, userId: true } },
      },
    });

    // Notify customer: service started
    try {
      if (result.customer?.id) {
        await this.notifications.createNotification({
          customerId: result.customer.id,
          type: NotificationType.SERVICE_STARTED,
          title: 'Service Started',
          body: `Your ${result.service?.name ?? 'service'} has started at ${result.salon?.name ?? 'the salon'}`,
          data: { salonId, queueEntryId, barberId: result.barber?.id },
        });
      }
    } catch (e) { this.logger.warn('Failed to notify customer of service start', e); }

    return result;
  }

  /** Add a walk-in to the queue (always positioned AFTER scheduled bookings) */
  async addWalkIn(
    salonId: string,
    barberId: string | undefined,
    customerName: string,
    customerPhone: string | undefined,
    serviceId: string,
  ) {
    const service = await this.prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) throw new NotFoundException('Service not found');

    // Guard: queue must be enabled
    const salon = await this.prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) throw new NotFoundException('Salon not found');
    if (!salon.queueEnabled) {
      throw new BadRequestException('Queue is currently disabled for this salon');
    }

    // Guard: salon capacity (allow up to 10 customers per seat/barber)
    const activeCount = await this.prisma.queueEntry.count({
      where: { salonId, status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED, QueueEntryStatus.IN_CHAIR] } },
    });
    const maxQueueSize = (salon.capacity ?? 5) * 10;
    if (activeCount >= maxQueueSize) {
      throw new BadRequestException('Salon queue is at full capacity. Please try again later.');
    }

    // Guard: salon must be open (operating hours)
    const isOpen = await this.isSalonOpen(salonId);
    if (!isOpen) {
      throw new BadRequestException('This salon is currently closed. Please try again during operating hours.');
    }

    // Auto-assign barber if not specified
    let assignedBarberId = barberId;
    if (!assignedBarberId) {
      // Exclude owners who don't act as barbers
      const availableBarbers = await this.prisma.barberProfile.findMany({
        where: {
          salonId,
          isAvailable: true,
          OR: [{ isOwner: false }, { actsAsBarber: true }],
        },
        select: { id: true },
      });
      if (availableBarbers.length === 0) {
        throw new NotFoundException('No available barbers at this salon');
      }
      // Pick the barber with the shortest queue
      const queueCounts = await this.prisma.queueEntry.groupBy({
        by: ['barberId'],
        where: {
          salonId,
          status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED, QueueEntryStatus.IN_CHAIR] },
        },
        _count: true,
      });
      const countMap = new Map(queueCounts.map(q => [q.barberId, q._count]));
      let minCount = Infinity;
      let bestBarber = availableBarbers[0].id;
      for (const b of availableBarbers) {
        const cnt = countMap.get(b.id) ?? 0;
        if (cnt < minCount) { minCount = cnt; bestBarber = b.id; }
      }
      assignedBarberId = bestBarber;
    }

    // Per-barber dynamic wait: sums actual service durations + buffer time
    const { waitMinutes: estimatedWaitMinutes, nextPosition: position } =
      await this.calculateBarberWait(salonId, assignedBarberId);

    const entry = await this.prisma.queueEntry.create({
      data: {
        salonId,
        barberId: assignedBarberId,
        type: QueueEntryType.WALK_IN,
        status: QueueEntryStatus.WAITING,
        position,
        customerName,
        customerPhone,
        serviceId,
        serviceName: service.name,
        estimatedWaitMinutes,
      },
    });

    // Notify customer if registered (look up by phone)
    if (customerPhone) {
      try {
        const user = await this.prisma.user.findUnique({ where: { phone: customerPhone } });
        if (user) {
          const custProfile = await this.prisma.customerProfile.findUnique({ where: { userId: user.id } });
          const salon = await this.prisma.salon.findUnique({ where: { id: salonId } });
          if (custProfile) {
            await this.notifications.createNotification({
              customerId: custProfile.id,
              type: NotificationType.QUEUE_WALK_IN,
              title: 'Added to Queue',
              body: `You've been added to ${salon?.name ?? 'the salon'} queue as a walk-in`,
              data: { salonId, position },
            });
          }
        }
      } catch (e) { this.logger.warn('Failed to notify walk-in customer', e); }
    }

    return entry;
  }

  /** Customer joins queue (no booking created yet - booking is created when service starts) */
  async joinQueue(
    userId: string,
    salonId: string,
    barberId: string | undefined,
    serviceId: string,
    serviceIds?: string[],
  ) {
    // Get customer profile and user phone
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
      include: { user: { select: { phone: true } } },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    // Check if customer already has an active queue entry
    const existingEntry = await this.prisma.queueEntry.findFirst({
      where: {
        customerId: customer.id,
        status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED, QueueEntryStatus.IN_CHAIR] },
      },
    });
    if (existingEntry) {
      throw new BadRequestException('You already have an active queue entry. Please complete or cancel it first.');
    }

    // Validate salon exists
    const salon = await this.prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) throw new NotFoundException('Salon not found');

    // Guard: queue must be enabled
    if (!salon.queueEnabled) {
      throw new BadRequestException('Queue is currently disabled for this salon');
    }

    // Guard: salon capacity (allow up to 10 customers per seat/barber)
    const activeCount = await this.prisma.queueEntry.count({
      where: { salonId, status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED, QueueEntryStatus.IN_CHAIR] } },
    });
    const maxQueueSize = (salon.capacity ?? 5) * 10;
    if (activeCount >= maxQueueSize) {
      throw new BadRequestException('Salon queue is at full capacity. Please try again later.');
    }

    // Guard: salon must be open (operating hours)
    const isOpen = await this.isSalonOpen(salonId);
    if (!isOpen) {
      throw new BadRequestException('This salon is currently closed. Please try again during operating hours.');
    }

    // Validate service(s) — support multi-service queue join
    const allServiceIds = serviceIds && serviceIds.length > 0 ? serviceIds : [serviceId];
    const allServices = await this.prisma.service.findMany({
      where: { id: { in: allServiceIds } },
    });
    if (allServices.length === 0) throw new NotFoundException('Service not found');
    const service = allServices[0]; // Primary service for FK
    const totalDuration = allServices.reduce((sum, s) => sum + s.durationMinutes, 0);
    const allServiceNames = allServices.map(s => s.name).join(', ');

    // Get barber - if not provided, auto-assign the least busy available barber
    let barber;
    if (barberId) {
      barber = await this.prisma.barberProfile.findUnique({ where: { id: barberId } });
      if (!barber) throw new NotFoundException('Barber not found');
    } else {
      // Find all available barbers at this salon (exclude owners who don't act as barbers)
      const availableBarbers = await this.prisma.barberProfile.findMany({
        where: {
          salonId,
          isAvailable: true,
          OR: [{ isOwner: false }, { actsAsBarber: true }],
        },
      });
      if (availableBarbers.length === 0) {
        throw new NotFoundException('No available barbers at this salon');
      }

      // Get barbers who are currently busy (IN_CHAIR status)
      const busyBarberIds = await this.prisma.queueEntry.findMany({
        where: {
          salonId,
          status: QueueEntryStatus.IN_CHAIR,
        },
        select: { barberId: true },
      });
      const busyIds = new Set(busyBarberIds.map(e => e.barberId));

      // Filter to only free barbers
      const freeBarbers = availableBarbers.filter(b => !busyIds.has(b.id));

      if (freeBarbers.length > 0) {
        // Randomly select from free barbers
        barber = freeBarbers[Math.floor(Math.random() * freeBarbers.length)];
        this.logger.log(`Auto-assigned free barber ${barber.firstName} (random from ${freeBarbers.length} free)`);
      } else {
        // All barbers busy - assign to barber with shortest queue
        const queueCounts = await this.prisma.queueEntry.groupBy({
          by: ['barberId'],
          where: {
            salonId,
            status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED] },
          },
          _count: true,
        });
        const countMap = new Map(queueCounts.map(q => [q.barberId, q._count]));
        
        // Sort by queue count (ascending) and pick one with least customers
        availableBarbers.sort((a, b) => (countMap.get(a.id) ?? 0) - (countMap.get(b.id) ?? 0));
        barber = availableBarbers[0];
        this.logger.log(`Auto-assigned barber ${barber.firstName} (shortest queue: ${countMap.get(barber.id) ?? 0})`);
      }
    }

    // Per-barber dynamic wait: sums actual service durations + buffer time
    const { waitMinutes: estimatedWaitMinutes, nextPosition: position } =
      await this.calculateBarberWait(salonId, barber.id);

    const customerName = `${customer.firstName} ${customer.lastName}`.trim();

    // Create queue entry without booking (booking created when service starts)
    const queueEntry = await this.prisma.queueEntry.create({
      data: {
        salonId,
        barberId: barber.id,
        customerId: customer.id,
        serviceId,
        type: QueueEntryType.BOOKING, // Customer booking type (not walk-in)
        status: QueueEntryStatus.WAITING,
        position,
        customerName: customerName || 'Customer',
        customerPhone: customer.user?.phone,
        serviceName: allServiceNames,
        totalDurationMinutes: totalDuration,
        estimatedWaitMinutes,
      },
      include: {
        salon: true,
        barber: true,
      },
    });

    this.logger.log(`Customer ${customer.id} joined queue at position ${position}`);

    // Notify barber that a new customer joined queue
    try {
      await this.notifications.createNotification({
        barberId: barber.id,
        type: NotificationType.QUEUE_JOINED,
        title: 'New Customer in Queue',
        body: `${customerName} joined the queue for ${service.name}`,
        data: { salonId, customerId: customer.id, queueEntryId: queueEntry.id },
      });
    } catch (e) { this.logger.warn('Failed to notify barber of queue join', e); }

    // Notify customer that they successfully joined the queue
    try {
      const salonName = queueEntry.salon?.name ?? 'the salon';
      const waitMin = queueEntry.estimatedWaitMinutes ?? 0;
      await this.notifications.createNotification({
        customerId: customer.id,
        type: NotificationType.QUEUE_JOINED,
        title: 'Queue Joined!',
        body: waitMin > 0
          ? `You're #${position} in line at ${salonName}. Estimated wait: ${waitMin} min`
          : `You're #${position} in line at ${salonName}`,
        data: { salonId, queueEntryId: queueEntry.id, position, estimatedWaitMinutes: waitMin },
      });
    } catch (e) { this.logger.warn('Failed to notify customer of queue join', e); }

    return queueEntry;
  }

  /** Customer leaves/cancels their queue entry */
  async leaveQueue(userId: string) {
    // Get customer profile
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    // Find active queue entry for this customer
    const entry = await this.prisma.queueEntry.findFirst({
      where: {
        customerId: customer.id,
        status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED] },
      },
    });

    if (!entry) {
      throw new NotFoundException('No active queue entry found');
    }

    // Update status to SKIPPED (customer left voluntarily)
    const updated = await this.prisma.queueEntry.update({
      where: { id: entry.id },
      data: { status: QueueEntryStatus.SKIPPED, skipReason: 'Customer left queue' },
    });

    this.logger.log(`Customer ${customer.id} left queue entry ${entry.id}`);

    // Notify barber that customer left queue
    try {
      if (entry.barberId) {
        const customerName = `${customer.firstName} ${customer.lastName}`.trim();
        await this.notifications.createNotification({
          barberId: entry.barberId,
          type: NotificationType.QUEUE_LEFT,
          title: 'Customer Left Queue',
          body: `${customerName} left the queue`,
          data: { salonId: entry.salonId, queueEntryId: entry.id },
        });
      }
    } catch (e) { this.logger.warn('Failed to notify barber of queue leave', e); }

    // Notify customer that they left the queue
    try {
      const salon = await this.prisma.salon.findUnique({ where: { id: entry.salonId }, select: { name: true } });
      await this.notifications.createNotification({
        customerId: customer.id,
        type: NotificationType.QUEUE_LEFT,
        title: 'Left Queue',
        body: `You left the queue at ${salon?.name ?? 'the salon'}`,
        data: { salonId: entry.salonId, queueEntryId: entry.id },
      });
    } catch (e) { this.logger.warn('Failed to notify customer of queue leave', e); }

    return updated;
  }

  /** Call the next customer in line */
  async callNext(salonId: string, queueEntryId: string) {
    const entry = await this.prisma.queueEntry.findUnique({
      where: { id: queueEntryId },
    });

    if (!entry || entry.salonId !== salonId) {
      throw new NotFoundException('Queue entry not found');
    }
    if (entry.status !== QueueEntryStatus.WAITING) {
      throw new BadRequestException('Customer is not in waiting status');
    }

    // Guard: reject if the assigned barber already has someone IN_CHAIR
    if (entry.barberId) {
      const barberBusy = await this.prisma.queueEntry.findFirst({
        where: {
          salonId,
          barberId: entry.barberId,
          status: QueueEntryStatus.IN_CHAIR,
          id: { not: queueEntryId },
        },
      });
      if (barberBusy) {
        throw new BadRequestException(
          'This barber is already serving another customer. Complete the current service first.',
        );
      }

      // Guard: only allow calling the first WAITING customer for this barber
      const firstWaiting = await this.prisma.queueEntry.findFirst({
        where: {
          salonId,
          barberId: entry.barberId,
          status: QueueEntryStatus.WAITING,
        },
        orderBy: { position: 'asc' },
      });
      if (firstWaiting && firstWaiting.id !== queueEntryId) {
        throw new BadRequestException(
          'This customer is not first in line for this barber. Please call the customers ahead first.',
        );
      }
    }

    const result = await this.prisma.queueEntry.update({
      where: { id: queueEntryId },
      data: { status: QueueEntryStatus.CALLED, calledAt: new Date() },
      include: {
        salon: { select: { id: true, name: true } },
        barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        service: { select: { id: true, name: true, durationMinutes: true } },
        customer: { select: { id: true, firstName: true, lastName: true, userId: true } },
      },
    });

    // Notify customer: "It's your turn!"
    try {
      if (entry.customerId) {
        const salon = await this.prisma.salon.findUnique({ where: { id: salonId }, select: { name: true } });
        await this.notifications.createNotification({
          customerId: entry.customerId,
          type: NotificationType.QUEUE_CALLED,
          title: "It's Your Turn!",
          body: `Head to ${salon?.name ?? 'the salon'} — you're up next`,
          data: { salonId, queueEntryId },
        });
      }
    } catch (e) { this.logger.warn('Failed to notify customer of call-next', e); }

    return result;
  }

  /** Mark a customer as no-show */
  async markNoShow(salonId: string, queueEntryId: string) {
    const entry = await this.prisma.queueEntry.findUnique({
      where: { id: queueEntryId },
    });

    if (!entry || entry.salonId !== salonId) {
      throw new NotFoundException('Queue entry not found');
    }

    const result = await this.prisma.queueEntry.update({
      where: { id: queueEntryId },
      data: { status: QueueEntryStatus.NO_SHOW },
    });

    // Repack positions and update wait times for remaining entries
    await this.recalculatePositions(salonId);

    // Notify customer: marked as no-show
    try {
      if (entry.customerId) {
        const salon = await this.prisma.salon.findUnique({ where: { id: salonId }, select: { name: true } });
        await this.notifications.createNotification({
          customerId: entry.customerId,
          type: NotificationType.QUEUE_NO_SHOW,
          title: 'Marked as No-Show',
          body: `You were marked as no-show at ${salon?.name ?? 'the salon'}`,
          data: { salonId, queueEntryId },
        });
      }
    } catch (e) { this.logger.warn('Failed to notify customer of no-show', e); }

    return result;
  }

  /** Skip a customer */
  async skipCustomer(salonId: string, queueEntryId: string, reason?: string) {
    const entry = await this.prisma.queueEntry.findUnique({
      where: { id: queueEntryId },
    });

    if (!entry || entry.salonId !== salonId) {
      throw new NotFoundException('Queue entry not found');
    }

    const result = await this.prisma.queueEntry.update({
      where: { id: queueEntryId },
      data: { status: QueueEntryStatus.SKIPPED, skipReason: reason },
    });

    // Repack positions and update wait times for remaining entries
    await this.recalculatePositions(salonId);

    // Notify customer: skipped
    try {
      if (entry.customerId) {
        const salon = await this.prisma.salon.findUnique({ where: { id: salonId }, select: { name: true } });
        await this.notifications.createNotification({
          customerId: entry.customerId,
          type: NotificationType.QUEUE_SKIPPED,
          title: 'Skipped in Queue',
          body: `You were skipped at ${salon?.name ?? 'the salon'}${reason ? ': ' + reason : ''}`,
          data: { salonId, queueEntryId, reason },
        });
      }
    } catch (e) { this.logger.warn('Failed to notify customer of skip', e); }

    return result;
  }

  /** Complete service for a customer */
  async completeService(salonId: string, queueEntryId: string) {
    const entry = await this.prisma.queueEntry.findUnique({
      where: { id: queueEntryId },
    });

    if (!entry || entry.salonId !== salonId) {
      throw new NotFoundException('Queue entry not found');
    }

    // Also update the associated booking status if exists
    if (entry.bookingId) {
      await this.prisma.booking.update({
        where: { id: entry.bookingId },
        data: { status: 'COMPLETED' },
      });
    }

    const result = await this.prisma.queueEntry.update({
      where: { id: queueEntryId },
      data: {
        status: QueueEntryStatus.COMPLETED,
        completedAt: new Date(),
      },
      include: {
        salon: { select: { id: true, name: true } },
        barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        service: { select: { id: true, name: true, durationMinutes: true, price: true } },
        customer: { select: { id: true, firstName: true, lastName: true, userId: true } },
      },
    });

    // Repack positions and update wait times for remaining entries
    await this.recalculatePositions(salonId);

    // Award loyalty points (10 points per ₹100 spent, minimum 10 points per visit)
    let pointsAwarded = 0;
    let tierUpgraded = false;
    let newTierName = '';
    try {
      if (result.customer?.id && result.salon?.id) {
        const servicePrice = (result.service as any)?.price ?? 0;
        pointsAwarded = Math.max(10, Math.round(servicePrice / 10));
        const beforeAccount = await this.prisma.loyaltyAccount.findUnique({
          where: { customerId_salonId: { customerId: result.customer.id, salonId: result.salon.id } },
        });
        const oldTier = beforeAccount?.tier ?? 'BRONZE';
        await this.loyalty.awardPoints(result.customer.id, result.salon.id, pointsAwarded);
        const afterAccount = await this.prisma.loyaltyAccount.findUnique({
          where: { customerId_salonId: { customerId: result.customer.id, salonId: result.salon.id } },
        });
        if (afterAccount && afterAccount.tier !== oldTier) {
          tierUpgraded = true;
          newTierName = afterAccount.tier;
        }
      }
    } catch (e) {
      this.logger.warn('Failed to award loyalty points', e);
    }

    // Notify customer: service completed + points + tier
    try {
      if (result.customer?.id) {
        await this.notifications.createNotification({
          customerId: result.customer.id,
          type: NotificationType.SERVICE_COMPLETED,
          title: 'Service Complete!',
          body: `Thanks for visiting ${result.salon?.name ?? 'the salon'}. Leave a review?`,
          data: { salonId, queueEntryId, bookingId: entry.bookingId },
        });

        if (pointsAwarded > 0) {
          await this.notifications.createNotification({
            customerId: result.customer.id,
            type: NotificationType.LOYALTY_POINTS_EARNED,
            title: 'Points Earned!',
            body: `You earned ${pointsAwarded} loyalty points`,
            data: { salonId, points: pointsAwarded },
          });
        }

        if (tierUpgraded) {
          await this.notifications.createNotification({
            customerId: result.customer.id,
            type: NotificationType.LOYALTY_TIER_UPGRADE,
            title: 'Tier Upgrade!',
            body: `Congratulations! You're now ${newTierName}`,
            data: { salonId, tier: newTierName },
          });
        }
      }
    } catch (e) { this.logger.warn('Failed to notify customer of service completion', e); }

    return result;
  }

  /** Reassign a queue entry to a different barber */
  async reassignEntry(salonId: string, queueEntryId: string, toBarberId: string) {
    const entry = await this.prisma.queueEntry.findUnique({
      where: { id: queueEntryId },
    });

    if (!entry || entry.salonId !== salonId) {
      throw new NotFoundException('Queue entry not found');
    }

    if (entry.status === QueueEntryStatus.COMPLETED || entry.status === QueueEntryStatus.NO_SHOW) {
      throw new BadRequestException('Cannot reassign a completed or no-show entry');
    }

    // Verify the target barber exists and is in the same salon
    const targetBarber = await this.prisma.barberProfile.findUnique({
      where: { id: toBarberId },
    });

    if (!targetBarber || targetBarber.salonId !== salonId) {
      throw new NotFoundException('Target barber not found in this salon');
    }

    if (!targetBarber.isAvailable) {
      throw new BadRequestException('Target barber is not available');
    }

    // Per-barber: calculate position and dynamic wait in target barber's queue
    const { waitMinutes: newWait, nextPosition: newPosition } =
      await this.calculateBarberWait(salonId, toBarberId);

    const updated = await this.prisma.queueEntry.update({
      where: { id: queueEntryId },
      data: {
        barberId: toBarberId,
        position: newPosition,
        estimatedWaitMinutes: newWait,
      },
      include: {
        barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    // Recalculate all affected barber queues
    await this.recalculatePositions(salonId);

    this.logger.log(`Queue entry ${queueEntryId} reassigned to barber ${toBarberId}`);

    // Notify customer of barber reassignment
    try {
      if (entry.customerId) {
        await this.notifications.createNotification({
          customerId: entry.customerId,
          type: NotificationType.QUEUE_REASSIGNED,
          title: 'Barber Changed',
          body: `You've been reassigned to ${targetBarber.firstName} ${targetBarber.lastName}`,
          data: { salonId, queueEntryId, barberId: toBarberId },
        });
      }
    } catch (e) { this.logger.warn('Failed to notify customer of reassignment', e); }

    return updated;
  }

  /**
   * Recalculate positions and estimated wait times PER BARBER.
   * Each barber's queue is independent. Wait times account for:
   *  - Remaining IN_CHAIR service time + buffer
   *  - Each entry's actual service duration + buffer
   * Called after entry removal (completed, skipped, no-show).
   */
  async recalculatePositions(salonId: string) {
    const allEntries = await this.prisma.queueEntry.findMany({
      where: {
        salonId,
        status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED, QueueEntryStatus.IN_CHAIR] },
      },
      orderBy: { position: 'asc' },
      include: {
        service: { select: { durationMinutes: true } },
        booking: { select: { scheduledAt: true, totalDuration: true } },
      },
    });

    // Group by barberId — each barber's queue is independent
    const byBarber = new Map<string, typeof allEntries>();
    for (const entry of allEntries) {
      const list = byBarber.get(entry.barberId) ?? [];
      list.push(entry);
      byBarber.set(entry.barberId, list);
    }

    let totalUpdated = 0;

    for (const [barberId, entries] of byBarber) {
      const inChairEntry = entries.find(e => e.status === QueueEntryStatus.IN_CHAIR);
      const waitingEntries = entries.filter(
        e => e.status === QueueEntryStatus.WAITING || e.status === QueueEntryStatus.CALLED,
      );

      // Sort: bookings first (by scheduledAt), then walk-ins (by position)
      const bookings = waitingEntries
        .filter(e => e.type === QueueEntryType.BOOKING)
        .sort((a, b) => {
          const aTime = a.booking?.scheduledAt?.getTime() ?? 0;
          const bTime = b.booking?.scheduledAt?.getTime() ?? 0;
          return aTime - bTime;
        });
      const walkIns = waitingEntries
        .filter(e => e.type === QueueEntryType.WALK_IN)
        .sort((a, b) => a.position - b.position);

      const sorted = [...bookings, ...walkIns];

      // Base wait: remaining IN_CHAIR time + buffer
      let cumulativeWait = 0;
      const basePosition = inChairEntry?.position ?? 0;

      if (inChairEntry?.startedAt) {
        const serviceDuration = inChairEntry.booking?.totalDuration
          ?? inChairEntry.service?.durationMinutes ?? 30;
        const elapsedMinutes = (Date.now() - inChairEntry.startedAt.getTime()) / 60_000;
        cumulativeWait = Math.max(0, Math.ceil(serviceDuration - elapsedMinutes));
        cumulativeWait += QueueService.BUFFER_MINUTES;
      }

      for (let i = 0; i < sorted.length; i++) {
        const entry = sorted[i];
        const newPosition = basePosition + i + 1;
        const estimatedWait = cumulativeWait;

        if (entry.position !== newPosition || entry.estimatedWaitMinutes !== estimatedWait) {
          await this.prisma.queueEntry.update({
            where: { id: entry.id },
            data: { position: newPosition, estimatedWaitMinutes: estimatedWait },
          });
          totalUpdated++;
        }

        const duration = entry.booking?.totalDuration
          ?? entry.service?.durationMinutes ?? 30;
        cumulativeWait += duration + QueueService.BUFFER_MINUTES;
      }
    }

    this.logger.log(
      `Recalculated positions for ${allEntries.length} entries across ${byBarber.size} barber(s) in salon ${salonId} (${totalUpdated} updated)`,
    );
  }

  /** Get daily stats for a salon — today's completed services + weekly activity */
  async getDailyStats(salonId: string) {
    const now = new Date();

    // Start of today (midnight local)
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Start of this week (Monday)
    const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon...
    const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);

    // Today's completed entries with service price info
    const todayCompleted = await this.prisma.queueEntry.findMany({
      where: {
        salonId,
        status: QueueEntryStatus.COMPLETED,
        completedAt: { gte: todayStart },
      },
      include: {
        service: { select: { price: true, durationMinutes: true } },
      },
    });

    // Weekly completed entries (for activity flow chart)
    const weekCompleted = await this.prisma.queueEntry.findMany({
      where: {
        salonId,
        status: QueueEntryStatus.COMPLETED,
        completedAt: { gte: weekStart },
      },
      select: { completedAt: true },
    });

    // Compute today's stats
    const cutsDone = todayCompleted.length;
    const revenue = todayCompleted.reduce((sum, e) => sum + (e.service?.price ?? 0), 0);

    // Average service time (startedAt → completedAt) in minutes
    const durations = todayCompleted
      .filter(e => e.startedAt && e.completedAt)
      .map(e => (e.completedAt!.getTime() - e.startedAt!.getTime()) / 60000);
    const avgServiceTime = durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;

    // Weekly activity: count per day (Mon=0 ... Sun=6)
    const weeklyActivity = [0, 0, 0, 0, 0, 0, 0];
    for (const entry of weekCompleted) {
      if (entry.completedAt) {
        const d = entry.completedAt.getDay(); // 0=Sun
        const idx = d === 0 ? 6 : d - 1; // convert to Mon=0
        weeklyActivity[idx]++;
      }
    }

    return {
      cutsDone,
      revenue,
      avgServiceTime,
      weeklyActivity,
    };
  }
}
