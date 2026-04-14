// ════════════════════════════════════════════════════════════
//  Customer Profile Overview — c_20 Stitch Design
//  SVG Icons, no shadows, glass card UI, sign-out
// ════════════════════════════════════════════════════════════

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  Animated,
  ActivityIndicator,
  Image,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { typography, spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuthStore } from '../../stores/auth.store';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';

import { launchImageLibrary } from 'react-native-image-picker';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { isImageTooLarge, MAX_IMAGE_SIZE_LABEL } from '../../utils/imageSize';
import { BookingStore } from '../../store/BookingStore';
import {
  PersonIcon,
  EmailIcon,
  PhoneIcon,
  CheckIcon,
  GiftIcon,
  ChatIcon,
  StarIcon,
  HeartIcon,
  NotificationIcon,
  LockIcon,
  LogoutIcon,
  ChevronRightIcon,
  CameraIcon,
  TuneIcon,
  EditIcon,
} from '../../components/Icons';
import { Routes } from '../../navigation/routes';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

interface ProfileData {
  firstName: string;
  lastName: string;
  email?: string;
  emailVerified?: boolean;
  avatarUrl?: string;
}

const QUICK_LINKS = [
  { Icon: GiftIcon, label: 'Loyalty Program', screen: Routes.CUSTOMER.LOYALTY, iconColor: '#FFD700' },
  { Icon: ChatIcon, label: 'Messages', screen: Routes.CUSTOMER.MESSAGES, iconColor: '#00D4FF' },
  { Icon: StarIcon, label: 'My Reviews', screen: Routes.CUSTOMER.MY_REVIEWS, iconColor: '#F97316' },
  { Icon: HeartIcon, label: 'Favorite Salons', screen: Routes.CUSTOMER.FAVORITE_SALONS, iconColor: '#EF4444' },
];

const SETTINGS = [
  { Icon: NotificationIcon, label: 'Notifications', screen: Routes.CUSTOMER.NOTIFICATION_SETTINGS, iconColor: '#00D4FF' },
  { Icon: LockIcon, label: 'Privacy & Security', screen: Routes.CUSTOMER.PRIVACY_SETTINGS, iconColor: '#94A3B8' },
  { Icon: TuneIcon, label: 'App Preferences', screen: Routes.CUSTOMER.APP_PREFERENCES, iconColor: '#3CBCB0' },
];

