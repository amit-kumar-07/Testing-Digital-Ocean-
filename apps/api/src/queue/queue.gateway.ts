import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger, UseGuards, Inject, forwardRef } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { QueueService } from './queue.service';
import {
  ServerEvent,
  ClientEvent,
  SOCKET_ROOMS,
  type ServiceStartedPayload,
  type ServiceCompletedPayload,
  type QueuePositionPayload,
  type BookingDelayedPayload,
} from '@quick-cuts/shared';

@WebSocketGateway({
  namespace: '/queue',
  cors: { origin: '*' },
})
export class QueueGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(QueueGateway.name);

  constructor(
    @Inject(forwardRef(() => QueueService))
    private queueService: QueueService,
  ) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage(ClientEvent.JOIN_SALON_QUEUE)
  async handleJoinQueue(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { salonId: string },
  ) {
    const room = SOCKET_ROOMS.salon(data.salonId);
    client.join(room);
    this.logger.log(`Client ${client.id} joined room ${room}`);

    // Send current queue state with per-barber dynamic wait breakdown
    const summary = await this.queueService.getQueueSummary(data.salonId);
    client.emit(ServerEvent.QUEUE_UPDATED, summary);
  }

  @SubscribeMessage(ClientEvent.LEAVE_SALON_QUEUE)
  handleLeaveQueue(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { salonId: string },
  ) {
    const room = SOCKET_ROOMS.salon(data.salonId);
    client.leave(room);
    this.logger.log(`Client ${client.id} left room ${room}`);
  }

  /** Broadcast queue update to all clients in the salon room */
  async broadcastQueueUpdate(salonId: string) {
    const summary = await this.queueService.getQueueSummary(salonId);
    this.server.to(SOCKET_ROOMS.salon(salonId)).emit(ServerEvent.QUEUE_UPDATED, summary);
  }

  /** Customer joins their personal room for targeted events */
  @SubscribeMessage(ClientEvent.JOIN_CUSTOMER_ROOM)
  async handleJoinCustomerRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { customerId: string },
  ) {
    if (!data.customerId) return;
    const room = SOCKET_ROOMS.customer(data.customerId);
    client.join(room);
    const sockets = await this.server.in(room).fetchSockets();
    this.logger.log(`Customer ${data.customerId} joined room ${room} — now ${sockets.length} socket(s) in room`);
  }

  /** Customer leaves their personal room */
  @SubscribeMessage(ClientEvent.LEAVE_CUSTOMER_ROOM)
  handleLeaveCustomerRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { customerId: string },
  ) {
    if (!data.customerId) return;
    const room = SOCKET_ROOMS.customer(data.customerId);
    client.leave(room);
    this.logger.log(`Customer ${data.customerId} left personal room ${room}`);
  }

  /** Barber joins their personal room for targeted notifications */
  @SubscribeMessage(ClientEvent.JOIN_BARBER_ROOM)
  async handleJoinBarberRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { barberId: string },
  ) {
    if (!data.barberId) return;
    const room = SOCKET_ROOMS.barber(data.barberId);
    client.join(room);
    const sockets = await this.server.in(room).fetchSockets();
    this.logger.log(`Barber ${data.barberId} joined room ${room} — now ${sockets.length} socket(s) in room`);
  }

  /** Barber leaves their personal room */
  @SubscribeMessage(ClientEvent.LEAVE_BARBER_ROOM)
  handleLeaveBarberRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { barberId: string },
  ) {
    if (!data.barberId) return;
    const room = SOCKET_ROOMS.barber(data.barberId);
    client.leave(room);
    this.logger.log(`Barber ${data.barberId} left personal room ${room}`);
  }

  /** Notify specific customer that they've been called (it's their turn) */
  async notifyCustomerCalled(customerId: string, payload: { queueEntryId: string; salonId: string; salonName: string; barberId: string; barberName: string }) {
    const room = SOCKET_ROOMS.customer(customerId);
    const sockets = await this.server.in(room).fetchSockets();
    this.logger.log(`Emitting QUEUE_ENTRY_CALLED to room ${room} — ${sockets.length} socket(s), customerId=${customerId}`);
    this.server.to(room).emit(ServerEvent.QUEUE_ENTRY_CALLED, payload);
  }

  /** Notify specific customer that their service has started */
  async notifyServiceStarted(customerId: string, payload: ServiceStartedPayload) {
    const room = SOCKET_ROOMS.customer(customerId);
    const sockets = await this.server.in(room).fetchSockets();
    this.logger.log(`Emitting SERVICE_STARTED to room ${room} — ${sockets.length} socket(s) in room, customerId=${customerId}`);
    this.server.to(room).emit(ServerEvent.QUEUE_ENTRY_STARTED, payload);
    this.logger.log(`Emitted SERVICE_STARTED payload: ${JSON.stringify(payload)}`);
  }

  /** Notify specific customer that their service is complete */
  async notifyServiceCompleted(customerId: string, payload: ServiceCompletedPayload) {
    const room = SOCKET_ROOMS.customer(customerId);
    const sockets = await this.server.in(room).fetchSockets();
    this.logger.log(`Emitting SERVICE_COMPLETED to room ${room} — ${sockets.length} socket(s) in room, customerId=${customerId}`);
    this.server.to(room).emit(ServerEvent.QUEUE_ENTRY_COMPLETED, payload);
    this.logger.log(`Emitted SERVICE_COMPLETED payload: ${JSON.stringify(payload)}`);
  }

  /** Notify a customer that their queue position has shifted (e.g. a booking was inserted ahead) */
  async notifyPositionShifted(customerId: string, payload: QueuePositionPayload) {
    const room = SOCKET_ROOMS.customer(customerId);
    this.server.to(room).emit(ServerEvent.QUEUE_POSITION_CHANGED, payload);
    this.logger.log(
      `Position shifted for customer ${customerId}: now #${payload.position} ` +
      `(~${payload.estimatedWaitMinutes} min wait)`,
    );
  }

  /** Notify a customer that their scheduled booking will be delayed */
  async notifyBookingDelayed(userId: string, payload: BookingDelayedPayload) {
    const room = SOCKET_ROOMS.customer(userId);
    this.server.to(room).emit(ServerEvent.BOOKING_DELAYED, payload);
    this.logger.log(
      `Booking delay notification sent to ${userId}: ` +
      `${payload.delayMinutes} min delay for booking ${payload.bookingId}`,
    );
  }
}
