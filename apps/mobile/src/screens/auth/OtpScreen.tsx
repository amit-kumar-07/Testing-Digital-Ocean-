// ════════════════════════════════════════════════════════════
//  OTP / Verification Screen — Stitch design
//  Dark: #0a0e17 bg, teal glow boxes, black keypad
//  Light: white bg, teal active, light-grey keypad
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  Animated,
  Image,
  Platform,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../hooks/useTheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/auth.store';
import { useTranslation } from '../../i18n';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';

const OTP_LENGTH = 4;
const RESEND_SECONDS = 30;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Key size: 3 columns, 8px padding each side, 8px gap between
const KEY_WIDTH = (SCREEN_WIDTH - 16 - 16 - 8 * 2) / 3;

const KEY_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'back'],
];

const ILLUSTRATION_URI =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuB9nA_XQyCxMWfa9T-0dKWOzqUTPEoTFu5o83D1qp0fRLGrYsS86LSz__qpd1LThRV1zAJdNAcrHumSOaVgKGK0gqEnEeK0_ehD630Yoqhfvv3jFxu93KxhFlS3dx0kNM-PfQENFoNtUQoMVcDUM2oiHhOjPCa4FDsUHzKAJZI6G9AZEe6-O8T4-jGH0e9C-wmerUjgH1emSFC2LcQ1bDFZeNd3QDLp33XrPuTDHHp7vSPuOe-emxI_ThUsYrZZ1nTMjiMqZaU5pg';

// ── Backspace SVG icon ───────────────────────────────────────
const BackspaceIcon = ({ color }: { color: string }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
    <Path d="M18 9l-6 6M12 9l6 6" />
  </Svg>
);

// ── Back arrow SVG ───────────────────────────────────────────
const BackArrowIcon = ({ color }: { color: string }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);

