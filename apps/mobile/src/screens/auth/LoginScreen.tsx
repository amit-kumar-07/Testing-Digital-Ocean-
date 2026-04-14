// ════════════════════════════════════════════════════════════
//  Login Screen — Customer / Business tab, animated icons
// ════════════════════════════════════════════════════════════

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Dimensions,
  Platform,
  Animated,
  Linking,
} from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import {
  colors,
  typography,
} from '../../theme';
import { UserRole } from '@quick-cuts/shared';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import LinearGradient from 'react-native-linear-gradient';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HERO_HEIGHT = SCREEN_HEIGHT * 0.38;

// ════════════════════════════════════════════════════════════
//  SVG Icons
// ════════════════════════════════════════════════════════════
const CustomerIcon = ({ size = 26, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C9.79 2 8 3.79 8 6s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 10c-4.42 0-8 1.79-8 4v2h16v-2c0-2.21-3.58-4-8-4z" />
  </Svg>
);

const BuildingIcon = ({ size = 26, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z" />
  </Svg>
);

const ScissorsIcon = ({ size = 22, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" />
  </Svg>
);

const CrownIcon = ({ size = 22, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm2 3c0 .6.4 1 1 1h8c.6 0 1-.4 1-1v-1H7v1z" />
  </Svg>
);

const WhatsAppIcon = ({ size = 24, color = '#25D366' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </Svg>
);

const SunIcon = ({ size = 20, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={5} />
    <Line x1={12} y1={1} x2={12} y2={3} />
    <Line x1={12} y1={21} x2={12} y2={23} />
    <Line x1={4.22} y1={4.22} x2={5.64} y2={5.64} />
    <Line x1={18.36} y1={18.36} x2={19.78} y2={19.78} />
    <Line x1={1} y1={12} x2={3} y2={12} />
    <Line x1={21} y1={12} x2={23} y2={12} />
    <Line x1={4.22} y1={19.78} x2={5.64} y2={18.36} />
    <Line x1={18.36} y1={5.64} x2={19.78} y2={4.22} />
  </Svg>
);

const ArrowForwardIcon = ({ size = 16, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z" />
  </Svg>
);

// ── Same barbershop hero image ───────────────────────────────
const HERO_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAahheplRA46VNvc-ZkQ0TzhDxOhZnCw1NGT6aDOzbd66H2QmXrB0jGpn1vP60XKy1uHLM54LHpzBW0BHSDVjR1aU1VmxFCJv26CrnHy6BLDmrxZKMuYcqtgFLn4zC_YKzWytrBO4ESKAdnfTQHWzMiugED3m4T-qbyGkWbESZucPYucvT7Um5mw5p2gbqfv14jmDCVIJHPysR0si0SNAbjK_ogAR3AEIjpdhESd951gATDgBboDJ7CYNq9EwbhffODzudwv21nsUga';

// ════════════════════════════════════════════════════════════
//  Animated Icon Wrapper — scales up when active
// ════════════════════════════════════════════════════════════
function AnimatedIconTab({
  children,
  active,
  label,
  onPress,
  th,
  badge,
}: {
  children: React.ReactNode;
  active: boolean;
  label: string;
  onPress: () => void;
  th: any;
  badge?: string;
}) {
  const scale = useRef(new Animated.Value(active ? 1.12 : 1)).current;
  const glowOpacity = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: active ? 1.12 : 1, useNativeDriver: true, tension: 120, friction: 8 }),
      Animated.timing(glowOpacity, { toValue: active ? 1 : 0, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [active]);

  return (
    <TouchableOpacity
      style={[
        styles.roleBtn,
        active && { backgroundColor: th.activeBg, borderColor: th.activeBorder, borderWidth: 1 },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        {children}
      </Animated.View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={[styles.roleLabel, { color: active ? colors.primary : th.inactiveIcon }, active && styles.roleLabelActive]}>
          {label}
        </Text>
        {badge && (
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonBadgeText}>{badge}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ════════════════════════════════════════════════════════════
//  Component
// ════════════════════════════════════════════════════════════
export default function LoginScreen({ navigation }: any) {
  const [phone, setPhone] = useState('');
  const [mainTab, setMainTab] = useState<'customer' | 'business'>('customer');
  const [bizSub, setBizSub] = useState<'barber' | 'owner'>('owner');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const { isDark, toggleDark } = useThemeStore();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const bizExpand = useRef(new Animated.Value(0)).current;

  // Staggered fade-in-up animations
  const heroScale = useRef(new Animated.Value(1)).current;
  const anim = useRef(
    Array.from({ length: 5 }, () => ({
      fade: new Animated.Value(0),
      slide: new Animated.Value(20),
    })),
  ).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(heroScale, { toValue: 1.1, duration: 20000, useNativeDriver: true }),
        Animated.timing(heroScale, { toValue: 1, duration: 20000, useNativeDriver: true }),
      ]),
    ).start();
    const entries = anim.map(({ fade, slide }, i) =>
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 800, delay: (i + 1) * 100, useNativeDriver: true }),
        Animated.timing(slide, { toValue: 0, duration: 800, delay: (i + 1) * 100, useNativeDriver: true }),
      ]),
    );
    Animated.parallel(entries).start();
  }, []);

  // Expand/collapse business sub-tabs
  useEffect(() => {
    Animated.spring(bizExpand, {
      toValue: mainTab === 'business' ? 1 : 0,
      useNativeDriver: false,
      tension: 100,
      friction: 10,
    }).start();
  }, [mainTab]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    toastOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(toastOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  };

  // Derive API role
  const apiRole =
    mainTab === 'customer'
      ? UserRole.CUSTOMER
      : bizSub === 'owner'
      ? UserRole.OWNER
      : UserRole.BARBER;

  const phoneE164 = `+91${phone}`;
  const isValid = phone.length >= 10;

  const handleRequestOtp = async () => {
    if (!isValid) return;
    if (mainTab === 'business' && bizSub === 'barber') {
      showToast('Barber login coming soon!');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await apiClient.post(API_ROUTES.SEND_OTP, { phone: phoneE164, role: apiRole });
      navigation.navigate('Auth/OTP', { phone: phoneE164, role: apiRole });
    } catch (err: any) {
      if (__DEV__) {
        navigation.navigate('Auth/OTP', { phone: phoneE164, role: apiRole });
        return;
      }
      setError(err.response?.data?.message ?? 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const th = {
    bg: isDark ? '#121212' : '#FFFFFF',
    surface: isDark ? '#1E1E1E' : '#f3f4f6',
    surfaceBorder: isDark ? colors.subtleBorder : 'rgba(0,0,0,0.06)',
    text: isDark ? '#FFFFFF' : '#111827',
    textSub: isDark ? 'rgba(255,255,255,0.4)' : '#6b7280',
    textMuted: isDark ? 'rgba(255,255,255,0.35)' : '#9ca3af',
    inactiveIcon: isDark ? 'rgba(255,255,255,0.4)' : '#9ca3af',
    activeBg: isDark ? 'rgba(0,212,255,0.08)' : '#FFFFFF',
    activeBorder: isDark ? 'rgba(0,212,255,0.25)' : 'rgba(0,0,0,0.08)',
    divider: isDark ? colors.subtleFill : '#e5e7eb',
    gradientEnd: isDark ? '#121212' : '#FFFFFF',
    subTabBg: isDark ? '#252525' : '#ebebeb',
    subTabActiveBg: isDark ? 'rgba(0,212,255,0.1)' : '#FFFFFF',
    subTabActiveBorder: isDark ? 'rgba(0,212,255,0.3)' : 'rgba(0,0,0,0.1)',
  };

  const a = (i: number) => ({
    opacity: anim[i].fade,
    transform: [{ translateY: anim[i].slide }],
  });

  const bizExpandHeight = bizExpand.interpolate({ inputRange: [0, 1], outputRange: [0, 72] });
  const bizExpandOpacity = bizExpand.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] });

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: th.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* ─── Coming Soon Toast ──────────────────────────────── */}
      <Animated.View style={[styles.toast, { opacity: toastOpacity }]} pointerEvents="none">
        <Text style={styles.toastText}>{toastMsg}</Text>
      </Animated.View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 16) }]}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Hero Image ─────────────────────────────────── */}
        <View style={styles.heroWrapper}>
          <Animated.Image
            source={{ uri: HERO_IMAGE_URL }}
            style={[styles.heroImage, { transform: [{ scale: heroScale }] }]}
            resizeMode="cover"
          />
          <View style={styles.heroOverlay} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.1)', th.gradientEnd]}
            locations={[0, 0.4, 1]}
            style={styles.heroGradient}
          />
          <TouchableOpacity style={styles.themeToggle} onPress={toggleDark} activeOpacity={0.8}>
            <SunIcon size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* ─── Content ────────────────────────────────────── */}
        <View style={[styles.content, { backgroundColor: th.bg }]}>

          {/* Title */}
          <Animated.View style={[styles.titleSection, a(0)]}>
            <Text style={[styles.welcomeLabel, { color: th.textSub }]}>WELCOME BACK</Text>
            <Text style={[styles.title, { color: th.text }]}>{t('auth.loginTitle')}</Text>
          </Animated.View>

          {/* ─── Main Role Toggle: Customer | Business ──────── */}
          <Animated.View
            style={[
              styles.roleToggleOuter,
              { backgroundColor: th.surface, borderColor: th.surfaceBorder },
              a(1),
            ]}
          >
            <AnimatedIconTab
              active={mainTab === 'customer'}
              label={t('auth.customer')}
              onPress={() => setMainTab('customer')}
              th={th}
            >
              <CustomerIcon size={24} color={mainTab === 'customer' ? colors.primary : th.inactiveIcon} />
            </AnimatedIconTab>

            <AnimatedIconTab
              active={mainTab === 'business'}
              label="Business"
              onPress={() => setMainTab('business')}
              th={th}
            >
              <BuildingIcon size={24} color={mainTab === 'business' ? colors.primary : th.inactiveIcon} />
            </AnimatedIconTab>
          </Animated.View>

          {/* ─── Business Sub-tabs: Barber | Owner ─────────── */}
          <Animated.View
            style={[
              styles.bizSubContainer,
              { height: bizExpandHeight, opacity: bizExpandOpacity, backgroundColor: th.subTabBg },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.bizSubBtn,
                bizSub === 'barber' && { backgroundColor: th.subTabActiveBg, borderColor: th.subTabActiveBorder, borderWidth: 1 },
              ]}
              onPress={() => setBizSub('barber')}
              activeOpacity={0.8}
            >
              <ScissorsIcon size={18} color={bizSub === 'barber' ? colors.primary : th.inactiveIcon} />
              <Text style={[styles.bizSubLabel, { color: bizSub === 'barber' ? colors.primary : th.inactiveIcon }]}>
                Barber
              </Text>
              <View style={styles.comingSoonPill}>
                <Text style={styles.comingSoonPillText}>Soon</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.bizSubBtn,
                bizSub === 'owner' && { backgroundColor: th.subTabActiveBg, borderColor: th.subTabActiveBorder, borderWidth: 1 },
              ]}
              onPress={() => setBizSub('owner')}
              activeOpacity={0.8}
            >
              <CrownIcon size={18} color={bizSub === 'owner' ? colors.primary : th.inactiveIcon} />
              <Text style={[styles.bizSubLabel, { color: bizSub === 'owner' ? colors.primary : th.inactiveIcon }]}>
                Owner
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* ─── Phone Number Label ─────────────────────────── */}
          <Animated.View style={[a(2)]}>
            <Text style={[styles.phoneLabel, { color: th.textMuted }]}>PHONE NUMBER</Text>
          </Animated.View>

          {/* ─── Phone Input ────────────────────────────────── */}
          <Animated.View style={[styles.phoneRow, a(2)]}>
            <View style={[styles.countryCodeBox, { backgroundColor: th.surface, borderColor: th.surfaceBorder }]}>
              <Text style={[styles.countryCodeText, { color: th.text }]}>+91</Text>
            </View>
            <View style={[styles.phoneInputBox, { backgroundColor: th.surface, borderColor: th.surfaceBorder }]}>
              <TextInput
                style={[styles.phoneInput, { color: th.text }]}
                placeholder={t('auth.phonePlaceholder')}
                placeholderTextColor={th.textMuted}
                keyboardType="phone-pad"
                maxLength={10}
                value={phone}
                onChangeText={(val) => { setPhone(val); setError(''); }}
              />
            </View>
          </Animated.View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* ─── Request OTP ────────────────────────────────── */}
          <Animated.View style={a(3)}>
            <TouchableOpacity
              style={[styles.otpButton, !isValid && styles.otpButtonDisabled]}
              onPress={handleRequestOtp}
              disabled={!isValid || loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[colors.primary, '#2d968b']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.otpGradient}
              >
                <Text style={styles.otpButtonText}>{loading ? 'Sending...' : t('auth.sendOtp')}</Text>
                {!loading && <ArrowForwardIcon size={16} color="#FFFFFF" />}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* ─── Divider ────────────────────────────────────── */}
          <Animated.View style={a(3)}>
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: th.divider }]} />
              <View style={[styles.dividerLabelBg, { backgroundColor: th.bg }]}>
                <Text style={[styles.dividerLabel, { color: th.textMuted }]}>{t('auth.continueWith')}</Text>
              </View>
              <View style={[styles.dividerLine, { backgroundColor: th.divider }]} />
            </View>
          </Animated.View>

          {/* ─── WhatsApp ───────────────────────────────────── */}
          <Animated.View style={a(4)}>
            <TouchableOpacity
              style={[styles.whatsappBtn, { backgroundColor: th.surface, borderColor: th.surfaceBorder }]}
              onPress={() => showToast('WhatsApp login coming soon!')}
              activeOpacity={0.85}
            >
              <WhatsAppIcon size={24} color="#25D366" />
              <Text style={[styles.whatsappText, { color: th.text }]}>{`${t('auth.loginWith')} ${t('auth.whatsapp')}`}</Text>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.spacer} />

          {/* ─── Terms ──────────────────────────────────────── */}
          <Animated.View style={{ opacity: anim[4].fade }}>
            <Text style={[styles.terms, { color: th.textMuted }]}>
              {t('auth.termsText')}{' '}
              <Text style={styles.termsLink} onPress={() => Linking.openURL('https://www.quickcuts.shop/#terms-and-conditions')}>{t('auth.terms')}</Text>
              {' '}{t('auth.and')}{' '}
              <Text style={styles.termsLink} onPress={() => Linking.openURL('https://www.quickcuts.shop/#PrivacyPolicy')}>{t('auth.privacy')}</Text>.
            </Text>
          </Animated.View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ════════════════════════════════════════════════════════════