export default function CustomerProfileScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useTranslation();
  const dialog = useDialog();
  const { phone, logout, refreshToken } = useAuthStore();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [uploading, setUploading] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  // Animated stat values
  const statAnims = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;
  const STAT_LABELS = ['Visits', 'Points', 'Fav Salons'];
  const [statTargets, setStatTargets] = useState([0, 0, 0]);
  const [loyaltyTier, setLoyaltyTier] = useState('Member');

  // Name edit state
  const [showNameModal, setShowNameModal] = useState(false);
  const [firstNameInput, setFirstNameInput] = useState('');
  const [lastNameInput, setLastNameInput] = useState('');
  const [nameLoading, setNameLoading] = useState(false);

  // Email edit/verify state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailStep, setEmailStep] = useState<'edit' | 'otp'>('edit');
  const [otpInput, setOtpInput] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    loadProfile();
    // Fetch real stats
    Promise.allSettled([
      apiClient.get('/loyalty'),
      apiClient.get('/favorites'),
      apiClient.get('/bookings'),
    ]).then(results => {
      let visits = 0, points = 0, favs = 0;
      if (results[0].status === 'fulfilled') {
        const ld = results[0].value.data;
        points = ld.totalPoints ?? 0;
        setLoyaltyTier(ld.tier ? `${ld.tier} Member` : 'Member');
      }
      if (results[1].status === 'fulfilled') {
        favs = Array.isArray(results[1].value.data) ? results[1].value.data.length : 0;
      }
      if (results[2].status === 'fulfilled') {
        const bookings = Array.isArray(results[2].value.data) ? results[2].value.data : [];
        visits = bookings.filter((b: any) => b.status === 'COMPLETED').length;
      }
      setStatTargets([visits, points, favs]);
      // Animate stats
      [visits, points, favs].forEach((target, i) => {
        Animated.timing(statAnims[i], { toValue: target, duration: 1200, useNativeDriver: false }).start();
      });
    });
  }, []);

  const loadProfile = async () => {
    try {
      const { data } = await apiClient.get(API_ROUTES.CUSTOMER_PROFILE);
      setProfile(data);
    } catch {}
  };

  const handleChangeAvatar = () => {
    launchImageLibrary({ mediaType: 'photo', maxWidth: 512, maxHeight: 512, quality: 0.6 }, async (res) => {
      if (res.didCancel || !res.assets?.[0]?.uri) return;
      const asset = res.assets[0];
      if (isImageTooLarge(asset.fileSize)) {
        dialog.alert({ title: 'Image Too Large', message: `Please select an image smaller than ${MAX_IMAGE_SIZE_LABEL}.`, variant: 'warning' });
        return;
      }
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append('file', {
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || 'avatar.jpg',
        } as any);
        const uploadRes = await apiClient.post('/upload/avatar', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        const avatarUrl = uploadRes.data?.url;
        if (avatarUrl) {
          await apiClient.put(API_ROUTES.CUSTOMER_PROFILE, { avatarUrl });
          setProfile(prev => prev ? { ...prev, avatarUrl } : prev);
        }
      } catch (err) {
        dialog.alert({ title: 'Upload Failed', message: 'Could not update profile photo. Please try again.', variant: 'error' });
        console.warn('Avatar upload error:', err);
      } finally {
        setUploading(false);
      }
    });
  };

  const handleSignOut = async () => {
    const ok = await dialog.confirm({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of your account?',
      variant: 'destructive',
      confirmText: 'Sign Out',
    });
    if (ok) {
      try { await apiClient.post(API_ROUTES.LOGOUT, { refreshToken }); } catch {}
      BookingStore.clear();
      logout();
    }
  };

  // ── Name edit handlers ─────────────────────────────────
  const openNameModal = () => {
    setFirstNameInput(profile?.firstName || '');
    setLastNameInput(profile?.lastName || '');
    setShowNameModal(true);
  };

  const handleSaveName = async () => {
    const trimmedFirst = firstNameInput.trim();
    const trimmedLast = lastNameInput.trim();
    if (!trimmedFirst) {
      dialog.alert({ title: 'Required', message: 'First name cannot be empty.', variant: 'warning' });
      return;
    }
    setNameLoading(true);
    try {
      await apiClient.put(API_ROUTES.CUSTOMER_PROFILE, { firstName: trimmedFirst, lastName: trimmedLast });
      setProfile(prev => prev ? { ...prev, firstName: trimmedFirst, lastName: trimmedLast } : prev);
      setShowNameModal(false);
      dialog.alert({ title: 'Updated', message: 'Your name has been updated successfully.', variant: 'success' });
    } catch (err: any) {
      dialog.alert({ title: 'Error', message: err?.response?.data?.message || 'Could not update name.', variant: 'error' });
    } finally {
      setNameLoading(false);
    }
  };

  // ── Email edit / verify handlers ─────────────────────────
  const openEmailModal = () => {
    setEmailInput(profile?.email || '');
    setEmailStep('edit');
    setOtpInput('');
    setShowEmailModal(true);
  };

  const handleSaveEmail = async () => {
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed || !/\S+@\S+\.\S+/.test(trimmed)) {
      dialog.alert({ title: 'Invalid Email', message: 'Please enter a valid email address.', variant: 'warning' });
      return;
    }
    setEmailLoading(true);
    try {
      await apiClient.put(API_ROUTES.CUSTOMER_PROFILE, { email: trimmed });
      setProfile(prev => prev ? { ...prev, email: trimmed, emailVerified: false } : prev);
      // Send OTP for verification
      await apiClient.post(API_ROUTES.CUSTOMER_EMAIL_SEND_OTP);
      setEmailStep('otp');
    } catch (err: any) {
      dialog.alert({ title: 'Error', message: err?.response?.data?.message || 'Could not update email.', variant: 'error' });
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (otpInput.length < 4) {
      dialog.alert({ title: 'Enter Code', message: 'Please enter the 4-digit verification code.', variant: 'warning' });
      return;
    }
    setEmailLoading(true);
    try {
      await apiClient.post(API_ROUTES.CUSTOMER_EMAIL_VERIFY, { code: otpInput });
      setProfile(prev => prev ? { ...prev, emailVerified: true } : prev);
      setShowEmailModal(false);
      dialog.alert({ title: 'Verified!', message: 'Your email has been verified successfully.', variant: 'success' });
    } catch (err: any) {
      dialog.alert({ title: 'Invalid Code', message: err?.response?.data?.message || 'Verification failed. Try again.', variant: 'error' });
    } finally {
      setEmailLoading(false);
    }
  };

  const handleResendEmailOtp = async () => {
    try {
      await apiClient.post(API_ROUTES.CUSTOMER_EMAIL_SEND_OTP);
      dialog.alert({ title: 'Code Sent', message: 'A new verification code has been sent to your email.', variant: 'success' });
    } catch {}
  };

  const displayName = profile
    ? [profile.firstName, profile.lastName].filter(Boolean).join(' ')
    : 'Customer';
  const initials = profile
    ? `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase() || profile.firstName?.[0]?.toUpperCase()
    : '';

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{t('profile.title')}</Text>
          </View>

          {/* Avatar + Name */}
          <View style={styles.avatarSection}>
            <Pressable onPress={handleChangeAvatar} style={{ position: 'relative' }}>
              <View style={styles.avatarCircle}>
                {uploading ? (
                  <ActivityIndicator size="large" color={colors.primary} />
                ) : profile?.avatarUrl ? (
                  <Image source={{ uri: resolveImageUrl(profile.avatarUrl) || undefined }} style={{ width: 96, height: 96, borderRadius: 48 }} />
                ) : profile ? (
                  <Text style={styles.avatarInitials}>{initials}</Text>
                ) : (
                  <PersonIcon size={36} color={colors.primary} />
                )}
              </View>
              <View style={styles.cameraBtn}>
                <CameraIcon size={14} color="#FFF" />
              </View>
            </Pressable>
            <Pressable onPress={openNameModal} style={styles.nameRow}>
              <Text style={styles.name}>{displayName}</Text>
              <View style={styles.nameEditBtn}>
                <EditIcon size={14} color={colors.primary} />
              </View>
            </Pressable>
            <View style={styles.loyaltyBadge}>
              <StarIcon size={12} color={colors.gold} />
              <Text style={styles.loyaltyText}> {loyaltyTier}</Text>
            </View>
          </View>

          {/* Personal Info */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>PERSONAL INFORMATION</Text>
            <Pressable style={styles.infoRow} onPress={openEmailModal}>
              <EmailIcon size={18} color={colors.textMuted} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t('profile.email')}</Text>
                <Text style={styles.infoValue}>{profile?.email || 'Tap to add email'}</Text>
              </View>
              {profile?.email ? (
                profile.emailVerified ? (
                  <View style={styles.verifiedBadge}>
                    <CheckIcon size={10} color={colors.primary} />
                    <Text style={styles.verifiedText}> Verified</Text>
                  </View>
                ) : (
                  <View style={[styles.verifiedBadge, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                    <Text style={[styles.verifiedText, { color: '#F59E0B' }]}>Verify</Text>
                  </View>
                )
              ) : (
                <ChevronRightIcon size={16} color={colors.textMuted} />
              )}
            </Pressable>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <PhoneIcon size={18} color={colors.textMuted} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t('profile.phone')}</Text>
                <Text style={styles.infoValue}>{phone || 'Not set'}</Text>
              </View>
              <View style={styles.verifiedBadge}>
                <CheckIcon size={10} color={colors.primary} />
                <Text style={styles.verifiedText}> Verified</Text>
              </View>
            </View>
          </View>

          {/* Journey Stats */}
          <View style={styles.statsRow}>
            {statAnims.map((anim, i) => (
              <View key={STAT_LABELS[i]} style={styles.statCard}>
                <AnimatedStatNumber anim={anim} />
                <Text style={styles.statLabel}>{STAT_LABELS[i]}</Text>
              </View>
            ))}
          </View>

          {/* Quick Links */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>QUICK LINKS</Text>
            {QUICK_LINKS.map((link, i) => (
              <React.Fragment key={link.label}>
                {i > 0 && <View style={styles.divider} />}
                <Pressable
                  style={styles.linkRow}
                  onPress={() => link.screen && navigation.navigate(link.screen)}
                  android_ripple={null}
                >
                  <link.Icon size={20} color={link.iconColor} />
                  <Text style={styles.linkLabel}>{link.label}</Text>
                  <ChevronRightIcon size={18} color={colors.textMuted} />
                </Pressable>
              </React.Fragment>
            ))}
          </View>

          {/* Settings */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SETTINGS</Text>
            {SETTINGS.map((item, i) => (
              <React.Fragment key={item.label}>
                {i > 0 && <View style={styles.divider} />}
                <Pressable
                  style={styles.linkRow}
                  onPress={() => item.screen && navigation.navigate(item.screen)}
                  android_ripple={null}
                >
                  <item.Icon size={20} color={item.iconColor} />
                  <Text style={styles.linkLabel}>{item.label}</Text>
                  <ChevronRightIcon size={18} color={colors.textMuted} />
                </Pressable>
              </React.Fragment>
            ))}
          </View>

          {/* Sign Out */}
          <Pressable style={styles.signOutBtn} onPress={handleSignOut} android_ripple={null}>
            <LogoutIcon size={20} color="#EF4444" />
            <Text style={styles.signOutText}>{t('profile.logout')}</Text>
          </Pressable>

          <View style={{ height: 120 }} />
        </Animated.View>
      </ScrollView>

      {/* Name Edit Modal */}
      <Modal visible={showNameModal} transparent animationType="slide" onRequestClose={() => setShowNameModal(false)}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ width: '100%', alignItems: 'center' }}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Edit Name</Text>
              <Text style={styles.modalSubtitle}>Update your first and last name.</Text>
              <TextInput
                style={styles.modalInput}
                value={firstNameInput}
                onChangeText={setFirstNameInput}
                placeholder="First Name"
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="words"
                autoCorrect={false}
              />
              <TextInput
                style={styles.modalInput}
                value={lastNameInput}
                onChangeText={setLastNameInput}
                placeholder="Last Name"
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="words"
                autoCorrect={false}
              />
              <Pressable style={styles.modalBtn} onPress={handleSaveName} disabled={nameLoading}>
                {nameLoading ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.modalBtnText}>Save</Text>
                )}
              </Pressable>
              <Pressable onPress={() => setShowNameModal(false)} style={{ marginTop: 16 }}>
                <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: '600' }}>{t('common.cancel')}</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Email Edit/Verify Modal */}
      <Modal visible={showEmailModal} transparent animationType="slide" onRequestClose={() => setShowEmailModal(false)}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ width: '100%', alignItems: 'center' }}>
            <View style={styles.modalCard}>
              {emailStep === 'edit' ? (
                <>
                  <Text style={styles.modalTitle}>Update Email</Text>
                  <Text style={styles.modalSubtitle}>Enter your email address. We'll send a verification code.</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={emailInput}
                    onChangeText={setEmailInput}
                    placeholder="your@email.com"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable style={styles.modalBtn} onPress={handleSaveEmail} disabled={emailLoading}>
                    {emailLoading ? (
                      <ActivityIndicator color="#FFF" size="small" />
                    ) : (
                      <Text style={styles.modalBtnText}>Save & Verify</Text>
                    )}
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={styles.modalTitle}>Verify Email</Text>
                  <Text style={styles.modalSubtitle}>Enter the 4-digit code sent to{'\n'}{profile?.email}</Text>
                  <TextInput
                    style={[styles.modalInput, { textAlign: 'center', letterSpacing: 8, fontSize: 24 }]}
                    value={otpInput}
                    onChangeText={t => setOtpInput(t.replace(/[^0-9]/g, '').slice(0, 4))}
                    placeholder="• • • •"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                  <Pressable style={styles.modalBtn} onPress={handleVerifyEmailOtp} disabled={emailLoading}>
                    {emailLoading ? (
                      <ActivityIndicator color="#FFF" size="small" />
                    ) : (
                      <Text style={styles.modalBtnText}>Verify</Text>
                    )}
                  </Pressable>
                  <Pressable onPress={handleResendEmailOtp} style={{ marginTop: 12 }}>
                    <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>Resend Code</Text>
                  </Pressable>
                </>
              )}
              <Pressable onPress={() => setShowEmailModal(false)} style={{ marginTop: 16 }}>
                <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: '600' }}>{t('common.cancel')}</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>


    </View>
  );
}

// Animated count-up stat number
function AnimatedStatNumber({ anim }: { anim: Animated.Value }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [display, setDisplay] = useState('0');
  useEffect(() => {
    const id = anim.addListener(({ value }) => setDisplay(Math.round(value).toString()));
    return () => anim.removeListener(id);
  }, [anim]);
  return <Text style={styles.statNumber}>{display}</Text>;
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  glowTopLeft: {
    position: 'absolute', top: -60, left: -80,
    width: 250, height: 250, borderRadius: 125,
    backgroundColor: 'rgba(60, 188, 176, 0.12)', opacity: 0.6,
  },
  glowBottomRight: {
    position: 'absolute', bottom: -40, right: -80,
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(139, 92, 246, 0.08)', opacity: 0.5,
  },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg },

  header: { paddingTop: 56, paddingBottom: 8, alignItems: 'center' },
  headerTitle: { ...typography.h2, color: colors.textPrimary },

  avatarSection: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  avatarCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: colors.bgSurfaceHighlight,
    borderWidth: 2, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  cameraBtn: {
    position: 'absolute', bottom: 0, right: -2,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: colors.bgDark,
  },
  avatarInitials: { fontSize: 32, fontWeight: '700', color: colors.textPrimary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 24, fontWeight: '800', color: colors.textPrimary },
  nameEditBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(60, 188, 176, 0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  loyaltyBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 20, backgroundColor: 'rgba(255, 215, 0, 0.15)',
    borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  loyaltyText: { fontSize: 12, fontWeight: '700', color: colors.gold },

  card: {
    backgroundColor: colors.cardBg,
    borderRadius: 20, padding: 20, gap: 12,
    borderWidth: 1, borderColor: colors.subtleBg,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 11, fontWeight: '800', color: colors.textMuted,
    letterSpacing: 1.5, marginBottom: 4,
  },

  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoContent: { flex: 1, gap: 2 },
  infoLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  infoValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '500' },
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8,
    backgroundColor: 'rgba(60, 188, 176, 0.15)',
  },
  verifiedText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  divider: { height: 1, backgroundColor: colors.subtleBg },

  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: {
    flex: 1, alignItems: 'center', paddingVertical: 16,
    backgroundColor: colors.cardBg,
    borderRadius: 16, borderWidth: 1,
    borderColor: colors.subtleBg, gap: 4,
  },
  statNumber: { fontSize: 22, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 11, fontWeight: '600', color: colors.textMuted },

  linkRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4,
  },
  linkLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textPrimary },

  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16, marginTop: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: 16, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  signOutText: { fontSize: 16, fontWeight: '700', color: '#EF4444' },

  // ─── Email Modal ─────────────────────────────────────────
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center', alignItems: 'center', padding: 24,
  },
  modalCard: {
    width: '100%', maxWidth: 360,
    backgroundColor: colors.modalCardBg, borderRadius: 24, padding: 28,
    alignItems: 'center', borderWidth: 1, borderColor: colors.subtleBorder,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 6 },
  modalSubtitle: {
    fontSize: 13, color: colors.textMuted, textAlign: 'center',
    lineHeight: 19, marginBottom: 20,
  },
  modalInput: {
    width: '100%', height: 52,
    backgroundColor: colors.cardBg,
    borderRadius: 14, paddingHorizontal: 16,
    fontSize: 16, color: colors.textPrimary,
    borderWidth: 1, borderColor: colors.subtleFill,
    marginBottom: 16,
  },
  modalBtn: {
    width: '100%', height: 48, borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  modalBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
});
