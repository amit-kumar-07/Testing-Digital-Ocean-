// ════════════════════════════════════════════════════════════
//  Simple global booking store  (no Redux / Context needed)
//  Set from BookingConfirmedScreen, read by HomeScreen on focus
// ════════════════════════════════════════════════════════════

import { resolveImageUrl } from '../utils/resolveImageUrl';

type QueueState = {
  isInQueue: boolean;
  position: number;
  waitTime: number;
  salonId: string; // UUID for API calls
  salon: string;
  salonImage: string;
  barber: { name: string; avatar: string | null };
  service: string;
  joinedAt: number; // timestamp
  queueEntryId?: string; // ID from API
  price?: number; // service price
  // Called by barber (WAITING → CALLED)
  customerCalled?: boolean;
  calledAt?: number; // timestamp
  // Service in-progress fields
  serviceInProgress?: boolean;
  startedAt?: string; // ISO date when service started
  estimatedDurationMinutes?: number;
};

type AppointmentState = {
  hasAppointment: boolean;
  salon: string;
  salonImage: string;
  barber: string;
  service: string;
  date: string;
  time: string;
  bookingId?: string;
  price?: number; // service price
};

let _queue: QueueState = {
  isInQueue: false,
  position: 0,
  waitTime: 0,
  salonId: '',
  salon: '',
  salonImage: '',
  barber: { name: '', avatar: null },
  service: '',
  joinedAt: 0,
};

let _appointment: AppointmentState = {
  hasAppointment: false,
  salon: '',
  salonImage: '',
  barber: '',
  service: '',
  date: '',
  time: '',
};

// ─── Booking History ────────────────────────────────────
export type BookingStatus = 'confirmed' | 'in-queue' | 'completed' | 'cancelled' | 'no-show';

export type BookingRecord = {
  id: string;
  salonId: string;
  salon: string;
  salonImage: string;
  barberId: string;
  barber: string;
  barberAvatar: string | null;
  service: string;
  date: string;      // e.g. "Today", "Feb 10", "Jan 28"
  time: string;      // e.g. "14:00"
  price: string;     // e.g. "₹300"
  location: string;  // e.g. "128 Main St, Downtown"
  status: BookingStatus;
  createdAt: number; // timestamp
  scheduledAt?: string; // ISO date
  queueEntry?: { status: string } | null; // queue entry info
};

let _bookings: BookingRecord[] = [];

let _bookingDelay: {
  bookingId: string;
  delayMinutes: number;
  estimatedStartAt: string;
  reason: string;
} | null = null;

let _listeners: (() => void)[] = [];

