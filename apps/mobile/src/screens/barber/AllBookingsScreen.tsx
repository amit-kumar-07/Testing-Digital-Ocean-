// ════════════════════════════════════════════════════════════
//  All Bookings Screen — Barber Dashboard → View All
//  Professional animated timeline view
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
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
  RefreshControl,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { fetchSalonBookings } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';

// ─── Icons ───────────────────────────────────────────────
const BackIcon = ({ size = 24, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);

const CalendarIcon = ({ size = 20, color = '#94a3b8' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z" />
  </Svg>
);

const PersonIcon = ({ size = 18, color = '#94a3b8' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </Svg>
);

const EmptyCalendarIcon = ({ size = 56, color = '#475569' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z" />
  </Svg>
);

// ─── Status config ─────────────────────────────────
function getStatusConfig(status: string) {
  switch (status) {
    case 'CONFIRMED':
      return { color: '#4ade80', bg: 'rgba(34,197,94,0.10)', border: 'rgba(34,197,94,0.20)', label: 'Confirmed' };
    case 'CHECKED_IN':
      return { color: '#fbbf24', bg: 'rgba(245,158,11,0.10)', border: 'rgba(245,158,11,0.20)', label: 'Checked In' };
    case 'IN_PROGRESS':
      return { color: '#00D4FF', bg: 'rgba(0,212,255,0.09)', border: 'rgba(0,212,255,0.19)', label: 'In Progress' };
    case 'PENDING':
      return { color: '#94a3b8', bg: 'rgba(148,163,184,0.10)', border: 'rgba(148,163,184,0.20)', label: 'Pending' };
    default:
      return { color: '#94a3b8', bg: 'rgba(148,163,184,0.10)', border: 'rgba(148,163,184,0.20)', label: status };
  }
}

// ─── Animated Timeline Card ────────────────────────
function TimelineCard({ booking, index, isActive, isLast }: {
  booking: any;
  index: number;
  isActive: boolean;
  isLast: boolean;
}) {
  const { colors, isDark } = useTheme();
  const st = useMemo(() => createStyles(colors), [colors]);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  const scheduledDate = booking.scheduledAt ? new Date(String(booking.scheduledAt).replace('Z', '')) : new Date();
  const hours = scheduledDate.getHours();
  const minutes = scheduledDate.getMinutes();
  const hour12 = hours % 12 || 12;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const timeStr = `${hour12}:${String(minutes).padStart(2, '0')}`;

  const customerName = booking.customer
    ? `${booking.customer.firstName || ''} ${booking.customer.lastName || ''}`.trim() || 'Customer'
    : 'Customer';
  const barberName = booking.barber
    ? `${booking.barber.firstName || ''} ${booking.barber.lastName || ''}`.trim()
    : '';
  const customerAvatar = booking.customer?.avatarUrl
    ? resolveImageUrl(booking.customer.avatarUrl)
    : null;
  const statusConfig = getStatusConfig(booking.status);

  return (
    <Animated.View style={{
      flexDirection: 'row',
      minHeight: 88,
      opacity: fadeAnim,
      transform: [{ translateY: slideAnim }],
    }}>
      {/* ── Timeline column ── */}
      <View style={st.timelineCol}>
        <Text style={[st.timeText, isActive && { color: colors.accent }]}>{timeStr}</Text>
        <Text style={[st.ampmText, isActive && { color: `${colors.accent}CC` }]}>{ampm}</Text>
        <View style={[
          st.dot,
          isActive && st.dotActive,
        ]} />
        {!isLast && <View style={st.line} />}
      </View>

      {/* ── Card ── */}
      <View style={{ flex: 1, paddingVertical: 6, paddingRight: 4 }}>
        <View style={[
          st.card,
          isActive && st.cardActive,
          booking.status === 'PENDING' && { opacity: 0.6 },
        ]}>
          {isActive && <View style={st.cardGlow} />}
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            {/* Avatar */}
            {customerAvatar ? (
              <Image
                source={{ uri: customerAvatar }}
                style={[st.avatar, isActive && st.avatarActive]}
              />
            ) : (
              <View style={[st.avatarPlaceholder, isActive && st.avatarPlaceholderActive]}>
                <Text style={[st.avatarInitial, isActive && { color: colors.accent }]}>
                  {customerName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            {/* Info */}
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={st.customerName} numberOfLines={1}>{customerName}</Text>
              <Text style={[st.serviceText, isActive && { color: colors.textSecondary }]} numberOfLines={1}>
                {booking.bookingServices?.length > 0
                  ? booking.bookingServices.map((bs: any) => bs.serviceName || bs.service?.name).join(', ')
                  : (booking.service?.name || 'Service')}
                {booking.totalDuration ? ` • ${booking.totalDuration}min` : (booking.service?.durationMinutes ? ` • ${booking.service.durationMinutes}min` : '')}
                {barberName ? ` • ${barberName}` : ''}
              </Text>
              {(booking.totalPrice || booking.service?.price) && (
                <Text style={st.priceText}>₹{booking.totalPrice ?? booking.service?.price}</Text>
              )}
            </View>
          </View>
          {/* Status badge */}
          <View style={[st.statusBadge, {
            backgroundColor: statusConfig.bg,
            borderColor: statusConfig.border,
          }]}>
            <Text style={[st.statusText, { color: statusConfig.color }]}>
              {statusConfig.label}
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

// ════════════════════════════════════════════════════════════
//  Main Screen
// ════════════════════════════════════════════════════════════
export default function AllBookingsScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const st = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialDay = route.params?.selectedDay || 'today';

  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ── Header anim ──
  const headerAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(headerAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  // ── Day tabs ──
  const dayAfterTomorrow = new Date();
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
  const dayAfterLabel = dayAfterTomorrow.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const day3 = new Date();
  day3.setDate(day3.getDate() + 3);
  const day3Label = day3.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const day4 = new Date();
  day4.setDate(day4.getDate() + 4);
  const day4Label = day4.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const dayTabs = [
    { key: 'today', label: 'Today' },
    { key: 'tomorrow', label: 'Tomorrow' },
    { key: 'day_after', label: dayAfterLabel },
    { key: 'day_3', label: day3Label },
    { key: 'day_4', label: day4Label },
  ];

  const getDateForTab = useCallback((tab: string) => {
    const d = new Date();
    if (tab === 'tomorrow') d.setDate(d.getDate() + 1);
    else if (tab === 'day_after') d.setDate(d.getDate() + 2);
    else if (tab === 'day_3') d.setDate(d.getDate() + 3);
    else if (tab === 'day_4') d.setDate(d.getDate() + 4);
    return d.toISOString().split('T')[0];
  }, []);

  const loadBookings = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const dateStr = getDateForTab(selectedDay);
      const res = await fetchSalonBookings(dateStr);
      setBookings(res.data || []);
    } catch (err) {
      console.warn('Failed to fetch bookings:', err);
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDay, getDateForTab]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadBookings(true);
  };

  // ── Stats ──
  const totalBookings = bookings.length;
  const confirmedCount = bookings.filter(b => b.status === 'CONFIRMED').length;
  const checkedInCount = bookings.filter(b => ['CHECKED_IN', 'IN_PROGRESS'].includes(b.status)).length;

  // Get readable date label
  const dateLabelForTab = getDateForTab(selectedDay);
  const dateObj = new Date(dateLabelForTab);
  const fullDateLabel = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* ═══ Header ═══ */}
      <Animated.View style={[st.header, {
        opacity: headerAnim,
        transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
      }]}>
        <Pressable style={st.backBtn} onPress={() => navigation.goBack()}>
          <BackIcon size={22} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={st.headerTitle}>{t('allBookings.title')}</Text>
          <Text style={st.headerSubtitle}>{fullDateLabel}</Text>
        </View>
      </Animated.View>

      {/* ═══ Day Tabs ═══ */}
      <View style={st.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {dayTabs.map(tab => (
            <Pressable
              key={tab.key}
              onPress={() => setSelectedDay(tab.key)}
              style={[
                st.tabPill,
                selectedDay === tab.key && st.tabPillActive,
              ]}
            >
              <Text style={[
                st.tabPillText,
                selectedDay === tab.key && st.tabPillTextActive,
              ]}>{tab.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* ═══ Stats Bar ═══ */}
      {!loading && bookings.length > 0 && (
        <Animated.View style={[st.statsBar, {
          opacity: headerAnim,
        }]}>
          <View style={st.statItem}>
            <Text style={st.statValue}>{totalBookings}</Text>
            <Text style={st.statLabel}>Total</Text>
          </View>
          <View style={[st.statDivider]} />
          <View style={st.statItem}>
            <Text style={[st.statValue, { color: '#4ade80' }]}>{confirmedCount}</Text>
            <Text style={st.statLabel}>Confirmed</Text>
          </View>
          <View style={[st.statDivider]} />
          <View style={st.statItem}>
            <Text style={[st.statValue, { color: '#fbbf24' }]}>{checkedInCount}</Text>
            <Text style={st.statLabel}>Active</Text>
          </View>
        </Animated.View>
      )}

      {/* ═══ Content ═══ */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {loading ? (
          <View style={{ paddingVertical: 80, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={{ color: colors.textMuted, marginTop: 12, fontSize: 13 }}>{t('common.loading')}</Text>
          </View>
        ) : bookings.length > 0 ? (
          <View style={{ marginTop: 8 }}>
            {bookings.map((bk: any, idx: number) => {
              const isActive = bk.status === 'CHECKED_IN' || bk.status === 'IN_PROGRESS';
              return (
                <TimelineCard
                  key={bk.id}
                  booking={bk}
                  index={idx}
                  isActive={isActive}
                  isLast={idx === bookings.length - 1}
                />
              );
            })}
          </View>
        ) : (
          <Animated.View style={[st.emptyContainer, {
            opacity: headerAnim,
            transform: [{ scale: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          }]}>
            <EmptyCalendarIcon size={56} color={colors.textMuted} />
            <Text style={st.emptyTitle}>{t('allBookings.noBookings')}</Text>
            <Text style={st.emptySubtitle}>
              No bookings scheduled for this day.{'\n'}Appointments will appear here when customers book.
            </Text>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

// ════════════════════════════════════════════════════════════
//  Styles
// ════════════════════════════════════════════════════════════
const createStyles = (colors: any) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgSurfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  tabsContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.bgSurfaceDark,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  tabPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  tabPillTextActive: {
    color: colors.bgDarkAlt,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    backgroundColor: colors.bgSurfaceDark,
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.subtleBg,
  },
  // ── Timeline ──
  timelineCol: {
    width: 56,
    alignItems: 'center',
    paddingTop: 18,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  ampmText: {
    fontSize: 9,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.subtleBg,
    marginTop: 8,
  },
  dotActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 6,
    elevation: 6,
  },
  line: {
    width: 1,
    flex: 1,
    backgroundColor: colors.subtleBg,
    marginTop: 4,
  },
  // ── Card ──
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgSurface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  cardActive: {
    backgroundColor: colors.bgSurfaceHighlight,
    borderColor: `${colors.accent}40`,
    shadowColor: 'rgba(0,0,0,0.3)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 4,
  },
  cardGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: `${colors.accent}08`,
    borderRadius: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
    marginRight: 10,
  },
  avatarActive: {
    borderColor: `${colors.accent}40`,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgSurfaceDark,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarPlaceholderActive: {
    backgroundColor: `${colors.accent}18`,
    borderColor: `${colors.accent}30`,
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMuted,
  },
  customerName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  serviceText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  priceText: {
    fontSize: 11,
    color: colors.accent,
    fontWeight: '600',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  // ── Empty state ──
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
});
