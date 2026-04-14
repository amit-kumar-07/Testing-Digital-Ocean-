// ════════════════════════════════════════════════════════════
//  Customer Check-In Screen
//  Shown when the customer is "Next Up" in the queue.
//  Displays a QR code + OTP for barber to verify arrival.
//  Transforms to "Service In Progress" view when barber starts.
// ════════════════════════════════════════════════════════════

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { BookingStore } from '../../store/BookingStore';
import { Routes } from '../../navigation/routes';
import { setServiceCompletedCallback } from '../../services/socket';
import type { ServiceCompletedPayload } from '@quick-cuts/shared';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';
import { generateCheckInOtp } from '../../utils/checkInOtp';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';

const { width: SW } = Dimensions.get('window');

// ─── Palette ──────────────────────────────────────────────
const DARK = {
  bg: '#0a0e1a',
  primary: '#13c8ec',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  green500: '#22c55e',
  green600: '#16a34a',
  red400: '#f87171',
  white3: 'rgba(255,255,255,0.05)',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
  white15: 'rgba(255,255,255,0.15)',
  white20: 'rgba(255,255,255,0.2)',
};

// ─── SVG Icons ────────────────────────────────────────────
const CloseIcon = ({ size = 24, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
  </Svg>
);
const QrCodeIcon = ({ size = 24, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 11h8V3H3v8zm2-6h4v4H5V5zM3 21h8v-8H3v8zm2-6h4v4H5v-4zM13 3v8h8V3h-8zm6 6h-4V5h4v4zM19 19h2v2h-2zM13 13h2v2h-2zM15 15h2v2h-2zM13 17h2v2h-2zM15 19h2v2h-2zM17 17h2v2h-2zM17 13h2v2h-2zM19 15h2v2h-2z" />
  </Svg>
);
const ContentCutIcon = ({ size = 16, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z" />
  </Svg>
);
const CheckCircleIcon = ({ size = 20, color = DARK.green500 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
  </Svg>
);
const ArrowForwardIcon = ({ size = 20, color = '#0a0e1a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
  </Svg>
);
const TimerIcon = ({ size = 40, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42C16.07 4.74 14.12 4 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" />
  </Svg>
);
const PlayIcon = ({ size = 18, color = DARK.bg }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M8 5v14l11-7z" />
  </Svg>
);

// ─── OTP is now derived from the queue entry ID (deterministic) ──

// ─── Format elapsed time ─────────────────────────────────
const formatElapsed = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

// ═══════════════════════════════════════════════════════════
export default function CheckInScreen() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();

  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);

  const barber = route.params?.barber ?? { name: 'Rahul', avatar: null };
  const salonName = route.params?.salon ?? 'Urban Clip Barbershop';
  const salonId = route.params?.salonId ?? '';

  const queueEntryId = BookingStore.getQueue().queueEntryId ?? '';
  const [otp] = useState(() => generateCheckInOtp(queueEntryId));
  const [activeTab, setActiveTab] = useState<'qr' | 'otp'>('qr');
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [customerCalled, setCustomerCalled] = useState(false);

  // Service in progress state — initialize from BookingStore so re-entry works
  const initQueue = BookingStore.getQueue();
  const [serviceInProgress, setServiceInProgress] = useState(
    initQueue.serviceInProgress ?? false
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(() => {
    if (initQueue.serviceInProgress && initQueue.startedAt) {
      return Math.max(0, Math.floor((Date.now() - new Date(initQueue.startedAt).getTime()) / 1000));
    }
    return 0;
  });
  const [estimatedDuration, setEstimatedDuration] = useState(
    initQueue.estimatedDurationMinutes ?? 30
  );
  const serviceStartedAt = useRef<Date | null>(
    initQueue.startedAt ? new Date(initQueue.startedAt) : null
  );

  // Animations
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const scanLine = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const sipFadeIn = useRef(new Animated.Value(0)).current;
  const sipSlideUp = useRef(new Animated.Value(40)).current;
  const sipCardScale = useRef(new Animated.Value(0.92)).current;
  const sipRotate = useRef(new Animated.Value(0)).current;

  // ─── Subscribe to BookingStore for service state changes ───
  useEffect(() => {
    console.log('[CheckInScreen] Setting up BookingStore subscription, serviceInProgress =', serviceInProgress);
    const handleStoreChange = () => {
      const q = BookingStore.getQueue();
      console.log('[CheckInScreen] Store changed → serviceInProgress:', q.serviceInProgress, 'customerCalled:', q.customerCalled, 'current state:', serviceInProgress);

      // Detect CALLED status
      if (q.customerCalled && !customerCalled && !serviceInProgress) {
        console.log('[CheckInScreen] 📞 Customer has been CALLED');
        setCustomerCalled(true);
      }

      if (q.serviceInProgress && !serviceInProgress) {
        // Service just started
        console.log('[CheckInScreen] ✅ Transitioning to SERVICE IN PROGRESS');
        setServiceInProgress(true);
        setCustomerCalled(false);
        setIsCheckedIn(false); // Clear stale check-in overlay
        if (q.startedAt) {
          serviceStartedAt.current = new Date(q.startedAt);
        } else {
          serviceStartedAt.current = new Date();
        }
        if (q.estimatedDurationMinutes) {
          setEstimatedDuration(q.estimatedDurationMinutes);
        }
      } else if (!q.serviceInProgress && serviceInProgress) {
        // Service ended (should navigate to review)
        console.log('[CheckInScreen] Service completed, clearing state');
        setServiceInProgress(false);
      }
    };

    BookingStore.subscribe(handleStoreChange);
    return () => BookingStore.unsubscribe(handleStoreChange);
  }, [serviceInProgress, customerCalled]);

  // ─── Polling fallback: detect CALLED / IN_CHAIR if socket event was missed ───
  useEffect(() => {
    if (serviceInProgress) return; // already in service, no need to poll
    const poll = setInterval(async () => {
      try {
        const { data } = await apiClient.get(API_ROUTES.BOOKINGS);
        const bookings: any[] = Array.isArray(data) ? data : (data?.items ?? []);

        // Check for IN_CHAIR first (higher priority)
        const inChair = bookings.find(
          (b: any) => b.queueEntry && b.queueEntry.status === 'IN_CHAIR',
        );
        if (inChair) {
          const q = inChair.queueEntry;
          BookingStore.setServiceInProgress({
            queueEntryId: q.id,
            salonId: inChair.salon?.id ?? salonId,
            salonName: inChair.salon?.name ?? salonName,
            barberId: inChair.barber?.id ?? '',
            barberName: inChair.barber
              ? `${inChair.barber.firstName} ${inChair.barber.lastName}`.trim()
              : barber.name,
            barberAvatar: resolveImageUrl(inChair.barber?.avatarUrl) ?? barber.avatar,
            serviceName: inChair.service?.name ?? '',
            startedAt: q.startedAt ?? new Date().toISOString(),
            estimatedDurationMinutes: inChair.totalDuration
              ?? (inChair.bookingServices?.reduce((s: number, bs: any) => s + (bs.service?.durationMinutes ?? 0), 0)
              || inChair.service?.durationMinutes)
              ?? 30,
          });
          return;
        }

        // Check for CALLED status (barber called next but service not started yet)
        if (!customerCalled) {
          const called = bookings.find(
            (b: any) => b.queueEntry && b.queueEntry.status === 'CALLED',
          );
          if (called) {
            BookingStore.setCustomerCalled({
              queueEntryId: called.queueEntry.id,
              salonId: called.salon?.id ?? salonId,
              salonName: called.salon?.name ?? salonName,
              barberId: called.barber?.id ?? '',
              barberName: called.barber
                ? `${called.barber.firstName} ${called.barber.lastName}`.trim()
                : barber.name,
            });
          }
        }
      } catch { /* silent fallback */ }
    }, 5000);
    return () => clearInterval(poll);
  }, [serviceInProgress, customerCalled, salonId, salonName, barber]);

  // ─── Timer for elapsed time during service ─────────────────
  useEffect(() => {
    if (!serviceInProgress) return;

    // Calculate initial elapsed if resuming
    if (serviceStartedAt.current) {
      const now = Date.now();
      const elapsed = Math.floor((now - serviceStartedAt.current.getTime()) / 1000);
      setElapsedSeconds(Math.max(0, elapsed));
    }

    const timer = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [serviceInProgress]);

  // ─── Register callback for service completion → navigate to review ───
  useFocusEffect(
    useCallback(() => {
      setServiceCompletedCallback((payload: ServiceCompletedPayload) => {
        // Navigate to Rate & Review screen
        nav.navigate(Routes.CUSTOMER.RATE_REVIEW, {
          bookingId: payload.bookingId,
          barberId: payload.barberId,
          barberName: payload.barberName,
          barberAvatar: payload.barberAvatar,
          salonId: payload.salonId,
          salonName: payload.salonName,
          serviceName: payload.serviceName,
          serviceDate: 'Today',
        });
      });

      return () => {
        setServiceCompletedCallback(null);
      };
    }, [nav])
  );

  useEffect(() => {
    // Pulse for the "Your Turn" badge (always runs)
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  // Scanning line animation — restart each time QR tab becomes active
  useEffect(() => {
    if (activeTab !== 'qr') return;
    scanLine.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, {
          toValue: 1,
          duration: 2500,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(scanLine, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [activeTab]);

  const handleCheckIn = () => {
    setIsCheckedIn(true);
    Animated.spring(successScale, {
      toValue: 1,
      friction: 5,
      tension: 60,
      useNativeDriver: true,
    }).start();

    // NOTE: Do NOT call BookingStore.leaveQueue() here!
    // The queue/service state must stay alive so that when the barber
    // starts the service, the QUEUE_ENTRY_STARTED event can update
    // BookingStore and the timer view will appear.
    // We navigate back but the queue card on Home will show "In Progress".
    setTimeout(() => {
      nav.navigate(Routes.CUSTOMER.TABS as never);
    }, 2500);
  };

  const QR_SIZE = SW * 0.55;

  // Calculate progress percentage for timer
  const estimatedTotalSeconds = estimatedDuration * 60;
  const progressPercent = Math.min(100, (elapsedSeconds / estimatedTotalSeconds) * 100);
  const isOverTime = elapsedSeconds > estimatedTotalSeconds;

  // ─── Service In Progress entrance animations ──────────────────────────────────
  useEffect(() => {
    if (serviceInProgress) {
      sipFadeIn.setValue(0);
      sipSlideUp.setValue(40);
      sipCardScale.setValue(0.92);
      Animated.parallel([
        Animated.timing(sipFadeIn, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(sipSlideUp, { toValue: 0, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(sipCardScale, { toValue: 1, friction: 8, tension: 50, useNativeDriver: true }),
      ]).start();
      // Timer icon breathing rotation
      Animated.loop(
        Animated.sequence([
          Animated.timing(sipRotate, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(sipRotate, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      ).start();
    }
  }, [serviceInProgress]);

  // ─── Service In Progress View (checked FIRST — takes priority) ─────────────────
  if (serviceInProgress) {
    const queueData = BookingStore.getQueue();
    const displayBarberName = queueData.barber?.name || barber.name;
    const rawAvatar = queueData.barber?.avatar || barber.avatar;
    const displayBarberAvatar = resolveImageUrl(rawAvatar);
    const displaySalon = queueData.salon || salonName;
    const displayService = queueData.service || 'Haircut';
    const remainingSeconds = Math.max(0, estimatedTotalSeconds - elapsedSeconds);
    const remainingMins = Math.ceil(remainingSeconds / 60);

    const timerRotation = sipRotate.interpolate({
      inputRange: [0, 1],
      outputRange: ['-8deg', '8deg'],
    });

    return (
      <View style={[st.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
        <View style={st.bgGlow1} />
        <View style={[st.bgGlow2, { backgroundColor: 'rgba(19,200,236,0.08)' }]} />

        {/* Header */}
        <View style={st.header}>
          <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
            <CloseIcon size={24} />
          </Pressable>
          <Text style={st.headerTitle}>Service In Progress</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, alignItems: 'center' }}
          showsVerticalScrollIndicator={false}
        >
          {/* Timer Display */}
          <Animated.View style={[st.timerWrap, {
            opacity: sipFadeIn,
            transform: [{ translateY: sipSlideUp }, { scale: sipCardScale }],
          }]}>
            <Animated.View style={[st.timerGlow, {
              opacity: pulseAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.3, 0.7],
              }),
              transform: [{ scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.08] }) }],
            }]} />
            <View style={st.timerCard}>
              <Animated.View style={[st.timerIconWrap, { transform: [{ rotate: timerRotation }] }]}>
                <TimerIcon size={48} color={isOverTime ? C.red400 : C.primary} />
              </Animated.View>
              <Text style={[st.timerValue, isOverTime && { color: C.red400 }]}>
                {formatElapsed(elapsedSeconds)}
              </Text>
              <Text style={st.timerLabel}>Elapsed Time</Text>

              {/* Progress bar */}
              <View style={st.progressBarBg}>
                <Animated.View style={[
                  st.progressBarFill,
                  { width: `${Math.min(100, progressPercent)}%` },
                  isOverTime && { backgroundColor: C.red400 },
                ]} />
              </View>
              <Text style={st.progressText}>
                {isOverTime
                  ? 'Taking longer than expected'
                  : `~${remainingMins} min remaining`}
              </Text>
            </View>
          </Animated.View>

          {/* Service Info Card */}
          <Animated.View style={[st.infoCard, {
            opacity: sipFadeIn,
            transform: [{ translateY: Animated.multiply(sipSlideUp, 1.2) }],
          }]}>
            <View style={st.infoRow}>
              <View style={st.barberAvatarWrap}>
                {displayBarberAvatar ? (
                  <Image source={{ uri: displayBarberAvatar }} style={st.barberAvatar} />
                ) : (
                  <View style={st.barberAvatarPlaceholder}>
                    <ContentCutIcon size={20} color={C.primary} />
                  </View>
                )}
                <View style={st.barberOnline} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.infoName}>{displayBarberName}</Text>
                <View style={st.infoSubRow}>
                  <ContentCutIcon size={14} color={C.gray400} />
                  <Text style={st.infoSub}>{displaySalon}</Text>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Service badge */}
          <Animated.View style={[st.serviceBadge, {
            opacity: sipFadeIn,
            transform: [{ scale: sipCardScale }],
          }]}>
            <PlayIcon size={16} color={C.bg} />
            <Text style={st.serviceBadgeText}>{displayService}</Text>
          </Animated.View>

          {/* Status note */}
          <Animated.View style={[st.noteCard, {
            opacity: sipFadeIn,
            transform: [{ translateY: Animated.multiply(sipSlideUp, 1.5) }],
          }]}>
            <View style={st.noteIcon}>
              <ContentCutIcon size={18} color={C.primary} />
            </View>
            <Text style={st.noteText}>
              Your service is in progress. Sit back, relax, and enjoy your experience!
            </Text>
          </Animated.View>

          {/* Extra info cards */}
          <Animated.View style={[st.sipExtraRow, {
            opacity: sipFadeIn,
            transform: [{ translateY: Animated.multiply(sipSlideUp, 1.8) }],
          }]}>
            <View style={st.sipInfoMini}>
              <View style={[st.sipInfoMiniIcon, isOverTime && { backgroundColor: 'rgba(248,113,113,0.12)' }]}>
                <TimerIcon size={20} color={isOverTime ? C.red400 : C.primary} />
              </View>
              <Text style={st.sipInfoMiniLabel}>Est. Duration</Text>
              <Text style={st.sipInfoMiniValue}>{estimatedDuration} min</Text>
            </View>
            <View style={st.sipInfoMini}>
              <View style={st.sipInfoMiniIcon}>
                <ContentCutIcon size={20} color={C.primary} />
              </View>
              <Text style={st.sipInfoMiniLabel}>Service</Text>
              <Text style={st.sipInfoMiniValue} numberOfLines={1}>{displayService}</Text>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // ─── Success Overlay (after check-in, before service starts) ─────────────────
  if (isCheckedIn) {
    return (
      <View style={[st.container, { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
        <View style={st.bgGlow1} />
        <View style={st.bgGlow2} />

        <Animated.View style={[st.successWrap, { transform: [{ scale: successScale }] }]}>
          <View style={st.successCircle}>
            <CheckCircleIcon size={64} color={C.green500} />
          </View>
          <Text style={st.successTitle}>Checked In!</Text>
          <Text style={st.successSub}>
            You've been checked in successfully.{'\n'}Your barber has been notified.
          </Text>
          <Text style={st.successNote}>Redirecting to home...</Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* BG glows */}
      <View style={st.bgGlow1} />
      <View style={st.bgGlow2} />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <CloseIcon size={24} />
        </Pressable>
        <Text style={st.headerTitle}>{t('booking.checkIn')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Your Turn / Called Banner ─── */}
        <View style={[st.turnBanner, customerCalled && st.calledBanner]}>
          <Animated.View style={[st.turnGlow, customerCalled && { backgroundColor: 'rgba(34,197,94,0.15)' }, {
            opacity: pulseAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.3, 0.7],
            }),
          }]} />
          <View style={st.turnContent}>
            <View style={st.turnDotWrap}>
              <Animated.View style={[st.turnDotPing, customerCalled && { backgroundColor: C.green500 }, {
                opacity: pulseAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.6, 0],
                }),
                transform: [{ scale: pulseAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 2],
                })}],
              }]} />
              <View style={[st.turnDot, customerCalled && { backgroundColor: C.green500 }]} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.turnTitle}>
                {customerCalled ? "You've Been Called!" : t('booking.yourTurn')}
              </Text>
              <Text style={st.turnSub}>
                {customerCalled
                  ? 'The barber is ready for you — please head to the chair'
                  : 'Please check in to confirm your arrival'}
              </Text>
            </View>
          </View>
        </View>

        {/* ─── Customer + Barber Info Card ─── */}
        <View style={st.infoCard}>
          <View style={st.infoRow}>
            <View style={st.barberAvatarWrap}>
              {resolveImageUrl(barber.avatar) ? (
                <Image source={{ uri: resolveImageUrl(barber.avatar)! }} style={st.barberAvatar} />
              ) : (
                <View style={st.barberAvatarPlaceholder}>
                  <ContentCutIcon size={20} color={C.primary} />
                </View>
              )}
              <View style={st.barberOnline} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.infoName}>{barber.name}</Text>
              <View style={st.infoSubRow}>
                <ContentCutIcon size={14} color={C.gray400} />
                <Text style={st.infoSub}>{salonName}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ─── Verification Method Toggle ─── */}
        <View style={st.tabWrap}>
          <View style={[
            st.tabSlider,
            activeTab === 'otp' ? { left: '50%' } : { left: 4 },
          ]} />
          <Pressable style={st.tabBtn} onPress={() => setActiveTab('qr')}>
            <QrCodeIcon size={18} color={activeTab === 'qr' ? C.primary : C.gray500} />
            <Text style={[st.tabText, activeTab === 'qr' && st.tabTextActive]}>
              QR Code
            </Text>
          </Pressable>
          <Pressable style={st.tabBtn} onPress={() => setActiveTab('otp')}>
            <Text style={[st.tabIcon, activeTab === 'otp' && st.tabIconActive]}>#</Text>
            <Text style={[st.tabText, activeTab === 'otp' && st.tabTextActive]}>
              Enter OTP
            </Text>
          </Pressable>
        </View>

        {activeTab === 'qr' ? (
          /* ─── QR Code Display ─── */
          <View style={st.qrSection}>
            <View style={st.qrFrame}>
              {/* Corner accents */}
              <View style={[st.qrCorner, { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3 }]} />
              <View style={[st.qrCorner, { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3 }]} />
              <View style={[st.qrCorner, { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
              <View style={[st.qrCorner, { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3 }]} />

              {/* Animated scan line */}
              <Animated.View style={[st.scanLine, {
                transform: [{
                  translateY: scanLine.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, QR_SIZE - 8],
                  }),
                }],
              }]} />

              {/* Real QR Code */}
              <View style={[st.qrCodeArea, { width: QR_SIZE, height: QR_SIZE }]}>
                <QRCode
                  value={`quickcuts://checkin?otp=${otp}&barber=${encodeURIComponent(barber.name)}&salon=${encodeURIComponent(salonName)}`}
                  size={QR_SIZE - 40}
                  color={C.white}
                  backgroundColor="transparent"
                  ecl="M"
                />
              </View>
            </View>

            <Text style={st.qrInstruction}>
              Show this QR code to your barber to check in
            </Text>
          </View>
        ) : (
          /* ─── OTP Display ─── */
          <View style={st.otpSection}>
            <Text style={st.otpLabel}>Your Check-In Code</Text>
            <View style={st.otpRow}>
              {otp.split('').map((digit, i) => (
                <View key={i} style={st.otpDigit}>
                  <Text style={st.otpDigitText}>{digit}</Text>
                </View>
              ))}
            </View>
            <Text style={st.otpInstruction}>
              Share this code with your barber to verify your arrival
            </Text>
            <View style={st.otpTimer}>
              <Text style={st.otpTimerText}>Code expires in 5:00</Text>
            </View>
          </View>
        )}

        {/* ─── Info Note ─── */}
        <View style={st.noteCard}>
          <View style={st.noteIcon}>
            <Text style={{ fontSize: 16 }}>💡</Text>
          </View>
          <Text style={st.noteText}>
            Check in within <Text style={{ color: C.white, fontWeight: '700' }}>5 minutes</Text> to
            keep your spot. After that, you may be marked as a no-show.
          </Text>
        </View>
      </ScrollView>

      {/* Bottom spacer for safe area */}
      <View style={{ height: insets.bottom + 16 }} />
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  bgGlow1: {
    position: 'absolute',
    top: '-8%',
    right: '-15%',
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(19,200,236,0.08)',
  },
  bgGlow2: {
    position: 'absolute',
    bottom: '-10%',
    left: '-20%',
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: 'rgba(34,197,94,0.06)',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.white5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: C.white,
    letterSpacing: -0.3,
  },

  // Your Turn Banner
  turnBanner: {
    marginTop: 8,
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  calledBanner: {
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.3)',
  },
  turnGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(34,197,94,0.2)',
    borderRadius: 16,
  },
  turnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.25)',
  },
  turnDotWrap: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnDotPing: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#22c55e',
  },
  turnDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22c55e',
  },
  turnTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#22c55e',
  },
  turnSub: {
    fontSize: 13,
    color: '#D1D5DB',
    marginTop: 2,
  },

  // Info Card
  infoCard: {
    backgroundColor: C.white3,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.white8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  barberAvatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: C.white10,
    position: 'relative',
  },
  barberAvatar: {
    width: '100%',
    height: '100%',
  },
  barberAvatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(19,200,236,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barberOnline: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22c55e',
    borderWidth: 3,
    borderColor: C.bg,
  },
  infoName: {
    fontSize: 18,
    fontWeight: '700',
    color: C.white,
  },
  infoSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  infoSub: {
    fontSize: 13,
    color: C.gray400,
    fontWeight: '500',
  },

  // Tabs
  tabWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(26,44,50,1)',
    borderRadius: 9999,
    padding: 4,
    position: 'relative',
    marginBottom: 24,
  },
  tabSlider: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    width: '48%',
    backgroundColor: 'rgba(75,85,99,0.6)',
    borderRadius: 9999,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 9999,
    zIndex: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: C.gray500,
  },
  tabTextActive: {
    color: C.primary,
  },
  tabIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: C.gray500,
  },
  tabIconActive: {
    color: C.primary,
  },

  // QR Section
  qrSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  qrFrame: {
    padding: 16,
    borderRadius: 24,
    backgroundColor: C.white3,
    borderWidth: 1,
    borderColor: C.white8,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 16,
  },
  qrCorner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: C.primary,
    zIndex: 10,
  },
  scanLine: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 4,
    height: 2,
    backgroundColor: C.primary,
    borderRadius: 1,
    zIndex: 5,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 6,
  },
  qrCodeArea: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg,
    borderRadius: 12,
  },
  qrInstruction: {
    fontSize: 14,
    color: '#D1D5DB',
    textAlign: 'center',
    fontWeight: '500',
  },

  // OTP Section
  otpSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 32,
  },
  otpLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: C.gray400,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 20,
  },
  otpRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  otpDigit: {
    width: 60,
    height: 72,
    borderRadius: 16,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigitText: {
    fontSize: 32,
    fontWeight: '800',
    color: C.primary,
  },
  otpInstruction: {
    fontSize: 14,
    color: '#D1D5DB',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  otpTimer: {
    marginTop: 16,
    backgroundColor: 'rgba(19,200,236,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.2)',
  },
  otpTimerText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.primary,
  },

  // Note
  noteCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: C.white3,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.white8,
    marginBottom: 24,
  },
  noteIcon: {
    marginTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: '#D1D5DB',
    lineHeight: 20,
  },

  // Bottom CTA
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.white5,
    backgroundColor: C.bg,
  },
  ctaBtn: {
    borderRadius: 9999,
    overflow: 'hidden',
  },
  ctaGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 56,
    borderRadius: 9999,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: C.bg,
  },

  // Success
  successWrap: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  successCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(34,197,94,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#22c55e',
    marginBottom: 12,
  },
  successSub: {
    fontSize: 15,
    color: '#D1D5DB',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  successNote: {
    fontSize: 13,
    color: C.gray500,
    fontWeight: '500',
  },

  // Timer (Service In Progress)
  timerWrap: {
    marginTop: 20,
    marginBottom: 28,
    position: 'relative',
    alignItems: 'center',
    width: '100%',
  },
  timerGlow: {
    position: 'absolute',
    top: -20,
    left: -20,
    right: -20,
    bottom: -20,
    backgroundColor: 'rgba(19,200,236,0.15)',
    borderRadius: 120,
  },
  timerCard: {
    backgroundColor: C.white3,
    borderRadius: 24,
    padding: 32,
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.2)',
    alignItems: 'center',
    width: '100%',
  },
  timerIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(19,200,236,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  timerValue: {
    fontSize: 56,
    fontWeight: '800',
    color: C.primary,
    letterSpacing: -2,
    marginBottom: 4,
  },
  timerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D1D5DB',
    marginBottom: 24,
  },
  progressBarBg: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: C.primary,
  },
  progressText: {
    fontSize: 13,
    color: '#D1D5DB',
    fontWeight: '500',
  },
  serviceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9999,
    marginBottom: 20,
  },
  serviceBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.bg,
  },

  // SIP extra info row
  sipExtraRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 4,
  },
  sipInfoMini: {
    flex: 1,
    backgroundColor: C.white3,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.white8,
    alignItems: 'center',
    gap: 8,
  },
  sipInfoMiniIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(19,200,236,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sipInfoMiniLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: C.gray500,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sipInfoMiniValue: {
    fontSize: 15,
    fontWeight: '700',
    color: C.white,
  },
});
