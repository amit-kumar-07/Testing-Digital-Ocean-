// ════════════════════════════════════════════════════════════
//  Customer Profile Setup (Onboarding) — c_1 Stitch Design
//  SVG Icons, no shadows, glass card UI
// ════════════════════════════════════════════════════════════

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  Animated,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  PermissionsAndroid,
  Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { typography, spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
import { isImageTooLarge, MAX_IMAGE_SIZE_LABEL } from '../../utils/imageSize';
import { useTranslation } from '../../i18n';
import { useAuthStore } from '../../stores/auth.store';
import { apiClient } from '../../services/api';
import {
  PersonIcon,
  EmailIcon,
  PhoneIcon,
  CameraIcon,
  AddPhotoIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
  ArrowForwardIcon,
} from '../../components/Icons';

const SERVICES = ['Haircut', 'Beard Trim', 'Styling', 'Color', 'Shave', 'Hair Wash'];
const VISIT_PREFS = [
  { key: 'morning', label: 'Morning', Icon: SunIcon },
  { key: 'evening', label: 'Evening', Icon: MoonIcon },
];

export default function CustomerProfileSetupScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { phone, userId, setOnboarded } = useAuthStore();
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [visitPref, setVisitPref] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const toggleService = (s: string) => {
    setSelectedServices(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s],
    );
  };

  const isValid = firstName.trim().length >= 2;

  // ─── Image picker ──────────────────────────────────────────
  const handlePickImage = () => {
    dialog.actionSheet({
      title: 'Upload Photo',
      message: 'Choose a source',
      buttons: [
        {
          text: 'Camera',
          icon: <CameraIcon size={20} color={colors.textPrimary} />,
          onPress: async () => {
            if (Platform.OS === 'android') {
              const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
              if (status !== PermissionsAndroid.RESULTS.GRANTED) {
                dialog.alert({ title: 'Camera Permission Required', message: 'Please allow camera access in your device Settings.', variant: 'warning' });
                return;
              }
            }
            launchCamera({ mediaType: 'photo', maxWidth: 512, maxHeight: 512, quality: 0.8 }, res => {
              const a = res.assets?.[0];
              if (!a?.uri) return;
              if (isImageTooLarge(a.fileSize)) { dialog.alert({ title: 'Image Too Large', message: `Please select an image smaller than ${MAX_IMAGE_SIZE_LABEL}.`, variant: 'warning' }); return; }
              setAvatarUri(a.uri);
            });
          },
        },
        {
          text: 'Gallery',
          icon: <AddPhotoIcon size={20} color={colors.textPrimary} />,
          onPress: () =>
            launchImageLibrary({ mediaType: 'photo', maxWidth: 512, maxHeight: 512, quality: 0.6 }, res => {
              const a = res.assets?.[0];
              if (!a?.uri) return;
              if (isImageTooLarge(a.fileSize)) { dialog.alert({ title: 'Image Too Large', message: `Please select an image smaller than ${MAX_IMAGE_SIZE_LABEL}.`, variant: 'warning' }); return; }
              setAvatarUri(a.uri);
            }),
        },
        { text: 'Cancel', style: 'cancel' as const },
      ],
    });
  };

  const handleSubmit = async () => {
    if (!isValid) return;
    setLoading(true);
    try {
      let uploadedAvatarUrl: string | undefined;

      // Upload avatar if selected
      if (avatarUri) {
        try {
          const formData = new FormData();
          formData.append('file', {
            uri: avatarUri,
            type: 'image/jpeg',
            name: 'avatar.jpg',
          } as any);
          const uploadRes = await apiClient.post('/upload/avatar', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          uploadedAvatarUrl = uploadRes.data?.url;
        } catch (uploadErr) {
          console.warn('Avatar upload failed, continuing without avatar:', uploadErr);
        }
      }

      const nameParts = firstName.trim().split(' ');
      await apiClient.post('/customer/profile', {
        firstName: nameParts[0],
        lastName: nameParts.length > 1 ? nameParts.slice(1).join(' ') : '',
        email: email.trim() || undefined,
        ...(uploadedAvatarUrl && { avatarUrl: uploadedAvatarUrl }),
      });
      setOnboarded(true);
    } catch (err: any) {
      if (err.response?.status === 409) {
        setOnboarded(true);
        return;
      }
      const msg = err.response?.data?.message;
      dialog.alert({ title: 'Error', message: (Array.isArray(msg) ? msg.join('\n') : msg) ?? 'Failed to save profile', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('setup.title')}</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            {/* Avatar */}
            <View style={styles.avatarSection}>
              <View style={styles.avatarOuter}>
                <View style={styles.avatarGlow} />
                <View style={styles.avatarCircle}>
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                  ) : (
                    <PersonIcon size={48} color={colors.accent} />
                  )}
                </View>
                <Pressable style={styles.cameraBtn} onPress={handlePickImage}>
                  <CameraIcon size={16} color="#FFF" />
                </Pressable>
              </View>
              <Text style={styles.changePhotoText}>{avatarUri ? 'Change Photo' : t('setup.addPhoto')}</Text>
            </View>

            {/* Form Card */}
            <View style={styles.formCard}>
              {/* Full Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>FULL NAME</Text>
                <View style={styles.inputRow}>
                  <PersonIcon size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter your name"
                    placeholderTextColor={colors.textTertiary}
                    value={firstName}
                    onChangeText={setFirstName}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>EMAIL (OPTIONAL)</Text>
                <View style={styles.inputRow}>
                  <EmailIcon size={18} color={colors.textMuted} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="you@example.com"
                    placeholderTextColor={colors.textTertiary}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              {/* Phone */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PHONE NUMBER</Text>
                <View style={styles.inputRow}>
                  <PhoneIcon size={18} color={colors.textMuted} />
                  <Text style={styles.phoneText}>{phone || '••••••••••'}</Text>
                  <View style={styles.verifiedBadge}>
                    <CheckIcon size={10} color="#10B981" />
                    <Text style={styles.verifiedText}> Verified</Text>
                  </View>
                </View>
              </View>

              {/* Preferred Services */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PREFERRED SERVICES</Text>
                <View style={styles.chipRow}>
                  {SERVICES.map(s => (
                    <Pressable
                      key={s}
                      style={[styles.chip, selectedServices.includes(s) && styles.chipActive]}
                      onPress={() => toggleService(s)}
                      android_ripple={null}
                    >
                      <Text style={[styles.chipText, selectedServices.includes(s) && styles.chipTextActive]}>
                        {s}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Visit Preference */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>VISIT PREFERENCE</Text>
                <View style={styles.prefRow}>
                  {VISIT_PREFS.map(p => (
                    <Pressable
                      key={p.key}
                      style={[styles.prefCard, visitPref === p.key && styles.prefCardActive]}
                      onPress={() => setVisitPref(p.key)}
                      android_ripple={null}
                    >
                      <p.Icon
                        size={28}
                        color={visitPref === p.key ? colors.accent : colors.textMuted}
                      />
                      <Text style={[styles.prefLabel, visitPref === p.key && styles.prefLabelActive]}>
                        {p.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom CTA */}
      <View style={styles.bottomCta}>
        <Pressable
          onPress={handleSubmit}
          disabled={loading || !isValid}
          android_ripple={null}
          style={!isValid ? { opacity: 0.5 } : undefined}
        >
          <LinearGradient
            colors={['#00D4FF', '#0ea5e9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaButton}
          >
            {loading ? (
              <ActivityIndicator color={colors.bgDarkAlt} />
            ) : (
              <>
                <Text style={styles.ctaText}>{t('setup.continue')}</Text>
                <ArrowForwardIcon size={20} color={colors.bgDarkAlt} />
              </>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDarkAlt },
  glowTopLeft: {
    position: 'absolute', top: -60, left: -80,
    width: 250, height: 250, borderRadius: 125,
    backgroundColor: 'rgba(6, 208, 249, 0.15)', opacity: 0.6,
  },
  glowBottomRight: {
    position: 'absolute', bottom: -40, right: -80,
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(59, 130, 246, 0.08)', opacity: 0.5,
  },
  header: {
    paddingHorizontal: spacing.lg, paddingTop: 52, paddingBottom: spacing.md,
    alignItems: 'center',
  },
  headerTitle: { ...typography.h2, color: colors.textPrimary },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: 140 },

  avatarSection: { alignItems: 'center', paddingVertical: spacing.xl },
  avatarOuter: { position: 'relative' },
  avatarGlow: {
    position: 'absolute', top: -4, left: -4, right: -4, bottom: -4,
    borderRadius: 68, backgroundColor: colors.accent, opacity: 0.2,
  },
  avatarCircle: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: colors.bgSurfaceDark,
    borderWidth: 2, borderColor: 'rgba(6, 208, 249, 0.5)',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%', height: '100%', borderRadius: 60,
  },
  cameraBtn: {
    position: 'absolute', bottom: 0, right: 0,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 4, borderColor: colors.bgDarkAlt,
  },
  changePhotoText: {
    marginTop: spacing.sm,
    ...typography.bodySm, color: 'rgba(6, 208, 249, 0.8)',
  },

  formCard: {
    backgroundColor: colors.cardBg,
    borderRadius: 24, padding: spacing.xl, gap: 24,
    borderWidth: 1, borderColor: colors.subtleBorder,
  },
  inputGroup: { gap: 8 },
  inputLabel: {
    fontSize: 11, fontWeight: '700', color: colors.textMuted,
    letterSpacing: 1.2, marginLeft: 4,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.inputBg, borderRadius: 16,
    height: 56, paddingHorizontal: 16, gap: 12,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  textInput: {
    flex: 1, color: colors.textPrimary,
    ...typography.body, fontWeight: '500',
  },
  phoneText: {
    flex: 1, color: colors.textMuted,
    ...typography.body, fontWeight: '500',
  },
  verifiedBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 12, borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  verifiedText: {
    fontSize: 10, fontWeight: '800', color: '#10B981', letterSpacing: 0.5,
  },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 9999, backgroundColor: colors.inputBg,
    borderWidth: 1, borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: colors.accent,
  },
  chipText: {
    ...typography.bodySm, fontWeight: '500', color: colors.textSecondary,
  },
  chipTextActive: { color: colors.bgDarkAlt, fontWeight: '700' },

  prefRow: { flexDirection: 'row', gap: 16 },
  prefCard: {
    flex: 1, height: 120, borderRadius: 20,
    backgroundColor: colors.subtleBg,
    borderWidth: 1, borderColor: colors.subtleBorder,
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  prefCardActive: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(6, 208, 249, 0.1)',
  },
  prefLabel: {
    ...typography.bodySm, fontWeight: '600', color: colors.textSecondary,
  },
  prefLabelActive: { color: colors.textPrimary },

  bottomCta: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: spacing.lg, paddingBottom: 32, paddingTop: 50,
  },
  ctaButton: {
    height: 56, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaGlow: {
    position: 'absolute', bottom: 20, left: 40, right: 40,
    height: 30, borderRadius: 20,
    backgroundColor: 'rgba(19, 200, 236, 0.35)',
    zIndex: -1,
  },
  ctaText: { fontSize: 18, fontWeight: '800', color: colors.bgDarkAlt },
});
