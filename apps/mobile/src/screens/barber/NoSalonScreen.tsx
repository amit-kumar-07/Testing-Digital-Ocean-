// ════════════════════════════════════════════════════════════
//  No Salon Empty State — Shown when barber has no salon yet
//  Matches "No salon empty state" UI reference exactly
// ════════════════════════════════════════════════════════════

import React, { useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Easing,
  StatusBar,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { spacing } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import {
  StorefrontIcon,
  ContentCutIcon,
  ChairIcon,
  DomainIcon,
  NotificationIcon,
} from '../../components/Icons';
import { useAuthStore } from '../../stores/auth.store';
import { useTranslation } from '../../i18n';

interface NoSalonScreenProps {
  onListSalon: () => void;
}

const STEPS = [
  { num: '1', label: 'Salon Details', active: true },
  { num: '2', label: 'Add Services', active: false },
  { num: '3', label: 'Launch', active: false },
];

export default function NoSalonScreen({ onListSalon }: NoSalonScreenProps) {
  const insets = useSafeAreaInsets();
  const firstName = useAuthStore(s => s.firstName);
  const displayName = firstName || 'there';
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const cubeScaleAnim = useRef(new Animated.Value(0.8)).current;

  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1, duration: 800, useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0, duration: 800,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.spring(cubeScaleAnim, {
        toValue: 1, damping: 15, stiffness: 120, useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.04, duration: 2000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -6, duration: 2500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 6, duration: 2500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Nebula Glows */}
      <View style={styles.nebulaCyan} />
      <View style={styles.nebulaPurple} />

      {/* ─── Header (Avatar + Greeting + Notification) ─── */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerLeft}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarEmoji}>👤</Text>
            </View>
            <View style={styles.onlineDot} />
          </View>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerLabel}>DASHBOARD</Text>
            <Text style={styles.headerName}>Hi, {displayName}</Text>
          </View>
        </View>
        <Pressable style={styles.notifBtn} android_ripple={null}>
          <NotificationIcon size={22} color="#FFF" />
        </Pressable>
      </View>

      {/* ─── Main Content ─── */}
      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.mainContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
        >
        {/* Glass Cube with Icons */}
        <View style={styles.cubeWrapper}>
          <View style={styles.cubeBlurGlow} />

          <Animated.View
            style={[
              styles.cubeOuter,
              {
                transform: [
                  { scale: Animated.multiply(pulseAnim, cubeScaleAnim) },
                ],
              },
            ]}
          >
            <View style={styles.cube}>
              <View style={styles.cubeShine} />
              <StorefrontIcon size={56} color={colors.accent} />

              {/* Floating scissors — top right */}
              <Animated.View
                style={[
                  styles.floatingChip,
                  styles.chipTopRight,
                  { transform: [{ translateY: floatAnim }, { rotate: '12deg' }] },
                ]}
              >
                <ContentCutIcon size={20} color="#A855F7" />
              </Animated.View>

              {/* Floating chair — bottom left */}
              <Animated.View
                style={[
                  styles.floatingChip,
                  styles.chipBottomLeft,
                  {
                    transform: [
                      { translateY: Animated.multiply(floatAnim, -1) },
                      { rotate: '-12deg' },
                    ],
                  },
                ]}
              >
                <ChairIcon size={20} color={colors.accent} />
              </Animated.View>
            </View>
          </Animated.View>
        </View>

        {/* Title & Subtitle */}
        <Text style={styles.title}>Ready to Go Live?</Text>
        <Text style={styles.subtitle}>
          List your salon to start managing your queue,{'\n'}staff, and growing
          your business with{'\n'}professional tools.
        </Text>

        {/* 3 Quick Steps Card */}
        <View style={styles.stepsCard}>
          <Text style={styles.stepsTitle}>3 QUICK STEPS</Text>
          <View style={styles.stepsRow}>
            <View style={styles.stepsLine} />
            {STEPS.map((step) => (
              <View key={step.num} style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    step.active && styles.stepCircleActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepNum,
                      step.active && styles.stepNumActive,
                    ]}
                  >
                    {step.num}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    step.active && styles.stepLabelActive,
                  ]}
                >
                  {step.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* CTA */}
        <Pressable onPress={onListSalon} android_ripple={null} style={styles.ctaWrap}>
          <LinearGradient
            colors={['#00d4ff', '#00b8e6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaButton}
          >
            <DomainIcon size={24} color="#060b0d" />
            <Text style={styles.ctaText}>LIST YOUR SALON</Text>
          </LinearGradient>
        </Pressable>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  nebulaCyan: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '60%',
    height: '50%',
    backgroundColor: 'rgba(0, 212, 255, 0.03)',
    borderRadius: 9999,
  },
  nebulaPurple: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: '60%',
    height: '50%',
    backgroundColor: 'rgba(168, 85, 247, 0.03)',
    borderRadius: 9999,
  },

  // ─── Header ──────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 22,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#00d4ff',
    borderWidth: 2,
    borderColor: colors.bgPrimary,
  },
  headerTextCol: {
    gap: 2,
  },
  headerLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textTertiary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  headerName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ─── Main Content ────────────────────────────────
  mainContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 28,
  },

  // ─── Glass Cube ──────────────────────────────────
  cubeWrapper: {
    position: 'relative',
    width: 200,
    height: 200,
    marginBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cubeBlurGlow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderRadius: 9999,
    backgroundColor: 'rgba(0, 212, 255, 0.1)',
  },
  cubeOuter: {
    width: 170,
    height: 170,
  },
  cube: {
    flex: 1,
    borderRadius: 44,
    borderWidth: 1,
    borderColor: colors.inactiveStars,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
    backgroundColor: colors.subtleBg,
  },
  cubeShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
    borderTopLeftRadius: 44,
    borderTopRightRadius: 44,
    backgroundColor: colors.subtleBg,
  },
  floatingChip: {
    position: 'absolute',
    padding: 8,
    borderRadius: 14,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.inactiveStars,
  },
  chipTopRight: {
    top: -16,
    right: -20,
  },
  chipBottomLeft: {
    bottom: -16,
    left: -20,
  },

  // ─── Title ───────────────────────────────────────
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },

  // ─── Steps Card ──────────────────────────────────
  stepsCard: {
    width: '100%',
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    borderRadius: 16,
    padding: 20,
    marginBottom: 28,
  },
  stepsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textTertiary,
    letterSpacing: 2,
    marginBottom: 16,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    position: 'relative',
  },
  stepsLine: {
    position: 'absolute',
    top: 16,
    left: 48,
    right: 48,
    height: 2,
    backgroundColor: colors.subtleBorder,
  },
  stepItem: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.inactiveStars,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#00d4ff',
    borderColor: '#00d4ff',
  },
  stepNum: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
  },
  stepNumActive: {
    color: colors.bgPrimary,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textTertiary,
    textAlign: 'center',
  },
  stepLabelActive: {
    color: colors.textSecondary,
  },

  // ─── CTA ─────────────────────────────────────────
  ctaWrap: {
    width: '100%',
  },
  ctaButton: {
    height: 72,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#060b0d',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
