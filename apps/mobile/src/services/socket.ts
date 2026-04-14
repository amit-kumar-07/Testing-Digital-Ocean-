// ════════════════════════════════════════════════════════════
//  Socket.IO client — connects to queue namespace
// ════════════════════════════════════════════════════════════

import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../stores/auth.store';
import { useQueueStore } from '../stores/queue.store';
import { useNotificationStore } from '../stores/notification.store';
import { BookingStore } from '../store/BookingStore';
import { initPushNotifications, displayNotification } from './push';
import {
  ServerEvent,
  ClientEvent,
  UserRole,
  type QueueUpdatedPayload,
  type ServiceStartedPayload,
  type ServiceCompletedPayload,
  type QueuePositionPayload,
  type BookingDelayedPayload,
  type NotificationPayload,
} from '@quick-cuts/shared';

// Both dev & prod point to Droplet (no local backend)
const SOCKET_URL = 'http://134.209.147.178';

let socket: Socket | null = null;

// Minimal base64 decode that works in Hermes (no atob needed)
function decodeBase64(input: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let str = input.replace(/-/g, '+').replace(/_/g, '/');
  // Pad with '=' to make length multiple of 4
  while (str.length % 4) str += '=';
  let output = '';
  for (let i = 0; i < str.length; i += 4) {
    const a = chars.indexOf(str[i]);
    const b = chars.indexOf(str[i + 1]);
    const c = chars.indexOf(str[i + 2]);
    const d = chars.indexOf(str[i + 3]);
    output += String.fromCharCode((a << 2) | (b >> 4));
    if (c !== 64) output += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (d !== 64) output += String.fromCharCode(((c & 3) << 6) | d);
  }
  return output;
}

function getJwtUserId(token: string): string | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const json = decodeBase64(parts[1]);
    const payload = JSON.parse(json);
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

// Event callbacks for service events (navigation handled by components)
type ServiceStartedCallback = (payload: ServiceStartedPayload) => void;
type ServiceCompletedCallback = (payload: ServiceCompletedPayload) => void;
let onServiceStartedCallback: ServiceStartedCallback | null = null;
let onServiceCompletedCallback: ServiceCompletedCallback | null = null;

export function setServiceStartedCallback(cb: ServiceStartedCallback | null) {
  onServiceStartedCallback = cb;
}

export function setServiceCompletedCallback(cb: ServiceCompletedCallback | null) {
  onServiceCompletedCallback = cb;
}

