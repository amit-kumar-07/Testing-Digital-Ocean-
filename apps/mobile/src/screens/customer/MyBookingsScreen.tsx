// ════════════════════════════════════════════════════════════
//  My Bookings Screen — pixel-match c_11
//  Dynamic: reads from BookingStore queue/appointment + history
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  Linking,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { Routes } from '../../navigation/routes';
import { BookingStore, BookingRecord } from '../../store/BookingStore';
import { fetchMyBookings, cancelBooking, leaveQueue } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation, type TranslationKey } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

// ═══════════════════════════════════════════════════════════
//  Palette
// ═══════════════════════════════════════════════════════════
const DARK = {
  bg: '#0a0e1a',
  surface: '#131b2c',
  glass: 'rgba(42, 52, 71, 0.5)',
  glassBorder: 'rgba(255,255,255,0.08)',
  primary: '#13c8ec',
  primaryDark: '#0ea5c3',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray700: '#374151',
  // Status colours
  greenBg: 'rgba(34,197,94,0.10)',
  greenBorder: 'rgba(34,197,94,0.20)',
  greenFg: '#4ade80',
  amberBg: 'rgba(245,158,11,0.10)',
  amberBorder: 'rgba(245,158,11,0.20)',
  amberFg: '#fbbf24',
  blueBg: 'rgba(59,130,246,0.10)',
  blueBorder: 'rgba(59,130,246,0.20)',
  blueFg: '#60a5fa',
  redBg: 'rgba(239,68,68,0.10)',
  redBorder: 'rgba(239,68,68,0.20)',
  redFg: '#f87171',
  slateComplete: 'rgba(148,163,184,0.10)',
  slateBorder: 'rgba(148,163,184,0.20)',
  slateFg: '#94a3b8',
  infoBg: 'rgba(13, 18, 31, 0.50)',
};

