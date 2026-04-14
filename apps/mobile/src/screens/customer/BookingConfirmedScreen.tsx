// ════════════════════════════════════════════════════════════
//  Booking Confirmed Screen — c_10 HTML reference
// ════════════════════════════════════════════════════════════

import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  Animated,
  Easing,
  BackHandler,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, useRoute, CommonActions } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { BookingStore } from '../../store/BookingStore';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

// ─── Palette ──────────────────────────────────────────────
const DARK = {
  bg: '#0a0e1a',
  primary: '#13c8ec',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  green400: '#4ade80',
  green500: '#22c55e',
  emerald400: '#34d399',
  white3: 'rgba(255,255,255,0.05)',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
  white20: 'rgba(255,255,255,0.2)',
};

// ─── SVG Icons ────────────────────────────────────────────
const CheckIcon = ({ size = 64, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
  </Svg>
);
const LocationIcon = ({ size = 14, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
  </Svg>
);
const ScheduleIcon = ({ size = 14, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z" />
  </Svg>
);
const TicketIcon = ({ size = 20, color = DARK.bg }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M22 10V6c0-1.11-.9-2-2-2H4c-1.1 0-1.99.89-1.99 2v4c1.1 0 1.99.9 1.99 2s-.89 2-2 2v4c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-4c-1.1 0-2-.9-2-2s.9-2 2-2zm-2-1.46c-1.19.69-2 1.99-2 3.46s.81 2.77 2 3.46V18H4v-2.54c1.19-.69 2-1.99 2-3.46 0-1.48-.81-2.77-2-3.46V6h16v2.54z" />
  </Svg>
);

// ════════════════════════════════════════════════════════════
export default function BookingConfirmedScreen() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();

  const salon = route.params?.salon ?? { name: 'Salon' };
  const services = route.params?.services ?? [];
  const barber = route.params?.barber ?? { name: 'Any Available' };
  const mode = route.params?.mode ?? 'schedule';
  const time = route.params?.time ?? '11:30';
  const bookingId = route.params?.bookingId ?? '#QC-0000';
  const realBookingId = route.params?.realBookingId; // actual UUID
  const dateLabel = route.params?.dateLabel ?? '';
  // Queue-specific params from API response
  const queueEntryId = route.params?.queueEntryId;
  const apiPosition = route.params?.position;

  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const pingAnim = useRef(new Animated.Value(0)).current;

  const today = new Date();
  const dateStr = dateLabel || `Today, ${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  const serviceNames = services.map((s: any) => s.name).join(', ');
  const isSchedule = mode === 'schedule';
  const st = useMemo(() => createSt(C), [C]);

  useEffect(() => {
    // Pop-in success icon
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 60,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Fade in content
    Animated.timing(contentAnim, {
      toValue: 1,
      duration: 600,
      delay: 300,
      useNativeDriver: true,
    }).start();

    // Ping animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pingAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pingAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // ── Persist booking into global store ──
    // Use actual position from API if available, otherwise estimate
    const realPosition = apiPosition ?? (salon.waitCount ?? 0) + 1;
    const realWaitTime = realPosition <= 1 ? 0 : realPosition * 8; // ~8 min per person

    // Calculate total price from services
    const totalPrice = services.reduce((sum: number, s: any) => sum + (s.price || 0), 0);

    if (isSchedule) {
      BookingStore.setAppointment({
        salon: salon.name ?? 'Salon',
        salonImage: salon.image ?? 'https://via.placeholder.com/150?text=Salon',
        barber: barber.name,
        service: serviceNames || 'Haircut',
        date: dateStr,
        time: time ? `${time} AM` : '11:30 AM',
        price: totalPrice || undefined,
        bookingId: realBookingId, // actual UUID for deduplication
      });
    } else {
      BookingStore.joinQueue({
        position: realPosition,
        waitTime: realWaitTime,
        salonId: salon.id ?? '',
        salon: salon.name ?? 'Salon',
        salonImage: salon.image ?? '',
        barber: { name: barber.name, avatar: barber.avatar ?? barber.image ?? null },
        service: serviceNames || 'Haircut',
        joinedAt: Date.now(),
        queueEntryId: queueEntryId, // Store the queue entry ID
        price: totalPrice || undefined,
      });
    }
  }, []);

  // Prevent hardware back button — user must use "Return Home" or "View Live Queue Ticket"
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  const handleViewQueue = () => {
    const q = BookingStore.getQueue();
    nav.navigate(Routes.CUSTOMER.LIVE_QUEUE_TICKET, {
      barber: { name: barber.name, avatar: barber.avatar ?? barber.image ?? null },
      position: q.position,
      waitTime: q.waitTime,
      salon,
    });
  };

  const handleReturnHome = () => {
    nav.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: Routes.CUSTOMER.TABS }],
      }),
    );
  };

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Background glows */}
      <View style={st.bgGlow1} />
      <View style={st.bgGlow2} />

      <View style={st.content}>
        {/* ─── Success Icon ─── */}
        <Animated.View style={[
          st.successWrap,
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          },
        ]}>
          {/* Glow */}
          <View style={st.successGlow} />
          {/* Ping dots */}
          <Animated.View style={[st.pingDot1, {
            opacity: pingAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          }]} />
          <Animated.View style={[st.pingDot2, {
            opacity: pingAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0] }),
          }]} />
          {/* Icon circle */}
          <LinearGradient
            colors={[C.green500, C.emerald400]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={st.successCircle}
          >
            <CheckIcon size={56} color={C.white} />
          </LinearGradient>
        </Animated.View>

        {/* ─── Title ─── */}
        <Animated.View style={{ opacity: contentAnim, alignItems: 'center' }}>
          <Text style={st.title}>
            {isSchedule ? t('booking.bookingConfirmed') : 'Queue Joined!'}
          </Text>

          {/* Booking ID chip */}
          <View style={st.bookingIdChip}>
            <Text style={st.bookingIdLabel}>Booking ID</Text>
            <Text style={st.bookingIdValue}>{bookingId}</Text>
          </View>
        </Animated.View>

        {/* ─── Details Card ─── */}
        <Animated.View style={[st.detailsCard, {
          opacity: contentAnim,
          transform: [{
            translateY: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          }],
        }]}>
          <View style={st.detailsCardGlow} />

          {/* Salon info */}
          <View style={st.salonRow}>
            <Image
              source={{ uri: salon.image ?? 'https://via.placeholder.com/150?text=Salon' }}
              style={st.salonAvatar}
            />
            <View>
              <Text style={st.salonName}>{salon.name}</Text>
              <View style={st.locationRow}>
                <LocationIcon size={12} color={C.primary} />
                <Text style={st.locationText}>456 Style Street</Text>
              </View>
            </View>
          </View>

          <View style={st.divider} />

          {/* Grid */}
          <View style={st.grid}>
            <View style={st.gridItem}>
              <Text style={st.gridLabel}>{t('booking.date')}</Text>
              <Text style={st.gridValue}>{dateStr}</Text>
            </View>
            <View style={st.gridItem}>
              <Text style={st.gridLabel}>{t('booking.time')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <ScheduleIcon size={12} />
                <Text style={[st.gridValue, { color: C.primary }]}>
                  {mode === 'schedule' ? `${time} AM` : 'Live Queue'}
                </Text>
              </View>
            </View>
            <View style={st.gridItem}>
              <Text style={st.gridLabel}>{t('booking.service')}</Text>
              <Text style={st.gridValue} numberOfLines={1}>{serviceNames || 'Haircut'}</Text>
            </View>
            <View style={st.gridItem}>
              <Text style={st.gridLabel}>{t('booking.barber')}</Text>
              <Text style={st.gridValue}>{barber.name}</Text>
            </View>
          </View>
        </Animated.View>

        {/* ─── Action Buttons ─── */}
        <Animated.View style={[st.buttonsWrap, { opacity: contentAnim }]}>
          {isSchedule ? (
            /* Schedule: View My Bookings + Return Home */
            <>
              <Pressable style={st.primaryBtn} onPress={handleReturnHome}>
                <LinearGradient
                  colors={[C.primary, '#06b6d4']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={st.primaryBtnGrad}
                >
                  <TicketIcon size={20} color={C.bg} />
                  <Text style={st.primaryBtnText}>View My Bookings</Text>
                </LinearGradient>
              </Pressable>
              <Pressable style={st.secondaryBtn} onPress={handleReturnHome}>
                <Text style={st.secondaryBtnText}>Return Home</Text>
              </Pressable>
            </>
          ) : (
            /* Queue: View Live Queue Ticket + Return Home */
            <>
              <Pressable style={st.primaryBtn} onPress={handleViewQueue}>
                <LinearGradient
                  colors={[C.primary, '#06b6d4']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={st.primaryBtnGrad}
                >
                  <TicketIcon size={20} color={C.bg} />
                  <Text style={st.primaryBtnText}>View Live Queue Ticket</Text>
                </LinearGradient>
              </Pressable>
              <Pressable style={st.secondaryBtn} onPress={handleReturnHome}>
                <Text style={st.secondaryBtnText}>Return Home</Text>
              </Pressable>
            </>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  bgGlow1: {
    position: 'absolute',
    top: '-10%',
    left: '-10%',
    width: 500,
    height: 500,
    borderRadius: 250,
    backgroundColor: 'rgba(19,200,236,0.08)',
  },
  bgGlow2: {
    position: 'absolute',
    bottom: '-10%',
    right: '-10%',
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(168,85,247,0.06)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  // Success Icon
  successWrap: {
    width: 112,
    height: 112,
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  successGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(34,197,94,0.15)',
  },
  successCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: C.bg,
  },
  pingDot1: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.green400,
  },
  pingDot2: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.green400,
  },

  // Title
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: C.white,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  bookingIdChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white5,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: C.white5,
    gap: 8,
    marginBottom: 28,
  },
  bookingIdLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: C.gray400,
  },
  bookingIdValue: {
    fontSize: 14,
    fontWeight: '700',
    color: C.white,
    letterSpacing: 1,
  },

  // Details Card
  detailsCard: {
    width: '100%',
    backgroundColor: C.white3,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: C.white10,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 28,
  },
  detailsCardGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(19,200,236,0.06)',
  },
  salonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  salonAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: C.white10,
  },
  salonName: {
    fontSize: 18,
    fontWeight: '700',
    color: C.white,
    lineHeight: 22,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    fontSize: 12,
    color: C.gray400,
  },
  divider: {
    height: 1,
    backgroundColor: C.white10,
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    width: '46%',
    gap: 4,
  },
  gridLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: C.gray400,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 14,
    fontWeight: '700',
    color: C.white,
  },

  // Buttons
  buttonsWrap: {
    width: '100%',
    gap: 12,
  },
  primaryBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  primaryBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: C.bg,
  },
  secondaryBtn: {
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.white20,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: C.white,
  },
});
