// ════════════════════════════════════════════════════════════
//  Add Staff / Barber Screen — Matches Stitch b_13 design
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { spacing, borderRadius, typography } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { StaffRole } from '@quick-cuts/shared';
import { useSalonStore } from '../../stores/salon.store';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

// ─── Icons ───────────────────────────────────────────────
const BackIcon = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CameraIcon = ({ size = 28, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="13" r="4" stroke={color} strokeWidth={1.5} />
  </Svg>
);

const PersonIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ScissorsIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const AwardIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 15a7 7 0 100-14 7 7 0 000 14zM8.21 13.89L7 23l5-3 5 3-1.21-9.12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ClockIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" stroke={color} strokeWidth={2} />
    <Path d="M12 6v6l4 2" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const CheckIcon = ({ size = 20, color = '#121212' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// ─── Specialty options ──────────────────────────────────
const SPECIALTIES = ['Fades', 'Beard Trims', 'Hot Shaves', 'Scissors Cut', 'Hair Coloring'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const ROLES = [
  { key: StaffRole.BARBER, label: 'Barber' },
  { key: StaffRole.MANAGER, label: 'Manager' },
];

const AddStaffScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  // form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>(StaffRole.BARBER);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [yearsExp, setYearsExp] = useState('');
  const [bio, setBio] = useState('');
  const [workingDays, setWorkingDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');

  const toggleSpecialty = (s: string) => {
    setSelectedSpecialties(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s],
    );
  };

  const toggleDay = (d: string) => {
    setWorkingDays(prev =>
      prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d],
    );
  };

  const [saving, setSaving] = useState(false);

  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleSave = useCallback(async () => {
    if (!fullName.trim()) {
      dialog.alert({ title: 'Missing Info', message: 'Please enter the staff member name.', variant: 'warning' });
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const nameParts = fullName.trim().split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || undefined;
      await useSalonStore.getState().addStaffBarber({
        firstName,
        lastName,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        bio: bio.trim() || undefined,
        yearsOfExperience: yearsExp ? parseInt(yearsExp, 10) : undefined,
        specialties: selectedSpecialties.length > 0 ? selectedSpecialties : undefined,
        workingDays: workingDays.length > 0 ? workingDays : undefined,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
      });
      dialog.alert({ title: 'Success', message: 'Staff member added successfully!', variant: 'success' }).then(() => {
        navigation.goBack();
      });
    } catch (err: any) {
      dialog.alert({ title: 'Error', message: err.message || 'Failed to add staff member', variant: 'error' });
    } finally {
      setSaving(false);
    }
  }, [fullName, phone, email, bio, yearsExp, selectedSpecialties, workingDays, startTime, endTime, saving, navigation]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* ─── Header ─────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <BackIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('staffMgmt.addStaff')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ─── Photo Upload ─────────────────── */}
        <View style={styles.photoSection}>
          <TouchableOpacity style={styles.photoCircle} activeOpacity={0.7}>
            <CameraIcon />
            <View style={styles.photoEditBadge}>
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke={colors.bgDark} strokeWidth={2.5} strokeLinecap="round" />
                <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke={colors.bgDark} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          </TouchableOpacity>
          <Text style={styles.photoHint}>Tap to upload photo</Text>
        </View>

        {/* ─── Personal Details ──────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <PersonIcon />
            <Text style={styles.sectionTitle}>Personal Details</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>FULL NAME</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Michael Scott"
              placeholderTextColor={colors.textTertiary}
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>PHONE NUMBER</Text>
            <View style={styles.phoneRow}>
              <View style={styles.phonePrefix}>
                <Text style={styles.phonePrefixText}>🇮🇳 +91</Text>
              </View>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="99000 00000"
                placeholderTextColor={colors.textTertiary}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. michael@quickcuts.com"
              placeholderTextColor={colors.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>ROLE</Text>
            <View style={styles.roleRow}>
              {ROLES.map(r => (
                <TouchableOpacity
                  key={r.key}
                  style={[styles.roleChip, role === r.key && styles.roleChipActive]}
                  onPress={() => setRole(r.key)}
                >
                  <Text style={[styles.roleChipText, role === r.key && styles.roleChipTextActive]}>
                    {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* ─── Specialties ──────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ScissorsIcon />
            <Text style={styles.sectionTitle}>Specialties</Text>
            <Text style={styles.sectionHint}>Select all that apply</Text>
          </View>

          <View style={styles.specialtyGrid}>
            {SPECIALTIES.map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.specialtyChip, selectedSpecialties.includes(s) && styles.specialtyChipActive]}
                onPress={() => toggleSpecialty(s)}
              >
                <Text style={[styles.specialtyChipText, selectedSpecialties.includes(s) && styles.specialtyChipTextActive]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ─── Experience & Bio ──────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AwardIcon />
            <Text style={styles.sectionTitle}>Experience & Bio</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>YEARS OF EXPERIENCE</Text>
            <View style={styles.expInputWrap}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="0"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                value={yearsExp}
                onChangeText={setYearsExp}
              />
              <Text style={styles.expSuffix}>YEARS</Text>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>
              BIO / DESCRIPTION <Text style={{ color: colors.divider }}>(Optional)</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Write a short bio about the barber..."
              placeholderTextColor={colors.textTertiary}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              value={bio}
              onChangeText={setBio}
            />
          </View>
        </View>

        {/* ─── Working Hours ─────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ClockIcon />
            <Text style={styles.sectionTitle}>Working Hours</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>WORKING DAYS</Text>
            <View style={styles.daysRow}>
              {DAYS.map((d, i) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.dayCircle, workingDays.includes(d) && styles.dayCircleActive]}
                  onPress={() => toggleDay(d)}
                >
                  <Text style={[styles.dayText, workingDays.includes(d) && styles.dayTextActive]}>
                    {DAY_LABELS[i]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.timeRow}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>SHIFT START</Text>
              <TextInput
                style={styles.input}
                placeholder="09:00"
                placeholderTextColor={colors.textTertiary}
                value={startTime}
                onChangeText={setStartTime}
              />
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>SHIFT END</Text>
              <TextInput
                style={styles.input}
                placeholder="17:00"
                placeholderTextColor={colors.textTertiary}
                value={endTime}
                onChangeText={setEndTime}
              />
            </View>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
      </KeyboardAvoidingView>

      {/* ─── Bottom CTA ─────────────────────── */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
          <LinearGradient
            colors={[colors.primary, '#00c4d4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.saveBtnGradient}
          >
            <CheckIcon />
            <Text style={styles.saveBtnText}>SAVE BARBER</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancelText}>{t('common.cancel')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ─── Styles ─────────────────────────────────────────────
const createStyles = (colors: ReturnType<typeof import('../../hooks/useTheme').useTheme>['colors']) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  content: {
    padding: spacing.md,
    gap: spacing.lg,
  },

  // Photo
  photoSection: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  photoCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: colors.bgSurface,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoHint: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.primary,
  },

  // Sections
  section: {
    backgroundColor: colors.subtleBg,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionHint: {
    fontSize: 12,
    color: colors.textTertiary,
    marginLeft: 'auto',
  },

  // Fields
  field: {
    gap: spacing.xs + 2,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
    marginLeft: 2,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.md,
    height: 48,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  textArea: {
    height: 90,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },

  // Phone
  phoneRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  phonePrefix: {
    width: 80,
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  phonePrefixText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },

  // Role
  roleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  roleChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  roleChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  roleChipTextActive: {
    color: colors.bgDark,
  },

  // Specialties
  specialtyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  specialtyChip: {
    backgroundColor: colors.bgSurface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  specialtyChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  specialtyChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  specialtyChipTextActive: {
    color: colors.bgDark,
    fontWeight: '700',
  },

  // Experience
  expInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expSuffix: {
    position: 'absolute',
    right: 16,
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 1,
  },

  // Working days
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleActive: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
  },
  dayTextActive: {
    color: colors.bgDark,
  },

  // Time
  timeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    backgroundColor: colors.headerBg,
    borderTopWidth: 1,
    borderTopColor: colors.subtleBg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  saveBtn: {
    width: '100%',
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
  },
  saveBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: borderRadius.pill,
    gap: spacing.sm,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.bgDark,
    letterSpacing: 0.5,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textTertiary,
    paddingVertical: spacing.sm,
  },
});

export default AddStaffScreen;
