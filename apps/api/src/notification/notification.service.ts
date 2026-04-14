// ════════════════════════════════════════════════════════════
//  Notification Service — create, emit, read, mark-read
// ════════════════════════════════════════════════════════════

import {
  Injectable,
  NotFoundException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QueueGateway } from '../queue/queue.gateway';
import { FirebaseAdminService } from './firebase-admin.service';
import { ServerEvent, SOCKET_ROOMS, NotificationType } from '@quick-cuts/shared';

export interface CreateNotificationInput {
  customerId?: string;
  barberId?: string;
  type: NotificationType | string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => QueueGateway))
    private gateway: QueueGateway,
    private firebase: FirebaseAdminService,
  ) {}

  // ─── Default notification preferences ─────────────────────
  private readonly DEFAULT_PREFS: Record<string, boolean> = {
    queueUpdates: true,
    bookingUpdates: true,
    loyaltyRewards: true,
    reviewReplies: true,
  };

  /** Map a NotificationType to its preference key (null = always send) */
  private prefKeyFor(type: string): string | null {
    const t = type.toUpperCase();
    if (t.startsWith('QUEUE_') || t.startsWith('SERVICE_')) return 'queueUpdates';
    if (t.startsWith('BOOKING_')) return 'bookingUpdates';
    if (t.startsWith('LOYALTY_')) return 'loyaltyRewards';
    if (t === 'REVIEW_RECEIVED') return 'reviewReplies';
    return null; // system / unknown → always allowed
  }

  /** Check if user has this notification category enabled */
  private async isNotifAllowed(userId: string | undefined, type: string): Promise<boolean> {
    if (!userId) return true;
    const key = this.prefKeyFor(type);
    if (!key) return true; // no preference key → always allowed

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { notifPreferences: true },
    });
    const prefs = (user?.notifPreferences as Record<string, boolean> | null) ?? this.DEFAULT_PREFS;
    return prefs[key] !== false; // undefined or true → allowed
  }

  // ─── Create + emit ────────────────────────────────────────

  async createNotification(input: CreateNotificationInput) {
    // Resolve userId to check preferences
    let targetUserId: string | undefined;
    if (input.customerId) {
      const cp = await this.prisma.customerProfile.findUnique({
        where: { id: input.customerId },
        select: { userId: true },
      });
      targetUserId = cp?.userId;
    } else if (input.barberId) {
      const bp = await this.prisma.barberProfile.findUnique({
        where: { id: input.barberId },
        select: { userId: true },
      });
      targetUserId = bp?.userId;
    }

    // Check notification preferences — skip entirely if disabled
    const allowed = await this.isNotifAllowed(targetUserId, input.type);
    if (!allowed) {
      this.logger.log(`Notification skipped (disabled by user prefs): ${input.type} for userId=${targetUserId}`);
      return null;
    }

    const notif = await this.prisma.notification.create({
      data: {
        customerId: input.customerId || undefined,
        barberId: input.barberId || undefined,
        type: input.type,
        title: input.title,
        body: input.body,
        data: input.data ? (input.data as any) : undefined,
      },
    });

    // Emit real-time via socket
    const payload = {
      id: notif.id,
      type: notif.type,
      title: notif.title,
      body: notif.body,
      data: notif.data as Record<string, unknown> | undefined,
      createdAt: notif.createdAt.toISOString(),
    };

    // Resolve CustomerProfile.id → User.id once (used for socket room + FCM push)
    let customerUserId: string | undefined;
    if (input.customerId) {
      const cp = await this.prisma.customerProfile.findUnique({
        where: { id: input.customerId },
        select: { userId: true },
      });
      customerUserId = cp?.userId;
    }

    try {
      if (input.customerId && customerUserId) {
        // Customer rooms use User.id (from JWT), not CustomerProfile.id
        const room = SOCKET_ROOMS.customer(customerUserId);
        this.gateway.server.to(room).emit(ServerEvent.NOTIFICATION, payload);
        this.logger.log(`Notification emitted to customer userId=${customerUserId} (profile=${input.customerId}): ${input.title}`);
      }
      if (input.barberId) {
        const room = SOCKET_ROOMS.barber(input.barberId);
        this.gateway.server.to(room).emit(ServerEvent.NOTIFICATION, payload);
        this.logger.log(`Notification emitted to barber ${input.barberId}: ${input.title}`);
      }
    } catch (err) {
      this.logger.warn('Failed to emit notification via socket', err);
    }

    // Send push notification (best-effort)
    try {
      if (customerUserId) {
        await this.sendPushToUser(customerUserId, input.title, input.body, input.data);
      }
      if (input.barberId) {
        await this.sendPushToBarber(input.barberId, input.title, input.body, input.data);
      }
    } catch (e) {
      this.logger.warn('Failed to send push notification', e);
    }

    return notif;
  }

  // ─── FCM Push Token Registration ──────────────────────────

  async registerFcmToken(userId: string, token: string, platform: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken: token, fcmPlatform: platform },
    });
    this.logger.log(`FCM token registered for user ${userId} (${platform})`);
    return { success: true };
  }

  // ─── Send FCM push (best-effort) ─────────────────────────

  private async sendPushToUser(userId: string | undefined, title: string, body: string, data?: Record<string, unknown>) {
    if (!userId) return;
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { fcmToken: true },
      });
      if (!user?.fcmToken) return;

      // Convert data values to strings (FCM requires string values)
      const stringData: Record<string, string> = {};
      if (data) {
        for (const [k, v] of Object.entries(data)) {
          stringData[k] = String(v ?? '');
        }
      }

      if (this.firebase.isReady) {
        await this.firebase.sendToDevice(user.fcmToken, title, body, stringData);
      } else {
        this.logger.log(`[Push] Firebase not configured — would send to user ${userId}: "${title}"`);
      }
    } catch (e) {
      this.logger.warn('Failed to send push notification', e);
    }
  }

  private async sendPushToBarber(barberId: string | undefined, title: string, body: string, data?: Record<string, unknown>) {
    if (!barberId) return;
    try {
      const barber = await this.prisma.barberProfile.findUnique({
        where: { id: barberId },
        select: { userId: true },
      });
      if (barber) {
        await this.sendPushToUser(barber.userId, title, body, data);
      }
    } catch (e) {
      this.logger.warn('Failed to send push to barber', e);
    }
  }

  /** Convenience: notify all barbers in a salon */
  async notifySalonBarbers(
    salonId: string,
    type: NotificationType | string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ) {
    const barbers = await this.prisma.barberProfile.findMany({
      where: { salonId },
      select: { id: true },
    });
    for (const b of barbers) {
      await this.createNotification({ barberId: b.id, type, title, body, data });
    }
  }

  /** Convenience: notify the salon owner */
  async notifySalonOwner(
    salonId: string,
    type: NotificationType | string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ) {
    const owner = await this.prisma.barberProfile.findFirst({
      where: { salonId, isOwner: true },
      select: { id: true },
    });
    if (owner) {
      await this.createNotification({ barberId: owner.id, type, title, body, data });
    }
  }

  // ─── Customer: get notifications ──────────────────────────

  async getNotifications(userId: string, page = 1, limit = 30) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const skip = (page - 1) * limit;
    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { customerId: customer.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.notification.count({ where: { customerId: customer.id } }),
      this.prisma.notification.count({
        where: { customerId: customer.id, readAt: null },
      }),
    ]);

    return { items, total, unreadCount, page, limit };
  }

  /** Mark customer notification as read */
  async markRead(userId: string, notificationId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const notif = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!notif || notif.customerId !== customer.id) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  }

  /** Mark all customer notifications as read */
  async markAllRead(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    await this.prisma.notification.updateMany({
      where: { customerId: customer.id, readAt: null },
      data: { readAt: new Date() },
    });
    return { success: true };
  }

  // ─── Barber: get notifications ────────────────────────────

  async getBarberNotifications(userId: string, page = 1, limit = 30) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber) throw new NotFoundException('Barber profile not found');

    const skip = (page - 1) * limit;
    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { barberId: barber.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.notification.count({ where: { barberId: barber.id } }),
      this.prisma.notification.count({
        where: { barberId: barber.id, readAt: null },
      }),
    ]);

    return { items, total, unreadCount, page, limit };
  }

  /** Mark barber notification as read */
  async markBarberRead(userId: string, notificationId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber) throw new NotFoundException('Barber profile not found');

    const notif = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!notif || notif.barberId !== barber.id) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  }

  /** Mark all barber notifications as read */
  async markAllBarberRead(userId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber) throw new NotFoundException('Barber profile not found');

    await this.prisma.notification.updateMany({
      where: { barberId: barber.id, readAt: null },
      data: { readAt: new Date() },
    });
    return { success: true };
  }

  // ─── Clear (delete) all notifications ─────────────────────

  /** Delete all customer notifications */
  async clearAll(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const { count } = await this.prisma.notification.deleteMany({
      where: { customerId: customer.id },
    });
    this.logger.log(`Cleared ${count} notifications for customer ${customer.id}`);
    return { success: true, deleted: count };
  }

  /** Delete all barber notifications */
  async clearAllBarber(userId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber) throw new NotFoundException('Barber profile not found');

    const { count } = await this.prisma.notification.deleteMany({
      where: { barberId: barber.id },
    });
    this.logger.log(`Cleared ${count} notifications for barber ${barber.id}`);
    return { success: true, deleted: count };
  }

  /** Delete a single customer notification */
  async deleteOne(userId: string, notificationId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const notif = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!notif || notif.customerId !== customer.id) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.delete({
      where: { id: notificationId },
    });
    this.logger.log(`Deleted notification ${notificationId} for customer ${customer.id}`);
    return { success: true };
  }

  /** Delete a single barber notification */
  async deleteOneBarber(userId: string, notificationId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber) throw new NotFoundException('Barber profile not found');

    const notif = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!notif || notif.barberId !== barber.id) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.delete({
      where: { id: notificationId },
    });
    this.logger.log(`Deleted notification ${notificationId} for barber ${barber.id}`);
    return { success: true };
  }

  // ─── Notification Preferences ─────────────────────────────

  async getPreferences(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { notifPreferences: true },
    });
    const prefs = (user?.notifPreferences as Record<string, boolean> | null) ?? {};
    // Merge with defaults so the client always gets a full object
    return { ...this.DEFAULT_PREFS, ...prefs };
  }

  async updatePreferences(userId: string, prefs: Record<string, boolean>) {
    // Only allow known keys
    const allowed = new Set(Object.keys(this.DEFAULT_PREFS));
    const clean: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(prefs)) {
      if (allowed.has(k) && typeof v === 'boolean') clean[k] = v;
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { notifPreferences: clean },
    });
    this.logger.log(`Notification preferences updated for user ${userId}`);
    return { ...this.DEFAULT_PREFS, ...clean };
  }
}