export const BookingStore = {
  // ─── Queue ────────────────────────────────────────────
  getQueue: (): QueueState => ({ ..._queue }),

  joinQueue: (data: Omit<QueueState, 'isInQueue'>) => {
    _queue = { isInQueue: true, ...data };
    // Clear appointment state - queue and appointment are mutually exclusive
    _appointment = { hasAppointment: false, salon: '', salonImage: '', barber: '', service: '', date: '', time: '' };
    _listeners.forEach(fn => fn());
  },

  /** Lightweight update for polling — only updates position/waitTime without clearing appointment */
  updateQueueLive: (patch: { position?: number; waitTime?: number }) => {
    if (!_queue.isInQueue) return;
    _queue = { ..._queue, ...patch };
    _listeners.forEach(fn => fn());
  },

  leaveQueue: () => {
    // Move current queue entry to cancelled history
    if (_queue.isInQueue && _queue.salon) {
      const rec: BookingRecord = {
        id: `bk_${Date.now()}`,
        salonId: _queue.salonId || '',
        salon: _queue.salon,
        salonImage: _queue.salonImage,
        barber: _queue.barber.name,
        barberId: '',
        barberAvatar: _queue.barber.avatar,
        service: _queue.service,
        date: formatDateLabel(_queue.joinedAt),
        time: formatTime(_queue.joinedAt),
        price: _queue.price ? `₹${_queue.price}` : '',
        location: 'Walk-in',
        status: 'cancelled',
        createdAt: _queue.joinedAt,
      };
      _bookings = [rec, ..._bookings];
    }
    _queue = { isInQueue: false, position: 0, waitTime: 0, salonId: '', salon: '', salonImage: '', barber: { name: '', avatar: null }, service: '', joinedAt: 0 };
    _listeners.forEach(fn => fn());
  },

  // ─── Customer Called (barber called next) ───────────────
  setCustomerCalled: (data: {
    queueEntryId: string;
    salonId: string;
    salonName: string;
    barberId: string;
    barberName: string;
  }) => {
    console.log('[BookingStore] setCustomerCalled:', JSON.stringify(data));
    _queue = {
      ..._queue,
      isInQueue: true,
      customerCalled: true,
      calledAt: Date.now(),
      queueEntryId: data.queueEntryId || _queue.queueEntryId,
      salonId: data.salonId || _queue.salonId,
      salon: data.salonName || _queue.salon,
    };
    _listeners.forEach(fn => fn());
  },

  // ─── Service In Progress (when barber starts) ─────────
  setServiceInProgress: (data: {
    queueEntryId: string;
    salonId: string;
    salonName: string;
    barberId: string;
    barberName: string;
    barberAvatar: string | null;
    serviceName: string;
    startedAt: string;
    estimatedDurationMinutes: number;
  }) => {
    console.log('[BookingStore] setServiceInProgress called with:', JSON.stringify(data));
    _queue = {
      ..._queue,
      isInQueue: true, // Must stay true — service is in progress
      serviceInProgress: true,
      queueEntryId: data.queueEntryId,
      salonId: data.salonId,
      salon: data.salonName || _queue.salon,
      barber: { name: data.barberName, avatar: data.barberAvatar },
      service: data.serviceName || _queue.service,
      startedAt: data.startedAt,
      estimatedDurationMinutes: data.estimatedDurationMinutes,
    };
    console.log('[BookingStore] Queue state after update:', JSON.stringify(_queue));
    console.log('[BookingStore] Notifying', _listeners.length, 'listeners');
    _listeners.forEach(fn => fn());
  },

  // ─── Booking Delay Notification ────────────────────────
  setBookingDelay: (data: {
    bookingId: string;
    delayMinutes: number;
    estimatedStartAt: string;
    reason: string;
  }) => {
    // Store delay info so the UI can show a banner or alert
    _bookingDelay = { ...data };
    _listeners.forEach(fn => fn());
  },

  getBookingDelay: () => _bookingDelay,

  clearBookingDelay: () => {
    _bookingDelay = null;
    _listeners.forEach(fn => fn());
  },

  // ─── Complete Current Service ─────────────────────────
  completeCurrentService: (data: {
    bookingId: string | null;
    barberId: string;
    barberName: string;
    salonId: string;
    salonName: string;
  }) => {
    // Add to completed history
    if (_queue.isInQueue || _queue.serviceInProgress) {
      const rec: BookingRecord = {
        id: data.bookingId || `bk_${Date.now()}`,
        salonId: data.salonId || _queue.salonId || '',
        salon: data.salonName || _queue.salon,
        salonImage: _queue.salonImage,
        barber: data.barberName || _queue.barber.name,
        barberId: '',
        barberAvatar: _queue.barber.avatar,
        service: _queue.service,
        date: formatDateLabel(Date.now()),
        time: formatTime(Date.now()),
        price: _queue.price ? `₹${_queue.price}` : '',
        location: 'Walk-in',
        status: 'completed',
        createdAt: _queue.joinedAt || Date.now(),
      };
      _bookings = [rec, ..._bookings];
    }
    // Clear queue state
    _queue = { isInQueue: false, position: 0, waitTime: 0, salonId: '', salon: '', salonImage: '', barber: { name: '', avatar: null }, service: '', joinedAt: 0 };
    _listeners.forEach(fn => fn());
  },

  // ─── Appointment ──────────────────────────────────────
  getAppointment: (): AppointmentState => ({ ..._appointment }),

  setAppointment: (data: Omit<AppointmentState, 'hasAppointment'>) => {
    _appointment = { hasAppointment: true, ...data };
    // Clear queue state - appointment and queue are mutually exclusive
    _queue = { isInQueue: false, position: 0, waitTime: 0, salonId: '', salon: '', salonImage: '', barber: { name: '', avatar: null }, service: '', joinedAt: 0 };
    _listeners.forEach(fn => fn());
  },

  clearAppointment: () => {
    // Move to cancelled history
    if (_appointment.hasAppointment && _appointment.salon) {
      const rec: BookingRecord = {
        id: `bk_${Date.now()}`,
        salonId: '',
        salon: _appointment.salon,
        salonImage: _appointment.salonImage,
        barber: _appointment.barber,
        barberId: '',
        barberAvatar: null,
        service: _appointment.service,
        date: _appointment.date,
        time: _appointment.time,
        price: _appointment.price ? `₹${_appointment.price}` : '',
        location: 'Scheduled',
        status: 'cancelled',
        createdAt: Date.now(),
      };
      _bookings = [rec, ..._bookings];
    }
    _appointment = { ..._appointment, hasAppointment: false };
    _listeners.forEach(fn => fn());
  },

  /** Clear local appointment without adding to cancelled history (used for deduplication with API) */
  clearAppointmentSilent: () => {
    _appointment = { hasAppointment: false, salon: '', salonImage: '', barber: '', service: '', date: '', time: '' };
    _listeners.forEach(fn => fn());
  },

  // ─── Booking History ──────────────────────────────────
  getBookings: (): BookingRecord[] => [..._bookings],

  addBooking: (rec: BookingRecord) => {
    _bookings = [rec, ..._bookings];
    _listeners.forEach(fn => fn());
  },

  updateBookingStatus: (id: string, status: BookingStatus) => {
    _bookings = _bookings.map(b => b.id === id ? { ...b, status } : b);
    _listeners.forEach(fn => fn());
  },

  // ─── Restore from API (after login) ───────────────────
  restoreFromApi: (bookings: any[]) => {
    // Find active queue entry (WAITING, CALLED, or IN_CHAIR status queue entry)
    const activeBooking = bookings.find(
      b => b.queueEntry && ['WAITING', 'CALLED', 'IN_CHAIR'].includes(b.queueEntry.status)
    );

    if (activeBooking && activeBooking.queueEntry) {
      const q = activeBooking.queueEntry;
      _queue = {
        isInQueue: true,
        position: q.position ?? 1,
        waitTime: q.estimatedWaitMinutes ?? 15,
        salonId: activeBooking.salon?.id ?? '',
        salon: activeBooking.salon?.name ?? '',
        salonImage: resolveImageUrl(activeBooking.salon?.coverImageUrl) ?? '',
        barber: {
          name: activeBooking.barber ? `${activeBooking.barber.firstName} ${activeBooking.barber.lastName}`.trim() : '',
          avatar: resolveImageUrl(activeBooking.barber?.avatarUrl) ?? null,
        },
        service: activeBooking.bookingServices?.length > 0
          ? activeBooking.bookingServices.map((bs: any) => bs.serviceName || bs.service?.name).join(', ')
          : (activeBooking.service?.name ?? ''),
        joinedAt: new Date(q.createdAt).getTime(),
        queueEntryId: q.id,
        price: activeBooking.totalPrice ?? activeBooking.service?.price,
      };
      // Clear appointment - queue takes priority
      _appointment = { hasAppointment: false, salon: '', salonImage: '', barber: '', service: '', date: '', time: '' };
    }

    // Also restore pending/confirmed appointments without active queue entries
    const pendingBooking = bookings.find(
      b => ['PENDING', 'CONFIRMED'].includes(b.status) && (!b.queueEntry || ['COMPLETED', 'SKIPPED', 'NO_SHOW'].includes(b.queueEntry?.status))
    );

    if (pendingBooking && !_queue.isInQueue) {
      // scheduledAt is stored as UTC on server; strip Z suffix so JS parses as local time
      const schedLocal = new Date(String(pendingBooking.scheduledAt).replace('Z', ''));
      _appointment = {
        hasAppointment: true,
        salon: pendingBooking.salon?.name ?? '',
        salonImage: resolveImageUrl(pendingBooking.salon?.coverImageUrl) ?? '',
        barber: pendingBooking.barber ? `${pendingBooking.barber.firstName} ${pendingBooking.barber.lastName}`.trim() : '',
        service: pendingBooking.bookingServices?.length > 0
          ? pendingBooking.bookingServices.map((bs: any) => bs.serviceName || bs.service?.name).join(', ')
          : (pendingBooking.service?.name ?? ''),
        date: schedLocal.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        time: schedLocal.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
        bookingId: pendingBooking.id,
      };
    }

    _listeners.forEach(fn => fn());
  },

  // ─── Clear all state (on logout) ──────────────────────
  clear: () => {
    _queue = { isInQueue: false, position: 0, waitTime: 0, salonId: '', salon: '', salonImage: '', barber: { name: '', avatar: null }, service: '', joinedAt: 0 };
    _appointment = { hasAppointment: false, salon: '', salonImage: '', barber: '', service: '', date: '', time: '' };
    _bookings = [];
    _listeners.forEach(fn => fn());
  },

  // ─── Subscribe (for useState refresh) ─────────────────
  subscribe: (fn: () => void) => {
    _listeners.push(fn);
    return () => {
      _listeners = _listeners.filter(l => l !== fn);
    };
  },

  unsubscribe: (fn: () => void) => {
    _listeners = _listeners.filter(l => l !== fn);
  },
};

// ─── Helpers ────────────────────────────────────────────
function formatDateLabel(ts: number): string {
  if (!ts) return 'Today';
  const d = new Date(ts);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 86400000 && d.getDate() === now.getDate()) return 'Today';
  if (diff < 172800000) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTime(ts: number): string {
  if (!ts) return '12:00';
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// ════════════════════════════════════════════════════════════
//  UserStore — customer name & location
// ════════════════════════════════════════════════════════════
type UserState = {
  name: string;
  location: string;
  avatar: string;
};

let _user: UserState = {
  name: 'Guest',
  location: 'Detecting location\u2026',
  avatar: '',
};

let _userListeners: (() => void)[] = [];

export const UserStore = {
  getUser: (): UserState => ({ ..._user }),

  setUser: (data: Partial<UserState>) => {
    _user = { ..._user, ...data };
    _userListeners.forEach(fn => fn());
  },

  subscribe: (fn: () => void) => {
    _userListeners.push(fn);
    return () => {
      _userListeners = _userListeners.filter(l => l !== fn);
    };
  },
};