// ═══════════════════════════════════════════════════════════
//  Icons
// ═══════════════════════════════════════════════════════════
const ScissorsIcon = ({ size = 16, color = DARK.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" fill={color} />
  </Svg>
);

const LocationIcon = ({ size = 16, color = DARK.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z" fill={color} />
  </Svg>
);

const DirectionsIcon = ({ size = 16, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21.71 11.29l-9-9a.996.996 0 00-1.41 0l-9 9a.996.996 0 000 1.41l9 9c.39.39 1.02.39 1.41 0l9-9a.996.996 0 000-1.41zM14 14.5V12h-4v3H8v-4c0-.55.45-1 1-1h5V7.5l3.5 3.5-3.5 3.5z" fill={color} />
  </Svg>
);

const QueueIcon = ({ size = 16, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 6h18V4H4c-1.1 0-2 .9-2 2v11H0v3h14v-3H4V6zm19 2h-6c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h6c.55 0 1-.45 1-1V9c0-.55-.45-1-1-1zm-1 9h-4v-7h4v7z" fill={color} />
  </Svg>
);

const CancelIcon = ({ size = 16, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z" fill={color} />
  </Svg>
);

const RescheduleIcon = ({ size = 16, color = '#0a0e1a' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z" fill={color} />
  </Svg>
);

const RebookIcon = ({ size = 16, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" fill={color} />
  </Svg>
);

const StarIcon = ({ size = 16, color = '#fbbf24' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" fill={color} />
  </Svg>
);

const EmptyIcon = ({ size = 64, color = DARK.gray500 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z" fill={color} />
  </Svg>
);

// ═══════════════════════════════════════════════════════════
//  Tab Types
// ═══════════════════════════════════════════════════════════
const TABS = ['Upcoming', 'Past', 'Cancelled'] as const;
const TAB_KEYS: Record<string, string> = {
  Upcoming: 'booking.upcoming',
  Past: 'booking.past',
  Cancelled: 'booking.cancelled',
};
type TabType = (typeof TABS)[number];

// ═══════════════════════════════════════════════════════════
//  Status Helpers
// ═══════════════════════════════════════════════════════════
function getStatusStyle(status: string) {
  switch (status) {
    case 'confirmed':
      return { bg: DARK.greenBg, border: DARK.greenBorder, fg: DARK.greenFg, label: 'CONFIRMED' };
    case 'in-queue':
      return { bg: DARK.amberBg, border: DARK.amberBorder, fg: DARK.amberFg, label: 'IN QUEUE' };
    case 'completed':
      return { bg: DARK.slateComplete, border: DARK.slateBorder, fg: DARK.slateFg, label: 'COMPLETED' };
    case 'cancelled':
      return { bg: DARK.redBg, border: DARK.redBorder, fg: DARK.redFg, label: 'CANCELLED' };
    case 'no-show':
      return { bg: DARK.redBg, border: DARK.redBorder, fg: DARK.redFg, label: 'NO-SHOW' };
    default:
      return { bg: DARK.blueBg, border: DARK.blueBorder, fg: DARK.blueFg, label: 'PENDING' };
    // Note: labels kept as constants since getStatusStyle is outside the component
  }
}

// ═══════════════════════════════════════════════════════════
//  Component
// ═══════════════════════════════════════════════════════════
export default function MyBookingsScreen() {
  const { t } = useTranslation();
  const dialog = useDialog();
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const st = useMemo(() => createSt(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<TabType>('Upcoming');

  // Live state from stores (local queue/appointment) + API history
  const [queue, setQueue] = useState(BookingStore.getQueue());
  const [appt, setAppt] = useState(BookingStore.getAppointment());
  const [history, setHistory] = useState(BookingStore.getBookings());

  // Fetch from API on focus
  useFocusEffect(
    useCallback(() => {
      // Sync local store
      setQueue(BookingStore.getQueue());
      setAppt(BookingStore.getAppointment());
      // Fetch real booking history from API
      fetchMyBookings()
        .then(res => {
          const apiBookings: BookingRecord[] = (res.data || []).map((b: any) => ({
            id: b.id,
            salonId: b.salonId || b.salon?.id || '',
            salon: b.salon?.name || 'Salon',
            salonImage: resolveImageUrl(b.salon?.coverImageUrl) || null,
            barberId: b.barberId || b.barber?.id || '',
            barber: b.barber ? `${b.barber.firstName || ''} ${b.barber.lastName || ''}`.trim() : 'Barber',
            barberAvatar: resolveImageUrl(b.barber?.avatarUrl) || null,
            service: b.bookingServices?.length > 0
              ? b.bookingServices.map((bs: any) => bs.serviceName || bs.service?.name).join(', ')
              : (b.service?.name || 'Service'),
            date: b.scheduledAt ? new Date(String(b.scheduledAt).replace('Z', '')).toLocaleDateString() : new Date(b.createdAt).toLocaleDateString(),
            time: b.scheduledAt ? new Date(String(b.scheduledAt).replace('Z', '')).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            price: b.totalPrice ? `₹${b.totalPrice}` : (b.service?.price ? `₹${b.service.price}` : ''),
            location: b.salon?.address || '',
            status: (b.status || 'confirmed').toLowerCase().replace('_', '-'),
            createdAt: new Date(b.createdAt).getTime(),
            scheduledAt: b.scheduledAt,
            queueEntry: b.queueEntry,
          }));
          if (apiBookings.length > 0) {
            setHistory(apiBookings);
            // Clear local appointment if included in API response (prevent duplicates)
            const localAppt = BookingStore.getAppointment();
            if (localAppt.hasAppointment && localAppt.bookingId) {
              const existsInApi = apiBookings.some(ab => ab.id === localAppt.bookingId);
              if (existsInApi) {
                BookingStore.clearAppointmentSilent();
                setAppt(BookingStore.getAppointment());
              }
            } else if (localAppt.hasAppointment) {
              // No bookingId stored — check if any API booking has CONFIRMED/PENDING with matching salon+time
              const hasApiUpcoming = apiBookings.some(ab =>
                ['confirmed', 'pending', 'checked-in'].includes(ab.status)
              );
              if (hasApiUpcoming) {
                BookingStore.clearAppointmentSilent();
                setAppt(BookingStore.getAppointment());
              }
            }
          } else {
            setHistory(BookingStore.getBookings());
          }
        })
        .catch(() => {
          setHistory(BookingStore.getBookings());
        });
    }, []),
  );

  React.useEffect(() => {
    const unsub = BookingStore.subscribe(() => {
      setQueue(BookingStore.getQueue());
      setAppt(BookingStore.getAppointment());
      // Note: do NOT call setHistory(BookingStore.getBookings()) here!
      // History is managed by the API fetch in useFocusEffect above.
      // Calling setHistory here would overwrite API data with the empty local store.
    });
    return unsub;
  }, []);

  // ─── Build the unified booking list ──────────────────
  const allCards: BookingRecord[] = [];

  // Active queue → card
  if (queue.isInQueue) {
    allCards.push({
      id: 'active-queue',
      salonId: queue.salonId || '',
      barberId: '',
      salon: queue.salon,
      salonImage: queue.salonImage,
      barber: queue.barber.name,
      barberAvatar: queue.barber.avatar,
      service: queue.service,
      date: formatDateShort(queue.joinedAt),
      time: formatTimeShort(queue.joinedAt),
      price: queue.price ? `₹${queue.price}` : '',
      location: 'Walk-in Queue',
      status: 'in-queue',
      createdAt: queue.joinedAt,
    });
  }

  // Active appointment → card
  if (appt.hasAppointment) {
    allCards.push({
      id: 'active-appt',
      salonId: '',
      barberId: '',
      salon: appt.salon,
      salonImage: appt.salonImage,
      barber: appt.barber,
      barberAvatar: null,
      service: appt.service,
      date: appt.date || 'Today',
      time: appt.time || '11:30',
      price: appt.price ? `₹${appt.price}` : '',
      location: 'Scheduled Appointment',
      status: 'confirmed',
      createdAt: Date.now(),
    });
  }

  // History records - exclude bookings with active queue entries (already shown as queue card)
  const filteredHistory = history.filter((b) => {
    // If booking has an active queue entry, don't show it again (it's already in queue card)
    const queueStatus = b.queueEntry?.status;
    if (queueStatus && ['WAITING', 'CALLED', 'IN_CHAIR'].includes(queueStatus)) {
      return false;
    }
    return true;
  });
  allCards.push(...filteredHistory);

  // ─── Filter by tab ──────────────────────────────────
  const filtered = allCards.filter((b) => {
    if (activeTab === 'Upcoming') {
      return ['pending', 'confirmed', 'checked-in', 'in-progress', 'in-queue'].includes(b.status);
    }
    if (activeTab === 'Past') {
      return b.status === 'completed';
    }
    if (activeTab === 'Cancelled') {
      return b.status === 'cancelled' || b.status === 'no-show';
    }
    return true;
  });

  // ─── Actions ────────────────────────────────────────
  const handleViewQueue = (booking: BookingRecord) => {
    nav.navigate(Routes.CUSTOMER.LIVE_QUEUE_TICKET as never, {
      barber: { name: booking.barber, avatar: booking.barberAvatar },
      position: queue.position,
      waitTime: queue.waitTime,
      salon: { name: booking.salon, image: booking.salonImage },
    } as never);
  };

  const handleCancelQueue = () => {
    dialog.confirm({
      title: 'Cancel Queue',
      message: 'Are you sure you want to leave the queue?',
      variant: 'destructive',
      confirmText: 'Leave Queue',
      cancelText: 'Cancel',
    }).then(async (ok) => {
      if (ok) {
        try {
          const queueState = BookingStore.getQueue();
          if (queueState.salonId) {
            await leaveQueue(queueState.salonId);
          }
        } catch (e) {
          // API call failed, still clear local state
          console.warn('Failed to leave queue on server:', e);
        }
        BookingStore.leaveQueue();
      }
    });
  };

  const handleCancelAppt = () => {
    dialog.confirm({
      title: t('booking.cancelBooking'),
      message: 'Are you sure you want to cancel this appointment?',
      variant: 'destructive',
      confirmText: t('booking.cancelBooking'),
      cancelText: 'Cancel',
    }).then((ok) => {
      if (ok) {
        // Cancel via API if we have a real booking ID
        if (appt.bookingId) {
          cancelBooking(appt.bookingId, 'Cancelled by customer')
            .then(() => BookingStore.clearAppointment())
            .catch(() => BookingStore.clearAppointment());
        } else {
          BookingStore.clearAppointment();
        }
      }
    });
  };

  const handleGetDirections = (salonName: string) => {
    const q = encodeURIComponent(salonName);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
  };

  const handleCancelBooking = (booking: BookingRecord) => {
    dialog.confirm({
      title: t('booking.cancelBooking'),
      message: 'Are you sure you want to cancel this booking?',
      variant: 'destructive',
      confirmText: t('booking.cancelBooking'),
      cancelText: 'Cancel',
    }).then(async (ok) => {
      if (ok) {
        try {
          await cancelBooking(booking.id, 'Cancelled by customer');
          // Update local list: move booking to cancelled
          setHistory(prev => prev.map(b =>
            b.id === booking.id ? { ...b, status: 'cancelled' as any } : b
          ));
        } catch (e) {
          dialog.alert({ title: 'Error', message: 'Failed to cancel booking. Please try again.', variant: 'error' });
        }
      }
    });
  };

  const handleReschedule = (booking: BookingRecord) => {
    // Navigate to salon detail to re-book
    nav.navigate(Routes.CUSTOMER.SALON_DETAIL as never, {
      salon: { name: booking.salon, image: booking.salonImage },
    } as never);
  };

  const handleRebook = (booking: BookingRecord) => {
    nav.navigate(Routes.CUSTOMER.SALON_DETAIL as never, {
      salon: { name: booking.salon, image: booking.salonImage },
    } as never);
  };

  const handleRate = (booking: BookingRecord) => {
    nav.navigate(Routes.CUSTOMER.RATE_REVIEW as never, {
      bookingId: booking.id,
      barberId: booking.barberId,
      salonId: booking.salonId,
      barberName: booking.barber,
      barberAvatar: booking.barberAvatar,
      serviceName: booking.service,
      serviceDate: booking.date,
      salonName: booking.salon,
    } as never);
  };

  // ─── Render ─────────────────────────────────────────
  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={C.bg} />

      {/* ═══ Header ═══ */}
      <View style={st.header}>
        <Text style={st.headerTitle}>{t('booking.myBookings')}</Text>
      </View>

      {/* ═══ Tabs ═══ */}
      <View style={st.tabWrap}>
        <View style={st.tabRow}>
          {TABS.map((tab) => {
            const active = tab === activeTab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[st.tab, active && st.tabActive]}
              >
                <Text style={[st.tabText, active && st.tabTextActive]}>{t(TAB_KEYS[tab] as TranslationKey)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ═══ Content ═══ */}
      <ScrollView
        contentContainerStyle={[st.list, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 && (
          <View style={st.emptyWrap}>
            <EmptyIcon size={64} color={C.gray500} />
            <Text style={st.emptyTitle}>
              {t('booking.noBookings')}
            </Text>
            <Text style={st.emptyDesc}>
              {activeTab === 'Upcoming'
                ? 'Book a salon or join a queue to get started!'
                : activeTab === 'Past'
                  ? 'Completed bookings will appear here.'
                  : 'Cancelled bookings will appear here.'}
            </Text>
            {activeTab === 'Upcoming' && (
              <Pressable
                style={st.emptyBtn}
                onPress={() => nav.navigate(Routes.CUSTOMER.EXPLORE as never)}
              >
                <Text style={st.emptyBtnText}>Explore Salons</Text>
              </Pressable>
            )}
          </View>
        )}

        {filtered.map((booking) => {
          const statusStyle = getStatusStyle(booking.status);

          return (
            <View key={booking.id} style={st.card}>
              {/* ── Salon Header ── */}
              <View style={st.cardHeader}>
                <View style={st.headerLeft}>
                  {booking.salonImage ? (
                    <Image source={{ uri: booking.salonImage }} style={st.salonAvatar} />
                  ) : (
                    <View style={[st.salonAvatar, { backgroundColor: C.gray700 }]} />
                  )}
                  <View style={st.salonInfo}>
                    <Text style={st.salonName} numberOfLines={1}>{booking.salon}</Text>
                    <Text style={st.barberName}>{booking.service} by {booking.barber}</Text>
                  </View>
                </View>
                <View style={[st.statusBadge, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
                  <Text style={[st.statusText, { color: statusStyle.fg }]}>{statusStyle.label}</Text>
                </View>
              </View>

              {/* ── Time & Service Block ── */}
              <View style={st.infoBlock}>
                <View style={st.dateCol}>
                  <Text style={st.dateLabel}>{booking.date}</Text>
                  <Text style={st.dateTime}>{booking.time}</Text>
                </View>
                <View style={st.dateDivider} />
                <View style={st.infoRight}>
                  <View style={st.infoRow}>
                    <ScissorsIcon size={16} color={C.gray400} />
                    <Text style={st.infoText} numberOfLines={1}>{booking.service}</Text>
                  </View>
                  <View style={st.infoRow}>
                    <LocationIcon size={16} color={C.gray400} />
                    <Text style={st.infoLocText} numberOfLines={1}>{booking.location}</Text>
                  </View>
                </View>
                <Text style={st.priceText}>{booking.price}</Text>
              </View>

              {/* ── Action Buttons ── */}
              <View style={st.actionRow}>
                {booking.status === 'confirmed' && (
                  <>
                    <Pressable
                      style={st.btnOutline}
                      onPress={() => handleGetDirections(booking.salon)}
                    >
                      <DirectionsIcon size={14} color={C.white} />
                      <Text style={st.btnOutlineText}>Get Directions</Text>
                    </Pressable>
                    <Pressable
                      style={st.btnPrimary}
                      onPress={() => handleCancelBooking(booking)}
                    >
                      <CancelIcon size={14} color={C.bg} />
                      <Text style={st.btnPrimaryText}>{t('booking.cancelBooking')}</Text>
                    </Pressable>
                  </>
                )}

                {booking.status === 'in-queue' && (
                  <>
                    <Pressable
                      style={st.btnOutline}
                      onPress={() => handleViewQueue(booking)}
                    >
                      <QueueIcon size={14} color={C.white} />
                      <Text style={st.btnOutlineText}>{t('booking.liveQueue')}</Text>
                    </Pressable>
                    <Pressable
                      style={[st.btnOutline, { borderColor: 'rgba(239,68,68,0.3)' }]}
                      onPress={handleCancelQueue}
                    >
                      <CancelIcon size={14} color={C.redFg} />
                      <Text style={[st.btnOutlineText, { color: C.redFg }]}>{t('common.cancel')}</Text>
                    </Pressable>
                  </>
                )}

                {booking.status === 'completed' && (
                  <>
                    <Pressable
                      style={st.btnOutline}
                      onPress={() => handleRate(booking)}
                    >
                      <StarIcon size={14} color={'#fbbf24'} />
                      <Text style={st.btnOutlineText}>{t('booking.rateExperience')}</Text>
                    </Pressable>
                    <Pressable
                      style={st.btnPrimaryOutline}
                      onPress={() => handleRebook(booking)}
                    >
                      <RebookIcon size={14} color={C.primary} />
                      <Text style={st.btnPrimaryOutlineText}>{t('booking.reschedule')}</Text>
                    </Pressable>
                  </>
                )}

                {booking.status === 'cancelled' && (
                  <Pressable
                    style={st.btnPrimaryOutlineFull}
                    onPress={() => handleRebook(booking)}
                  >
                    <RebookIcon size={14} color={C.primary} />
                    <Text style={st.btnPrimaryOutlineText}>{t('booking.reschedule')}</Text>
                  </Pressable>
                )}

                {booking.status === 'no-show' && (
                  <Pressable
                    style={st.btnPrimaryOutlineFull}
                    onPress={() => handleRebook(booking)}
                  >
                    <RebookIcon size={14} color={C.primary} />
                    <Text style={st.btnPrimaryOutlineText}>{t('booking.reschedule')}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ─── Helpers ────────────────────────────────────────────
function formatDateShort(ts: number): string {
  if (!ts) return 'Today';
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (d.toDateString() === tomorrow.toDateString()) return 'TMRW';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
}

function formatTimeShort(ts: number): string {
  if (!ts) return '12:00';
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// ═══════════════════════════════════════════════════════════
//  Styles
// ═══════════════════════════════════════════════════════════
const createSt = (C: typeof DARK) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },

  // Header
  header: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerTitle: {
    color: C.white,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },

  // Tabs
  tabWrap: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderRadius: 9999,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: C.primary,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 15,
    elevation: 6,
  },
  tabText: {
    color: C.gray400,
    fontSize: 14,
    fontWeight: '500',
  },
  tabTextActive: {
    color: C.white,
    fontWeight: '700',
  },

  // List
  list: {
    paddingHorizontal: 16,
    gap: 20,
  },

  // Card
  card: {
    backgroundColor: C.glass,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.glassBorder,
    padding: 20,
    gap: 16,
  },

  // Card Header
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  salonAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  salonInfo: {
    flex: 1,
  },
  salonName: {
    color: C.white,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  barberName: {
    color: C.gray400,
    fontSize: 12,
    marginTop: 2,
  },

  // Status badge
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  // Info block
  infoBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: C.infoBg,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  dateCol: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 56,
    paddingRight: 14,
  },
  dateLabel: {
    color: C.primary,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dateTime: {
    color: C.white,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  dateDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  infoRight: {
    flex: 1,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    color: C.white,
    fontSize: 13,
    fontWeight: '500',
  },
  infoLocText: {
    color: C.gray400,
    fontSize: 12,
  },
  priceText: {
    color: C.white,
    fontSize: 16,
    fontWeight: '700',
  },

  // Action buttons
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 4,
  },
  btnOutline: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  btnOutlineText: {
    color: C.white,
    fontSize: 12,
    fontWeight: '600',
  },
  btnPrimary: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: C.primary,
  },
  btnPrimaryText: {
    color: C.bg,
    fontSize: 12,
    fontWeight: '700',
  },
  btnPrimaryOutline: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: 'rgba(19,200,236,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.30)',
  },
  btnPrimaryOutlineText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  btnPrimaryOutlineFull: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: 'rgba(19,200,236,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.30)',
  },

  // Empty state
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 12,
  },
  emptyTitle: {
    color: C.white,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
  },
  emptyDesc: {
    color: C.gray400,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  emptyBtn: {
    marginTop: 16,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 9999,
    backgroundColor: C.primary,
  },
  emptyBtnText: {
    color: C.bg,
    fontSize: 14,
    fontWeight: '700',
  },
});