export default function OtpScreen({ route, navigation }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { phone, role } = route.params;

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [activeIndex, setActiveIndex] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS);

  const { setTokens, setUser, setOnboarded } = useAuthStore();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Theme palette matching the Stitch design
  const th = useMemo(() => ({
    bg: isDark ? '#0a0e17' : '#FFFFFF',
    textPrimary: isDark ? '#FFFFFF' : '#111827',
    textSub: isDark ? '#8a91a4' : '#6b7280',
    inputBg: isDark ? '#222738' : '#f3f4f6',
    inputActiveBg: isDark ? '#262d3e' : '#e8f8f8',
    cyan: '#41c6c9',
    cyanDim: '#62b6bc',
    keypadBg: isDark ? '#000000' : '#f9fafb',
    keyBorder: isDark ? '#1f2129' : '#e5e7eb',
    keyText: isDark ? '#FFFFFF' : '#111827',
    keyActive: isDark ? '#1a1d26' : '#e5e7eb',
    error: '#EF4444',
  }), [isDark]);

  // Cursor blink
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // Resend countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((v) => v - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  // Keypad handler
  const onKeyPress = useCallback(
    (key: string) => {
      setError('');
      if (key === 'back') {
        const updated = [...otp];
        if (otp[activeIndex] !== '') {
          updated[activeIndex] = '';
        } else if (activeIndex > 0) {
          updated[activeIndex - 1] = '';
          setActiveIndex((i) => i - 1);
        }
        setOtp(updated);
        return;
      }
      if (activeIndex >= OTP_LENGTH) return;
      const updated = [...otp];
      updated[activeIndex] = key;
      setOtp(updated);
      const next = activeIndex + 1;
      setActiveIndex(next);
      if (next === OTP_LENGTH) verifyOtp(updated.join(''));
    },
    [otp, activeIndex],
  );

  // Verify
  const verifyOtp = async (code: string) => {
    setLoading(true);
    try {
      const { data } = await apiClient.post(API_ROUTES.VERIFY_OTP, { phone, code, role });
      setTokens(data.accessToken, data.refreshToken);
      setUser(data.userId ?? 'unknown', data.role ?? role, phone);
      try {
        const profileRoute = (data.role ?? role) === 'CUSTOMER' ? '/customer/profile' : '/barber/profile';
        const { data: profile } = await apiClient.get(profileRoute, {
          headers: { Authorization: `Bearer ${data.accessToken}` },
        });
        if (profile?.firstName) {
          useAuthStore.getState().setProfileName(profile.firstName, profile.lastName ?? undefined);
        }
        setOnboarded(true);
      } catch {
        // no profile yet — onboarding shows
      }
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Invalid OTP');
      setOtp(Array(OTP_LENGTH).fill(''));
      setActiveIndex(0);
    } finally {
      setLoading(false);
    }
  };

  // Resend
  const handleResend = async () => {
    if (resendTimer > 0) return;
    try {
      await apiClient.post(API_ROUTES.SEND_OTP, { phone, role });
      setResendTimer(RESEND_SECONDS);
      setOtp(Array(OTP_LENGTH).fill(''));
      setActiveIndex(0);
      setError('');
    } catch {
      setError('Failed to resend OTP');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: th.bg, paddingTop: Platform.OS === 'android' ? 40 : insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* ─── Top Section ──────────────────────────────────────── */}
      <View style={styles.topSection}>

        {/* Back Button */}
        <TouchableOpacity style={[styles.backBtn, { borderColor: th.keyBorder }]} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <BackArrowIcon color={th.textPrimary} />
        </TouchableOpacity>

        {/* Title */}
        <Text style={[styles.title, { color: th.textPrimary }]}>Verification</Text>
        <Text style={[styles.subtitle, { color: th.textSub }]}>
          {t('auth.otpSent')}{' '}
          <Text style={{ color: th.textPrimary, fontWeight: '600' }}>{phone}</Text>
        </Text>

        {/* Illustration */}
        <View style={styles.illustrationWrap}>
          <Image
            source={{ uri: ILLUSTRATION_URI }}
            style={styles.illustration}
            resizeMode="contain"
          />
        </View>

        {/* OTP Boxes */}
        <View style={styles.otpRow}>
          {otp.map((digit, i) => {
            const isActive = i === activeIndex;
            const isFilled = digit !== '';
            return (
              <View
                key={i}
                style={[
                  styles.otpBox,
                  { backgroundColor: isActive || isFilled ? th.inputActiveBg : th.inputBg },
                  (isActive || isFilled) && { borderColor: th.cyan, borderWidth: 2 },
                  isActive && isFilled && { borderColor: th.cyan },
                  // Glow on active
                  isActive && {
                    shadowColor: th.cyan,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.6,
                    shadowRadius: 10,
                    elevation: 6,
                  },
                ]}
              >
                {isFilled ? (
                  <Text style={[styles.otpDigit, { color: isActive ? th.cyan : th.textPrimary }]}>{digit}</Text>
                ) : isActive ? (
                  <Animated.View style={[styles.cursor, { backgroundColor: th.cyan, opacity: pulseAnim }]} />
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Error / Loading */}
        {error ? <Text style={[styles.errorText, { color: th.error }]}>{error}</Text> : null}
        {loading ? <Text style={[styles.loadingText, { color: th.cyanDim }]}>Verifying...</Text> : null}

        {/* Resend */}
        <TouchableOpacity onPress={handleResend} disabled={resendTimer > 0} activeOpacity={0.7} style={{ marginTop: 8 }}>
          <Text style={[styles.resendText, { color: resendTimer > 0 ? th.textSub : th.cyanDim }]}>
            {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend code'}
          </Text>
        </TouchableOpacity>

      </View>

      {/* ─── Keypad ───────────────────────────────────────────── */}
      <View style={[styles.keypadSection, { backgroundColor: th.keypadBg, paddingBottom: Math.max(insets.bottom, 8) }]}>
        <View style={styles.keyGrid}>
          {KEY_ROWS.map((row, ri) => (
            <View key={ri} style={styles.keyRow}>
              {row.map((key, ki) => {
                if (key === '') {
                  return <View key={`empty-${ki}`} style={[styles.keyCell, { borderColor: 'transparent', backgroundColor: 'transparent' }]} />;
                }
                return (
                  <TouchableOpacity
                    key={key}
                    style={[styles.keyCell, { borderColor: th.keyBorder }]}
                    onPress={() => onKeyPress(key)}
                    activeOpacity={0.5}
                  >
                    {key === 'back' ? (
                      <BackspaceIcon color={th.keyText} />
                    ) : (
                      <Text style={[styles.keyText, { color: th.keyText }]}>{key}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        {/* Home indicator */}
        <View style={styles.homeIndicator} />
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Top
  topSection: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  backBtn: {
    alignSelf: 'flex-start',
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 16,
    marginBottom: 4,
  },

  // Illustration
  illustrationWrap: {
    width: SCREEN_WIDTH * 0.55,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  illustration: {
    width: '100%',
    height: '100%',
  },

  // OTP boxes
  otpRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 8,
  },
  otpBox: {
    width: 58,
    height: 58,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigit: {
    fontSize: 30,
    fontWeight: '600',
  },
  cursor: {
    width: 2,
    height: 30,
    borderRadius: 1,
  },

  errorText: { fontSize: 13, fontWeight: '500', textAlign: 'center', marginTop: 4 },
  loadingText: { fontSize: 13, fontWeight: '500', textAlign: 'center', marginTop: 4 },

  resendText: { fontSize: 14, fontWeight: '600', letterSpacing: 0.2 },

  // Keypad
  keypadSection: {
    paddingTop: 12,
    paddingHorizontal: 8,
  },
  keyGrid: {
    gap: 8,
  },
  keyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  keyCell: {
    width: KEY_WIDTH,
    height: 52,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 24,
    fontWeight: '400',
  },

  // Home indicator
  homeIndicator: {
    alignSelf: 'center',
    width: 120,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginTop: 12,
    marginBottom: 4,
  },
});