//  Styles
// ════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 16 },

  heroWrapper: { width: SCREEN_WIDTH, height: HERO_HEIGHT, overflow: 'hidden' },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.2)' },
  heroGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 120 },

  themeToggle: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 40 : 52,
    right: 24,
    zIndex: 30,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.subtleFill,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    flex: 1,
    marginTop: -64,
    paddingHorizontal: 32,
    paddingBottom: 16,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },

  titleSection: { alignItems: 'center', marginTop: 28, marginBottom: 24 },
  welcomeLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },

  // Main role tabs
  roleToggleOuter: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 6,
    marginBottom: 12,
    borderWidth: 1,
  },
  roleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  roleLabel: { fontSize: 14, fontWeight: '500', letterSpacing: 0.3 },
  roleLabelActive: { fontWeight: '700', color: colors.primary },
  comingSoonBadge: {
    backgroundColor: 'rgba(251,191,36,0.15)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  comingSoonBadgeText: { fontSize: 9, fontWeight: '700', color: '#FBBF24' },

  // Business sub-tabs
  bizSubContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 5,
    marginBottom: 16,
    overflow: 'hidden',
    gap: 6,
  },
  bizSubBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  bizSubLabel: { fontSize: 13, fontWeight: '600' },
  comingSoonPill: {
    backgroundColor: 'rgba(251,191,36,0.18)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  comingSoonPillText: { fontSize: 9, fontWeight: '800', color: '#F59E0B' },

  // Phone
  phoneLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 10, marginLeft: 2 },
  phoneRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  countryCodeBox: {
    width: 72,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  countryCodeText: { fontSize: 16, fontWeight: '600' },
  phoneInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
  },
  phoneInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    paddingVertical: Platform.OS === 'ios' ? 16 : 14,
    letterSpacing: 0.5,
  },

  errorText: { ...typography.small, color: colors.error, textAlign: 'center', marginTop: -16, marginBottom: 16 },

  otpButton: { borderRadius: 16, overflow: 'hidden', marginBottom: 20 },
  otpGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  otpButtonDisabled: { opacity: 0.45 },
  otpButtonText: { fontSize: 16, fontWeight: '700', color: '#FFF' },

  dividerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, paddingVertical: 4 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerLabelBg: { paddingHorizontal: 16 },
  dividerLabel: { fontSize: 11, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 1 },

  whatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  whatsappText: { fontSize: 15, fontWeight: '600' },

  spacer: { flex: 1, minHeight: 24 },
  terms: { fontSize: 11, lineHeight: 16, textAlign: 'center', paddingHorizontal: 8 },
  termsLink: { color: colors.primary, fontWeight: '500' },

  // Toast
  toast: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 56 : 68,
    alignSelf: 'center',
    zIndex: 999,
    backgroundColor: 'rgba(15,15,20,0.92)',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.25)',
  },
  toastText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600', letterSpacing: 0.3 },
});
