// ════════════════════════════════════════════════════════════
//  Profile Controller — REST endpoints for profiles
//  POST/GET/PUT  /customer/profile
//  POST/GET/PUT  /barber/profile
// ════════════════════════════════════════════════════════════

import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CreateCustomerProfileDto, CreateBarberProfileDto, UpdateProfileDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@quick-cuts/shared';

// ─── Customer Profile ───────────────────────────────────────

@Controller('customer/profile')
@UseGuards(JwtAuthGuard)
export class CustomerProfileController {
  constructor(private profileService: ProfileService) {}

  // POST — no @Roles guard; this is an onboarding endpoint.
  // The service will update the user's role to CUSTOMER.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCustomerProfileDto,
  ) {
    return this.profileService.createCustomerProfile(userId, dto);
  }

  @Get()
  get(@CurrentUser('id') userId: string) {
    return this.profileService.getCustomerProfile(userId);
  }

  @Put()
  update(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateCustomerProfile(userId, dto);
  }

  @Post('email/send-otp')
  @HttpCode(HttpStatus.OK)
  sendEmailOtp(@CurrentUser('id') userId: string) {
    return this.profileService.sendEmailOtp(userId);
  }

  @Post('email/verify')
  @HttpCode(HttpStatus.OK)
  verifyEmailOtp(
    @CurrentUser('id') userId: string,
    @Body('code') code: string,
  ) {
    return this.profileService.verifyEmailOtp(userId, code);
  }
}

// ─── Barber Profile ─────────────────────────────────────────

@Controller('barber/profile')
@UseGuards(JwtAuthGuard)
export class BarberProfileController {
  constructor(private profileService: ProfileService) {}

  // POST — no @Roles guard; this is an onboarding endpoint.
  // The service will update the user's role to BARBER.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateBarberProfileDto,
  ) {
    return this.profileService.createBarberProfile(userId, dto);
  }

  @Get()
  get(@CurrentUser('id') userId: string) {
    return this.profileService.getBarberProfile(userId);
  }

  @Put()
  update(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateBarberProfile(userId, dto);
  }

  @Post('email/send-otp')
  @HttpCode(HttpStatus.OK)
  sendEmailOtp(@CurrentUser('id') userId: string) {
    return this.profileService.sendBarberEmailOtp(userId);
  }

  @Post('email/verify')
  @HttpCode(HttpStatus.OK)
  verifyEmailOtp(
    @CurrentUser('id') userId: string,
    @Body('code') code: string,
  ) {
    return this.profileService.verifyBarberEmailOtp(userId, code);
  }
}
