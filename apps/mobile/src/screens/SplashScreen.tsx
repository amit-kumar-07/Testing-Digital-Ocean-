// ════════════════════════════════════════════════════════════
//  SplashScreen — Premium animated launch screen
//  Uses actual logo image from assets with spring animations,
//  pulsing glow, floating particles, and smooth fade-out
// ════════════════════════════════════════════════════════════

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  RadialGradient,
} from 'react-native-svg';

const { width, height } = Dimensions.get('window');

// eslint-disable-next-line @typescript-eslint/no-var-requires
const logoImage = require('../assets/logo.png');

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  // ── Animation values ─────────────────────────────────────
  const glowScale = useRef(new Animated.Value(0)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const brandOpacity = useRef(new Animated.Value(0)).current;
  const brandSlide = useRef(new Animated.Value(30)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineSlide = useRef(new Animated.Value(20)).current;
  const fadeOut = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  // Floating particles
  const particle1Y = useRef(new Animated.Value(0)).current;
  const particle2Y = useRef(new Animated.Value(0)).current;
  const particle3Y = useRef(new Animated.Value(0)).current;
  const particle4Y = useRef(new Animated.Value(0)).current;
  const particle1Opacity = useRef(new Animated.Value(0)).current;
  const particle2Opacity = useRef(new Animated.Value(0)).current;
  const particle3Opacity = useRef(new Animated.Value(0)).current;
  const particle4Opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const sequence = Animated.sequence([
      // Phase 1: Glow ring appears (0-200ms)
      Animated.parallel([
        Animated.timing(glowScale, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(glowOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),

      // Phase 2: Logo image scales in with spring (200-500ms)
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          damping: 12,
          stiffness: 200,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),

      // Phase 3: Brand name slides up (500-700ms)
      Animated.parallel([
        Animated.timing(brandOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(brandSlide, {
          toValue: 0,
          damping: 15,
          stiffness: 200,
          useNativeDriver: true,
        }),
      ]),

      // Phase 4: Tagline fades in (700-850ms)
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(taglineSlide, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]),

      // Hold for a moment
      Animated.delay(300),

      // Phase 5: Fade out everything (1150-1400ms)
      Animated.timing(fadeOut, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]);

    // Start floating particles
    const startParticle = (y: Animated.Value, opacity: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(y, { toValue: -70, duration: 2200, useNativeDriver: true }),
            Animated.sequence([
              Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
              Animated.timing(opacity, { toValue: 0, duration: 1400, useNativeDriver: true }),
            ]),
          ]),
          Animated.timing(y, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ).start();
    };

    startParticle(particle1Y, particle1Opacity, 100);
    startParticle(particle2Y, particle2Opacity, 400);
    startParticle(particle3Y, particle3Opacity, 700);
    startParticle(particle4Y, particle4Opacity, 1000);

    // Glow pulse loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.18, duration: 1300, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1300, useNativeDriver: true }),
      ]),
    ).start();

    // Shimmer loop for bottom accent
    Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      }),
    ).start();

    sequence.start(() => {
      onFinish();
    });
  }, []);

  const shimmerOpacity = shimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.3, 0.8, 0.3],
  });

  return (
    <Animated.View style={[styles.container, { opacity: fadeOut }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Background gradient (SVG) */}
      <View style={styles.bgContainer}>
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <Defs>
            <LinearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#0F1B3D" />
              <Stop offset="40%" stopColor="#1A1145" />
              <Stop offset="100%" stopColor="#0D0A2E" />
            </LinearGradient>
            <RadialGradient id="glowTeal" cx="50%" cy="40%" r="50%">
              <Stop offset="0%" stopColor="#3CBCB0" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#3CBCB0" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="glowPurple" cx="30%" cy="70%" r="40%">
              <Stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.1" />
              <Stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#bgGrad)" />
          <Rect width={width} height={height} fill="url(#glowTeal)" />
          <Rect width={width} height={height} fill="url(#glowPurple)" />
        </Svg>
      </View>

      {/* Floating particles */}
      <Animated.View
        style={[
          styles.particle,
          { left: width * 0.15, top: height * 0.35, opacity: particle1Opacity, transform: [{ translateY: particle1Y }] },
        ]}
      />
      <Animated.View
        style={[
          styles.particle,
          styles.particleMd,
          { left: width * 0.78, top: height * 0.3, opacity: particle2Opacity, transform: [{ translateY: particle2Y }] },
        ]}
      />
      <Animated.View
        style={[
          styles.particle,
          styles.particleSm,
          { left: width * 0.5, top: height * 0.58, opacity: particle3Opacity, transform: [{ translateY: particle3Y }] },
        ]}
      />
      <Animated.View
        style={[
          styles.particle,
          styles.particleTiny,
          { left: width * 0.35, top: height * 0.45, opacity: particle4Opacity, transform: [{ translateY: particle4Y }] },
        ]}
      />

      {/* Center content */}
      <View style={styles.centerContent}>
        {/* Pulsing glow ring behind logo */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              opacity: glowOpacity,
              transform: [{ scale: Animated.multiply(glowScale, pulseAnim) }],
            },
          ]}
        />

        {/* Secondary subtle glow */}
        <Animated.View
          style={[
            styles.glowRingOuter,
            {
              opacity: Animated.multiply(glowOpacity, 0.4),
              transform: [{ scale: Animated.multiply(glowScale, pulseAnim) }],
            },
          ]}
        />

        {/* ─── Actual Logo Image ─── */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source={logoImage}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Brand name */}
        <Animated.View
          style={[
            styles.brandContainer,
            {
              opacity: brandOpacity,
              transform: [{ translateY: brandSlide }],
            },
          ]}
        >
          <Text style={styles.brandQuick}>QUICK</Text>
          <Text style={styles.brandCuts}> CUTS</Text>
        </Animated.View>

        {/* Tagline */}
        <Animated.View
          style={{
            opacity: taglineOpacity,
            transform: [{ translateY: taglineSlide }],
          }}
        >
          <Text style={styles.tagline}>Your Time, Your Style</Text>
        </Animated.View>
      </View>

      {/* Bottom line accent */}
      <Animated.View style={[styles.bottomAccent, { opacity: taglineOpacity }]}>
        <Animated.View style={[styles.accentLine, { opacity: shimmerOpacity }]} />
        <View style={styles.accentDot} />
        <Animated.View style={[styles.accentLine, { opacity: shimmerOpacity }]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    backgroundColor: '#0D0A2E',
  },
  bgContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
  },
  glowRing: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 1.5,
    borderColor: 'rgba(60, 188, 176, 0.25)',
    backgroundColor: 'rgba(60, 188, 176, 0.05)',
  },
  glowRingOuter: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    borderWidth: 1,
    borderColor: 'rgba(60, 188, 176, 0.08)',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoImage: {
    width: 200,
    height: 200,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  brandQuick: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 6,
  },
  brandCuts: {
    fontSize: 36,
    fontWeight: '800',
    color: '#3CBCB0',
    letterSpacing: 6,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 4,
    marginTop: 12,
    textTransform: 'uppercase',
  },
  particle: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3CBCB0',
  },
  particleMd: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#8B5CF6',
  },
  particleSm: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#D4A0A7',
  },
  particleTiny: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#00D4FF',
  },
  bottomAccent: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  accentLine: {
    width: 40,
    height: 1,
    backgroundColor: 'rgba(60, 188, 176, 0.3)',
  },
  accentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3CBCB0',
  },
});
