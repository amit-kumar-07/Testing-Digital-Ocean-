// ════════════════════════════════════════════════════════════
//  Request Leave Screen — Type picker, date range, reason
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
import Svg, { Path } from 'react-native-svg';
import { spacing, borderRadius } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
import { useTranslation } from '../../i18n';
import { LeaveType, API_ROUTES } from '@quick-cuts/shared';
import { apiClient } from '../../services/api';

// ─── Icons ───────────────────────────────────────────────
const BackIcon = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CalendarIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 4H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zM16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const AlertIcon = ({ size = 18, color = '#fbbf24' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CheckIcon = ({ size = 20, color = '#121212' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// ─── Leave type options ─────────────────────────────────
const LEAVE_TYPES = [
  { key: LeaveType.SICK, label: 'Sick Leave', icon: '🤒', desc: 'Medical or health reasons' },
  { key: LeaveType.PERSONAL, label: 'Personal', icon: '👤', desc: 'Personal errands' },
  { key: LeaveType.VACATION, label: 'Vacation', icon: '🏖️', desc: 'Planned time off' },
  { key: LeaveType.EMERGENCY, label: 'Emergency', icon: '🚨', desc: 'Urgent situations' },
  { key: LeaveType.OTHER, label: 'Other', icon: '📋', desc: 'Specify in reason' },
];

const RequestLeaveScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const [leaveType, setLeaveType] = useState<LeaveType | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [hasConflict] = useState(false); // TODO: check from API

  const canSubmit = leaveType !== null && startDate.length >= 10 && endDate.length >= 10;

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    try {
      await apiClient.post(API_ROUTES.MY_SALON_LEAVE, {
        type: leaveType,
        startDate,
        endDate,
        reason: reason.trim() || undefined,
      });
      await dialog.alert({
        title: 'Leave Requested',
        message: 'Your leave request has been submitted for approval.',
        variant: 'success',
      });
      navigation.goBack();
    } catch (err: any) {
      dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Failed to submit leave request', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }, [canSubmit, submitting, leaveType, startDate, endDate, reason, navigation, dialog]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* ─── Header ─────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <BackIcon color={colors.textPrimary as string} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('leave.requestLeave')}</Text>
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
        {/* ─── Leave Type ───────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Leave Type</Text>
          <View style={styles.typeGrid}>
            {LEAVE_TYPES.map(t => (
              <TouchableOpacity
                key={t.key}
                style={[styles.typeCard, leaveType === t.key && styles.typeCardActive]}
                onPress={() => setLeaveType(t.key)}
              >
                <Text style={styles.typeEmoji}>{t.icon}</Text>
                <Text style={[styles.typeLabel, leaveType === t.key && styles.typeLabelActive]}>
                  {t.label}
                </Text>
                <Text style={styles.typeDesc}>{t.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ─── Date Range ───────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <CalendarIcon />
            <Text style={styles.sectionTitle}>Date Range</Text>
          </View>

          <View style={styles.dateRow}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>{t('leave.startDate')}</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textTertiary}
                value={startDate}
                onChangeText={setStartDate}
              />
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.fieldLabel}>{t('leave.endDate')}</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textTertiary}
                value={endDate}
                onChangeText={setEndDate}
              />
            </View>
          </View>

          {startDate && endDate && (
            <View style={styles.durationRow}>
              <Text style={styles.durationText}>
                Duration: {Math.max(1, Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1)} day(s)
              </Text>
            </View>
          )}
        </View>

        {/* ─── Conflict Warning ──────────────── */}
        {hasConflict && (
          <View style={styles.conflictBanner}>
            <AlertIcon />
            <View style={{ flex: 1 }}>
              <Text style={styles.conflictTitle}>Scheduling Conflict</Text>
              <Text style={styles.conflictDesc}>
                You have 3 bookings on this date. They will need to be reassigned.
              </Text>
            </View>
          </View>
        )}

        {/* ─── Reason ───────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {t('leave.reason')} <Text style={{ color: colors.divider, fontWeight: '400' }}>(Optional)</Text>
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Brief reason for leave request..."
            placeholderTextColor={colors.textTertiary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={reason}
            onChangeText={setReason}
          />
        </View>

        {/* Leave Balance hint */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceTitle}>Leave Info</Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, textAlign: 'center', paddingVertical: 8 }}>
            Your leave request will be sent to the salon owner for approval.
          </Text>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
      </KeyboardAvoidingView>

      {/* ─── Submit Button ──────────────────── */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          activeOpacity={0.85}
          disabled={!canSubmit}
        >
          <LinearGradient
            colors={canSubmit ? [colors.primary, '#00c4d4'] : [colors.subtleFill, colors.subtleBg]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.submitGradient}
          >
            <CheckIcon color={(canSubmit ? colors.bgDark : colors.textTertiary) as string} />
            <Text style={[styles.submitText, !canSubmit && { color: colors.textTertiary }]}>
              {t('leave.requestLeave')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ─── Styles ─────────────────────────────────────────────
const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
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
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },

  // Leave Types
  typeGrid: {
    gap: spacing.sm,
  },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.subtleBg,
  },
  typeCardActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(60,188,176,0.08)',
  },
  typeEmoji: {
    fontSize: 24,
  },
  typeLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  typeLabelActive: {
    color: colors.primary,
  },
  typeDesc: {
    fontSize: 12,
    color: colors.textTertiary,
  },

  // Fields
  field: {
    gap: spacing.xs + 2,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textTertiary,
    letterSpacing: 0.5,
    marginLeft: 2,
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
    height: 100,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  durationRow: {
    backgroundColor: 'rgba(60,188,176,0.08)',
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    alignItems: 'center',
  },
  durationText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },

  // Conflict
  conflictBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: 'rgba(251,191,36,0.1)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.2)',
  },
  conflictTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fbbf24',
  },
  conflictDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Balance
  balanceCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    gap: spacing.md,
  },
  balanceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  balanceLabel: {
    fontSize: 12,
    color: colors.textTertiary,
    fontWeight: '500',
  },
  balanceDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.subtleFill,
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
  },
  submitBtn: {
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: borderRadius.pill,
    gap: spacing.sm,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.bgDark,
    letterSpacing: 0.5,
  },
});

export default RequestLeaveScreen;
