// ════════════════════════════════════════════════════════════
//  Confirm Skip Screen — Success animation after skipping
//  Shows who was skipped, reason, then loads next in queue
// ════════════════════════════════════════════════════════════

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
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
import Svg, { Path, Circle as SvgCircle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { QueueEntryType, QueueEntryStatus } from '@quick-cuts/shared';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { Routes } from '../../navigation/routes';
import { useQueueStore } from '../../stores/queue.store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Icons ────────────────────────────────────────────────

const SkipIcon = ({ size = 36, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" fill={color} />
  </Svg>
);

const PhoneCallIcon = ({ size = 22, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 00-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z" fill={color} />
  </Svg>
);

const DashboardIcon = ({ size = 20, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" fill={color} />
  </Svg>
);

const ChevronRight = ({ size = 16, color = 'rgba(0,0,0,0.4)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill={color} />
  </Svg>
);

// ─── Types ────────────────────────────────────────────────

interface ConfirmSkipParams {
  customer: {
    id: string;
    customerName: string;
    serviceName: string;
    avatarUrl: string;
    type?: string;
  };
  reason: string;
  source: 'queue' | 'next-customer';
}

// ─── Component ────────────────────────────────────────────

const ConfirmSkipScreen = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: ConfirmSkipParams }, 'params'>>();

  const { customer, reason, source } = route.params ?? {};
  const cust = customer ?? { id: '0', customerName: 'Customer', serviceName: 'Service', avatarUrl: '' };

  const { getNextWaiting, updateEntryStatus, getActiveEntries } = useQueueStore();
  const nextWaiting = getNextWaiting();
  const activeCount = getActiveEntries().filter(e => e.status === QueueEntryStatus.WAITING).length;

  // Animations
  const iconScale = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const btnSlide = useRef(new Animated.Value(50)).current;

  const s = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    Animated.sequence([
      Animated.spring(iconScale, { toValue: 1, tension: 120, friction: 6, useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(contentOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(btnSlide, { toValue: 0, duration: 400, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const handleCallNext = useCallback(() => {
    if (!nextWaiting) return;
    updateEntryStatus(nextWaiting.id, QueueEntryStatus.CALLED);
    (navigation as any).replace(Routes.BARBER.CHECK_IN, {
      customer: {
        id: nextWaiting.id,
        customerName: nextWaiting.customerName,
        service: nextWaiting.serviceName,
        duration: `${nextWaiting.serviceDurationMinutes || 30} min`,
        avatarUrl: nextWaiting.customerAvatar,
        phoneLastDigits: (nextWaiting as any).customerPhone?.slice(-2) || '',
        queueEntryId: nextWaiting.id,
        type: nextWaiting.type,
      },
    });
  }, [nextWaiting, updateEntryStatus, navigation]);

  const handleBackToDashboard = useCallback(() => {
    (navigation as any).popToTop();
  }, [navigation]);

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgPrimary} />
      <View style={s.ambientGlow} />

      <View style={s.content}>
        {/* Animated Icon */}
        <Animated.View style={[s.iconArea, { transform: [{ scale: iconScale }] }]}>
          <LinearGradient colors={['#F59E0B', '#D97706']} style={s.iconGrad}>
            <SkipIcon size={36} color="#000" />
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[s.textArea, { opacity: contentOpacity }]}>
          <Text style={s.title}>{t('confirmSkip.title')}</Text>

          {/* Skipped customer info */}
          <View style={s.customerChip}>
            <Image source={{ uri: cust.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(cust.customerName || 'Customer')}&background=1a3a3f&color=3cbcb0&size=150` }} style={s.chipAvatar} />
            <View style={s.chipInfo}>
              <Text style={s.chipName}>{cust.customerName}</Text>
              <Text style={s.chipMeta}>{cust.serviceName}</Text>
            </View>
            <View style={s.chipBadge}>
              <Text style={s.chipBadgeText}>Skipped</Text>
            </View>
          </View>

          {/* Reason */}
          {reason && (
            <View style={s.reasonChip}>
              <Text style={s.reasonLabel}>Reason:</Text>
              <Text style={s.reasonValue}>{reason}</Text>
            </View>
          )}

          <Text style={s.subtitle}>
            {cust.customerName} has been moved to the end of the queue.
          </Text>
        </Animated.View>

        {/* Next customer or empty */}
        <Animated.View style={[s.actionArea, { opacity: contentOpacity, transform: [{ translateY: btnSlide }] }]}>
          {nextWaiting ? (
            <>
              <View style={s.nextInfo}>
                <Text style={s.nextLabel}>Next in Queue</Text>
                <Text style={s.nextCount}>{activeCount} waiting</Text>
              </View>

              <View style={s.nextPreview}>
                <Image source={{ uri: nextWaiting.customerAvatar || undefined }} style={s.nextAvatar} />
                <View style={s.nextDetails}>
                  <Text style={s.nextName}>{nextWaiting.customerName}</Text>
                  <Text style={s.nextService}>{nextWaiting.serviceName}</Text>
                </View>
              </View>

              <TouchableOpacity style={s.primaryBtn} onPress={handleCallNext} activeOpacity={0.85}>
                <LinearGradient colors={['#06d0f9', '#04a0bf']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.primaryGrad}>
                  <PhoneCallIcon size={22} color="#000" />
                  <Text style={s.primaryText}>{t('nextCustomer.startService')}</Text>
                  <ChevronRight size={18} color="rgba(0,0,0,0.35)" />
                </LinearGradient>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={s.emptyCircle}>
                <Svg width={60} height={60} viewBox="0 0 64 64">
                  <Defs>
                    <RadialGradient id="eg2" cx="50%" cy="50%" r="50%">
                      <Stop offset="0%" stopColor="#06d0f9" stopOpacity="0.15" />
                      <Stop offset="100%" stopColor="#06d0f9" stopOpacity="0" />
                    </RadialGradient>
                  </Defs>
                  <SvgCircle cx={32} cy={32} r={32} fill="url(#eg2)" />
                  <Path d="M32 18C25.38 18 20 23.38 20 30s5.38 12 12 12 12-5.38 12-12S38.62 18 32 18zm-2 18l-6-6 1.41-1.41L30 33.17l8.59-8.59L40 26l-10 10z" fill="#06d0f9" fillOpacity="0.4" />
                </Svg>
              </View>
              <Text style={s.emptyTitle}>Queue Clear!</Text>
              <Text style={s.emptySub}>No more customers waiting.</Text>
            </>
          )}

          <TouchableOpacity style={s.dashBtn} onPress={handleBackToDashboard} activeOpacity={0.85}>
            <LinearGradient
              colors={nextWaiting ? ['transparent', 'transparent'] : ['#06d0f9', '#04a0bf']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={[s.dashGrad, nextWaiting && s.dashGradOutline]}
            >
              <DashboardIcon size={18} color={nextWaiting ? colors.textMuted : '#000'} />
              <Text style={[s.dashText, nextWaiting && { color: colors.textMuted }]}>Back to Dashboard</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
};

export default ConfirmSkipScreen;

// ═══════════════════════════════════════════════════════════

const createStyles = (colors: ReturnType<typeof import('../../hooks/useTheme').useTheme>['colors']) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  ambientGlow: {
    position: 'absolute', top: -80, left: '50%', marginLeft: -160,
    width: 320, height: 320, borderRadius: 160,
    backgroundColor: 'rgba(245,158,11,0.05)',
  },
  content: { flex: 1, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },

  // Icon
  iconArea: { marginBottom: 24 },
  iconGrad: {
    width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#F59E0B', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 12,
  },

  // Text
  textArea: { alignItems: 'center', width: '100%', marginBottom: 32 },
  title: { fontSize: 28, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.5, marginBottom: 20 },
  subtitle: {
    fontSize: 14, fontWeight: '500', color: colors.textMuted,
    textAlign: 'center', lineHeight: 22, maxWidth: 280,
  },

  // Customer chip
  customerChip: {
    flexDirection: 'row', alignItems: 'center', width: '100%',
    backgroundColor: colors.subtleBg, borderRadius: 16, padding: 12, paddingRight: 16,
    borderWidth: 1, borderColor: colors.subtleBg, marginBottom: 12,
  },
  chipAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'rgba(245,158,11,0.3)' },
  chipInfo: { flex: 1, marginLeft: 12 },
  chipName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  chipMeta: { fontSize: 13, color: colors.textMuted, fontWeight: '500', marginTop: 2 },
  chipBadge: {
    backgroundColor: 'rgba(245,158,11,0.1)', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8, borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)',
  },
  chipBadgeText: { fontSize: 11, fontWeight: '700', color: '#F59E0B' },

  // Reason
  reasonChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(245,158,11,0.06)', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(245,158,11,0.1)',
  },
  reasonLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  reasonValue: { fontSize: 13, fontWeight: '700', color: '#F59E0B' },

  // Action area
  actionArea: { width: '100%', alignItems: 'center' },
  nextInfo: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    width: '100%', marginBottom: 12,
  },
  nextLabel: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  nextCount: { fontSize: 13, fontWeight: '600', color: '#06d0f9' },

  nextPreview: {
    flexDirection: 'row', alignItems: 'center', width: '100%',
    backgroundColor: colors.subtleBg, borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: colors.subtleBg, marginBottom: 16,
  },
  nextAvatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(6,208,249,0.2)' },
  nextDetails: { flex: 1, marginLeft: 12 },
  nextName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  nextService: { fontSize: 13, color: colors.textMuted, fontWeight: '500', marginTop: 2 },

  // Buttons
  primaryBtn: {
    width: '100%', height: 56, borderRadius: 16, overflow: 'hidden', marginBottom: 12,
    shadowColor: '#06d0f9', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
  },
  primaryGrad: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24 },
  primaryText: { fontSize: 17, fontWeight: '800', color: '#000', flex: 1, textAlign: 'center' },

  dashBtn: { width: '100%', height: 50, borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  dashGrad: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  dashGradOutline: {
    borderWidth: 1, borderColor: colors.subtleBorder, borderRadius: 14,
    backgroundColor: 'transparent',
  },
  dashText: { fontSize: 15, fontWeight: '700', color: '#000' },

  // Empty
  emptyCircle: { marginBottom: 16 },
  emptyTitle: { fontSize: 24, fontWeight: '900', color: colors.textPrimary, marginBottom: 6 },
  emptySub: { fontSize: 14, color: colors.textMuted, marginBottom: 24 },
});
