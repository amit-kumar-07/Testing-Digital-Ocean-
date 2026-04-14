// ════════════════════════════════════════════════════════════
//  Next Customer Screen — Modern post-service queue flow
//  Completion celebration → next in queue → action buttons
//  Continuous loop: Complete → Next → Call → Verify → Timer
//  Handles: Appointments, Queue, Walk-ins
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  Animated,
  Easing,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Circle as SvgCircle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { QueueEntryStatus, QueueEntryType } from '@quick-cuts/shared';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { Routes } from '../../navigation/routes';
import { useQueueStore, QueueEntryLocal } from '../../stores/queue.store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Icons ────────────────────────────────────────────────

const CheckIcon = ({ size = 32, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill={color} />
  </Svg>
);

const PhoneCallIcon = ({ size = 22, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 00-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z" fill={color} />
  </Svg>
);

const SkipForwardIcon = ({ size = 22, color = '#F59E0B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" fill={color} />
  </Svg>
);

const BlockIcon = ({ size = 22, color = '#EF4444' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9A7.902 7.902 0 014 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1A7.902 7.902 0 0120 12c0 4.42-3.58 8-8 8z" fill={color} />
  </Svg>
);

const ScissorsIcon = ({ size = 14, color = 'rgba(148,163,184,0.6)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" fill={color} />
  </Svg>
);

const CalendarIcon = ({ size = 12, color = '#06d0f9' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z" fill={color} />
  </Svg>
);

const WalkInIcon = ({ size = 12, color = '#22c55e' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7z" fill={color} />
  </Svg>
);

const DashboardIcon = ({ size = 20, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" fill={color} />
  </Svg>
);

const ChevronRightIcon = ({ size = 16, color = 'rgba(0,0,0,0.4)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill={color} />
  </Svg>
);

const SparkleIcon = ({ size = 12, color = '#FFD700' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2l2.4 7.2H22l-6 4.8L18.4 22 12 17.2 5.6 22l2.4-7.8-6-4.8h7.6z" fill={color} />
  </Svg>
);

// ─── Types ────────────────────────────────────────────────

interface CompletedCustomer {
  id: string;
  customerName: string;
  service: string;
  duration: string;
  avatarUrl: string;
  type?: string;
}

// ─── Helpers ──────────────────────────────────────────────

const formatTime = (totalSeconds: number): string => {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const p = (n: number) => n.toString().padStart(2, '0');
  return hrs > 0 ? `${p(hrs)}:${p(mins)}:${p(secs)}` : `${p(mins)}:${p(secs)}`;
};

const getTypeConfig = (type?: string) => {
  switch (type) {
    case QueueEntryType.BOOKING:
      return { label: 'Appointment', icon: CalendarIcon, color: '#06d0f9', bg: 'rgba(6,208,249,0.1)', border: 'rgba(6,208,249,0.2)' };
    case QueueEntryType.WALK_IN:
      return { label: 'Walk-in', icon: WalkInIcon, color: '#22c55e', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' };
    default:
      return { label: 'Queue', icon: WalkInIcon, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' };
  }
};

// ─── Component ────────────────────────────────────────────

const NextCustomerScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{
    params: {
      completedCustomer?: CompletedCustomer;
      completedElapsed?: number;
    };
  }, 'params'>>();

  const completedCustomer = route.params?.completedCustomer;
  const completedElapsed = route.params?.completedElapsed ?? 0;

  const { getNextWaiting, updateEntryStatus, getActiveEntries } = useQueueStore();

  const [nextCustomer, setNextCustomer] = useState<QueueEntryLocal | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const z = useMemo(() => createStyles(colors), [colors]);

  // Animations
  const celebrateAnim = useRef(new Animated.Value(0)).current;
  const checkScaleAnim = useRef(new Animated.Value(0)).current;
  const nextCardAnim = useRef(new Animated.Value(0)).current;
  const confettiAnims = useRef(
    Array.from({ length: 12 }, () => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      opacity: new Animated.Value(1),
      scale: new Animated.Value(1),
    }))
  ).current;

  const loadNext = useCallback(() => {
    const next = getNextWaiting();
    setNextCustomer(next);
    setActionFeedback(null);
    nextCardAnim.setValue(0);
    Animated.spring(nextCardAnim, {
      toValue: 1, tension: 65, friction: 9, useNativeDriver: true,
    }).start();
  }, [getNextWaiting, nextCardAnim]);

  // ─── Celebration animation ────────────────────────────

  useEffect(() => {
    Animated.spring(checkScaleAnim, {
      toValue: 1, tension: 100, friction: 5, useNativeDriver: true,
    }).start();

    Animated.timing(celebrateAnim, {
      toValue: 1, duration: 500, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true,
    }).start();

    // Confetti burst
    const confettiColors = ['#06d0f9', '#22c55e', '#FFD700', '#FF6B6B', '#A78BFA', '#F59E0B'];
    confettiAnims.forEach((anim, i) => {
      const angle = (i / 12) * Math.PI * 2;
      const dist = 60 + Math.random() * 40;
      Animated.parallel([
        Animated.timing(anim.x, { toValue: Math.cos(angle) * dist, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(anim.y, { toValue: Math.sin(angle) * dist - 20, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(anim.opacity, { toValue: 0, duration: 700, delay: 400, useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(anim.scale, { toValue: 1.5, duration: 200, useNativeDriver: true }),
          Animated.timing(anim.scale, { toValue: 0, duration: 500, useNativeDriver: true }),
        ]),
      ]).start();
    });

    setTimeout(loadNext, 200);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Actions ──────────────────────────────────────────

  const handleCallNext = useCallback(() => {
    if (!nextCustomer) return;
    updateEntryStatus(nextCustomer.id, QueueEntryStatus.CALLED);
    const totalMin = nextCustomer.bookingServices && nextCustomer.bookingServices.length > 0
      ? nextCustomer.bookingServices.reduce((s: number, sv: any) => s + (sv.durationMinutes || 0), 0)
      : (nextCustomer.serviceDurationMinutes || 30);
    (navigation as any).replace(Routes.BARBER.CHECK_IN, {
      customer: {
        id: nextCustomer.id,
        customerName: nextCustomer.customerName,
        service: nextCustomer.bookingServices && nextCustomer.bookingServices.length > 0
          ? nextCustomer.bookingServices.map((s: any) => s.name).join(', ')
          : nextCustomer.serviceName,
        duration: `${totalMin} min`,
        avatarUrl: nextCustomer.customerAvatar,
        phoneLastDigits: nextCustomer.customerPhone?.slice(-2) || '',
        queueEntryId: nextCustomer.id,
        type: nextCustomer.type,
      },
    });
  }, [nextCustomer, updateEntryStatus, navigation]);

  const handleSkip = useCallback(() => {
    if (!nextCustomer) return;
    (navigation as any).replace(Routes.BARBER.SKIP_CUSTOMER, {
      customer: {
        id: nextCustomer.id,
        customerName: nextCustomer.customerName,
        serviceName: nextCustomer.serviceName,
        avatarUrl: nextCustomer.customerAvatar,
        type: nextCustomer.type,
        scheduledAt: nextCustomer.scheduledAt,
        estimatedWaitMinutes: nextCustomer.estimatedWaitMinutes,
      },
      source: 'next-customer',
    });
  }, [nextCustomer, navigation]);

  const handleNoShow = useCallback(() => {
    if (!nextCustomer) return;
    (navigation as any).replace(Routes.BARBER.NO_SHOW, {
      customer: {
        id: nextCustomer.id,
        customerName: nextCustomer.customerName,
        serviceName: nextCustomer.serviceName,
        avatarUrl: nextCustomer.customerAvatar,
        type: nextCustomer.type,
        scheduledAt: nextCustomer.scheduledAt,
        estimatedWaitMinutes: nextCustomer.estimatedWaitMinutes,
      },
      source: 'next-customer',
    });
  }, [nextCustomer, navigation]);

  const handleBackToDashboard = useCallback(() => {
    (navigation as any).popToTop();
  }, [navigation]);

  // ─── Derived ──────────────────────────────────────────

  const activeCount = getActiveEntries().filter(e => e.status === QueueEntryStatus.WAITING).length;
  const typeConfig = nextCustomer ? getTypeConfig(nextCustomer.type) : null;
  const TypeIcon = typeConfig?.icon;
  const confettiColors = ['#06d0f9', '#22c55e', '#FFD700', '#FF6B6B', '#A78BFA', '#F59E0B'];

  return (
    <View style={[z.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgPrimary} />

      {/* Background glow */}
      <View style={z.bgGlow} />

      <ScrollView style={z.scroll} contentContainerStyle={z.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ══════════ CELEBRATION ══════════ */}
        <Animated.View style={[z.celebArea, {
          opacity: celebrateAnim,
          transform: [{ translateY: celebrateAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
        }]}>
          {/* Confetti */}
          <View style={z.confettiWrap}>
            {confettiAnims.map((anim, i) => (
              <Animated.View key={i} style={[z.confettiDot, {
                backgroundColor: confettiColors[i % confettiColors.length],
                transform: [{ translateX: anim.x }, { translateY: anim.y }, { scale: anim.scale }],
                opacity: anim.opacity,
              }]} />
            ))}
          </View>

          {/* Check */}
          <Animated.View style={[z.checkCircle, { transform: [{ scale: checkScaleAnim }] }]}>
            <LinearGradient colors={['#22c55e', '#16a34a']} style={z.checkGrad}>
              <CheckIcon size={36} color="#fff" />
            </LinearGradient>
          </Animated.View>

          <Text style={z.celebTitle}>Service Complete</Text>

          {/* Completed customer */}
          {completedCustomer && (
            <View style={z.doneChip}>
              <Image
                source={{ uri: completedCustomer.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(completedCustomer.customerName || 'Customer')}&background=1a3a3f&color=3cbcb0&size=150` }}
                style={z.doneAvatar}
              />
              <View style={z.doneInfo}>
                <Text style={z.doneName}>{completedCustomer.customerName}</Text>
                <Text style={z.doneMeta}>{completedCustomer.service} • {formatTime(completedElapsed)}</Text>
              </View>
              <View style={z.doneBadge}>
                <SparkleIcon size={12} color="#FFD700" />
                <Text style={z.doneBadgeText}>Done</Text>
              </View>
            </View>
          )}
        </Animated.View>

        {/* ══════════ DIVIDER ══════════ */}
        <View style={z.divider}>
          <View style={z.divLine} />
          <View style={z.divDot} />
          <View style={z.divLine} />
        </View>

        {/* ══════════ FEEDBACK ══════════ */}
        {actionFeedback && (
          <View style={z.feedbackBar}>
            <Text style={z.feedbackText}>{actionFeedback}</Text>
          </View>
        )}

        {/* ══════════ NEXT CUSTOMER ══════════ */}
        {nextCustomer ? (
          <Animated.View style={{
            opacity: nextCardAnim,
            transform: [{ translateY: nextCardAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }],
          }}>
            <View style={z.nextHead}>
              <Text style={z.nextTitle}>{t('nextCustomer.title')}</Text>
              <View style={z.countChip}>
                <Text style={z.countText}>{activeCount} in queue</Text>
              </View>
            </View>

            {/* Card */}
            <View style={z.card}>
              <View style={z.cardGlow} />

              {/* Type pill */}
              {typeConfig && TypeIcon && (
                <View style={[z.typePill, { backgroundColor: typeConfig.bg, borderColor: typeConfig.border }]}>
                  <TypeIcon size={11} color={typeConfig.color} />
                  <Text style={[z.typePillText, { color: typeConfig.color }]}>{typeConfig.label}</Text>
                </View>
              )}

              {/* Customer */}
              <View style={z.custRow}>
                <View style={z.avatarWrap}>
                  <Image
                    source={{ uri: nextCustomer.customerAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(nextCustomer.customerName || 'Customer')}&background=1a3a3f&color=3cbcb0&size=150` }}
                    style={z.avatar}
                  />
                  <View style={z.posBadge}>
                    <Text style={z.posText}>#{nextCustomer.position}</Text>
                  </View>
                </View>
                <View style={z.custInfo}>
                  <Text style={z.custName} numberOfLines={1}>{nextCustomer.customerName}</Text>
                  <View style={z.metaRow}>
                    <ScissorsIcon size={13} />
                    <Text style={z.metaText}>{nextCustomer.serviceName}</Text>
                  </View>
                  <Text style={z.durText}>~{nextCustomer.bookingServices && nextCustomer.bookingServices.length > 0
                    ? nextCustomer.bookingServices.reduce((s: number, sv: any) => s + (sv.durationMinutes || 0), 0)
                    : (nextCustomer.serviceDurationMinutes || 30)} min service</Text>
                </View>
              </View>

              {/* Scheduled time */}
              {nextCustomer.type === QueueEntryType.BOOKING && nextCustomer.scheduledAt && (
                <View style={z.schedRow}>
                  <CalendarIcon size={14} color="#06d0f9" />
                  <Text style={z.schedText}>
                    Scheduled {new Date(String(nextCustomer.scheduledAt).replace('Z', '')).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              )}

              {/* Buttons */}
              <View style={z.btnArea}>
                <TouchableOpacity style={z.primaryBtn} activeOpacity={0.85} onPress={handleCallNext}>
                  <LinearGradient colors={['#06d0f9', '#04a0bf']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={z.primaryGrad}>
                    <PhoneCallIcon size={22} color="#000" />
                    <Text style={z.primaryText}>{t('nextCustomer.startService')}</Text>
                    <ChevronRightIcon size={18} color="rgba(0,0,0,0.35)" />
                  </LinearGradient>
                </TouchableOpacity>

                <View style={z.secRow}>
                  <TouchableOpacity style={z.skipBtn} activeOpacity={0.8} onPress={handleSkip}>
                    <SkipForwardIcon size={18} color="#F59E0B" />
                    <Text style={z.skipText}>{t('nextCustomer.skip')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={z.noShowBtn} activeOpacity={0.8} onPress={handleNoShow}>
                    <BlockIcon size={18} color="#EF4444" />
                    <Text style={z.noShowText}>{t('nextCustomer.noShow')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Animated.View>
        ) : (
          /* ══════════ EMPTY ══════════ */
          <View style={z.emptyArea}>
            <View style={z.emptyCircle}>
              <Svg width={64} height={64} viewBox="0 0 64 64">
                <Defs>
                  <RadialGradient id="eg" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="#06d0f9" stopOpacity="0.15" />
                    <Stop offset="100%" stopColor="#06d0f9" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <SvgCircle cx={32} cy={32} r={32} fill="url(#eg)" />
                <Path d="M32 18C25.38 18 20 23.38 20 30s5.38 12 12 12 12-5.38 12-12S38.62 18 32 18zm-2 18l-6-6 1.41-1.41L30 33.17l8.59-8.59L40 26l-10 10z" fill="#06d0f9" fillOpacity="0.4" />
              </Svg>
            </View>
            <Text style={z.emptyTitle}>Queue Clear!</Text>
            <Text style={z.emptySub}>All customers served. Great work today!</Text>

            <TouchableOpacity style={z.dashBtn} activeOpacity={0.85} onPress={handleBackToDashboard}>
              <LinearGradient colors={['#06d0f9', '#04a0bf']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={z.dashGrad}>
                <DashboardIcon size={20} color="#000" />
                <Text style={z.dashBtnText}>Back to Dashboard</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {nextCustomer && (
          <TouchableOpacity style={z.backLink} onPress={handleBackToDashboard} activeOpacity={0.7}>
            <Text style={z.backLinkText}>Back to Dashboard</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
};

export default NextCustomerScreen;

// ═══════════════════════════════════════════════════════════

const createStyles = (colors: any) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  bgGlow: {
    position: 'absolute', top: -100, left: SCREEN_WIDTH * 0.15,
    width: SCREEN_WIDTH * 0.7, height: SCREEN_WIDTH * 0.7,
    borderRadius: SCREEN_WIDTH * 0.35, backgroundColor: 'rgba(34,197,94,0.06)',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 60 },

  // ─── Celebration ─────
  celebArea: { alignItems: 'center', paddingTop: 24, paddingBottom: 8 },
  confettiWrap: { position: 'absolute', top: 48, left: '50%', width: 0, height: 0 },
  confettiDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  checkCircle: {
    width: 80, height: 80, borderRadius: 40, overflow: 'hidden', marginBottom: 16,
    shadowColor: '#22c55e', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 12,
  },
  checkGrad: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  celebTitle: { fontSize: 26, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.5, marginBottom: 16 },

  // ─── Done chip ───────
  doneChip: {
    flexDirection: 'row', alignItems: 'center', width: '100%',
    backgroundColor: colors.subtleBg, borderRadius: 16, padding: 12, paddingRight: 16,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  doneAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'rgba(34,197,94,0.3)' },
  doneInfo: { flex: 1, marginLeft: 12 },
  doneName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2 },
  doneMeta: { fontSize: 13, color: colors.textMuted, fontWeight: '500', marginTop: 2 },
  doneBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(34,197,94,0.1)', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8, borderWidth: 1, borderColor: 'rgba(34,197,94,0.2)',
  },
  doneBadgeText: { fontSize: 11, fontWeight: '700', color: '#22c55e' },

  // ─── Divider ─────────
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20, gap: 8 },
  divLine: { flex: 1, height: 1, backgroundColor: colors.subtleBg },
  divDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(6,208,249,0.3)' },

  // ─── Feedback ────────
  feedbackBar: {
    alignSelf: 'center', backgroundColor: 'rgba(6,208,249,0.08)',
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(6,208,249,0.15)',
  },
  feedbackText: { fontSize: 13, fontWeight: '600', color: '#06d0f9' },

  // ─── Next header ─────
  nextHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  nextTitle: { fontSize: 20, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.3 },
  countChip: {
    backgroundColor: 'rgba(6,208,249,0.08)', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 8, borderWidth: 1, borderColor: 'rgba(6,208,249,0.15)',
  },
  countText: { fontSize: 12, fontWeight: '700', color: '#06d0f9' },

  // ─── Card ────────────
  card: {
    borderRadius: 24, backgroundColor: colors.subtleBg,
    borderWidth: 1, borderColor: colors.subtleBg, padding: 20, overflow: 'hidden',
  },
  cardGlow: {
    position: 'absolute', top: 0, right: 0, width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(6,208,249,0.03)', transform: [{ translateX: 60 }, { translateY: -60 }],
  },
  typePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, marginBottom: 16,
  },
  typePillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
  custRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, borderColor: 'rgba(6,208,249,0.2)' },
  posBadge: {
    position: 'absolute', bottom: -2, right: -2, backgroundColor: '#06d0f9',
    width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: colors.bgPrimary,
  },
  posText: { fontSize: 10, fontWeight: '900', color: '#000' },
  custInfo: { flex: 1 },
  custName: { fontSize: 22, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  metaText: { fontSize: 14, color: colors.textMuted, fontWeight: '500' },
  durText: { fontSize: 13, color: colors.textMuted, fontWeight: '500', marginTop: 2 },
  schedRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(6,208,249,0.06)', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 10, marginBottom: 18, borderWidth: 1, borderColor: 'rgba(6,208,249,0.1)',
  },
  schedText: { fontSize: 13, fontWeight: '600', color: '#06d0f9' },

  // ─── Buttons ─────────
  btnArea: { gap: 10, marginTop: 4 },
  primaryBtn: {
    height: 56, borderRadius: 16, overflow: 'hidden',
    shadowColor: '#06d0f9', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
  },
  primaryGrad: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24 },
  primaryText: { fontSize: 17, fontWeight: '800', color: '#000', flex: 1, textAlign: 'center' },
  secRow: { flexDirection: 'row', gap: 10 },
  skipBtn: {
    flex: 1, height: 50, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: 'rgba(245,158,11,0.06)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)',
  },
  skipText: { fontSize: 15, fontWeight: '700', color: '#F59E0B' },
  noShowBtn: {
    flex: 1, height: 50, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: 'rgba(239,68,68,0.06)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
  },
  noShowText: { fontSize: 15, fontWeight: '700', color: '#EF4444' },

  // ─── Empty ───────────
  emptyArea: { alignItems: 'center', paddingVertical: 32 },
  emptyCircle: { marginBottom: 20 },
  emptyTitle: { fontSize: 26, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.5 },
  emptySub: {
    fontSize: 15, color: colors.textMuted, textAlign: 'center',
    marginTop: 8, lineHeight: 22, marginBottom: 32, maxWidth: 260,
  },
  dashBtn: {
    width: '100%', height: 56, borderRadius: 16, overflow: 'hidden',
    shadowColor: '#06d0f9', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
  },
  dashGrad: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  dashBtnText: { fontSize: 17, fontWeight: '800', color: '#000' },

  // ─── Back link ───────
  backLink: { alignSelf: 'center', marginTop: 28, paddingVertical: 8, paddingHorizontal: 16 },
  backLinkText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
});
