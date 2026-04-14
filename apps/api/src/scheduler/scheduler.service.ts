// ════════════════════════════════════════════════════════════
//  Scheduler Service — auto-inserts scheduled bookings into queue
//  with PRIORITY INSERTION: bookings are inserted before walk-ins
//  and ordered by scheduledAt among other bookings.
// ════════════════════════════════════════════════════════════

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { QueueGateway } from '../queue/queue.gateway';
import type { QueuePositionPayload, BookingDelayedPayload } from '@quick-cuts/shared';

/** Barber rest/cleanup buffer between services (minutes) */
const BARBER_BUFFER_MINUTES = 3;

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private prisma: PrismaService,
    private queueGateway: QueueGateway,
  ) {}

  /**
   * Runs every minute.
   * Finds CONFIRMED bookings whose scheduledAt is within the next 5 minutes
   * and auto-creates a QueueEntry for them with PRIORITY positioning:
   *   - Bookings go BEFORE any WALK_IN entries
   *   - Among bookings, ordered by scheduledAt ascending
   *   - Walk-in positions are shifted down and customers notified
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async insertBookingsIntoQueue() {
    const now = new Date();
    const windowStart = new Date(now.getTime() - 30 * 60_000); // include up to 30 min overdue
    const windowEnd = new Date(now.getTime() + 5 * 60_000); // 5 min from now

    // Find CONFIRMED bookings that are due (or slightly overdue) and don't already have a queue entry
    const dueBookings = await this.prisma.booking.findMany({
      where: {
        status: 'CONFIRMED',
        scheduledAt: {
          gte: windowStart,
          lte: windowEnd,
        },
        queueEntry: null, // No linked queue entry yet
      },
      include: {
        customer: true,
        service: true,
        bookingServices: { orderBy: { displayOrder: 'asc' } },
        barber: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    if (dueBookings.length === 0) return;

    this.logger.log(`Found ${dueBookings.length} booking(s) due within 5 min — inserting into queue`);

    // Sort due bookings by scheduledAt so earlier appointments get lower positions
    dueBookings.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());

    for (const booking of dueBookings) {
      try {
        await this.insertBookingWithPriority(booking);
      } catch (err: any) {
        this.logger.error(`Failed to insert booking ${booking.id} into queue: ${err.message}`);
      }
    }
  }

  /**
   * Insert a booking into the queue with priority positioning.
   * All DB mutations run inside a $transaction for atomicity.
   * Accounts for IN_CHAIR entries when calculating positions and wait times.
   */
  private async insertBookingWithPriority(booking: any) {
    const salonId = booking.salonId;

    // Collect data needed for post-commit notifications
    const shiftedNotifications: { userId: string; payload: QueuePositionPayload }[] = [];
    let delayNotification: { userId: string; payload: BookingDelayedPayload } | null = null;

    const queueEntry = await this.prisma.$transaction(async (tx) => {
      // ── 1. Find the max position among this barber's active entries ──
      const maxPosEntry = await tx.queueEntry.findFirst({
        where: {
          salonId,
          barberId: booking.barberId,
          status: { in: ['WAITING', 'CALLED', 'IN_CHAIR'] },
        },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      const maxPosition = maxPosEntry?.position ?? 0;

      // ── 2. Get WAITING/CALLED entries for this barber with customer.userId for notifications ──
      const waitingEntries = await tx.queueEntry.findMany({
        where: {
          salonId,
          barberId: booking.barberId,
          status: { in: ['WAITING', 'CALLED'] },
        },
        orderBy: { position: 'asc' },
        include: {
          booking: { select: { scheduledAt: true } },
          customer: { select: { id: true, userId: true } },
        },
      });

      // ── 3. Find insertion index (bookings before walk-ins, ordered by scheduledAt) ──
      let targetPosition: number;

      if (waitingEntries.length === 0) {
        // No one waiting — position after all active (IN_CHAIR) entries
        targetPosition = maxPosition + 1;
      } else {
        let insertIndex = waitingEntries.length; // default: end of waiting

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
      const serviceDurationMinutes = booking.totalDuration
        ?? booking.service?.durationMinutes
        ?? 30;

      for (let i = entriesToShift.length - 1; i >= 0; i--) {
        const entry = entriesToShift[i];
        const newWait = (entry.estimatedWaitMinutes ?? 0) + serviceDurationMinutes + BARBER_BUFFER_MINUTES;
        await tx.queueEntry.update({
          where: { id: entry.id },
          data: {
            position: entry.position + 1,
            estimatedWaitMinutes: newWait,
          },
        });

        // Queue notification for after commit (use User.id, not CustomerProfile.id)
        const userId = entry.customer?.userId;
        if (userId) {
          shiftedNotifications.push({
            userId,
            payload: {
              customerId: entry.customerId!,
              position: entry.position + 1,
              estimatedWaitMinutes: newWait,
            },
          });
        }
      }

      if (entriesToShift.length > 0) {
        this.logger.log(
          `Shifted ${entriesToShift.length} queue entries down from position ${targetPosition} in salon ${salonId}`,
        );
      }

      // ── 5. Calculate real estimated wait from barber's current IN_CHAIR service ──
      let estimatedWaitMinutes = 0;

      const barberInChair = await tx.queueEntry.findFirst({
        where: {
          salonId,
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
        estimatedWaitMinutes += BARBER_BUFFER_MINUTES; // barber cleanup time
      }

      // Also add wait from any WAITING entries ahead of this booking (same barber)
      const aheadEntries = waitingEntries.filter(
        e => e.position < targetPosition,
      );
      for (const ahead of aheadEntries) {
        const aheadDuration = (ahead.booking as any)?.totalDuration ?? 30;
        estimatedWaitMinutes += aheadDuration + BARBER_BUFFER_MINUTES;
      }

      // ── 6. Create the queue entry ──
      const customerName = booking.customer
        ? `${booking.customer.firstName} ${booking.customer.lastName}`.trim()
        : 'Customer';

      const serviceName = booking.bookingServices.length > 0
        ? booking.bookingServices.map((bs: any) => bs.serviceName).join(', ')
        : (booking.service?.name ?? 'Service');

      const newEntry = await tx.queueEntry.create({
        data: {
          salonId: booking.salonId,
          barberId: booking.barberId,
          customerId: booking.customerId,
          bookingId: booking.id,
          serviceId: booking.serviceId,
          type: 'BOOKING',
          status: 'WAITING',
          position: targetPosition,
          customerName,
          serviceName,
          estimatedWaitMinutes,
        },
      });

      // ── 7. Update booking status ──
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CHECKED_IN' },
      });

      // ── 8. Prepare delay notification if needed ──
      if (estimatedWaitMinutes > 0 && booking.customer?.userId) {
        const barberName = booking.barber
          ? `${booking.barber.firstName} ${booking.barber.lastName}`.trim()
          : 'Your barber';

        delayNotification = {
          userId: booking.customer.userId,
          payload: {
            customerId: booking.customerId,
            bookingId: booking.id,
            originalScheduledAt: booking.scheduledAt.toISOString(),
            estimatedStartAt: new Date(Date.now() + estimatedWaitMinutes * 60_000).toISOString(),
            delayMinutes: estimatedWaitMinutes,
            barberName,
            reason: 'The current service is running longer than expected',
          },
        };
      }

      this.logger.log(
        `Auto-inserted booking ${booking.id} → queue entry ${newEntry.id} ` +
        `for barber ${booking.barber?.firstName} at PRIORITY position ${targetPosition} ` +
        `(shifted ${entriesToShift.length} entries, wait ~${estimatedWaitMinutes} min)`,
      );

      return newEntry;
    });

    // ── Post-commit: send notifications outside the transaction ──
    setImmediate(async () => {
      for (const n of shiftedNotifications) {
        this.queueGateway.notifyPositionShifted(n.userId, n.payload);
      }
      if (delayNotification) {
        this.queueGateway.notifyBookingDelayed(
          delayNotification.userId,
          delayNotification.payload,
        );
      }
      await this.queueGateway.broadcastQueueUpdate(salonId);
    });
  }
}
