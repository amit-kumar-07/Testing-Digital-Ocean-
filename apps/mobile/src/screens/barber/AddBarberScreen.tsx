// ════════════════════════════════════════════════════════════
//  Add Barber Screen — b_13 Stitch Design
//  Photo upload, personal details (India +91), specialties,
//  experience, working hours, save CTA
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
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { spacing } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import {
  PersonIcon,
  EmailIcon,
  PhoneIcon,
  CameraIcon,
  CloseIcon,
  ArrowForwardIcon,
  ArrowBackIcon,
  CheckIcon,
  ScheduleIcon,
  ContentCutIcon,
  StarIcon,
  AddIcon,
  AddPhotoIcon,
  EditIcon,
} from '../../components/Icons';
import { useSalonStore } from '../../stores/salon.store';
import { apiClient } from '../../services/api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';
import { isImageTooLarge, MAX_IMAGE_SIZE_LABEL } from '../../utils/imageSize';

const SPECIALTIES = [
  'Fades', 'Beard Trims', 'Hot Shaves', 'Scissors Cut',
  'Hair Coloring', '+ Custom',
];

const DAYS = [
  { key: 'Mon', label: 'M' },
  { key: 'Tue', label: 'T' },
  { key: 'Wed', label: 'W' },
  { key: 'Thu', label: 'T' },
  { key: 'Fri', label: 'F' },
  { key: 'Sat', label: 'S' },
  { key: 'Sun', label: 'S' },
];

