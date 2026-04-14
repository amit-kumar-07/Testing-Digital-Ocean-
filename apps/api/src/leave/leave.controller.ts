// ════════════════════════════════════════════════════════════
//  Leave Controller — leave request endpoints
// ════════════════════════════════════════════════════════════

import {
  Controller,
  Get,
  Post,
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
import { LeaveService } from './leave.service';
import { CreateLeaveRequestDto, ReviewLeaveDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@quick-cuts/shared';

@ApiTags('Leave')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('salon/my/leave')
export class LeaveController {
  constructor(private leaveService: LeaveService) {}

  @Post()
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a leave request' })
  createLeaveRequest(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateLeaveRequestDto,
  ) {
    return this.leaveService.createLeaveRequest(userId, dto);
  }

  @Get()
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @ApiOperation({ summary: 'List leave requests (owner sees all, staff sees own)' })
  getLeaveRequests(
    @CurrentUser('id') userId: string,
    @Query('status') status?: string,
  ) {
    return this.leaveService.getLeaveRequests(userId, status);
  }

  @Get('calendar')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @ApiOperation({ summary: 'Get leave calendar data for date range' })
  getLeaveCalendar(
    @CurrentUser('id') userId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.leaveService.getLeaveCalendar(userId, startDate, endDate);
  }

  @Patch(':leaveId/approve')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @ApiOperation({ summary: 'Approve a leave request (owner/manager only)' })
  approveLeave(
    @CurrentUser('id') userId: string,
    @Param('leaveId') leaveId: string,
    @Body() dto: ReviewLeaveDto,
  ) {
    return this.leaveService.approveLeave(userId, leaveId, dto);
  }

  @Patch(':leaveId/reject')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @ApiOperation({ summary: 'Reject a leave request (owner/manager only)' })
  rejectLeave(
    @CurrentUser('id') userId: string,
    @Param('leaveId') leaveId: string,
    @Body() dto: ReviewLeaveDto,
  ) {
    return this.leaveService.rejectLeave(userId, leaveId, dto);
  }

  @Delete(':leaveId')
  @Roles(UserRole.BARBER, UserRole.OWNER)
  @ApiOperation({ summary: 'Cancel a pending leave request (own only)' })
  cancelLeave(
    @CurrentUser('id') userId: string,
    @Param('leaveId') leaveId: string,
  ) {
    return this.leaveService.cancelLeave(userId, leaveId);
  }
}
