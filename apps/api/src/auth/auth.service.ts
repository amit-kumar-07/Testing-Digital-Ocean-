import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { OtpService } from './otp.service';
import { Msg91Service } from '../msg91/msg91.service';
import { UserRole } from '@quick-cuts/shared';
import { UserRole as PrismaUserRole } from '@prisma/client';
import type { JwtPayload, TokenPair } from '@quick-cuts/shared';
import { v4 as uuid } from 'uuid';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private redis: RedisService,
    private otpService: OtpService,
    private msg91: Msg91Service,
  ) {}

  /** Send OTP to phone number */
  async sendOtp(phone: string, role: UserRole): Promise<{ message: string }> {
    const code = this.otpService.generate();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min

    await this.prisma.otpCode.create({
      data: { phone, code, role: role as PrismaUserRole, expiresAt },
    });

    // Send SMS via MSG91 (falls back to console log if keys missing)
    await this.msg91.sendSmsOtp(phone, code);

    return { message: 'OTP sent successfully' };
  }

  /** Verify OTP and return token pair */
  async verifyOtp(phone: string, code: string, role: UserRole): Promise<TokenPair> {
    // ── Dev stub: accept DEV_OTP in non-production OR when DEV_OTP env is set ──
    const isDev = this.config.get<string>('NODE_ENV') !== 'production';
    const devOtpOverride = this.config.get<string>('DEV_OTP');
    const isDevCode = (isDev || !!devOtpOverride) && code === (devOtpOverride || this.otpService.DEV_CODE);

    let otp: { id: string } | null = null;
    if (!isDevCode) {
      otp = await this.prisma.otpCode.findFirst({
        where: {
          phone,
          code,
          role: role as PrismaUserRole,
          verified: false,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!otp) {
        throw new UnauthorizedException('Invalid or expired OTP');
      }
    }

    // Mark OTP used (skip for dev stub)
    if (otp) {
      await this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { verified: true },
      });
    }

    // Upsert user — update role when user switches between customer/barber
    let user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await this.prisma.user.create({
        data: { phone, role: role as PrismaUserRole },
      });
    } else if (user.role !== (role as PrismaUserRole)) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { role: role as PrismaUserRole },
      });
    }

    return this.generateTokenPair(user.id, user.role, user.phone);
  }

  /** Refresh access token */
  async refresh(refreshToken: string): Promise<TokenPair> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Rotate: delete old, issue new
    // Use deleteMany to avoid crash when concurrent requests already deleted the token
    const deleted = await this.prisma.refreshToken.deleteMany({
      where: { id: stored.id },
    });

    if (deleted.count === 0) {
      // Another concurrent request already rotated this token
      throw new UnauthorizedException('Refresh token already used');
    }

    return this.generateTokenPair(
      stored.user.id,
      stored.user.role,
      stored.user.phone,
    );
  }

  /** Logout — revoke refresh token */
  async logout(refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({
      where: { token: refreshToken },
    });
  }

  /** Delete account — permanently removes user and all cascaded data */
  async deleteAccount(userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Find profiles linked to this user
      const customer = await tx.customerProfile.findUnique({ where: { userId } });
      const barber = await tx.barberProfile.findUnique({ where: { userId } });

      if (customer) {
        // Delete records referencing customer profile (order matters for FK constraints)
        await tx.notification.deleteMany({ where: { customerId: customer.id } });
        await tx.loyaltyAccount.deleteMany({ where: { customerId: customer.id } });
        await tx.favoriteSalon.deleteMany({ where: { customerId: customer.id } });
        await tx.conversationParticipant.deleteMany({ where: { customerId: customer.id } });
        // Reviews reference both customer and booking — delete first
        await tx.review.deleteMany({ where: { customerId: customer.id } });
        // Queue entries may reference bookings — delete before bookings
        await tx.queueEntry.deleteMany({ where: { customerId: customer.id } });
        // Delete booking services before bookings
        const bookingIds = (await tx.booking.findMany({
          where: { customerId: customer.id },
          select: { id: true },
        })).map(b => b.id);
        if (bookingIds.length > 0) {
          await tx.bookingService.deleteMany({ where: { bookingId: { in: bookingIds } } });
        }
        await tx.booking.deleteMany({ where: { customerId: customer.id } });
      }

      if (barber) {
        // Delete records referencing barber profile
        await tx.notification.deleteMany({ where: { barberId: barber.id } });
        await tx.review.deleteMany({ where: { barberId: barber.id } });
        await tx.queueEntry.deleteMany({ where: { barberId: barber.id } });
        const barberBookingIds = (await tx.booking.findMany({
          where: { barberId: barber.id },
          select: { id: true },
        })).map(b => b.id);
        if (barberBookingIds.length > 0) {
          await tx.bookingService.deleteMany({ where: { bookingId: { in: barberBookingIds } } });
        }
        await tx.booking.deleteMany({ where: { barberId: barber.id } });
      }

      // Now cascade-safe: delete user (cascades to profiles, refresh tokens)
      await tx.refreshToken.deleteMany({ where: { userId } });
      if (customer) await tx.customerProfile.delete({ where: { userId } }).catch(() => {});
      if (barber) await tx.barberProfile.delete({ where: { userId } }).catch(() => {});
      await tx.user.delete({ where: { id: userId } });
    });
  }

  // ── Private helpers ────────────────────────────────────────

  private async generateTokenPair(
    userId: string,
    role: string,
    phone: string,
  ): Promise<TokenPair> {
    const payload: JwtPayload = { sub: userId, role, phone };

    const accessToken = this.jwt.sign(payload);

    const refreshToken = uuid();
    const refreshExpiresIn = this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');
    const refreshMs = this.parseDuration(refreshExpiresIn);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token: refreshToken,
        expiresAt: new Date(Date.now() + refreshMs),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 minutes in seconds
      userId,
      role: role as any,
    };
  }

  private parseDuration(dur: string): number {
    const match = dur.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;
    const val = parseInt(match[1], 10);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60_000,
      h: 3_600_000,
      d: 86_400_000,
    };
    return val * (multipliers[unit] ?? 86_400_000);
  }
}