export default function AddBarberScreen({ navigation, route }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const editBarber = route.params?.editBarber;
  const isEditMode = !!editBarber;

  const [name, setName] = useState(editBarber?.name || '');
  const [phone, setPhone] = useState(() => {
    if (editBarber?.phone) {
      // Strip +91 prefix if present
      return editBarber.phone.replace(/^\+91/, '');
    }
    return '';
  });
  const [email, setEmail] = useState(editBarber?.email || '');
  const [specialties, setSpecialties] = useState<string[]>(editBarber?.specialties || []);
  const [experience, setExperience] = useState(
    editBarber?.yearsOfExperience ? String(editBarber.yearsOfExperience) : '',
  );
  const [bio, setBio] = useState(editBarber?.bio || '');
  const [workDays, setWorkDays] = useState<string[]>(
    editBarber?.workingDays?.length ? editBarber.workingDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  );
  const [startTime, setStartTime] = useState(editBarber?.startTime || '09:00');
  const [endTime, setEndTime] = useState(editBarber?.endTime || '19:00');
  const [saving, setSaving] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(
    resolveImageUrl(editBarber?.avatarUrl) || null,
  );

  const handlePickAvatar = () => {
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
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customSpecialty, setCustomSpecialty] = useState('');

  const toggleSpecialty = (s: string) => {
    if (s === '+ Custom') {
      setShowCustomInput(true);
      return;
    }
    setSpecialties(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s],
    );
  };

  const addCustomSpecialty = () => {
    const trimmed = customSpecialty.trim();
    if (trimmed && !specialties.includes(trimmed)) {
      setSpecialties(prev => [...prev, trimmed]);
    }
    setCustomSpecialty('');
    setShowCustomInput(false);
  };

  const toggleDay = (d: string) =>
    setWorkDays(prev =>
      prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d],
    );

  const isValid = name.trim().length >= 2 && phone.trim().length >= 10;

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    try {
      const nameParts = name.trim().split(/\s+/);
      // Upload avatar immediately (content:// URIs expire after navigation)
      let uploadedAvatarUrl: string | undefined;
      if (avatarUri && (avatarUri.startsWith('file://') || avatarUri.startsWith('content://'))) {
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
          console.warn('Avatar upload failed:', uploadErr);
        }
      } else if (avatarUri && avatarUri.startsWith('http')) {
        // Already an uploaded URL (e.g. editing existing barber), extract server-relative path
        const base = apiClient.defaults.baseURL || '';
        uploadedAvatarUrl = avatarUri.startsWith(base)
          ? avatarUri.slice(base.length)
          : avatarUri;
      }

      const barberData = {
        firstName: nameParts[0],
        lastName: nameParts.length > 1 ? nameParts.slice(1).join(' ') : undefined,
        phone: `+91${phone.trim()}`,
        email: email.trim() || undefined,
        bio: bio.trim() || undefined,
        yearsOfExperience: parseInt(experience, 10) || 0,
        specialties,
        workingDays: workDays,
        startTime,
        endTime,
        avatarUrl: uploadedAvatarUrl || undefined,
      };

      // If coming from SalonSetupScreen (salon not yet created),
      // pass data back instead of calling API
      if (route.params?.fromSetup) {
        if (isEditMode) {
          // Pass updated barber back
          navigation.navigate('Barber/SalonSetup', {
            updatedBarber: { ...barberData, editId: editBarber.id },
          });
        } else {
          navigation.navigate('Barber/SalonSetup', { newBarber: barberData });
        }
      } else {
        // Direct save — avatar already uploaded above
        await useSalonStore.getState().addStaffBarber(barberData);
        navigation.goBack();
      }
      setSaving(false);
    } catch (err: any) {
      setSaving(false);
      dialog.alert({ title: 'Error', message: err.message || 'Failed to add barber', variant: 'error' });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} android_ripple={null}
          style={styles.headerBackBtn}>
          <ArrowBackIcon size={22} color="#FFF" />
        </Pressable>
        <Text style={styles.headerTitle}>{isEditMode ? 'Edit Barber' : 'Add New Barber'}</Text>
        <View style={{ width: 22 }} />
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
              <Pressable style={styles.avatarWrapper} onPress={handlePickAvatar} android_ripple={null}>
                <View style={styles.avatarCircle}>
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                  ) : (
                    <AddPhotoIcon size={32} color="rgba(13,204,242,0.8)" />
                  )}
                </View>
                <View style={styles.editBadge}>
                  <EditIcon size={14} color={colors.bgDark as string} />
                </View>
              </Pressable>
              <Text style={styles.avatarHint}>Tap to upload photo</Text>
            </View>

            {/* Personal Details */}
            <View style={styles.card}>
              <View style={styles.sectionHeaderRow}>
                <PersonIcon size={20} color={colors.primary as string} />
                <Text style={styles.sectionTitle}>Personal Details</Text>
              </View>

              <View style={styles.inputRow}>
                <PersonIcon size={18} color={colors.textMuted} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Full Name"
                  placeholderTextColor={colors.textTertiary}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>

              {/* Phone with India +91 */}
              <View style={styles.inputRow}>
                <View style={styles.countryFlag}>
                  <Text style={styles.flagText}>🇮🇳</Text>
                  <Text style={styles.countryCode}>+91</Text>
                </View>
                <View style={styles.phoneDivider} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Phone Number"
                  placeholderTextColor={colors.textTertiary}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>

              <View style={styles.inputRow}>
                <EmailIcon size={18} color={colors.textMuted} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Email (Optional)"
                  placeholderTextColor={colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Specialties */}
            <View style={styles.card}>
              <View style={styles.sectionHeaderBetween}>
                <View style={styles.sectionHeaderRow}>
                  <ContentCutIcon size={20} color={colors.primary as string} />
                  <Text style={styles.sectionTitle}>Specialties</Text>
                </View>
                <Text style={styles.sectionHint}>Select all that apply</Text>
              </View>
              <View style={styles.chipRow}>
                {SPECIALTIES.map(s => {
                  const active = s !== '+ Custom' && specialties.includes(s);
                  return (
                    <Pressable
                      key={s}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => toggleSpecialty(s)}
                      android_ripple={null}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {s}
                      </Text>
                      {active && <CheckIcon size={12} color={colors.accent} />}
                    </Pressable>
                  );
                })}
                {/* Show custom specialties as chips */}
                {specialties
                  .filter(s => !SPECIALTIES.includes(s))
                  .map(s => (
                    <Pressable
                      key={s}
                      style={[styles.chip, styles.chipActive]}
                      onPress={() => setSpecialties(prev => prev.filter(x => x !== s))}
                      android_ripple={null}
                    >
                      <Text style={[styles.chipText, styles.chipTextActive]}>
                        {s}
                      </Text>
                      <CloseIcon size={12} color={colors.accent} />
                    </Pressable>
                  ))}
              </View>
              {/* Custom specialty text input */}
              {showCustomInput && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 }}>
                  <TextInput
                    style={[styles.textInput, { flex: 1 }]}
                    placeholder="Enter custom specialty"
                    placeholderTextColor={colors.textSecondary as string}
                    value={customSpecialty}
                    onChangeText={setCustomSpecialty}
                    autoFocus
                    onSubmitEditing={addCustomSpecialty}
                    returnKeyType="done"
                  />
                  <Pressable
                    style={[styles.chip, styles.chipActive, { paddingHorizontal: 16 }]}
                    onPress={addCustomSpecialty}
                  >
                    <Text style={[styles.chipText, styles.chipTextActive]}>Add</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => { setShowCustomInput(false); setCustomSpecialty(''); }}
                  >
                    <CloseIcon size={20} color={colors.textSecondary} />
                  </Pressable>
                </View>
              )}
            </View>

            {/* Experience & Bio */}
            <View style={styles.card}>
              <View style={styles.sectionHeaderRow}>
                <StarIcon size={20} color={colors.primary as string} />
                <Text style={styles.sectionTitle}>Experience & Bio</Text>
              </View>
              <View style={styles.expInputRow}>
                <TextInput
                  style={[styles.textInput, { flex: 1 }]}
                  placeholder="Years of Experience"
                  placeholderTextColor={colors.textTertiary}
                  value={experience}
                  onChangeText={setExperience}
                  keyboardType="numeric"
                  maxLength={2}
                />
                <Text style={styles.yearsSuffix}>YEARS</Text>
              </View>
              <View style={[styles.inputRow, { height: 80, alignItems: 'flex-start', paddingTop: 14 }]}>
                <TextInput
                  style={[styles.textInput, { textAlignVertical: 'top' }]}
                  placeholder="Short bio..."
                  placeholderTextColor={colors.textTertiary}
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </View>

            {/* Working Hours */}
            <View style={styles.card}>
              <View style={styles.sectionHeaderRow}>
                <ScheduleIcon size={20} color={colors.primary as string} />
                <Text style={styles.sectionTitle}>Working Hours</Text>
              </View>

              {/* Day Selector */}
              <View style={styles.dayRow}>
                {DAYS.map(d => {
                  const active = workDays.includes(d.key);
                  return (
                    <Pressable
                      key={d.key}
                      style={[styles.dayCircle, active && styles.dayCircleActive]}
                      onPress={() => toggleDay(d.key)}
                      android_ripple={null}
                    >
                      <Text style={[styles.dayText, active && styles.dayTextActive]}>
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Time Inputs */}
              <View style={styles.timeRow}>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>SHIFT START</Text>
                  <View style={styles.timeInput}>
                    <ScheduleIcon size={14} color={colors.textMuted} />
                    <TextInput
                      style={styles.timeValue}
                      value={startTime}
                      onChangeText={setStartTime}
                      placeholder="09:00"
                      placeholderTextColor={colors.textTertiary}
                    />
                  </View>
                </View>
                <Text style={styles.timeDash}>—</Text>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>SHIFT END</Text>
                  <View style={styles.timeInput}>
                    <ScheduleIcon size={14} color={colors.textMuted} />
                    <TextInput
                      style={styles.timeValue}
                      value={endTime}
                      onChangeText={setEndTime}
                      placeholder="19:00"
                      placeholderTextColor={colors.textTertiary}
                    />
                  </View>
                </View>
              </View>
            </View>

            <View style={{ height: 100 }} />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom CTA */}
      <View style={styles.bottomCta}>
        <Pressable
          onPress={handleSave}
          disabled={saving || !isValid}
          android_ripple={null}
          style={!isValid ? { opacity: 0.5 } : undefined}
        >
          <LinearGradient
            colors={[colors.primary as string, '#22d3ee']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.saveCta}
          >
            {saving ? (
              <ActivityIndicator color={colors.bgDark as string} />
            ) : (
              <>
                <CheckIcon size={18} color={colors.bgDark as string} />
                <Text style={styles.saveCtaText}>{isEditMode ? 'UPDATE BARBER' : 'SAVE BARBER'}</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => navigation.goBack()} android_ripple={null}>
          <Text style={styles.cancelText}>{t('common.cancel')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (colors: ReturnType<typeof import('../../hooks/useTheme').useTheme>['colors']) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 48, paddingBottom: 12, paddingHorizontal: spacing.lg,
    backgroundColor: colors.headerBg,
    borderBottomWidth: 1, borderBottomColor: colors.subtleBg,
  },
  headerBackBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.3 },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg },

  // ── Avatar ──
  avatarSection: { alignItems: 'center', paddingVertical: 24, gap: 10 },
  avatarWrapper: { position: 'relative' },
  avatarCircle: {
    width: 112, height: 112, borderRadius: 56,
    backgroundColor: colors.inputBg,
    borderWidth: 2, borderColor: colors.divider,
    borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primary as string, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15, shadowRadius: 20, elevation: 4,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 112, height: 112, borderRadius: 56,
  },
  editBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.primary as string,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 4, elevation: 4,
  },
  avatarHint: { fontSize: 13, fontWeight: '500', color: colors.primary as string },

  // ── Cards ──
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: 16, padding: 20, gap: 14,
    borderWidth: 1, borderColor: colors.subtleBorder,
    marginBottom: 16,
  },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  sectionHeaderBetween: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  sectionHint: { fontSize: 12, color: colors.textTertiary },

  // ── Inputs ──
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.inputBg, borderRadius: 12,
    height: 48, paddingHorizontal: 16, gap: 12,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  textInput: {
    flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '500',
  },
  expInputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.inputBg, borderRadius: 12,
    height: 48, paddingHorizontal: 16, gap: 12,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  yearsSuffix: {
    fontSize: 10, fontWeight: '800', color: colors.textTertiary,
    letterSpacing: 1.5,
  },

  // ── Phone ──
  countryFlag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flagText: { fontSize: 18 },
  countryCode: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  phoneDivider: { width: 1, height: 24, backgroundColor: colors.subtleFill },

  // ── Specialty Chips ──
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 9999, backgroundColor: colors.inputBg,
    borderWidth: 1, borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: colors.primary as string,
    borderColor: colors.primary as string,
    shadowColor: colors.primary as string, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4, shadowRadius: 15, elevation: 4,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.bgDark, fontWeight: '700' },

  // ── Day Circles ──
  dayRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    backgroundColor: colors.inputBg, borderRadius: 12, padding: 8,
  },
  dayCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.subtleBg,
    alignItems: 'center', justifyContent: 'center',
  },
  dayCircleActive: {
    backgroundColor: colors.primary as string,
    shadowColor: colors.primary as string, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 3,
  },
  dayText: { fontSize: 12, fontWeight: '700', color: colors.textTertiary },
  dayTextActive: { color: colors.bgDark },

  // ── Time ──
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timeBlock: { flex: 1, gap: 6 },
  timeLabel: {
    fontSize: 10, fontWeight: '800', color: colors.textTertiary,
    letterSpacing: 1, marginLeft: 4,
  },
  timeInput: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.inputBg, borderRadius: 12,
    height: 48, paddingHorizontal: 16,
  },
  timeValue: { flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  timeDash: { fontSize: 16, color: colors.textTertiary, fontWeight: '700', marginTop: 18 },

  // ── Bottom CTA ──
  bottomCta: {
    paddingHorizontal: spacing.lg, paddingBottom: 28, paddingTop: 16,
    backgroundColor: colors.headerBg,
    borderTopWidth: 1, borderTopColor: colors.subtleBg,
    gap: 10, alignItems: 'center',
  },
  saveCta: {
    height: 56, borderRadius: 9999, width: '100%' as any,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    minWidth: 300,
    shadowColor: colors.primary as string, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 20, elevation: 6,
  },
  saveCtaText: {
    fontSize: 15, fontWeight: '800', color: colors.bgDark, letterSpacing: 1,
  },
  cancelText: {
    fontSize: 14, fontWeight: '600', color: colors.textTertiary,
  },
});
