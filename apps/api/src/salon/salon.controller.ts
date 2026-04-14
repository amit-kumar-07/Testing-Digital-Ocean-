// ════════════════════════════════════════════════════════════
//  Salon Controller — barber salon management + public routes
// ════════════════════════════════════════════════════════════

import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SalonService } from './salon.service';
import { BookingService } from '../booking/booking.service';
import {
  CreateSalonDto,
  UpdateSalonDto,
  AddServiceDto,
  UpdateServiceDto,
  AddStaffBarberDto,
  UpdateStaffBarberDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

// ════════════════════════════════════════════════════════════
//  Barber-only: /salon/my/*
// ════════════════════════════════════════════════════════════

@ApiTags('Salon (barber)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('salon')
export class SalonOwnerController {
  constructor(
    private salonService: SalonService,
    private bookingService: BookingService,
  ) {}

  @Get('my')
  @ApiOperation({ summary: 'Get my salon (returns null if no salon)' })
  getMySalon(@CurrentUser('id') userId: string) {
    return this.salonService.getMySalon(userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new salon with services & staff' })
  createSalon(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateSalonDto,
  ) {
    return this.salonService.createSalon(userId, dto);
  }

  @Put('my')
  @ApiOperation({ summary: 'Update my salon details' })
  updateSalon(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateSalonDto,
  ) {
    return this.salonService.updateSalon(userId, dto);
  }

  // ─── Services ────────────────────────────────────────────

  @Get('my/services')
  @ApiOperation({ summary: 'List my salon services' })
  getServices(@CurrentUser('id') userId: string) {
    return this.salonService.getServices(userId);
  }

  @Post('my/services')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a service to my salon' })
  addService(
    @CurrentUser('id') userId: string,
    @Body() dto: AddServiceDto,
  ) {
    return this.salonService.addService(userId, dto);
  }

  @Delete('my/services/:serviceId')
  @ApiOperation({ summary: 'Remove a service from my salon' })
  removeService(
    @CurrentUser('id') userId: string,
    @Param('serviceId') serviceId: string,
  ) {
    return this.salonService.removeService(userId, serviceId);
  }

  @Patch('my/services/:serviceId')
  @ApiOperation({ summary: 'Update a service (name, price, duration, etc.)' })
  updateService(
    @CurrentUser('id') userId: string,
    @Param('serviceId') serviceId: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.salonService.updateService(userId, serviceId, dto);
  }

  // ─── Staff ──────────────────────────────────────────────

  @Get('my/staff')
  @ApiOperation({ summary: 'List staff barbers in my salon' })
  getStaffBarbers(@CurrentUser('id') userId: string) {
    return this.salonService.getStaffBarbers(userId);
  }

  @Post('my/staff')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a staff barber to my salon' })
  addStaffBarber(
    @CurrentUser('id') userId: string,
    @Body() dto: AddStaffBarberDto,
  ) {
    return this.salonService.addStaffBarber(userId, dto);
  }

  @Delete('my/staff/:staffId')
  @ApiOperation({ summary: 'Remove a staff barber from my salon' })
  removeStaffBarber(
    @CurrentUser('id') userId: string,
    @Param('staffId') staffId: string,
  ) {
    return this.salonService.removeStaffBarber(userId, staffId);
  }

  @Patch('my/staff/:staffId')
  @ApiOperation({ summary: 'Update staff barber details (role, availability, schedule)' })
  updateStaffBarber(
    @CurrentUser('id') userId: string,
    @Param('staffId') staffId: string,
    @Body() dto: UpdateStaffBarberDto,
  ) {
    return this.salonService.updateStaffBarber(userId, staffId, dto);
  }

  // ─── Bookings (for barber dashboard) ─────────────────────

  @Get('my/bookings')
  @ApiOperation({ summary: 'List upcoming bookings for my salon on a given date' })
  getSalonBookings(
    @CurrentUser('id') userId: string,
    @Query('date') date?: string,
  ) {
    return this.bookingService.getSalonBookings(userId, date);
  }
}

// ════════════════════════════════════════════════════════════
//  Public: /salons/* (for customers)
// ════════════════════════════════════════════════════════════

@ApiTags('Salons (public)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('salons')
export class SalonsPublicController {
  constructor(
    private salonService: SalonService,
    private bookingService: BookingService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List active salons (paginated)' })
  listSalons(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.salonService.listSalons(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get salon by ID with services & barbers' })
  getSalonById(@Param('id') id: string) {
    return this.salonService.getSalonById(id);
  }

  @Get(':id/availability')
  @ApiOperation({ summary: 'Get available time slots for a salon on a given date' })
  getAvailability(
    @Param('id') salonId: string,
    @Query('date') date: string,
    @Query('serviceId') serviceId: string,
    @Query('barberId') barberId?: string,
    @Query('totalDuration') totalDuration?: string,
  ) {
    return this.bookingService.getAvailability(
      salonId, date, serviceId, barberId || undefined,
      totalDuration ? parseInt(totalDuration, 10) : undefined,
    );
  }
}
