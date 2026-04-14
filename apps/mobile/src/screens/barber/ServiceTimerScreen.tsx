// ════════════════════════════════════════════════════════════
//  Service Timer Screen
//  Reads from global useServiceTimerStore — timer survives nav
//  Complete → NextCustomerScreen (queue flow loop)
// ════════════════════════════════════════════════════════════

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Circle as SvgCircle } from 'react-native-svg';
import { useTheme } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
import { useTranslation } from '../../i18n';
import { Routes } from '../../navigation/routes';
import { useServiceTimerStore } from '../../stores/service-timer.store';
import { useQueueStore } from '../../stores/queue.store';
import { useSalonStore } from '../../stores/salon.store';
import { QueueEntryStatus } from '@quick-cuts/shared';
import type { TimerCustomer } from '../../stores/service-timer.store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Icons ────────────────────────────────────────────────

const BackIcon = ({ size = 24, color = 'rgba(255,255,255,0.8)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill={color} />
  </Svg>
);

const ScissorsIcon = ({ size = 16, color = 'rgba(148,163,184,1)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" fill={color} />
  </Svg>
);

const PlayIcon = ({ size = 20, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M8 5v14l11-7z" fill={color} />
  </Svg>
);

const PauseIcon = ({ size = 20, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" fill={color} />
  </Svg>
);

const CheckIcon = ({ size = 24, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill={color} />
  </Svg>
);

const TimerIcon = ({ size = 22, color = '#06d0f9' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0012 4c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" fill={color} />
  </Svg>
);

// ─── Helper ───────────────────────────────────────────────

const formatTime = (totalSeconds: number): string => {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const p = (n: number) => n.toString().padStart(2, '0');
  return hrs > 0 ? `${p(hrs)}:${p(mins)}:${p(secs)}` : `${p(mins)}:${p(secs)}`;
};

const parseDurationMinutes = (d: string): number => {
  const match = d.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 30;
};

// ─── Component ────────────────────────────────────────────

const ServiceTimerScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: { entryId?: string; customer?: TimerCustomer } }, 'params'>>();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Per-entry timer store
  const {
    timers, pauseTimer, resumeTimer, completeTimer,
    getElapsedSeconds, getDurationSeconds,
  } = useServiceTimerStore();

  // Determine which entry we're timing
  const routeEntryId = route.params?.entryId;
  const routeCustomer = route.params?.customer;

  // Find entryId: from route params, or fallback to first active timer
  const entryId = routeEntryId || Object.keys(timers)[0] || '';
  const timerEntry = timers[entryId];
  const isActive = !!timerEntry;
  const isPaused = timerEntry?.isPaused ?? false;

  const customer = timerEntry?.customer || routeCustomer || {
    id: '1', customerName: 'Customer', service: 'Haircut',
    duration: '30 min', avatarUrl: 'https://ui-avatars.com/api/?name=Customer&background=1a3a3f&color=3cbcb0&size=150',
  };

  const totalDurationSec = getDurationSeconds(entryId);

  // UI refresh tick (1 sec) — just drives re-render, actual time from store
  const [elapsed, setElapsed] = useState(getElapsedSeconds(entryId));

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(getElapsedSeconds(entryId));
    }, 1000);
    return () => clearInterval(id);
  }, [getElapsedSeconds, entryId]);

  // Progress animation
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ─── Progress Animation ───────────────────────────────

  useEffect(() => {
    const progress = Math.min(elapsed / totalDurationSec, 1);
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      easing: Easing.ease,
      useNativeDriver: false,
    }).start();
  }, [elapsed, totalDurationSec, progressAnim]);

  // ─── Pulse Glow ───────────────────────────────────────

  useEffect(() => {
    if (!isPaused) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
  }, [isPaused, pulseAnim]);

  // ─── Actions ──────────────────────────────────────────

  const togglePause = useCallback(() => {
    if (isPaused) resumeTimer(entryId);
    else pauseTimer(entryId);
  }, [isPaused, pauseTimer, resumeTimer, entryId]);

  const handleComplete = useCallback(async () => {
    const confirmed = await dialog.confirm({
      title: t('timer.complete'),
      message: `Mark ${customer.customerName}'s ${customer.service} as completed?`,
      confirmText: t('timer.complete'),
    });
    if (confirmed) {
      const { elapsed: finalElapsed, customer: completedCustomer } = completeTimer(entryId);
      // Mark the queue entry as COMPLETED via API (or local fallback)
      const queueEntryId = (completedCustomer || customer).queueEntryId || (completedCustomer || customer).id;
      const salonId = useSalonStore.getState().salon?.id;
      if (salonId) {
        useQueueStore.getState().apiCompleteService(salonId, queueEntryId);
      } else {
        useQueueStore.getState().updateEntryStatus(queueEntryId, QueueEntryStatus.COMPLETED);
      }
      // Navigate to NextCustomerScreen with completion data
      (navigation as any).replace(Routes.BARBER.NEXT_CUSTOMER, {
        completedCustomer: completedCustomer || customer,
        completedElapsed: finalElapsed,
      });
    }
  }, [customer, completeTimer, navigation, entryId, dialog]);

  const handleGoBack = useCallback(() => {
    // Don't stop timer — just navigate away, banner will show
    navigation.goBack();
  }, [navigation]);

  // ─── Derived ──────────────────────────────────────────

  const progress = Math.min(elapsed / totalDurationSec, 1);
  const isOvertime = elapsed > totalDurationSec;
  const remainingSec = Math.max(totalDurationSec - elapsed, 0);

  // Circle SVG dimensions
  const circleSize = SCREEN_WIDTH * 0.7;
  const strokeWidth = 10;
  const radius = (circleSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // ─── Render ───────────────────────────────────────────

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={handleGoBack} activeOpacity={0.7}>
          <BackIcon />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <TimerIcon size={20} />
          <Text style={styles.headerTitle}>{t('timer.title')}</Text>
        </View>
        <View style={styles.headerBtn} />
      </View>

      {/* Customer Info Card */}
      <View style={styles.customerCard}>
        <View style={styles.avatarWrap}>
          <Image source={{ uri: customer.avatarUrl || undefined }} style={styles.avatar} />
          <View style={[styles.statusDot, { backgroundColor: isPaused ? '#f59e0b' : '#22c55e' }]} />
        </View>
        <View style={styles.customerInfo}>
          <Text style={styles.customerName}>{customer.customerName}</Text>
          <View style={styles.serviceRow}>
            <ScissorsIcon size={14} />
            <Text style={styles.serviceText}>{customer.service} • {customer.duration}</Text>
          </View>
        </View>
        {isPaused && (
          <View style={styles.pausedBadge}>
            <Text style={styles.pausedBadgeText}>PAUSED</Text>
          </View>
        )}
      </View>

      {/* Timer Ring */}
      <View style={styles.timerSection}>
        <Animated.View style={[styles.timerRingWrap, { transform: [{ scale: pulseAnim }] }]}>
          {/* Glow effect */}
          <View style={[styles.timerGlow, isOvertime && styles.timerGlowOvertime]} />

          <Svg width={circleSize} height={circleSize} style={styles.timerSvg}>
            {/* Track circle */}
            <SvgCircle
              cx={circleSize / 2}
              cy={circleSize / 2}
              r={radius}
              stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Progress circle */}
            <SvgCircle
              cx={circleSize / 2}
              cy={circleSize / 2}
              r={radius}
              stroke={isOvertime ? '#ef4444' : colors.primary}
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeLinecap="round"
              strokeDasharray={`${circumference}`}
              strokeDashoffset={circumference * (1 - Math.min(progress, 1))}
              transform={`rotate(-90 ${circleSize / 2} ${circleSize / 2})`}
            />
          </Svg>

          {/* Timer display inside ring */}
          <View style={styles.timerCenter}>
            <Text style={[styles.timerText, isOvertime && styles.timerTextOvertime]}>
              {formatTime(elapsed)}
            </Text>
            <Text style={styles.timerLabel}>
              {isOvertime ? 'OVERTIME' : isPaused ? t('timer.pause') : t('timer.elapsed')}
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatTime(elapsed)}</Text>
          <Text style={styles.statLabel}>{t('timer.elapsed')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, isOvertime && { color: '#ef4444' }]}>
            {isOvertime ? `+${formatTime(elapsed - totalDurationSec)}` : formatTime(remainingSec)}
          </Text>
          <Text style={styles.statLabel}>{isOvertime ? 'Over' : t('timer.remaining')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{Math.round(progress * 100)}%</Text>
          <Text style={styles.statLabel}>Progress</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsSection}>
        {/* Pause / Resume */}
        <TouchableOpacity
          style={styles.pauseButton}
          activeOpacity={0.8}
          onPress={togglePause}
        >
          <View style={[styles.pauseButtonInner, isPaused && styles.pauseButtonResume]}>
            {isPaused ? <PlayIcon size={22} color={colors.primary} /> : <PauseIcon size={22} color={colors.textPrimary} />}
            <Text style={[styles.pauseText, isPaused && styles.pauseTextResume]}>
              {isPaused ? t('timer.resume') : t('timer.pause')}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Complete Service */}
        <TouchableOpacity
          style={styles.completeButton}
          activeOpacity={0.85}
          onPress={handleComplete}
        >
          <LinearGradient
            colors={['#06d0f9', '#04a0bf']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.completeGradient}
          >
            <CheckIcon size={22} color="#000" />
            <Text style={styles.completeText}>{t('timer.complete')}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ServiceTimerScreen;

