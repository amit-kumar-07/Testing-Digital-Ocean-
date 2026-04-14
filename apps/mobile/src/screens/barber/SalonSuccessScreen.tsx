// ════════════════════════════════════════════════════════════
//  Salon Created Successfully — Celebration Screen
//  Animated confetti-style particles, success state
// ════════════════════════════════════════════════════════════

import React, { useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { spacing } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { Routes } from '../../navigation/routes';
import {
  CheckIcon,
  StorefrontIcon,
  CelebrationIcon,
  ArrowForwardIcon,
} from '../../components/Icons';
import { useTranslation } from '../../i18n';

const { width, height } = Dimensions.get('window');
const PARTICLE_COUNT = 12;
const PARTICLE_COLORS = [
  '#3CBCB0', '#00D4FF', '#F97316', '#FFD700',
  '#8B5CF6', '#EF4444', '#22C55E', '#3B82F6',
];

function Particle({ delay, index }: { delay: number; index: number }) {
  const y = useRef(new Animated.Value(-40)).current;
  const x = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  const startX = Math.random() * (width - 40);
  const color = PARTICLE_COLORS[index % PARTICLE_COLORS.length];
  const size = 6 + Math.random() * 8;
  const duration = 2500 + Math.random() * 1500;

  useEffect(() => {
    const drift = (Math.random() - 0.5) * 80;
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(y, { toValue: height + 40, duration, useNativeDriver: true }),
        Animated.timing(x, { toValue: drift, duration, useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.3, duration: duration - 400, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
        ]),
        Animated.timing(rotate, { toValue: 3, duration, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const spin = rotate.interpolate({
    inputRange: [0, 3],
    outputRange: ['0deg', '720deg'],
  });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: startX,
        width: size,
        height: size,
        borderRadius: Math.random() > 0.5 ? size / 2 : 2,
        backgroundColor: color,
        opacity,
        transform: [{ translateY: y }, { translateX: x }, { rotate: spin }],
      }}
    />
  );
}

export default function SalonSuccessScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const textSlide = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Staggered entrance
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          damping: 12,
          stiffness: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.delay(200),
      Animated.spring(checkScale, {
        toValue: 1,
        damping: 10,
        stiffness: 200,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(textSlide, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]),
    ]).start();

    // Continuous pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <View style={styles.glowCenter} />

      {/* Confetti Particles */}
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <Particle key={i} delay={i * 150} index={i} />
      ))}

      <View style={styles.content}>
        {/* Success Circle */}
        <Animated.View
          style={[
            styles.successOuter,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Animated.View style={[styles.successPulse, { transform: [{ scale: pulseAnim }] }]} />
          <LinearGradient
            colors={[colors.primary, '#0891B2']}
            style={styles.successCircle}
          >
            <Animated.View style={{ transform: [{ scale: checkScale }] }}>
              <CheckIcon size={48} color="#FFF" />
            </Animated.View>
          </LinearGradient>
        </Animated.View>

        {/* Text */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: textSlide }],
            alignItems: 'center',
          }}
        >
          <View style={styles.celebrationRow}>
            <CelebrationIcon size={24} color={colors.gold} />
            <Text style={styles.title}>Congratulations!</Text>
            <CelebrationIcon size={24} color={colors.gold} />
          </View>
          <Text style={styles.subtitle}>
            Your salon is now live and ready{'\n'}to accept customers!
          </Text>
        </Animated.View>

        {/* Info Cards */}
        <Animated.View style={[styles.infoRow, { opacity: fadeAnim }]}>
          <View style={styles.infoCard}>
            <StorefrontIcon size={20} color={colors.primary} />
            <Text style={styles.infoText}>Salon Listed</Text>
          </View>
          <View style={styles.infoCard}>
            <CelebrationIcon size={20} color={colors.accent} />
            <Text style={styles.infoText}>Queue Ready</Text>
          </View>
        </Animated.View>

        {/* CTA */}
        <Animated.View style={[styles.ctaContainer, { opacity: fadeAnim }]}>
          <Pressable
            onPress={() =>
              navigation.reset({
                index: 0,
                routes: [{ name: Routes.BARBER.TABS }],
              })
            }
            android_ripple={null}
          >
            <LinearGradient
              colors={[colors.primary, '#0891B2']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaButton}
            >
              <Text style={styles.ctaText}>Go to Dashboard</Text>
              <ArrowForwardIcon size={20} color="#FFF" />
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  glowCenter: {
    position: 'absolute',
    top: '30%',
    left: '20%',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(60, 188, 176, 0.08)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: 32,
  },
  successOuter: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successPulse: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(60, 188, 176, 0.12)',
  },
  successCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
  },
  celebrationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 24,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 16,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  ctaContainer: {
    width: '100%',
    paddingTop: 16,
  },
  ctaButton: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFF',
  },
});
