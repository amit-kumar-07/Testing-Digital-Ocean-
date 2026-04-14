// ════════════════════════════════════════════════════════════
//  Profile Service — DB logic for customer & barber profiles
// ════════════════════════════════════════════════════════════

import { Injectable, ConflictException, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CreateCustomerProfileDto, CreateBarberProfileDto, UpdateProfileDto } from './dto';
import { UserRole as PrismaUserRole } from '@prisma/client';

@Injectable()
export class ProfileService {
  private readonly logger = new Logger(ProfileService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private redis: RedisService,
  ) {}

  // ── Customer ──────────────────────────────────────────────

  async createCustomerProfile(userId: string, dto: CreateCustomerProfileDto) {
    const existing = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('Customer profile already exists');

    // Ensure user role is set to CUSTOMER
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: PrismaUserRole.CUSTOMER },
    });

    return this.prisma.customerProfile.create({
      data: {
        userId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        ...(dto.avatarUrl && { avatarUrl: dto.avatarUrl }),
      },
    });
  }

  async getCustomerProfile(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found');
    return profile;
  }

  async updateCustomerProfile(userId: string, dto: UpdateProfileDto) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found');

    // If email changes, reset emailVerified
    const emailChanged = dto.email !== undefined && dto.email !== profile.email;

    return this.prisma.customerProfile.update({
      where: { userId },
      data: {
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        ...(emailChanged && { emailVerified: false }),
      },
    });
  }

  // ── Email Verification ────────────────────────────────────

  async sendEmailOtp(userId: string): Promise<{ message: string; dev?: string }> {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found');
    if (!profile.email) throw new BadRequestException('No email set on profile');
    if (profile.emailVerified) throw new BadRequestException('Email already verified');

    // Generate 4-digit OTP
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const key = `email_otp:${userId}`;
    await this.redis.set(key, code, 300); // 5 min TTL

    // TODO: integrate real email provider (SendGrid / SES)
    this.logger.warn(`[DEV] Email OTP for ${profile.email}: ${code}`);

    return { message: 'Verification code sent to email', dev: code };
  }

  async verifyEmailOtp(userId: string, code: string): Promise<{ verified: boolean }> {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found');

    // Accept DEV_OTP override
    const devOtpOverride = this.config.get<string>('DEV_OTP');
    const isDev = this.config.get<string>('NODE_ENV') !== 'production';
    const isDevCode = (isDev || !!devOtpOverride) && code === (devOtpOverride || '1234');

    if (!isDevCode) {
      const key = `email_otp:${userId}`;
      const stored = await this.redis.get(key);
      if (!stored || stored !== code) {
        throw new BadRequestException('Invalid or expired verification code');
      }
      await this.redis.del(key);
    }

    await this.prisma.customerProfile.update({
      where: { userId },
      data: { emailVerified: true },
    });

    return { verified: true };
  }

  // ── Barber ────────────────────────────────────────────────

  async createBarberProfile(userId: string, dto: CreateBarberProfileDto) {
    const existing = await this.prisma.barberProfile.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('Barber profile already exists');

    // Ensure user role is set to BARBER
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: PrismaUserRole.BARBER },
    });

    return this.prisma.barberProfile.create({
      data: {
        userId,
        firstName: dto.firstName,
        lastName: dto.lastName,
        bio: dto.bio,
        jobTitle: dto.jobTitle,
        yearsOfExperience: dto.yearsOfExperience ?? 0,
        ...(dto.email && { email: dto.email }),
        ...(dto.avatarUrl && { avatarUrl: dto.avatarUrl }),
      },
    });
  }

  async getBarberProfile(userId: string) {
    const profile = await this.prisma.barberProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Barber profile not found');
    return profile;
  }

  async updateBarberProfile(userId: string, dto: UpdateProfileDto) {
    const profile = await this.prisma.barberProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Barber profile not found');

    // If email changes, reset emailVerified
    const emailChanged = dto.email !== undefined && dto.email !== profile.email;

    return this.prisma.barberProfile.update({
      where: { userId },
      data: {
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        ...(dto.bio !== undefined && { bio: dto.bio }),
        ...(dto.yearsOfExperience !== undefined && { yearsOfExperience: dto.yearsOfExperience }),
        ...(emailChanged && { emailVerified: false }),
      },
    });
  }

  // ── Barber Email Verification ─────────────────────────────

  async sendBarberEmailOtp(userId: string): Promise<{ message: string; dev?: string }> {
    const profile = await this.prisma.barberProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Barber profile not found');
    if (!profile.email) throw new BadRequestException('No email set on profile');
    if (profile.emailVerified) throw new BadRequestException('Email already verified');

    // Generate 4-digit OTP
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const key = `barber_email_otp:${userId}`;
    await this.redis.set(key, code, 300); // 5 min TTL

    // TODO: integrate real email provider (SendGrid / SES)
    this.logger.warn(`[DEV] Barber Email OTP for ${profile.email}: ${code}`);

    return { message: 'Verification code sent to email', dev: code };
  }

  async verifyBarberEmailOtp(userId: string, code: string): Promise<{ verified: boolean }> {
    const profile = await this.prisma.barberProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Barber profile not found');

    // Accept DEV_OTP override
    const devOtpOverride = this.config.get<string>('DEV_OTP');
    const isDev = this.config.get<string>('NODE_ENV') !== 'production';
    const isDevCode = (isDev || !!devOtpOverride) && code === (devOtpOverride || '1234');

    if (!isDevCode) {
      const key = `barber_email_otp:${userId}`;
      const stored = await this.redis.get(key);
      if (!stored || stored !== code) {
        throw new BadRequestException('Invalid or expired verification code');
      }
      await this.redis.del(key);
    }

    await this.prisma.barberProfile.update({
      where: { userId },
      data: { emailVerified: true },
    });

    return { verified: true };
  }
}
