// ════════════════════════════════════════════════════════════
//  Salon Service — business logic for salon CRUD
// ════════════════════════════════════════════════════════════

import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSalonDto,
  UpdateSalonDto,
  AddServiceDto,
  AddStaffBarberDto,
  UpdateStaffBarberDto,
} from './dto';
import { SalonStatus, NotificationType, QueueEntryStatus } from '@quick-cuts/shared';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class SalonService {
  private readonly logger = new Logger(SalonService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => NotificationService))
    private notifications: NotificationService,
  ) {}

  // ─── Get my salon (barber's salon via their profile) ─────

  async getMySalon(userId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber) throw new NotFoundException('Barber profile not found');

    if (!barber.salonId) {
      return null; // No salon yet — frontend shows NoSalonScreen
    }

    return this.prisma.salon.findUnique({
      where: { id: barber.salonId },
      include: {
        services: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
        barbers: {
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { phone: true } } },
        },
        operatingHours: true,
      },
    });
  }

  // ─── Create salon + services + staff in one transaction ──

  async createSalon(userId: string, dto: CreateSalonDto) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber) throw new NotFoundException('Barber profile not found');
    if (barber.salonId) throw new ConflictException('You already have a salon');

    const salon = await this.prisma.$transaction(async (tx) => {
      // 1. Create the salon
      const newSalon = await tx.salon.create({
        data: {
          name: dto.name,
          address: dto.address,
          city: dto.city || 'Unknown',
          latitude: dto.latitude ?? 0,
          longitude: dto.longitude ?? 0,
          phone: dto.phone,
          amenities: dto.amenities ?? [],
          coverImageUrl: dto.coverImageUrl ?? null,
          galleryImages: dto.galleryImages ?? [],
          capacity: dto.capacity ?? 5,
          queueEnabled: dto.queueEnabled ?? true,
          status: SalonStatus.ACTIVE,
          ownerId: userId,
        },
      });

      // 2. Link the owner barber to this salon
      await tx.barberProfile.update({
        where: { userId },
        data: {
          salonId: newSalon.id,
          isOwner: true,
          actsAsBarber: dto.ownerActsAsBarber ?? false,
        },
      });

      // 3. Bulk-create services if provided
      if (dto.services && dto.services.length > 0) {
        await tx.service.createMany({
          data: dto.services.map((s) => ({
            salonId: newSalon.id,
            name: s.name,
            description: s.description,
            durationMinutes: s.durationMinutes,
            price: s.price,
            currency: s.currency ?? 'INR',
          })),
        });
      }

      // 4. Create staff barbers if provided (new User + BarberProfile)
      if (dto.barbers && dto.barbers.length > 0) {
        for (const staff of dto.barbers) {
          const staffPhone = staff.phone || `+91${Date.now()}${Math.floor(Math.random() * 1000)}`;
          // Upsert: if a user with this phone already exists, reuse them
          const staffUser = await tx.user.upsert({
            where: { phone: staffPhone },
            update: { role: 'BARBER' },
            create: { phone: staffPhone, role: 'BARBER' },
          });
          await tx.barberProfile.upsert({
            where: { userId: staffUser.id },
            update: {
              salonId: newSalon.id,
              firstName: staff.firstName,
              lastName: staff.lastName ?? '',
              avatarUrl: staff.avatarUrl ?? null,
              bio: staff.bio,
              yearsOfExperience: staff.yearsOfExperience ?? 0,
              specialties: staff.specialties ?? [],
              workingDays: staff.workingDays ?? [],
              startTime: staff.startTime,
              endTime: staff.endTime,
              isOwner: false,
            },
            create: {
              userId: staffUser.id,
              salonId: newSalon.id,
              firstName: staff.firstName,
              lastName: staff.lastName ?? '',
              avatarUrl: staff.avatarUrl ?? null,
              bio: staff.bio,
              yearsOfExperience: staff.yearsOfExperience ?? 0,
              specialties: staff.specialties ?? [],
              workingDays: staff.workingDays ?? [],
              startTime: staff.startTime,
              endTime: staff.endTime,
              isOwner: false,
            },
          });
        }
      }

      // Return salon with relations
      return tx.salon.findUnique({
        where: { id: newSalon.id },
        include: {
          services: true,
          barbers: {
            include: { user: { select: { phone: true } } },
          },
          operatingHours: true,
        },
      });
    });

    this.logger.log(`Salon "${dto.name}" created for user ${userId}`);
    return salon;
  }

  // ─── Update salon details ────────────────────────────────

  async updateSalon(userId: string, dto: UpdateSalonDto) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    const salon = await this.prisma.salon.findUnique({
      where: { id: barber.salonId },
    });
    if (!salon) throw new NotFoundException('Salon not found');
    if (salon.ownerId !== userId) throw new ForbiddenException('Not salon owner');

    const updated = await this.prisma.salon.update({
      where: { id: salon.id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.latitude !== undefined && { latitude: dto.latitude }),
        ...(dto.longitude !== undefined && { longitude: dto.longitude }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.amenities !== undefined && { amenities: dto.amenities }),
        ...(dto.coverImageUrl !== undefined && { coverImageUrl: dto.coverImageUrl }),
        ...(dto.galleryImages !== undefined && { galleryImages: dto.galleryImages }),
        ...(dto.capacity !== undefined && { capacity: dto.capacity }),
        ...(dto.queueEnabled !== undefined && { queueEnabled: dto.queueEnabled }),
        ...(dto.status !== undefined && { status: dto.status as SalonStatus }),
      },
      include: { services: true, barbers: true },
    });

    // Update owner's actsAsBarber flag if provided
    if (dto.ownerActsAsBarber !== undefined) {
      await this.prisma.barberProfile.update({
        where: { id: barber.id },
        data: { actsAsBarber: dto.ownerActsAsBarber },
      });
    }

    return updated;
  }

  // ─── Add a single service ────────────────────────────────

  async addService(userId: string, dto: AddServiceDto) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    return this.prisma.service.create({
      data: {
        salonId: barber.salonId,
        name: dto.name,
        description: dto.description,
        durationMinutes: dto.durationMinutes,
        price: dto.price,
        currency: dto.currency ?? 'INR',
      },
    });
  }

  // ─── Remove a service ────────────────────────────────────

  async removeService(userId: string, serviceId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!service || service.salonId !== barber.salonId) {
      throw new NotFoundException('Service not found');
    }

    // Soft-delete: mark inactive
    return this.prisma.service.update({
      where: { id: serviceId },
      data: { isActive: false },
    });
  }

  // ─── Update a service ────────────────────────────────────

  async updateService(userId: string, serviceId: string, dto: Partial<{
    name: string;
    description: string;
    durationMinutes: number;
    price: number;
    currency: string;
    isActive: boolean;
  }>) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!service || service.salonId !== barber.salonId) {
      throw new NotFoundException('Service not found');
    }

    return this.prisma.service.update({
      where: { id: serviceId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.durationMinutes !== undefined && { durationMinutes: dto.durationMinutes }),
        ...(dto.price !== undefined && { price: dto.price }),
        ...(dto.currency !== undefined && { currency: dto.currency }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  // ─── Add a staff barber ──────────────────────────────────

  async addStaffBarber(userId: string, dto: AddStaffBarberDto) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    const salon = await this.prisma.salon.findUnique({
      where: { id: barber.salonId },
    });
    if (!salon || salon.ownerId !== userId) {
      throw new ForbiddenException('Not salon owner');
    }

    // Create a user account for the staff barber
    const phone = dto.phone || `+91${Date.now()}`;
    let staffUser = await this.prisma.user.findUnique({ where: { phone } });

    if (!staffUser) {
      staffUser = await this.prisma.user.create({
        data: { phone, role: 'BARBER' },
      });
    }

    const existingProfile = await this.prisma.barberProfile.findUnique({
      where: { userId: staffUser.id },
    });

    if (existingProfile) {
      // Update to join this salon
      const updated = await this.prisma.barberProfile.update({
        where: { userId: staffUser.id },
        data: {
          salonId: barber.salonId,
          firstName: dto.firstName,
          lastName: dto.lastName ?? '',
          avatarUrl: dto.avatarUrl ?? existingProfile.avatarUrl,
          bio: dto.bio,
          yearsOfExperience: dto.yearsOfExperience ?? 0,
          specialties: dto.specialties ?? [],
          workingDays: dto.workingDays ?? [],
          startTime: dto.startTime,
          endTime: dto.endTime,
        },
      });

      // Notify the added barber
      try {
        const salon = await this.prisma.salon.findUnique({ where: { id: barber.salonId! }, select: { name: true } });
        await this.notifications.createNotification({
          barberId: updated.id,
          type: NotificationType.STAFF_ADDED,
          title: 'Welcome!',
          body: `You've been added to ${salon?.name ?? 'a salon'}`,
          data: { salonId: barber.salonId },
        });
      } catch (e) { this.logger.warn('Failed to notify staff barber of addition', e); }

      return updated;
    }

    const created = await this.prisma.barberProfile.create({
      data: {
        userId: staffUser.id,
        salonId: barber.salonId,
        firstName: dto.firstName,
        lastName: dto.lastName ?? '',
        avatarUrl: dto.avatarUrl ?? null,
        bio: dto.bio,
        yearsOfExperience: dto.yearsOfExperience ?? 0,
        specialties: dto.specialties ?? [],
        workingDays: dto.workingDays ?? [],
        startTime: dto.startTime,
        endTime: dto.endTime,
        isOwner: false,
      },
    });

    // Notify the added barber
    try {
      const salon = await this.prisma.salon.findUnique({ where: { id: barber.salonId! }, select: { name: true } });
      await this.notifications.createNotification({
        barberId: created.id,
        type: NotificationType.STAFF_ADDED,
        title: 'Welcome!',
        body: `You've been added to ${salon?.name ?? 'a salon'}`,
        data: { salonId: barber.salonId },
      });
    } catch (e) { this.logger.warn('Failed to notify staff barber of addition', e); }

    return created;
  }

  // ─── List staff barbers (with leave status + queue counts) ──

  async getStaffBarbers(userId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const staff = await this.prisma.barberProfile.findMany({
      where: { salonId: barber.salonId },
      orderBy: { createdAt: 'asc' },
      include: {
        _count: {
          select: {
            queueEntries: {
              where: { status: { in: ['WAITING', 'CALLED', 'IN_CHAIR'] } },
            },
          },
        },
        leaveRequests: {
          where: {
            status: 'APPROVED',
            startDate: { lte: endOfDay },
            endDate: { gte: today },
          },
          take: 1,
        },
      },
    });

    return staff.map(s => ({
      ...s,
      currentQueueCount: s._count.queueEntries,
      isOnLeave: s.leaveRequests.length > 0,
      leaveEndDate: s.leaveRequests[0]?.endDate ?? null,
      _count: undefined,
      leaveRequests: undefined,
    }));
  }

  // ─── Remove a staff barber ───────────────────────────────

  async removeStaffBarber(userId: string, staffId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    const staff = await this.prisma.barberProfile.findUnique({
      where: { id: staffId },
    });
    if (!staff || staff.salonId !== barber.salonId) {
      throw new NotFoundException('Staff member not found');
    }
    if (staff.isOwner) {
      throw new ForbiddenException('Cannot remove salon owner');
    }

    const salon = await this.prisma.salon.findUnique({ where: { id: barber.salonId! }, select: { name: true } });

    const removed = await this.prisma.barberProfile.update({
      where: { id: staffId },
      data: { salonId: null },
    });

    // Notify the removed barber
    try {
      await this.notifications.createNotification({
        barberId: staffId,
        type: NotificationType.STAFF_REMOVED,
        title: 'Removed from Salon',
        body: `You've been removed from ${salon?.name ?? 'a salon'}`,
        data: { salonId: barber.salonId },
      });
    } catch (e) { this.logger.warn('Failed to notify staff barber of removal', e); }

    return removed;
  }

  // ─── Update a staff barber ───────────────────────────────

  async updateStaffBarber(userId: string, staffId: string, dto: UpdateStaffBarberDto) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    const salon = await this.prisma.salon.findUnique({
      where: { id: barber.salonId },
    });
    if (!salon) throw new NotFoundException('Salon not found');

    // Only owner/manager can update other staff
    const isOwnerOrManager = barber.isOwner || barber.staffRole === 'OWNER' || barber.staffRole === 'MANAGER';
    if (!isOwnerOrManager && barber.id !== staffId) {
      throw new ForbiddenException('You can only update your own profile');
    }

    // Only owner can change roles
    if (dto.staffRole && !barber.isOwner && barber.staffRole !== 'OWNER') {
      throw new ForbiddenException('Only salon owner can change staff roles');
    }

    const staff = await this.prisma.barberProfile.findUnique({
      where: { id: staffId },
    });
    if (!staff || staff.salonId !== barber.salonId) {
      throw new NotFoundException('Staff member not found');
    }

    // Update phone on the User record (not on BarberProfile)
    if (dto.phone !== undefined || dto.email !== undefined) {
      await this.prisma.user.update({
        where: { id: staff.userId },
        data: {
          ...(dto.phone !== undefined && { phone: dto.phone }),
        },
      });
    }

    return this.prisma.barberProfile.update({
      where: { id: staffId },
      data: {
        ...(dto.staffRole !== undefined && { staffRole: dto.staffRole as any }),
        ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
        ...(dto.specialties !== undefined && { specialties: dto.specialties }),
        ...(dto.workingDays !== undefined && { workingDays: dto.workingDays }),
        ...(dto.startTime !== undefined && { startTime: dto.startTime }),
        ...(dto.endTime !== undefined && { endTime: dto.endTime }),
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.bio !== undefined && { bio: dto.bio }),
        ...(dto.yearsOfExperience !== undefined && { yearsOfExperience: dto.yearsOfExperience }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        ...(dto.actsAsBarber !== undefined && { actsAsBarber: dto.actsAsBarber }),        ...(dto.actsAsBarber !== undefined && { actsAsBarber: dto.actsAsBarber }),      },
      include: { user: { select: { phone: true } } },
    });
  }

  // ─── Get services for a salon ────────────────────────────

  async getServices(userId: string) {
    const barber = await this.prisma.barberProfile.findUnique({
      where: { userId },
    });
    if (!barber?.salonId) throw new NotFoundException('No salon found');

    return this.prisma.service.findMany({
      where: { salonId: barber.salonId, isActive: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  // ─── Public: get salon by ID (for customers) ────────────

  async getSalonById(salonId: string) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      include: {
        services: { where: { isActive: true } },
        barbers: true,
        operatingHours: true,
        reviews: {
          take: 20,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: { select: { firstName: true, lastName: true, avatarUrl: true } },
            barber: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!salon) throw new NotFoundException('Salon not found');

    // Compute salon-level aggregate rating
    const agg = await this.prisma.review.aggregate({
      where: { salonId },
      _avg: { rating: true },
      _count: true,
    });

    // Compute per-barber average ratings
    const barberRatings = await this.prisma.review.groupBy({
      by: ['barberId'],
      where: { salonId },
      _avg: { rating: true },
      _count: true,
    });
    const barberRatingMap = Object.fromEntries(
      barberRatings.map((br) => [br.barberId, { avgRating: br._avg.rating ?? 0, reviewCount: br._count }]),
    );

    // Attach ratings to barbers
    const barbersWithRatings = salon.barbers.map((b) => ({
      ...b,
      avgRating: barberRatingMap[b.id]?.avgRating ?? 0,
      reviewCount: barberRatingMap[b.id]?.reviewCount ?? 0,
    }));

    return {
      ...salon,
      barbers: barbersWithRatings,
      avgRating: agg._avg.rating ?? 0,
      reviewCount: agg._count,
    };
  }

  // ─── Public: list salons (for customer explore) ──────────

  async listSalons(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.salon.findMany({
        where: { status: { in: [SalonStatus.ACTIVE, SalonStatus.SUSPENDED] } },
        include: {
          services: { where: { isActive: true }, take: 5 },
          barbers: { select: { id: true, firstName: true, avatarUrl: true } },
          operatingHours: true,
          _count: { select: { reviews: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.salon.count({ where: { status: { in: [SalonStatus.ACTIVE, SalonStatus.SUSPENDED] } } }),
    ]);

    // Compute average rating per salon
    const salonIds = items.map((s) => s.id);
    const ratings = salonIds.length
      ? await this.prisma.review.groupBy({
          by: ['salonId'],
          where: { salonId: { in: salonIds } },
          _avg: { rating: true },
          _count: true,
        })
      : [];
    const ratingMap = Object.fromEntries(
      ratings.map((r) => [r.salonId, { avgRating: r._avg.rating ?? 0, reviewCount: r._count }]),
    );

    // Compute active queue counts per salon (WAITING + CALLED + IN_CHAIR)
    const queueCounts = salonIds.length
      ? await this.prisma.queueEntry.groupBy({
          by: ['salonId'],
          where: {
            salonId: { in: salonIds },
            status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED, QueueEntryStatus.IN_CHAIR] },
          },
          _count: true,
        })
      : [];
    const queueCountMap = Object.fromEntries(
      queueCounts.map((q) => [q.salonId, q._count]),
    );

    // Compute waiting-only counts for wait time estimation
    const waitingCounts = salonIds.length
      ? await this.prisma.queueEntry.groupBy({
          by: ['salonId'],
          where: {
            salonId: { in: salonIds },
            status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.CALLED] },
          },
          _count: true,
        })
      : [];
    const waitingCountMap = Object.fromEntries(
      waitingCounts.map((q) => [q.salonId, q._count]),
    );

    const enriched = items.map((s) => ({
      ...s,
      avgRating: ratingMap[s.id]?.avgRating ?? 0,
      reviewCount: ratingMap[s.id]?.reviewCount ?? 0,
      queueCount: queueCountMap[s.id] ?? 0,
      waitingCount: waitingCountMap[s.id] ?? 0,
    }));

    return {
      items: enriched,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
