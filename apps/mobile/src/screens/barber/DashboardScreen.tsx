// ════════════════════════════════════════════════════════════
//  Barber Dashboard Screen — Matches b_10 HTML design
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  Animated,
  ActivityIndicator,
  Switch,
  Modal,
  TouchableOpacity,
  Linking,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import {
  spacing,
  borderRadius,
  typography,
  shadow,
} from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';
import {
  GlassCard,
  GradientButton,
  Avatar,
  Badge,
  Tabs,
  NotificationIcon,
  EditIcon,
  CalendarIcon,
  StorefrontIcon,
  ChairIcon,
  NotificationActiveIcon,
  StarIcon,
  ContentCutIcon,
  TrendingUpIcon,
  TimerIcon,
  RepeatIcon,
} from '../../components';
import { useSalonStore } from '../../stores/salon.store';
import { useAuthStore } from '../../stores/auth.store';
import { useQueueStore } from '../../stores/queue.store';
import { QueueEntryStatus, QueueEntryType } from '@quick-cuts/shared';
import { Routes } from '../../navigation/routes';
import NoSalonScreen from './NoSalonScreen';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { fetchSalonBookings } from '../../services/customer.api';
import { useNotificationStore } from '../../stores/notification.store';

// ─── Local SVG Icons for Call Modal ──────────────────────────
const PhoneIcon = ({ size = 20, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19.95 21q-3.125 0-6.175-1.362-3.05-1.363-5.55-3.863-2.5-2.5-3.862-5.55Q3 7.175 3 4.05q0-.45.3-.75.3-.3.75-.3H8.1q.35 0 .625.238.275.237.325.562l.65 3.5q.05.4-.025.675-.075.275-.3.5L6.975 10.9q.5.925 1.187 1.787.688.863 1.513 1.663.775.775 1.625 1.437.85.663 1.825 1.163l2.35-2.35q.225-.225.588-.338.362-.112.712-.062l3.45.7q.35.1.575.363.225.262.225.587v4.1q0 .45-.3.75-.3.3-.75.3Z" />
  </Svg>
);
const ChatBubbleIcon = ({ size = 20, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M6 14h8v-2H6Zm0-3h12V9H6Zm0-3h12V6H6ZM2 22V4q0-.825.588-1.413Q3.175 2 4 2h16q.825 0 1.413.587Q22 3.175 22 4v12q0 .825-.587 1.413Q20.825 18 20 18H6Z" />
  </Svg>
);
const CloseXIcon = ({ size = 24, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5l5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6Z" />
  </Svg>
);

export default function BarberDashboardScreen() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const dialog = useDialog();
  const [selectedDay, setSelectedDay] = useState('today');
  const { salon, loading, hasFetched, fetchMySalon, updateSalon } = useSalonStore();
  const barberFirstName = useAuthStore(s => s.firstName);
  const notifUnread = useNotificationStore(s => s.unreadCount);

  // Live queue data
  const { totalWaiting, estimatedWaitMinutes, entries: queueEntries, fetchQueue, apiCallNext, getNextWaiting, dailyStats, fetchStats } = useQueueStore();

  // State for shop open toggle
  const [shopOpen, setShopOpen] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  // ─── Upcoming bookings state ───
  const [upcomingBookings, setUpcomingBookings] = useState<any[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  // ─── Call Modal state ───
  const [showCallModal, setShowCallModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);

  const handleCallNextPress = useCallback(() => {
    if (!salon?.id) {
      dialog.alert({ title: t('dashboard.error'), message: t('dashboard.salonNotLoaded'), variant: 'warning' });
      return;
    }
    if (salon?.status !== 'ACTIVE') {
      dialog.alert({ title: t('dashboard.shopClosedTitle'), message: t('dashboard.shopClosedMsg'), variant: 'warning' });
      return;
    }
    const next = getNextWaiting();
    if (!next) {
      dialog.alert({ title: t('dashboard.noOneWaiting'), message: t('dashboard.queueEmpty'), variant: 'info' });
      return;
    }
    // Check if the next entry's barber is already busy
    const barberBusy = queueEntries.some(
      e => e.barberId === next.barberId && e.status === QueueEntryStatus.IN_CHAIR && e.id !== next.id,
    );
    if (barberBusy) {
      dialog.alert({
        title: t('dashboard.barberBusy'),
        message: `${next.barberName || t('dashboard.assignedBarber')} ${t('dashboard.barberBusyMsg')}`,
        variant: 'warning',
      });
      return;
    }
    setSelectedEntry(next);
    setShowCallModal(true);
  }, [salon, getNextWaiting, queueEntries]);

  const handleConfirmCall = useCallback(async () => {
    if (selectedEntry && salon?.id) {
      const phone = (selectedEntry as any).customerPhone;
      if (phone) {
        Linking.openURL(`tel:${phone}`);
      }
      await apiCallNext(salon.id, selectedEntry.id);
      fetchQueue(salon.id);
    }
    setShowCallModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, salon?.id, apiCallNext, fetchQueue]);

  const handleVerifyCheckIn = useCallback(async () => {
    if (selectedEntry && salon?.id) {
      await apiCallNext(salon.id, selectedEntry.id);
      // Calculate total duration from all booked services
      const totalMin = selectedEntry.bookingServices && selectedEntry.bookingServices.length > 0
        ? selectedEntry.bookingServices.reduce((s: number, sv: any) => s + (sv.durationMinutes || 0), 0)
        : (selectedEntry.serviceDurationMinutes || 30);
      (navigation as any).navigate(Routes.BARBER.CHECK_IN, {
        customer: {
          id: selectedEntry.id,
          customerName: selectedEntry.customerName,
          service: selectedEntry.bookingServices && selectedEntry.bookingServices.length > 0
            ? selectedEntry.bookingServices.map((s: any) => s.name).join(', ')
            : selectedEntry.serviceName,
          duration: `${totalMin} min`,
          avatarUrl: selectedEntry.customerAvatar,
          phoneLastDigits: (selectedEntry as any).customerPhone?.slice(-2) || '',
          queueEntryId: selectedEntry.id,
          type: selectedEntry.type || 'WALK_IN',
        },
      });
    }
    setShowCallModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, salon?.id, apiCallNext, navigation]);

  // ─── Computed chair capacity: total = barbers (excluding owner), occupied = IN_CHAIR ───
  const totalChairs = useMemo(() => {
    if (!salon?.barbers) return 0;
    return salon.barbers.filter(b => b.isAvailable && !b.isOnLeave && (!b.isOwner || (b as any).actsAsBarber)).length;
  }, [salon?.barbers]);

  const occupiedChairs = useMemo(() => {
    return queueEntries.filter(e => e.status === QueueEntryStatus.IN_CHAIR).length;
  }, [queueEntries]);

  const availableChairs = Math.max(0, totalChairs - occupiedChairs);

  // Re-fetch salon every time user comes back (e.g. after editing)
  useFocusEffect(
    useCallback(() => {
      fetchMySalon();
    }, []),
  );

  // Fetch queue data + daily stats on focus
  useFocusEffect(
    useCallback(() => {
      if (salon?.id) {
        fetchQueue(salon.id);
        fetchStats(salon.id);
      }
    }, [salon?.id]),
  );

  // ─── Fetch upcoming bookings based on selected day tab ───
  const getDateForTab = useCallback((tab: string) => {
    const d = new Date();
    if (tab === 'tomorrow') d.setDate(d.getDate() + 1);
    else if (tab === 'day_after') d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0]; // "YYYY-MM-DD"
  }, []);

  const loadUpcomingBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const dateStr = getDateForTab(selectedDay);
      const res = await fetchSalonBookings(dateStr);
      setUpcomingBookings(res.data || []);
    } catch (err) {
      console.warn('Failed to fetch salon bookings:', err);
      setUpcomingBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  }, [selectedDay, getDateForTab]);

  // Fetch bookings on focus and when day tab changes
  useFocusEffect(
    useCallback(() => {
      loadUpcomingBookings();
    }, [loadUpcomingBookings]),
  );

  // Auto-refresh queue, stats and bookings every 30 seconds
  const isFocused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      isFocused.current = true;
      const interval = setInterval(() => {
        if (salon?.id) {
          fetchQueue(salon.id);
          fetchStats(salon.id);
        }
        loadUpcomingBookings();
      }, 5000);
      return () => {
        isFocused.current = false;
        clearInterval(interval);
      };
    }, [salon?.id, loadUpcomingBookings]),
  );

  // Sync shop open state when salon data loads
  React.useEffect(() => {
    if (salon) {
      setShopOpen(salon.status === 'ACTIVE');
    }
  }, [salon]);

  // Toggle shop status (ACTIVE <-> SUSPENDED)
  const handleToggleShopStatus = async () => {
    if (!salon || togglingStatus) return;
    const newStatus = shopOpen ? 'SUSPENDED' : 'ACTIVE';
    setTogglingStatus(true);
    try {
      await updateSalon({ status: newStatus });
      setShopOpen(!shopOpen);
    } catch {
      dialog.alert({ title: t('dashboard.error'), message: t('dashboard.shopStatusFailed'), variant: 'error' });
    } finally {
      setTogglingStatus(false);
    }
  };

  React.useEffect(() => {
    if (!hasFetched) {
      fetchMySalon();
    }
  }, [hasFetched]);

  // Show loading while checking salon
  if (loading && !hasFetched) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // No salon — show empty state
  if (hasFetched && !salon) {
    return (
      <NoSalonScreen
        onListSalon={() => navigation.navigate(Routes.BARBER.SALON_SETUP)}
      />
    );
  }

  // Compute a dynamic third day tab
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
  const dayAfterLabel = dayAfterTomorrow.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const dayTabs = [
    { key: 'today', label: t('dashboard.today') },
    { key: 'tomorrow', label: t('dashboard.tomorrow') },
    { key: 'day_after', label: dayAfterLabel },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.headerLeft}>
          <Avatar
            source={(() => {
              const ownerBarber = salon?.barbers?.find(b => b.isOwner);
              return ownerBarber?.avatarUrl || salon?.coverImageUrl || undefined;
            })()}
            name={salon?.name || barberFirstName || 'S'}
            size="lg"
            status={shopOpen ? 'online' : 'offline'}
            showBorder
            borderColor={colors.subtleFill}
          />
          <View style={styles.headerText}>
            <Text style={styles.shopStatus}>
              {shopOpen ? t('dashboard.shopOpen') : t('dashboard.shopClosed')}
            </Text>
            <Text style={styles.greeting}>{t('dashboard.greeting')}{barberFirstName || t('dashboard.greetingFallback')}</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.headerBtn}
            onPress={() => dialog.alert({ title: 'Coming Soon', message: 'Calendar & scheduling features will be available in the next update.', variant: 'info' })}
          >
            <CalendarIcon size={20} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            style={styles.headerBtn}
            onPress={() => navigation.navigate(Routes.BARBER.SALON_SETUP, { editMode: true })}
          >
            <EditIcon size={20} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            style={styles.headerBtn}
            onPress={() => navigation.navigate(Routes.BARBER.NOTIFICATIONS)}
          >
            <NotificationIcon size={20} color={colors.textPrimary} />
            {notifUnread > 0 && (
              <Badge dot size="sm" style={styles.notificationDot} variant="primary" />
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Shop Status Card */}
        <GlassCard variant="surface" style={styles.statusCard}>
          <View style={styles.statusLeft}>
            <View style={[styles.statusIcon, { backgroundColor: shopOpen ? `${colors.success}10` : `${colors.textMuted}10` }]}>
              <StorefrontIcon size={24} color={shopOpen ? colors.success : colors.textMuted} filled />
            </View>
            <View>
              <Text style={styles.statusTitle}>{t('dashboard.shopStatus')}</Text>
              <Text style={[styles.statusValue, !shopOpen && { color: colors.textMuted }]}>
                {shopOpen ? t('dashboard.accepting') : t('dashboard.notAccepting')}
              </Text>
            </View>
          </View>
          <Switch
            value={shopOpen}
            onValueChange={handleToggleShopStatus}
            disabled={togglingStatus}
            trackColor={{ false: colors.subtleFill, true: `${colors.success}40` }}
            thumbColor={shopOpen ? colors.success : colors.textMuted}
          />
        </GlassCard>

        {/* Queue & Capacity Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{t('dashboard.queueCapacity')}</Text>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>{t('dashboard.live')}</Text>
            </View>
          </View>

          <GlassCard variant="surface" style={styles.queueCard}>
            {/* Glow effect */}
            <View style={styles.queueGlow} />

            {/* Stats Row */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>{t('dashboard.waiting')}</Text>
                <View style={styles.statValueRow}>
                  <Text style={styles.statValue}>{totalWaiting}</Text>
                  <Text style={styles.statUnit}>{t('dashboard.ppl')}</Text>
                </View>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>{t('dashboard.estWait')}</Text>
                <View style={styles.statValueRow}>
                  <Text style={styles.statValue}>~{estimatedWaitMinutes}</Text>
                  <Text style={styles.statUnit}>{t('dashboard.min')}</Text>
                </View>
              </View>
            </View>

            {/* Active Seats */}
            <View style={styles.seatsSection}>
              <View style={styles.seatsHeader}>
                <View style={styles.seatsLabel}>
                  <ChairIcon size={18} color={colors.primary} />
                  <Text style={styles.seatsLabelText}>{t('dashboard.activeSeats')}</Text>
                </View>
                <View style={[styles.statusBadge, occupiedChairs > 0 && { backgroundColor: `${colors.orange}10`, borderColor: `${colors.orange}30` }]}>
                  <Text style={[styles.statusBadgeText, occupiedChairs > 0 && { color: colors.orange }]}>
                    {occupiedChairs === 0 ? t('dashboard.allFree') : occupiedChairs === totalChairs ? t('dashboard.allBusy') : t('dashboard.inUse')}
                  </Text>
                </View>
              </View>
              <View style={styles.seatsBars}>
                {totalChairs > 0 ? (
                  [...Array(totalChairs)].map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.seatBar,
                        i < occupiedChairs && styles.seatBarActive,
                      ]}
                    />
                  ))
                ) : (
                  <Text style={styles.seatsCountLabel}>{t('dashboard.noBarbers')}</Text>
                )}
              </View>
              <View style={styles.seatsControl}>
                <View style={styles.seatsCount}>
                  <Text style={styles.seatsCountValue}>
                    {availableChairs} / {totalChairs}
                  </Text>
                  <Text style={styles.seatsCountLabel}>{t('dashboard.chairsAvailable')}</Text>
                </View>
              </View>
            </View>

            {/* Call Next Button */}
            <Pressable
              style={[styles.callNextBtn, totalWaiting === 0 && { opacity: 0.5 }]}
              onPress={handleCallNextPress}
              disabled={totalWaiting === 0}
            >
              <NotificationActiveIcon size={20} color={isDark ? colors.bgDark : '#FFFFFF'} />
              <Text style={styles.callNextText}>{t('dashboard.callNextCustomer')}</Text>
            </Pressable>
          </GlassCard>
        </View>

        {/* Upcoming Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{t('dashboard.upcoming')}</Text>
            <Pressable onPress={() => navigation.navigate(Routes.BARBER.ALL_BOOKINGS, { selectedDay })}>
              <Text style={styles.viewAll}>{t('dashboard.viewAll')}</Text>
            </Pressable>
          </View>

          <Tabs
            tabs={dayTabs}
            activeKey={selectedDay}
            onTabChange={setSelectedDay}
            variant="pill"
            style={styles.dayTabs}
          />

          {/* Appointments Timeline */}
          {bookingsLoading ? (
            <View style={{ paddingVertical: 32, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : upcomingBookings.length > 0 ? (
            <View style={{ marginTop: 4 }}>
              {upcomingBookings.slice(0, 4).map((bk: any, idx: number) => {
                const scheduledDate = bk.scheduledAt ? new Date(String(bk.scheduledAt).replace('Z', '')) : new Date();
                const hours = scheduledDate.getHours();
                const minutes = scheduledDate.getMinutes();
                const hour12 = hours % 12 || 12;
                const ampm = hours >= 12 ? 'PM' : 'AM';
                const timeStr = `${hour12}:${String(minutes).padStart(2, '0')}`;
                const customerName = bk.customer
                  ? `${bk.customer.firstName || ''} ${bk.customer.lastName || ''}`.trim() || t('dashboard.customer')
                  : t('dashboard.customer');
                const barberName = bk.barber
                  ? `${bk.barber.firstName || ''} ${bk.barber.lastName || ''}`.trim()
                  : '';
                const customerAvatar = bk.customer?.avatarUrl
                  ? resolveImageUrl(bk.customer.avatarUrl)
                  : null;
                const isActive = bk.status === 'CHECKED_IN' || bk.status === 'IN_PROGRESS';
                const isLast = idx === Math.min(upcomingBookings.length, 4) - 1;

                const statusConfig = 
                  bk.status === 'CONFIRMED' ? { color: '#4ade80', bg: 'rgba(34,197,94,0.10)', border: 'rgba(34,197,94,0.20)', label: t('dashboard.confirmed') } :
                  bk.status === 'CHECKED_IN' ? { color: '#fbbf24', bg: 'rgba(245,158,11,0.10)', border: 'rgba(245,158,11,0.20)', label: t('dashboard.checkedIn') } :
                  bk.status === 'IN_PROGRESS' ? { color: colors.primary, bg: `${colors.primary}18`, border: `${colors.primary}30`, label: t('dashboard.inProgress') } :
                  { color: '#94a3b8', bg: 'rgba(148,163,184,0.10)', border: 'rgba(148,163,184,0.20)', label: t('dashboard.pending') };

                return (
                  <View key={bk.id} style={{ flexDirection: 'row', minHeight: 80 }}>
                    {/* ── Timeline column ── */}
                    <View style={{ width: 56, alignItems: 'center', paddingTop: 16 }}>
                      <Text style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: isActive ? colors.accent : colors.textPrimary,
                      }}>{timeStr}</Text>
                      <Text style={{
                        fontSize: 9,
                        fontWeight: '600',
                        color: isActive ? `${colors.accent}CC` : colors.textMuted,
                        marginTop: 1,
                      }}>{ampm}</Text>
                      {/* Dot */}
                      <View style={{
                        width: isActive ? 10 : 8,
                        height: isActive ? 10 : 8,
                        borderRadius: isActive ? 5 : 4,
                        backgroundColor: isActive ? colors.accent : '#475569',
                        marginTop: 8,
                        ...(isActive ? {
                          shadowColor: colors.accent,
                          shadowOffset: { width: 0, height: 0 },
                          shadowOpacity: 0.7,
                          shadowRadius: 6,
                          elevation: 6,
                        } : {}),
                      }} />
                      {/* Line */}
                      {!isLast && (
                        <View style={{
                          width: 1,
                          flex: 1,
                          backgroundColor: colors.subtleBg,
                          marginTop: 4,
                        }} />
                      )}
                    </View>

                    {/* ── Card ── */}
                    <View style={{ flex: 1, paddingVertical: 6, paddingRight: 2 }}>
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: isActive ? colors.bgSurfaceHighlight : (isDark ? 'rgba(30,50,54,0.5)' : colors.bgSurface),
                        borderRadius: 16,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: isActive ? `${colors.accent}40` : colors.subtleBg,
                        ...(isActive ? {
                          shadowColor: 'rgba(0,0,0,0.3)',
                          shadowOffset: { width: 0, height: 4 },
                          shadowOpacity: 1,
                          shadowRadius: 12,
                          elevation: 4,
                        } : {}),
                        opacity: bk.status === 'PENDING' ? 0.65 : 1,
                      }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          {/* Avatar */}
                          {customerAvatar ? (
                            <Image
                              source={{ uri: customerAvatar }}
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: 19,
                                borderWidth: 1,
                                borderColor: isActive ? `${colors.accent}40` : colors.subtleBorder,
                                marginRight: 10,
                              }}
                            />
                          ) : (
                            <View style={{
                              width: 38,
                              height: 38,
                              borderRadius: 19,
                              backgroundColor: isActive ? `${colors.accent}18` : colors.bgSurfaceDark,
                              borderWidth: 1,
                              borderColor: isActive ? `${colors.accent}30` : colors.subtleBg,
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 10,
                            }}>
                              <Text style={{
                                color: isActive ? colors.accent : colors.textMuted,
                                fontSize: 15,
                                fontWeight: '700',
                              }}>
                                {customerName.charAt(0).toUpperCase()}
                              </Text>
                            </View>
                          )}
                          {/* Name + Service */}
                          <View style={{ flex: 1, marginRight: 8 }}>
                            <Text style={{
                              fontSize: 13,
                              fontWeight: '700',
                              color: colors.textPrimary,
                            }} numberOfLines={1}>{customerName}</Text>
                            <Text style={{
                              fontSize: 11,
                              color: isActive ? (isDark ? 'rgba(203,213,225,0.8)' : colors.textSecondary) : colors.textMuted,
                              marginTop: 2,
                            }} numberOfLines={1}>
                              {bk.bookingServices?.length > 0
                                ? bk.bookingServices.map((bs: any) => bs.serviceName || bs.service?.name).join(', ')
                                : (bk.service?.name || t('dashboard.service'))}{bk.totalDuration ? ` • ${bk.totalDuration}min` : (bk.service?.durationMinutes ? ` • ${bk.service.durationMinutes}min` : '')}{barberName ? ` • ${barberName}` : ''}
                            </Text>
                          </View>
                        </View>
                        {/* Status */}
                        <View style={{
                          backgroundColor: statusConfig.bg,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                          borderWidth: 1,
                          borderColor: statusConfig.border,
                        }}>
                          <Text style={{
                            color: statusConfig.color,
                            fontSize: 9,
                            fontWeight: '800',
                            letterSpacing: 0.3,
                          }}>{statusConfig.label}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={{ paddingVertical: 32, alignItems: 'center' }}>
              <Text style={styles.emptyStateText}>{t('dashboard.noUpcoming')}</Text>
              <Text style={[styles.emptyStateSubtext, { textAlign: 'center', marginTop: 4 }]}>
                {salon?.services && salon.services.length > 0
                  ? t('dashboard.upcomingHint')
                  : t('dashboard.upcomingNoServices')}
              </Text>
            </View>
          )}
        </View>

        {/* ─── Daily Insights ─── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{t('dashboard.dailyInsights')}</Text>
            <Text style={styles.viewAll}>{t('dashboard.today')}</Text>
          </View>

          {/* Revenue Card */}
          <View style={styles.revenueCard}>
            <View style={styles.revenueCardGlow} />
            <View style={styles.revenueTop}>
              <View>
                <Text style={styles.revenueLabel}>{t('dashboard.todaysRevenue')}</Text>
                <Text style={styles.revenueAmount}>₹{dailyStats.revenue.toLocaleString()}</Text>
              </View>
              {dailyStats.cutsDone > 0 && (
                <View style={styles.revenueTrend}>
                  <TrendingUpIcon size={14} color={colors.success} />
                  <Text style={styles.revenueTrendText}>{dailyStats.cutsDone} {t('dashboard.done')}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Stats Grid 2x2 */}
          <View style={styles.insightsGrid}>
            <View style={styles.insightCard}>
              <View style={[styles.insightIconBg, { backgroundColor: 'rgba(0, 212, 255, 0.1)' }]}>
                <ContentCutIcon size={18} color={colors.accent} />
              </View>
              <Text style={styles.insightValue}>{dailyStats.cutsDone}</Text>
              <Text style={styles.insightLabel}>{t('dashboard.cutsDone')}</Text>
            </View>
            <View style={styles.insightCard}>
              <View style={[styles.insightIconBg, { backgroundColor: 'rgba(255, 215, 0, 0.1)' }]}>
                <StarIcon size={18} color={colors.gold} />
              </View>
              <Text style={styles.insightValue}>--</Text>
              <Text style={styles.insightLabel}>{t('dashboard.rating')}</Text>
            </View>
            <View style={styles.insightCard}>
              <View style={[styles.insightIconBg, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]}>
                <TimerIcon size={18} color={colors.purple} />
              </View>
              <Text style={styles.insightValue}>
                {dailyStats.avgServiceTime > 0 ? `${dailyStats.avgServiceTime}m` : '--'}
              </Text>
              <Text style={styles.insightLabel}>{t('dashboard.avgTime')}</Text>
            </View>
            <View style={styles.insightCard}>
              <View style={[styles.insightIconBg, { backgroundColor: 'rgba(60, 188, 176, 0.1)' }]}>
                <RepeatIcon size={18} color={colors.primary} />
              </View>
              <Text style={styles.insightValue}>--</Text>
              <Text style={styles.insightLabel}>{t('dashboard.retention')}</Text>
            </View>
          </View>
        </View>

        {/* ─── Activity Flow ─── */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{t('dashboard.activityFlow')}</Text>
            <Text style={styles.viewAll}>{t('dashboard.thisWeek')}</Text>
          </View>
          <View style={styles.activityChart}>
            {[t('dashboard.mon'), t('dashboard.tue'), t('dashboard.wed'), t('dashboard.thu'), t('dashboard.fri'), t('dashboard.sat'), t('dashboard.sun')].map((day, i) => {
              const maxCount = Math.max(...dailyStats.weeklyActivity, 1);
              const pct = Math.round((dailyStats.weeklyActivity[i] / maxCount) * 100);
              const todayIdx = (new Date().getDay() + 6) % 7; // Mon=0
              const isToday = i === todayIdx;
              return (
                <View key={day} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.max(pct, 5)}%` as any,
                          backgroundColor: isToday ? colors.primary : 'rgba(60, 188, 176, 0.3)',
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, isToday && { color: colors.primary, fontWeight: '700' as any }]}>
                    {day}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* ─── Call Customer Modal ─── */}
      <Modal visible={showCallModal} transparent animationType="fade">
        <View style={styles.cmOverlay}>
          <View style={styles.cmContent}>
            {/* Ambient glow */}
            <View style={styles.cmGlow} />

            {/* Header */}
            <View style={styles.cmHeader}>
              <TouchableOpacity style={styles.cmCloseBtn} onPress={() => { setShowCallModal(false); setSelectedEntry(null); }}>
                <CloseXIcon size={24} color={colors.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.cmTitle}>{t('dashboard.callModalTitle')}</Text>
              <View style={{ width: 40 }} />
            </View>

            {/* Customer info */}
            {selectedEntry && (
              <>
                <View style={styles.cmAvatarWrap}>
                  <View style={styles.cmAvatarGlow} />
                  <Image source={{ uri: selectedEntry.customerAvatar || undefined }} style={styles.cmAvatar} />
                  <View style={styles.cmStatusDot} />
                </View>

                <Text style={styles.cmName}>{selectedEntry.customerName}</Text>
                <Text style={styles.cmService}>
                  {selectedEntry.bookingServices && selectedEntry.bookingServices.length > 0
                    ? selectedEntry.bookingServices.map((s: any) => s.name).join(', ')
                    : selectedEntry.serviceName}
                </Text>
                <Text style={[styles.cmService, { fontSize: 13, marginTop: 2, opacity: 0.7 }]}>
                  {(() => {
                    const services: any[] = selectedEntry.bookingServices && selectedEntry.bookingServices.length > 0
                      ? selectedEntry.bookingServices
                      : [{ name: selectedEntry.serviceName, durationMinutes: selectedEntry.serviceDurationMinutes, price: selectedEntry.servicePrice ?? 0 }];
                    const totalMin = services.reduce((s: number, sv: any) => s + sv.durationMinutes, 0);
                    const totalPrice = services.reduce((s: number, sv: any) => s + sv.price, 0);
                    return `${totalMin} min · ₹${totalPrice}`;
                  })()}
                </Text>

                {selectedEntry.barberName && (
                  <View style={styles.cmAssignBadge}>
                    <ContentCutIcon size={16} color={colors.primary} />
                    <Text style={styles.cmAssignText}>{t('dashboard.assignedTo')}{selectedEntry.barberName}</Text>
                  </View>
                )}

                {/* Call button */}
                <TouchableOpacity style={styles.cmPrimaryBtn} onPress={handleConfirmCall}>
                  <LinearGradient
                    colors={[colors.primary, '#04a6c7']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.cmPrimaryGrad}
                  >
                    <PhoneIcon size={28} color={colors.bgDark} />
                    <Text style={styles.cmPrimaryText}>{t('dashboard.callNow')}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {/* Verify check-in */}
                <TouchableOpacity style={styles.cmVerifyBtn} onPress={handleVerifyCheckIn}>
                  <View style={styles.cmVerifyInner}>
                    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                      <Path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                    <Text style={styles.cmVerifyText}>{t('dashboard.verifyCheckIn')}</Text>
                  </View>
                </TouchableOpacity>

                {/* Send reminder */}
                <TouchableOpacity style={styles.cmSecondaryBtn} onPress={() => {
                  dialog.alert({ title: 'Coming Soon', message: 'Send Reminder Message feature is coming soon!', variant: 'info' });
                }}>
                  <ChatBubbleIcon size={20} color={colors.textPrimary} />
                  <Text style={styles.cmSecondaryText}>{t('dashboard.sendReminder')}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────

const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
    backgroundColor: `${colors.bgDarkAlt}CC`,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    gap: spacing.xxs,
  },
  shopStatus: {
    ...typography.tiny,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  greeting: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgSurfaceHighlight,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 10,
  },

  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
  },

  // Status Card
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${colors.success}30`,
  },
  statusTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  statusValue: {
    ...typography.caption,
    color: colors.success,
  },

  // Section
  section: {
    marginBottom: spacing.xxl,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.primary}10`,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
    gap: spacing.xs,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  liveText: {
    ...typography.captionBold,
    color: colors.primary,
  },
  viewAll: {
    ...typography.captionBold,
    color: colors.primary,
    letterSpacing: 0.5,
  },

  // Queue Card
  queueCard: {
    overflow: 'hidden',
    position: 'relative',
  },
  queueGlow: {
    position: 'absolute',
    top: -48,
    right: -48,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: `${colors.primary}05`,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  statBox: {
    flex: 1,
    backgroundColor: `${colors.bgSurfaceHighlight}50`,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  statLabel: {
    ...typography.tiny,
    color: colors.textMuted,
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  statValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statUnit: {
    ...typography.bodySm,
    color: colors.textMuted,
  },

  // Seats
  seatsSection: {
    marginBottom: spacing.xl,
  },
  seatsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  seatsLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  seatsLabelText: {
    ...typography.bodySmBold,
    color: colors.textSecondary,
  },
  statusBadge: {
    backgroundColor: `${colors.success}10`,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: `${colors.success}30`,
  },
  statusBadgeText: {
    ...typography.tiny,
    color: colors.success,
    letterSpacing: 0.5,
  },
  seatsBars: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  seatBar: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.bgSurfaceHighlight,
  },
  seatBarActive: {
    backgroundColor: colors.primary,
    ...shadow.glow,
  },
  seatsControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgSurfaceHighlight,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  seatBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatBtnAdd: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    ...shadow.glow,
  },
  seatsCount: {
    alignItems: 'center',
  },
  seatsCountValue: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  seatsCountLabel: {
    ...typography.tiny,
    color: colors.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Call Next Button
  callNextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isDark ? colors.white : colors.primary,
    borderRadius: borderRadius.lg,
    height: 56,
    gap: spacing.md,
    ...shadow.lg,
  },
  callNextText: {
    ...typography.bodyBold,
    color: isDark ? colors.bgDark : '#FFFFFF',
    letterSpacing: 0.5,
  },

  // Day Tabs
  dayTabs: {
    marginBottom: spacing.lg,
  },

  // Timeline
  timeline: {
    gap: 0,
  },
  appointmentRow: {
    flexDirection: 'row',
  },
  timeColumn: {
    width: 64,
    alignItems: 'center',
    paddingTop: spacing.xl,
    position: 'relative',
  },
  appointmentTime: {
    ...typography.bodySmBold,
    color: colors.textPrimary,
  },
  appointmentPeriod: {
    ...typography.tiny,
    color: colors.textMuted,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.textMuted,
    marginTop: spacing.md,
  },
  timelineLine: {
    position: 'absolute',
    top: 72,
    bottom: 40,
    width: 1,
    backgroundColor: colors.subtleBg,
  },
  appointmentCard: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingRight: spacing.xs,
  },
  appointmentCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.bgSurfaceHighlight}60`,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    gap: spacing.md,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    ...typography.bodySmBold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  clientService: {
    ...typography.caption,
    color: colors.textMuted,
  },
  appointmentStatus: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  appointmentStatusText: {
    ...typography.tiny,
    fontWeight: '700',
  },

  // ─── Daily Insights ────────────────────────────────────────
  revenueCard: {
    backgroundColor: 'rgba(60, 188, 176, 0.08)',
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(60, 188, 176, 0.15)',
    overflow: 'hidden',
    position: 'relative',
  },
  revenueCardGlow: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(60, 188, 176, 0.08)',
  },
  revenueTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  revenueLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  revenueAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  revenueTrend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  revenueTrendText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
  insightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  insightCard: {
    width: '47%' as any,
    backgroundColor: `${colors.bgSurfaceHighlight}60`,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  insightIconBg: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  insightLabel: {
    ...typography.tiny,
    color: colors.textMuted,
  },

  // ─── Activity Flow Chart ───────────────────────────────────
  activityChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 140,
    backgroundColor: `${colors.bgSurfaceHighlight}40`,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barTrack: {
    width: 20,
    height: 80,
    borderRadius: 10,
    backgroundColor: colors.subtleBg,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 10,
  },
  barLabel: {
    ...typography.tiny,
    color: colors.textMuted,
    fontSize: 9,
  },
  // Empty state
  emptyState: {
    backgroundColor: `${colors.bgSurfaceHighlight}40`,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  emptyStateText: {
    ...typography.bodySmBold,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  emptyStateSubtext: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },

  // ─── Call Modal ──────────────────────────────────────────
  cmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  cmContent: {
    backgroundColor: colors.bgDarkAlt,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    alignItems: 'center',
  },
  cmGlow: {
    position: 'absolute',
    top: -50,
    left: '20%',
    width: '60%',
    height: 200,
    backgroundColor: `${colors.primary}10`,
    borderRadius: 100,
    transform: [{ scaleX: 2 }],
  },
  cmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: spacing.xxl,
  },
  cmCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cmTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  cmAvatarWrap: {
    marginBottom: spacing.lg,
  },
  cmAvatarGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 64,
    backgroundColor: colors.primary,
    opacity: 0.2,
    transform: [{ scale: 1.1 }],
  },
  cmAvatar: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 4,
    borderColor: `${colors.primary}30`,
  },
  cmStatusDot: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.success,
    borderWidth: 4,
    borderColor: colors.bgDarkAlt,
  },
  cmName: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  cmService: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  cmAssignBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.subtleFill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    marginBottom: spacing.xxl,
  },
  cmAssignText: {
    ...typography.bodySm,
    color: colors.textSecondary,
  },
  cmPrimaryBtn: {
    width: '100%',
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadow.glow,
  },
  cmPrimaryGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  cmPrimaryText: {
    ...typography.bodyBold,
    color: colors.bgDark,
    fontSize: 18,
  },
  cmVerifyBtn: {
    width: '100%',
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  cmVerifyInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg - 2,
    gap: spacing.sm,
  },
  cmVerifyText: {
    ...typography.bodyBold,
    color: colors.primary,
    fontSize: 16,
  },
  cmSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.divider,
    gap: spacing.sm,
  },
  cmSecondaryText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
});