// ═══════════════════════════════════════════════════════════
//  Styles
// ═══════════════════════════════════════════════════════════

const createStyles = (colors: any) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  // ─── Header ──────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: 0.3,
  },
  // ─── Customer Card ───────
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginBottom: 24,
    padding: 16,
    backgroundColor: colors.subtleBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
    gap: 16,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: colors.subtleFill,
  },
  statusDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
    borderColor: colors.subtleBorder,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  serviceText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  pausedBadge: {
    backgroundColor: 'rgba(245,158,11,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
  },
  pausedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f59e0b',
    letterSpacing: 0.5,
  },
  // ─── Timer Section ───────
  timerSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginBottom: 8,
  },
  timerRingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  timerGlow: {
    position: 'absolute',
    width: SCREEN_WIDTH * 0.5,
    height: SCREEN_WIDTH * 0.5,
    borderRadius: SCREEN_WIDTH * 0.25,
    backgroundColor: 'rgba(6,208,249,0.06)',
  },
  timerGlowOvertime: {
    backgroundColor: 'rgba(239,68,68,0.06)',
  },
  timerSvg: {
    // svg positions itself
  },
  timerCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontSize: 48,
    fontWeight: '200',
    color: colors.textPrimary,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  timerTextOvertime: {
    color: '#ef4444',
  },
  timerLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 2,
    marginTop: 4,
  },
  // ─── Stats Row ───────────
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 24,
    padding: 16,
    backgroundColor: colors.subtleBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
    marginTop: 4,
    letterSpacing: 0.3,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.subtleBorder,
  },
  // ─── Actions ─────────────
  actionsSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 12,
  },
  pauseButton: {
    height: 52,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  pauseButtonInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.subtleBg,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  pauseButtonResume: {
    backgroundColor: 'rgba(6,208,249,0.1)',
    borderColor: 'rgba(6,208,249,0.3)',
  },
  pauseText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pauseTextResume: {
    color: colors.primary,
  },
  completeButton: {
    height: 56,
    borderRadius: 9999,
    overflow: 'hidden',
    shadowColor: 'rgba(6,208,249,0.25)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 8,
  },
  completeGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  completeText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
});
