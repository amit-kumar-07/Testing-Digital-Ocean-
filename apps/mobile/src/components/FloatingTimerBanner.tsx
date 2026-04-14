// ════════════════════════════════════════════════════════════
//  Floating Timer Banner — Blinkit-style persistent top bar
//  Shows when a service timer is active, tappable to return
//  to ServiceTimerScreen. Visible across all barber screens.
// ════════════════════════════════════════════════════════════

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { useServiceTimerStore } from '../stores/service-timer.store';
import { Routes } from '../navigation/routes';

// ─── Icons ────────────────────────────────────────────────

const ScissorsIcon = ({ size = 14, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" fill={color} />
  </Svg>
);

const TimerIcon = ({ size = 14, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0012 4c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" fill={color} />
  </Svg>
);

const ChevronRightIcon = ({ size = 16, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill={color} />
  </Svg>
);

// ─── Helpers ──────────────────────────────────────────────

const formatCountdown = (totalSec: number): string => {
  const abs = Math.abs(totalSec);
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  const sign = totalSec < 0 ? '+' : '';
  return `${sign}${m}:${s.toString().padStart(2, '0')}`;
};

// ─── Component ────────────────────────────────────────────

const TimerRow = ({
  entryId,
  customer,
  isPaused,
  getElapsedSeconds,
  getDurationSeconds,
}: {
  entryId: string;
  customer: any;
  isPaused: boolean;
  getElapsedSeconds: (id: string) => number;
  getDurationSeconds: (id: string) => number;
}) => {
  const navigation = useNavigation();
  const [displayTime, setDisplayTime] = useState('');
  const [isOvertime, setIsOvertime] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const tick = () => {
      const elapsed = getElapsedSeconds(entryId);
      const total = getDurationSeconds(entryId);
      const remaining = total - elapsed;
      setIsOvertime(remaining < 0);
      setDisplayTime(formatCountdown(remaining));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [entryId, getElapsedSeconds, getDurationSeconds]);

  useEffect(() => {
    if (isOvertime) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.85, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isOvertime, pulseAnim]);

  const bgColor = isPaused ? '#F59E0B' : isOvertime ? '#EF4444' : '#06d0f9';
  const textColor = '#000';

  return (
    <TouchableOpacity
      style={[styles.banner, { backgroundColor: bgColor }]}
      activeOpacity={0.9}
      onPress={() => {
        (navigation as any).navigate(Routes.BARBER.SERVICE_TIMER, {
          entryId,
          customer,
        });
      }}
    >
      <Animated.View style={[styles.inner, { opacity: pulseAnim }]}>
        <View style={styles.leftSection}>
          <ScissorsIcon size={14} color={textColor} />
          <Text style={[styles.customerText, { color: textColor }]} numberOfLines={1}>
            {customer?.customerName ?? 'Customer'}
          </Text>
        </View>
        <Text style={[styles.serviceText, { color: textColor }]} numberOfLines={1}>
          {customer?.service ?? 'Service'}
        </Text>
        <View style={styles.rightSection}>
          <TimerIcon size={14} color={textColor} />
          <Text style={[styles.timeText, { color: textColor }]}>
            {isPaused ? 'PAUSED' : isOvertime ? `${displayTime} over` : `${displayTime} left`}
          </Text>
          <ChevronRightIcon size={16} color={textColor} />
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const FloatingTimerBanner = () => {
  const insets = useSafeAreaInsets();

  const timers = useServiceTimerStore(s => s.timers);
  const getElapsedSeconds = useServiceTimerStore(s => s.getElapsedSeconds);
  const getDurationSeconds = useServiceTimerStore(s => s.getDurationSeconds);
  const getAllActiveTimers = useServiceTimerStore(s => s.getAllActiveTimers);

  const activeTimers = getAllActiveTimers();
  const isActive = activeTimers.length > 0;

  const slideAnim = useRef(new Animated.Value(-60)).current;

  // ─── Slide in/out ─────────────────────────────────────

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isActive ? 0 : -60,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isActive, slideAnim]);

  if (!isActive) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        { top: insets.top, transform: [{ translateY: slideAnim }] },
      ]}
      pointerEvents="box-none"
    >
      {activeTimers.map(t => (
        <TimerRow
          key={t.entryId}
          entryId={t.entryId}
          customer={t.timer.customer}
          isPaused={t.timer.isPaused}
          getElapsedSeconds={getElapsedSeconds}
          getDurationSeconds={getDurationSeconds}
        />
      ))}
    </Animated.View>
  );
};

export default FloatingTimerBanner;

// ─── Styles ───────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 9999,
    paddingHorizontal: 12,
    paddingTop: 4,
    gap: 4,
  },
  banner: {
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  inner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 6,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  customerText: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  serviceText: {
    fontSize: 12,
    fontWeight: '500',
    opacity: 0.7,
    flexShrink: 1,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  timeText: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
