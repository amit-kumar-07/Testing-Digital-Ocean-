import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { NotificationService } from './notification.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@quick-cuts/shared';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationController {
  constructor(private notificationService: NotificationService) {}

  // ─── Notification Preferences (must be before :id routes) ─

  @Get('preferences')
  @ApiOperation({ summary: 'Get notification preferences' })
  getPreferences(@CurrentUser('id') userId: string) {
    return this.notificationService.getPreferences(userId);
  }

  @Put('preferences')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update notification preferences' })
  updatePreferences(
    @CurrentUser('id') userId: string,
    @Body() body: Record<string, boolean>,
  ) {
    return this.notificationService.updatePreferences(userId, body);
  }

  // ─── Customer endpoints ───────────────────────────────────

  @Get()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get my notifications (customer)' })
  getNotifications(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationService.getNotifications(
      userId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 30,
    );
  }

  @Post(':id/read')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark notification as read (customer)' })
  markRead(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.notificationService.markRead(userId, id);
  }

  @Post('read-all')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read (customer)' })
  markAllRead(@CurrentUser('id') userId: string) {
    return this.notificationService.markAllRead(userId);
  }

  @Delete('clear-all')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete all notifications (customer)' })
  clearAll(@CurrentUser('id') userId: string) {
    return this.notificationService.clearAll(userId);
  }

  @Delete(':id')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a single notification (customer)' })
  deleteOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.notificationService.deleteOne(userId, id);
  }

  // ─── Barber endpoints ─────────────────────────────────────

  @Get('barber')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @ApiOperation({ summary: 'Get my notifications (barber)' })
  getBarberNotifications(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationService.getBarberNotifications(
      userId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 30,
    );
  }

  @Post('barber/:id/read')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark notification as read (barber)' })
  markBarberRead(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.notificationService.markBarberRead(userId, id);
  }

  @Post('barber/read-all')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read (barber)' })
  markAllBarberRead(@CurrentUser('id') userId: string) {
    return this.notificationService.markAllBarberRead(userId);
  }

  @Delete('barber/clear-all')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete all notifications (barber)' })
  clearAllBarber(@CurrentUser('id') userId: string) {
    return this.notificationService.clearAllBarber(userId);
  }

  @Delete('barber/:id')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a single notification (barber)' })
  deleteOneBarber(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.notificationService.deleteOneBarber(userId, id);
  }

  // ─── Push token registration ──────────────────────────────

  @Post('register-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register FCM push token' })
  registerToken(
    @CurrentUser('id') userId: string,
    @Body() body: { token: string; platform: string },
  ) {
    return this.notificationService.registerFcmToken(userId, body.token, body.platform);
  }
}
