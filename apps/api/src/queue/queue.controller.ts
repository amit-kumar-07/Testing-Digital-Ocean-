import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { QueueService } from './queue.service';
import { QueueGateway } from './queue.gateway';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ZodPipe } from '../common/pipes/zod.pipe';
import {
  UserRole,
  addWalkInSchema,
  joinQueueSchema,
  callNextSchema,
  markNoShowSchema,
  skipCustomerSchema,
  reassignQueueEntrySchema,
  startServiceSchema,
  completeServiceSchema,
} from '@quick-cuts/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Queue')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('salons/:salonId/queue')
export class QueueController {
  constructor(
    private queueService: QueueService,
    private queueGateway: QueueGateway,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get live queue for a salon (optionally filter by barberId)' })
  async getQueue(
    @Param('salonId') salonId: string,
    @Query('barberId') barberId?: string,
  ) {
    return this.queueService.getQueue(salonId, barberId);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get queue summary with per-barber breakdown (for customer live queue screen)',
    description:
      'Returns total waiting, total in-chair, estimated wait for a new customer, ' +
      'and per-barber details: who is serving whom, how many waiting, and estimated wait for each barber.',
  })
  async getQueueSummary(@Param('salonId') salonId: string) {
    return this.queueService.getQueueSummary(salonId);
  }

  @Get('stats')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get daily stats (today completed, revenue, weekly activity)' })
  async getDailyStats(@Param('salonId') salonId: string) {
    return this.queueService.getDailyStats(salonId);
  }

  @Post('walk-in')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add a walk-in customer to queue' })
  async addWalkIn(
    @Param('salonId') salonId: string,
    @Body(new ZodPipe(addWalkInSchema))
    body: { barberId?: string; customerName: string; customerPhone?: string; serviceId: string },
  ) {
    const result = await this.queueService.addWalkIn(
      salonId,
      body.barberId,
      body.customerName,
      body.customerPhone,
      body.serviceId,
    );
    await this.queueGateway.broadcastQueueUpdate(salonId);
    return result;
  }

  @Post('join')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Customer joins the queue (no booking created yet)' })
  async joinQueue(
    @Param('salonId') salonId: string,
    @CurrentUser() user: { id: string },
    @Body(new ZodPipe(joinQueueSchema))
    body: { barberId?: string; serviceId: string; serviceIds?: string[] },
  ) {
    const result = await this.queueService.joinQueue(
      user.id,
      salonId,
      body.barberId,
      body.serviceId,
      body.serviceIds,
    );
    await this.queueGateway.broadcastQueueUpdate(salonId);
    return result;
  }

  @Post('leave')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Customer leaves the queue' })
  async leaveQueue(
    @Param('salonId') salonId: string,
    @CurrentUser() user: { id: string },
  ) {
    const result = await this.queueService.leaveQueue(user.id);
    await this.queueGateway.broadcastQueueUpdate(salonId);
    return result;
  }

  @Post('call-next')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Call the next customer' })
  async callNext(
    @Param('salonId') salonId: string,
    @Body(new ZodPipe(callNextSchema)) body: { queueEntryId: string },
  ) {
    const result = await this.queueService.callNext(salonId, body.queueEntryId);
    await this.queueGateway.broadcastQueueUpdate(salonId);

    // Emit targeted CALLED event to customer so their UI updates immediately
    if (result.customer?.userId) {
      this.queueGateway.notifyCustomerCalled(result.customer.userId, {
        queueEntryId: result.id,
        salonId: result.salonId,
        salonName: result.salon?.name ?? '',
        barberId: result.barberId ?? '',
        barberName: result.barber ? `${result.barber.firstName} ${result.barber.lastName}`.trim() : '',
      });
    }
    return result;
  }

  @Post('start')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Start service for a called customer (CALLED → IN_CHAIR)' })
  async startService(
    @Param('salonId') salonId: string,
    @Body(new ZodPipe(startServiceSchema)) body: { queueEntryId: string },
  ) {
    const result = await this.queueService.startService(salonId, body.queueEntryId);
    await this.queueGateway.broadcastQueueUpdate(salonId);

    // Emit targeted event to customer if they are a registered user
    // Use customer.userId (User table ID) — that's what the mobile client joins the room with
    if (result.customer?.userId) {
      this.queueGateway.notifyServiceStarted(result.customer.userId, {
        queueEntryId: result.id,
        customerId: result.customer.userId,
        salonId: result.salonId,
        salonName: result.salon?.name ?? '',
        barberId: result.barberId ?? '',
        barberName: result.barber ? `${result.barber.firstName} ${result.barber.lastName}`.trim() : '',
        barberAvatar: result.barber?.avatarUrl ?? null,
        serviceName: result.service?.name ?? result.serviceName ?? '',
        startedAt: result.startedAt?.toISOString() ?? new Date().toISOString(),
        estimatedDurationMinutes: result.service?.durationMinutes ?? 30,
      });
    }
    return result;
  }

  @Post('no-show')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Mark customer as no-show' })
  async markNoShow(
    @Param('salonId') salonId: string,
    @Body(new ZodPipe(markNoShowSchema)) body: { queueEntryId: string },
  ) {
    const result = await this.queueService.markNoShow(salonId, body.queueEntryId);
    await this.queueGateway.broadcastQueueUpdate(salonId);
    return result;
  }

  @Post('skip')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Skip a customer' })
  async skipCustomer(
    @Param('salonId') salonId: string,
    @Body(new ZodPipe(skipCustomerSchema)) body: { queueEntryId: string; reason?: string },
  ) {
    const result = await this.queueService.skipCustomer(salonId, body.queueEntryId, body.reason);
    await this.queueGateway.broadcastQueueUpdate(salonId);
    return result;
  }

  @Post('complete')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Complete service for a customer' })
  async completeService(
    @Param('salonId') salonId: string,
    @Body(new ZodPipe(completeServiceSchema)) body: { queueEntryId: string },
  ) {
    const result = await this.queueService.completeService(salonId, body.queueEntryId);
    await this.queueGateway.broadcastQueueUpdate(salonId);

    // Emit targeted event to customer if they are a registered user
    // Use customer.userId (User table ID) — that's what the mobile client joins the room with
    if (result.customer?.userId) {
      this.queueGateway.notifyServiceCompleted(result.customer.userId, {
        queueEntryId: result.id,
        bookingId: result.bookingId ?? null,
        customerId: result.customer.userId,
        salonId: result.salonId,
        salonName: result.salon?.name ?? '',
        barberId: result.barberId ?? '',
        barberName: result.barber ? `${result.barber.firstName} ${result.barber.lastName}`.trim() : '',
        barberAvatar: result.barber?.avatarUrl ?? null,
        serviceName: result.service?.name ?? result.serviceName ?? '',
        completedAt: result.completedAt?.toISOString() ?? new Date().toISOString(),
      });
    }
    return result;
  }

  @Post('reassign')
  @Roles(UserRole.BARBER, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Reassign a queue entry to a different barber' })
  async reassignEntry(
    @Param('salonId') salonId: string,
    @Body(new ZodPipe(reassignQueueEntrySchema))
    body: { queueEntryId: string; toBarberId: string },
  ) {
    const result = await this.queueService.reassignEntry(salonId, body.queueEntryId, body.toBarberId);
    await this.queueGateway.broadcastQueueUpdate(salonId);
    return result;
  }
}
