// ════════════════════════════════════════════════════════════
//  Skip Customer Screen — Matches b_41_skip_customer_screen
//  Glass card profile, reason dropdown, cancel/confirm footer
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { QueueEntryStatus, QueueEntryType } from '@quick-cuts/shared';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { Routes } from '../../navigation/routes';
import { useQueueStore } from '../../stores/queue.store';
import { useSalonStore } from '../../stores/salon.store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Icons ────────────────────────────────────────────────

const CloseIcon = ({ size = 24, color = 'rgba(255,255,255,0.8)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill={color} />
  </Svg>
);

const ScheduleIcon = ({ size = 16, color = '#F59E0B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 22q-2.075 0-3.9-.788-1.825-.787-3.175-2.137-1.35-1.35-2.137-3.175Q2 14.075 2 12t.788-3.9q.787-1.825 2.137-3.175 1.35-1.35 3.175-2.138Q9.925 2 12 2t3.9.787q1.825.788 3.175 2.138 1.35 1.35 2.137 3.175Q22 9.925 22 12t-.788 3.9q-.787 1.825-2.137 3.175-1.35 1.35-3.175 2.137Q14.075 22 12 22Zm2.8-4.8 1.4-1.4-3.2-3.2V7h-2v5.4Z" fill={color} />
  </Svg>
);

const ScissorsIcon = ({ size = 18, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" fill={color} />
  </Svg>
);

const SkipNextIcon = ({ size = 22, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" fill={color} />
  </Svg>
);

const ChevronDownIcon = ({ size = 22, color = 'rgba(148,163,184,0.6)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 10l5 5 5-5z" fill={color} />
  </Svg>
);

// ─── Types ────────────────────────────────────────────────

interface SkipParams {
  customer: {
    id: string;
    customerName: string;
    serviceName: string;
    avatarUrl: string;
    type?: string;
    scheduledAt?: string;
    estimatedWaitMinutes?: number;
  };
  source: 'queue' | 'next-customer'; // where we came from
}

const SKIP_REASONS = [
  { label: 'Customer arrived late', value: 'late' },
  { label: 'Customer requested later slot', value: 'request' },
  { label: 'Barber unavailable', value: 'unavailable' },
  { label: 'Other', value: 'other' },
];

// ─── Component ────────────────────────────────────────────

const SkipCustomerScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: SkipParams }, 'params'>>();

  const { customer, source } = route.params ?? {};
  const cust = customer ?? {
    id: '0',
    customerName: 'Customer',
    serviceName: 'Service',
    avatarUrl: 'https://ui-avatars.com/api/?name=Customer&background=1a3a3f&color=3cbcb0&size=150',
    type: QueueEntryType.WALK_IN,
  };

  const { apiSkipCustomer } = useQueueStore();
  const salonId = useSalonStore(s => s.salon?.id);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [showReasonPicker, setShowReasonPicker] = useState(false);

  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const s = useMemo(() => createStyles(colors), [colors]);

  const selectedLabel = SKIP_REASONS.find(r => r.value === selectedReason)?.label;

  const handleConfirmSkip = useCallback(() => {
    const reason = selectedLabel || 'No reason specified';
    if (salonId) {
      apiSkipCustomer(salonId, cust.id, reason);
    }
    (navigation as any).replace(Routes.BARBER.CONFIRM_SKIP, {
      customer: cust,
      reason,
      source,
    });
  }, [cust, navigation, selectedLabel, source, salonId, apiSkipCustomer]);

  const handleCancel = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const typeLabel = cust.type === QueueEntryType.BOOKING ? 'APT' : 'WALK-IN';
  const typeColor = cust.type === QueueEntryType.BOOKING ? '#06d0f9' : '#22c55e';

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgPrimary} />

      {/* Ambient glow */}
      <View style={s.ambientGlow} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.closeBtn} onPress={handleCancel} activeOpacity={0.7}>
          <CloseIcon size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{t('skipCustomer.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Main Content */}
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card (glass) */}
        <View style={s.profileCard}>
          <View style={s.profileGlow} />
          <View style={s.avatarRow}>
            <Image source={{ uri: cust.avatarUrl || undefined }} style={s.avatar} />
            <View style={s.scheduleBadge}>
              <ScheduleIcon size={14} color="#F59E0B" />
            </View>
          </View>
          <Text style={s.custName}>{cust.customerName}</Text>
          <View style={[s.servicePill, { borderColor: `${typeColor}33` }]}>
            <ScissorsIcon size={16} color={typeColor} />
            <Text style={[s.serviceText, { color: typeColor }]}>{cust.serviceName}</Text>
          </View>
          {cust.type && (
            <View style={[s.typeBadge, { backgroundColor: `${typeColor}15`, borderColor: `${typeColor}30` }]}>
              <Text style={[s.typeText, { color: typeColor }]}>{typeLabel}</Text>
            </View>
          )}
        </View>

        {/* Confirmation text */}
        <View style={s.textBlock}>
          <Text style={s.confirmText}>
            Are you sure you want to skip{' '}
            <Text style={s.confirmBold}>{cust.customerName}</Text>?{' '}
            They will remain in the queue but their turn will be moved to the end.
          </Text>
        </View>

        {/* Reason Selector */}
        <View style={s.reasonSection}>
          <Text style={s.reasonLabel}>{t('skipCustomer.reason')}</Text>
          <TouchableOpacity
            style={s.reasonSelector}
            onPress={() => setShowReasonPicker(!showReasonPicker)}
            activeOpacity={0.8}
          >
            <Text style={[s.reasonSelectedText, !selectedReason && { color: colors.textMuted }]}>
              {selectedLabel || t('skipCustomer.selectReason')}
            </Text>
            <ChevronDownIcon size={22} />
          </TouchableOpacity>

          {showReasonPicker && (
            <View style={s.reasonDropdown}>
              {SKIP_REASONS.map(reason => (
                <TouchableOpacity
                  key={reason.value}
                  style={[s.reasonOption, selectedReason === reason.value && s.reasonOptionActive]}
                  onPress={() => {
                    setSelectedReason(reason.value);
                    setShowReasonPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[s.reasonOptionText, selectedReason === reason.value && s.reasonOptionTextActive]}>
                    {reason.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
        <LinearGradient
          colors={['transparent', colors.bgPrimary, colors.bgPrimary]}
          style={s.footerGrad}
        >
          <View style={s.footerRow}>
            <TouchableOpacity style={s.cancelBtn} onPress={handleCancel} activeOpacity={0.8}>
              <Text style={s.cancelText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.confirmBtn} onPress={handleConfirmSkip} activeOpacity={0.85}>
              <LinearGradient
                colors={['#F59E0B', '#D97706']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.confirmGrad}
              >
                <Text style={s.confirmBtnText}>{t('skipCustomer.confirm')}</Text>
                <SkipNextIcon size={22} color="#000" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    </View>
  );
};

export default SkipCustomerScreen;

// ═══════════════════════════════════════════════════════════

const createStyles = (colors: any) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  ambientGlow: {
    position: 'absolute', top: 80, left: '50%', marginLeft: -130,
    width: 260, height: 260, borderRadius: 130,
    backgroundColor: 'rgba(245,158,11,0.08)',
    transform: [{ scale: 1.2 }],
  },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  closeBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.subtleBorder,
  },
  headerTitle: {
    fontSize: 18, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2,
    flex: 1, textAlign: 'center', marginRight: 0,
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 120 },

  // Profile card
  profileCard: {
    alignItems: 'center', padding: 24, borderRadius: 24,
    backgroundColor: colors.subtleBg,
    borderWidth: 1, borderColor: colors.subtleBg,
    overflow: 'hidden', marginBottom: 24,
  },
  profileGlow: {
    position: 'absolute', top: -40, left: '50%', marginLeft: -100,
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(245,158,11,0.06)',
  },
  avatarRow: { position: 'relative', marginBottom: 16 },
  avatar: {
    width: 120, height: 120, borderRadius: 60,
    borderWidth: 4, borderColor: colors.subtleBg,
  },
  scheduleBadge: {
    position: 'absolute', bottom: 2, right: 2,
    width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F59E0B', borderWidth: 4, borderColor: colors.bgPrimary,
  },
  custName: {
    fontSize: 28, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5, marginBottom: 10, textAlign: 'center',
  },
  servicePill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(60,188,176,0.08)', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1,
  },
  serviceText: { fontSize: 14, fontWeight: '700' },
  typeBadge: {
    marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1,
  },
  typeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },

  // Text
  textBlock: { marginBottom: 24 },
  confirmText: { fontSize: 15, fontWeight: '500', color: colors.textMuted, lineHeight: 24, textAlign: 'center' },
  confirmBold: { color: colors.textPrimary, fontWeight: '700' },

  // Reason
  reasonSection: { marginBottom: 24 },
  reasonLabel: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginLeft: 2 },
  reasonSelector: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.subtleBg, borderWidth: 1, borderColor: colors.subtleBorder,
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 16,
  },
  reasonSelectedText: { fontSize: 15, fontWeight: '600', color: colors.textPrimary, flex: 1 },
  reasonDropdown: {
    marginTop: 8, borderRadius: 14, overflow: 'hidden',
    backgroundColor: colors.subtleBg, borderWidth: 1, borderColor: colors.subtleBorder,
  },
  reasonOption: {
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.subtleBg,
  },
  reasonOptionActive: { backgroundColor: 'rgba(245,158,11,0.08)' },
  reasonOptionText: { fontSize: 15, fontWeight: '500', color: colors.textSecondary },
  reasonOptionTextActive: { color: '#F59E0B', fontWeight: '700' },

  // Footer
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  footerGrad: { paddingTop: 32, paddingHorizontal: 24, paddingBottom: 8 },
  footerRow: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.inactiveStars,
  },
  cancelText: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  confirmBtn: { flex: 2, height: 56, borderRadius: 28, overflow: 'hidden' },
  confirmGrad: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  confirmBtnText: { fontSize: 16, fontWeight: '800', color: '#000' },
});
