// ════════════════════════════════════════════════════════════
//  Barber Profile Setup (Onboarding) — b_3 Stitch Design
//  Matches code.html: dropdown role, image picker, light/dark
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
  Modal,
  Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { typography, spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { useAuthStore } from '../../stores/auth.store';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';
import { isImageTooLarge, MAX_IMAGE_SIZE_LABEL } from '../../utils/imageSize';
import {
  ContentCutIcon,
  PersonIcon,
  EmailIcon,
  TagIcon,
  BadgeIcon,
  CameraIcon,
  AddPhotoIcon,
  CloseIcon,
  ArrowForwardIcon,
  SunIcon,
  MoonIcon,
  ChevronRightIcon,
  AddIcon,
  CheckIcon,
} from '../../components/Icons';

const SPECIALTIES = ['Fades', 'Beard Trims', 'Coloring', 'Scissor Cut', 'Designs', 'Styling', 'Shaving', 'Kids Cuts', 'Hot Towel Shave'];
const ROLES = ['Barber', 'Senior Barber', 'Salon Manager', 'Salon Owner'];

// ─── Light / Dark palette ──────────────────────────────────
const palettes = {
  dark: {
    bg: '#0f1f23',
    surface: '#2a3447',
    surfaceAlpha: 'rgba(42, 52, 71, 0.5)',
    inputBg: '#2a3447',
    border: 'rgba(255,255,255,0.1)',
    borderLight: 'rgba(255,255,255,0.05)',
    text: '#FFFFFF',
    textSub: '#94A3B8',
    textMuted: 'rgba(255,255,255,0.45)',
    textLabel: 'rgba(255,255,255,0.65)',
    chipBg: '#2a3447',
    glowCyan: 'rgba(6, 208, 249, 0.12)',
    glowPurple: 'rgba(139, 92, 246, 0.08)',
    statusBar: 'light-content' as const,
    ctaFadeBg: 'rgba(15, 31, 35, 0.95)',
  },
  light: {
    bg: '#f5f8f8',
    surface: '#FFFFFF',
    surfaceAlpha: 'rgba(255, 255, 255, 0.9)',
    inputBg: '#FFFFFF',
    border: 'rgba(0,0,0,0.08)',
    borderLight: 'rgba(0,0,0,0.06)',
    text: '#1A1A2E',
    textSub: '#64748B',
    textMuted: 'rgba(0,0,0,0.35)',
    textLabel: 'rgba(0,0,0,0.55)',
    chipBg: '#F1F5F9',
    glowCyan: 'rgba(6, 208, 249, 0.06)',
    glowPurple: 'rgba(139, 92, 246, 0.04)',
    statusBar: 'dark-content' as const,
    ctaFadeBg: 'rgba(245, 248, 248, 0.95)',
  },
};

export default function BarberProfileSetupScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { phone, setOnboarded, setProfileName, setTokens, refreshToken } = useAuthStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [selectedRole, setSelectedRole] = useState('Barber');
  const [experience, setExperience] = useState('');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const customInputRef = useRef('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const palette = isDark ? palettes.dark : palettes.light;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const toggleSpecialty = (s: string) =>
    setSelectedSpecialties(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s],
    );

  const addCustomSpecialty = () => {
    const trimmed = customInputRef.current.trim();
    if (trimmed && !selectedSpecialties.includes(trimmed)) {
      setSelectedSpecialties(prev => [...prev, trimmed]);
    }
    customInputRef.current = '';
    setCustomInput('');
    setShowCustomInput(false);
  };

  const isValid = fullName.trim().length >= 2;

  // ─── Image picker ──────────────────────────────────────────
  const handlePickImage = () => {
    const onImagePicked = (uri: string) => {
      setAvatarUri(uri);
    };
    dialog.actionSheet({
      title: 'Upload Photo',
      message: 'Choose a source',
      variant: 'info',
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
              onImagePicked(a.uri);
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
              onImagePicked(a.uri);
            }),
        },
        { text: 'Cancel', style: 'cancel' },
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

      const nameParts = fullName.trim().split(' ');
      await apiClient.post('/barber/profile', {
        firstName: nameParts[0],
        lastName: nameParts.length > 1 ? nameParts.slice(1).join(' ') : '',
        ...(email.trim() && { email: email.trim() }),
        jobTitle: selectedRole,
        yearsOfExperience: parseInt(experience) || 0,
        bio: selectedSpecialties.length > 0
          ? `Specializing in ${selectedSpecialties.join(', ')}`
          : undefined,
        ...(uploadedAvatarUrl && { avatarUrl: uploadedAvatarUrl }),
      });
      setProfileName(nameParts[0], nameParts.length > 1 ? nameParts.slice(1).join(' ') : undefined);

      // Refresh tokens so the JWT contains the updated BARBER role
      try {
        if (refreshToken) {
          const { data: tokenData } = await apiClient.post(API_ROUTES.REFRESH, { refreshToken });
          setTokens(tokenData.accessToken, tokenData.refreshToken);
        }
      } catch {
        // Non-critical — continue with onboarding even if refresh fails
      }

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
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <StatusBar barStyle={palette.statusBar} translucent backgroundColor="transparent" />
      <View style={[styles.glowTopLeft, { backgroundColor: palette.glowCyan }]} />
      <View style={[styles.glowBottomRight, { backgroundColor: palette.glowPurple }]} />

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
          {/* ─── Header (scrolls with content) ─── */}
          <View style={styles.header}>
            <View style={styles.headerSpacer} />
            <Text style={[styles.headerTitle, { color: palette.text }]}>{t('setup.title')}</Text>
            <Pressable
              style={styles.headerToggleBtn}
              onPress={() => setIsDark(prev => !prev)}
              android_ripple={null}
            >
              {isDark ? (
                <SunIcon size={22} color={palette.text} />
              ) : (
                <MoonIcon size={22} color={palette.text} />
              )}
            </Pressable>
          </View>

          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            {/* Avatar */}
            <View style={styles.avatarSection}>
              <Pressable onPress={handlePickImage} style={styles.avatarOuter}>
                <View style={styles.avatarCircle}>
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                  ) : (
                    <ContentCutIcon size={48} color="#06d0f9" />
                  )}
                </View>
                <View style={styles.cameraBtn}>
                  <CameraIcon size={18} color="#06d0f9" />
                </View>
              </Pressable>
            </View>

            {/* Title */}
            <View style={styles.titleSection}>
              <Text style={[styles.title, { color: palette.text }]}>Update Profile</Text>
              <Text style={[styles.subtitle, { color: palette.textSub }]}>
                Almost there! Complete your details{'\n'}below to personalize your experience.
              </Text>
            </View>

            {/* Basic Fields */}
            {[
              { icon: <PersonIcon size={20} color={palette.textMuted} />, placeholder: 'Full Name', value: fullName, setter: setFullName, props: { autoCapitalize: 'words' as const } },
              { icon: <EmailIcon size={20} color={palette.textMuted} />, placeholder: 'Email Address', value: email, setter: setEmail, props: { keyboardType: 'email-address' as const, autoCapitalize: 'none' as const } },
              { icon: <TagIcon size={20} color={palette.textMuted} />, placeholder: 'Referral Code (Optional)', value: referralCode, setter: setReferralCode, props: {} },
            ].map(field => (
              <View key={field.placeholder} style={styles.inputGroup}>
                <View style={[styles.inputRow, { backgroundColor: palette.inputBg, borderColor: palette.borderLight }]}>
                  {field.icon}
                  <TextInput
                    style={[styles.textInput, { color: palette.text }]}
                    placeholder={field.placeholder}
                    placeholderTextColor={palette.textMuted}
                    value={field.value}
                    onChangeText={field.setter}
                    {...field.props}
                  />
                </View>
              </View>
            ))}

            {/* ─── Professional Details Card ─── */}
            <View style={[styles.proCard, { backgroundColor: palette.surfaceAlpha, borderColor: palette.border }]}>
              <View style={styles.proCardHeader}>
                <BadgeIcon size={16} color="#06d0f9" />
                <Text style={[styles.proCardTitle, { color: palette.textSub }]}>Professional Details</Text>
              </View>

              {/* Role + Experience row */}
              <View style={styles.rowTwoCol}>
                <View style={styles.colWide}>
                  <Text style={[styles.fieldLabel, { color: palette.textLabel }]}>ROLE</Text>
                  <Pressable
                    style={[styles.dropdownBtn, { backgroundColor: palette.chipBg, borderColor: palette.border }]}
                    onPress={() => setShowRoleModal(true)}
                    android_ripple={null}
                  >
                    <Text style={[styles.dropdownText, { color: palette.text }]}>{selectedRole}</Text>
                    <View style={styles.dropdownChevron}>
                      <ChevronRightIcon size={18} color={palette.textMuted} />
                    </View>
                  </Pressable>
                </View>
                <View style={styles.colNarrow}>
                  <Text style={[styles.fieldLabel, { color: palette.textLabel }]}>EXPERIENCE</Text>
                  <View style={[styles.expInputRow, { backgroundColor: palette.chipBg, borderColor: palette.border }]}>
                    <TextInput
                      style={[styles.expInput, { color: palette.text }]}
                      placeholder="Yrs"
                      placeholderTextColor={palette.textMuted}
                      value={experience}
                      onChangeText={setExperience}
                      keyboardType="numeric"
                      maxLength={2}
                    />
                  </View>
                </View>
              </View>

              {/* Specialties */}
              <View style={{ gap: 10 }}>
                <Text style={[styles.fieldLabel, { color: palette.textLabel }]}>SPECIALTIES</Text>
                <View style={styles.chipRow}>
                  {SPECIALTIES.map(s => {
                    const active = selectedSpecialties.includes(s);
                    return (
                      <Pressable
                        key={s}
                        style={[
                          styles.specChip,
                          { backgroundColor: active ? 'rgba(6,208,249,0.2)' : palette.chipBg, borderColor: active ? 'rgba(6,208,249,0.5)' : palette.border },
                        ]}
                        onPress={() => toggleSpecialty(s)}
                        android_ripple={null}
                      >
                        <Text style={[styles.specChipText, active && styles.specChipTextActive, !active && { color: palette.textSub }]}>
                          {s}
                        </Text>
                        {active && <CloseIcon size={13} color="#06d0f9" />}
                      </Pressable>
                    );
                  })}
                  {showCustomInput ? (
                    <View style={[styles.addChip, { borderColor: 'rgba(6,208,249,0.5)', width: 130 }]}>
                      <TextInput
                        autoFocus
                        value={customInput}
                        onChangeText={text => { setCustomInput(text); customInputRef.current = text; }}
                        onSubmitEditing={addCustomSpecialty}
                        onBlur={() => { if (!customInputRef.current.trim()) setShowCustomInput(false); }}
                        style={[styles.addChipText, { color: palette.text, flex: 1, padding: 0 }]}
                        placeholder="e.g. Fading"
                        placeholderTextColor={palette.textMuted}
                        returnKeyType="done"
                      />
                      <Pressable onPressIn={addCustomSpecialty} android_ripple={null}>
                        <CheckIcon size={14} color="#06d0f9" />
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      style={[styles.addChip, { borderColor: palette.border }]}
                      android_ripple={null}
                      onPress={() => setShowCustomInput(true)}
                    >
                      <AddIcon size={14} color={palette.textMuted} />
                      <Text style={[styles.addChipText, { color: palette.textMuted }]}>Add</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom CTA */}
      <View style={[styles.bottomCta, { backgroundColor: palette.ctaFadeBg }]}>
        <Pressable
          onPress={handleSubmit}
          disabled={loading || !isValid}
          android_ripple={null}
          style={!isValid ? { opacity: 0.5 } : undefined}
        >
          <LinearGradient
            colors={['#06d0f9', '#04b0d3']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.ctaButton}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Text style={styles.ctaText}>{t('setup.continue')}</Text>
                <ArrowForwardIcon size={20} color="#FFF" />
              </>
            )}
          </LinearGradient>
        </Pressable>
      </View>

      {/* ─── Role Dropdown Modal ─── */}
      <Modal
        visible={showRoleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRoleModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowRoleModal(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Select Role</Text>
            {ROLES.map(r => (
              <Pressable
                key={r}
                style={[styles.modalOption, selectedRole === r && styles.modalOptionActive]}
                onPress={() => { setSelectedRole(r); setShowRoleModal(false); }}
              >
                <Text style={[styles.modalOptionText, selectedRole === r && styles.modalOptionTextActive]}>
                  {r}
                </Text>
                {selectedRole === r && (
                  <View style={styles.modalCheck}>
                    <Text style={{ color: '#06d0f9', fontSize: 16, fontWeight: '700' }}>✓</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1 },
  glowTopLeft: {
    position: 'absolute', top: -60, left: -80,
    width: 250, height: 250, borderRadius: 125, opacity: 0.6,
  },
  glowBottomRight: {
    position: 'absolute', bottom: -40, right: -80,
    width: 200, height: 200, borderRadius: 100, opacity: 0.5,
  },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: 140 },

  // ─── Header (inside scroll) ─────────────────────────
  header: {
    paddingTop: 48, paddingBottom: 4,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerSpacer: { width: 48 },
  headerTitle: { ...typography.h2, flex: 1, textAlign: 'center' },
  headerToggleBtn: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },

  // ─── Avatar ──────────────────────────────────────────
  avatarSection: { alignItems: 'center', paddingTop: spacing.lg, paddingBottom: spacing.md },
  avatarOuter: { position: 'relative' },
  avatarCircle: {
    width: 128, height: 128, borderRadius: 64,
    backgroundColor: '#1E3236',
    borderWidth: 2, borderColor: '#06d0f9',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#06d0f9',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
  avatarImage: { width: '100%', height: '100%', borderRadius: 64 },
  cameraBtn: {
    position: 'absolute', bottom: 0, right: 0,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#2a3447', borderWidth: 2,
    borderColor: '#0f1f23',
    alignItems: 'center', justifyContent: 'center',
    elevation: 4,
  },

  // ─── Title ───────────────────────────────────────────
  titleSection: { alignItems: 'center', gap: 8, marginBottom: 28 },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { ...typography.body, textAlign: 'center', lineHeight: 24 },

  // ─── Inputs ──────────────────────────────────────────
  inputGroup: { marginBottom: 16 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 20, height: 56, paddingHorizontal: 16, gap: 12,
    borderWidth: 1,
  },
  textInput: { flex: 1, ...typography.body, fontWeight: '500' },

  // ─── Pro Card ────────────────────────────────────────
  proCard: {
    borderRadius: 24, padding: 20, gap: 24,
    borderWidth: 1, marginTop: 12,
  },
  proCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  proCardTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },

  rowTwoCol: { flexDirection: 'row', gap: 16 },
  colWide: { flex: 1, gap: 8 },
  colNarrow: { width: '35%' as any, gap: 8 },
  fieldLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, marginLeft: 2 },

  // ─── Role Dropdown Button ───────────────────────────
  dropdownBtn: {
    height: 48, borderRadius: 14, paddingHorizontal: 14,
    borderWidth: 1, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
  },
  dropdownText: { fontSize: 14, fontWeight: '700' },
  dropdownChevron: { transform: [{ rotate: '90deg' }] },

  expInputRow: {
    borderRadius: 14, height: 48, paddingHorizontal: 12,
    borderWidth: 1, justifyContent: 'center',
  },
  expInput: { fontSize: 14, fontWeight: '700' },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10,
    borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  specChipText: { fontSize: 12, fontWeight: '600' },
  specChipTextActive: { color: '#06d0f9', fontWeight: '700' },
  addChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10,
    borderWidth: 1, borderStyle: 'dashed',
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  addChipText: { fontSize: 12, fontWeight: '600' },

  // ─── Bottom CTA ──────────────────────────────────────
  bottomCta: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: spacing.lg, paddingBottom: 32, paddingTop: 50,
  },
  ctaButton: {
    height: 56, borderRadius: 9999,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: '#06d0f9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaText: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },

  // ─── Role Modal ──────────────────────────────────────
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#1a2b30',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 16, fontWeight: '800', color: '#FFFFFF',
    marginBottom: 20, textAlign: 'center',
  },
  modalOption: {
    height: 52, borderRadius: 14, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#2a3447', marginBottom: 8,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  modalOptionActive: {
    backgroundColor: 'rgba(6, 208, 249, 0.15)',
    borderColor: 'rgba(6, 208, 249, 0.5)',
  },
  modalOptionText: { fontSize: 15, fontWeight: '600', color: '#94A3B8' },
  modalOptionTextActive: { color: '#06d0f9', fontWeight: '700' },
  modalCheck: {},
});