export function connectSocket() {
  const { accessToken, userId, role } = useAuthStore.getState();
  if (!accessToken) return;

  // Decode JWT to get the authoritative userId (in case auth store is stale)
  const jwtSub = getJwtUserId(accessToken);
  const jwtUserId = jwtSub ?? userId;
  if (jwtSub && jwtSub !== userId) {
    console.warn('[Socket] Auth store userId mismatch — fixing. store:', userId, 'jwt:', jwtSub);
    useAuthStore.getState().setUser(jwtSub, role ?? UserRole.CUSTOMER, useAuthStore.getState().phone ?? '');
  }

  // Disconnect existing socket if any
  if (socket?.connected) {
    socket.disconnect();
  }

  socket = io(`${SOCKET_URL}/queue`, {
    auth: { token: accessToken },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket?.id);
    // Auto-join customer room for targeted service events
    if (jwtUserId && role === 'CUSTOMER') {
      socket?.emit(ClientEvent.JOIN_CUSTOMER_ROOM, { customerId: jwtUserId });
      console.log('[Socket] Joined customer room:', jwtUserId);
    }
    // Auto-join barber room for targeted notifications
    if (role === 'BARBER') {
      const barberProfileId = useAuthStore.getState().barberProfileId;
      if (barberProfileId) {
        socket?.emit(ClientEvent.JOIN_BARBER_ROOM, { barberId: barberProfileId });
        console.log('[Socket] Joined barber room:', barberProfileId);
      }
    }
    // Initialize push notifications (FCM + Notifee)
    initPushNotifications().catch(() => {});
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  // ─── Queue events ──────────────────────────────────────────
  socket.on(ServerEvent.QUEUE_UPDATED, (payload: QueueUpdatedPayload) => {
    // Map server entries to local shape — server includes barber relation
    const localEntries = payload.entries.map((e: any) => ({
      id: e.id,
      position: e.position,
      customerName: e.customerName,
      serviceName: e.serviceName,
      status: e.status,
      type: e.type,
      estimatedWaitMinutes: e.estimatedWaitMinutes ?? 0,
      barberId: e.barberId,
      barberName: e.barber ? `${e.barber.firstName} ${e.barber.lastName}` : (e.barberName ?? 'Unknown'),
      barberAvatar: e.barber?.avatarUrl ?? e.barberAvatar ?? null,
      customerAvatar: e.customerAvatar ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(e.customerName || 'C')}&background=1a3a3f&color=3cbcb0&size=150`,
      customerPhone: e.customerPhone,
      bookingId: e.bookingId,
      customerId: e.customerId,
      scheduledAt: e.booking?.scheduledAt ?? e.scheduledAt ?? null,
      serviceDurationMinutes: e.serviceDurationMinutes ?? e.booking?.service?.durationMinutes ?? 30,
      servicePrice: e.service?.price ?? 0,
      bookingServices: e.booking?.bookingServices?.map((bs: any) => ({
        name: bs.service?.name ?? bs.name ?? 'Service',
        durationMinutes: bs.service?.durationMinutes ?? bs.durationMinutes ?? 30,
        price: bs.service?.price ?? bs.price ?? 0,
      })) ?? [],
    }));
    useQueueStore.getState().setQueue(
      localEntries,
      payload.totalWaiting,
      payload.estimatedWaitMinutes,
    );
  });

  // ─── Customer called event (barber called next) ─────────────
  socket.on(ServerEvent.QUEUE_ENTRY_CALLED, (payload: any) => {
    console.log('[Socket] Customer called:', payload);
    // Update BookingStore to reflect CALLED status
    BookingStore.setCustomerCalled({
      queueEntryId: payload.queueEntryId,
      salonId: payload.salonId,
      salonName: payload.salonName,
      barberId: payload.barberId,
      barberName: payload.barberName,
    });
  });

  // ─── Service started event (customer's turn) ──────────────
  socket.on(ServerEvent.QUEUE_ENTRY_STARTED, (payload: ServiceStartedPayload) => {
    console.log('[Socket] Service started:', payload);
    // Update BookingStore with service in progress state
    BookingStore.setServiceInProgress({
      queueEntryId: payload.queueEntryId,
      salonId: payload.salonId,
      salonName: payload.salonName,
      barberId: payload.barberId,
      barberName: payload.barberName,
      barberAvatar: payload.barberAvatar,
      serviceName: payload.serviceName,
      startedAt: payload.startedAt,
      estimatedDurationMinutes: payload.estimatedDurationMinutes,
    });
    // Trigger callback for screen navigation
    if (onServiceStartedCallback) {
      onServiceStartedCallback(payload);
    }
  });

  // ─── Position changed event (booking inserted ahead of walk-in) ───
  socket.on(ServerEvent.QUEUE_POSITION_CHANGED, (payload: QueuePositionPayload) => {
    console.log('[Socket] Position changed:', payload);
    // Update the affected entry in the store with new position and wait time
    const { entries } = useQueueStore.getState();
    const updatedEntries = entries.map(e => {
      if (e.customerId === payload.customerId) {
        return {
          ...e,
          position: payload.position,
          estimatedWaitMinutes: payload.estimatedWaitMinutes,
        };
      }
      return e;
    });
    const totalWaiting = updatedEntries.filter(e => e.status === 'WAITING').length;
    const estimatedWait = updatedEntries.reduce((s, e) => s + (e.estimatedWaitMinutes ?? 0), 0);
    useQueueStore.getState().setQueue(updatedEntries, totalWaiting, estimatedWait);
  });

  // ─── Booking delayed notification ─────────────────────────
  socket.on(ServerEvent.BOOKING_DELAYED, (payload: BookingDelayedPayload) => {
    console.log('[Socket] Booking delayed:', payload);
    // Update booking store with delay info so the UI can show a banner/alert
    BookingStore.setBookingDelay({
      bookingId: payload.bookingId,
      delayMinutes: payload.delayMinutes,
      estimatedStartAt: payload.estimatedStartAt,
      reason: payload.reason,
    });
  });

  // ─── Real-time notification event ──────────────────────────
  socket.on(ServerEvent.NOTIFICATION, (payload: NotificationPayload) => {
    console.log('[Socket] Notification received:', payload);
    useNotificationStore.getState().addRealTimeNotification({
      id: payload.id,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      data: payload.data,
      isRead: false,
      createdAt: payload.createdAt,
    });

    // NOTE: We intentionally do NOT call displayNotification() here.
    // FCM push already displays the notification in the system tray.
    // Showing it here too would cause duplicate notifications.
  });

  // ─── Service completed event ──────────────────────────────
  socket.on(ServerEvent.QUEUE_ENTRY_COMPLETED, (payload: ServiceCompletedPayload) => {
    console.log('[Socket] Service completed:', payload);
    // Clear queue state
    BookingStore.completeCurrentService({
      bookingId: payload.bookingId,
      barberId: payload.barberId,
      barberName: payload.barberName,
      salonId: payload.salonId,
      salonName: payload.salonName,
    });
    // Trigger callback for navigation to review screen
    if (onServiceCompletedCallback) {
      onServiceCompletedCallback(payload);
    }
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function joinSalonQueue(salonId: string) {
  socket?.emit(ClientEvent.JOIN_SALON_QUEUE, { salonId });
}

export function leaveSalonQueue(salonId: string) {
  socket?.emit(ClientEvent.LEAVE_SALON_QUEUE, { salonId });
}

export function joinCustomerRoom(customerId: string) {
  socket?.emit(ClientEvent.JOIN_CUSTOMER_ROOM, { customerId });
}

export function leaveCustomerRoom(customerId: string) {
  socket?.emit(ClientEvent.LEAVE_CUSTOMER_ROOM, { customerId });
}

export function joinBarberRoom(barberId: string) {
  socket?.emit(ClientEvent.JOIN_BARBER_ROOM, { barberId });
}

export function leaveBarberRoom(barberId: string) {
  socket?.emit(ClientEvent.LEAVE_BARBER_ROOM, { barberId });
}

export function getSocket(): Socket | null {
  return socket;
}

declare const __DEV__: boolean;
