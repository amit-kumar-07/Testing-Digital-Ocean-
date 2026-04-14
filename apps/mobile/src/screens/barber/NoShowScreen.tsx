// ════════════════════════════════════════════════════════════
//  Mark as No-Show Screen — Matches b_40_mark_as_no-show_screen
//  Profile, warning banner, fee toggle, block checkbox, confirm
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
  TextInput,
  Switch,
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

const WarningIcon = ({ size = 22, color = '#F59E0B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill={color} />
  </Svg>
);

const PersonOffIcon = ({ size = 22, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M8.65 5.82a3.999 3.999 0 115.53 5.53L8.65 5.82zM20 17.17c-.02-1.1-.63-2.11-1.76-2.67A12.66 12.66 0 0014 13.05l6 6v-1.88zM1.39 4.22l2.27 2.27A3.98 3.98 0 004 8c0 2.21 1.79 4 4 4 .54 0 1.05-.12 1.52-.31l1.47 1.47A10.5 10.5 0 004 15c-2.67 0-8 1.34-8 4v2h14.17l3.61 3.61 1.41-1.41L2.81 2.81 1.39 4.22z" fill={color} />
  </Svg>
);

const CalendarIcon = ({ size = 16, color = 'rgba(148,163,184,0.6)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z" fill={color} />
  </Svg>
);

const ScissorsIcon = ({ size = 16, color = '#06d0f9' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" fill={color} />
  </Svg>
);

const CheckIcon = ({ size = 18, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill={color} />
  </Svg>
);

// ─── Types ────────────────────────────────────────────────

interface NoShowParams {
  customer: {
    id: string;
    customerName: string;
    serviceName: string;
    avatarUrl: string;
    type?: string;
    scheduledAt?: string;
    estimatedWaitMinutes?: number;
  };
  source: 'queue' | 'next-customer';
}

// ─── Component ────────────────────────────────────────────

const NoShowScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: NoShowParams }, 'params'>>();

  const { customer, source } = route.params ?? {};
  const cust = customer ?? {
    id: '0',
    customerName: 'Customer',
    serviceName: 'Service',
    avatarUrl: 'https://ui-avatars.com/api/?name=Customer&background=1a3a3f&color=3cbcb0&size=150',
    type: QueueEntryType.WALK_IN,
  };

  const { apiMarkNoShow } = useQueueStore();
  const salonId = useSalonStore(s => s.salon?.id);
  const [applyFee, setApplyFee] = useState(true);
  const [feeAmount, setFeeAmount] = useState('250');
  const [blockBookings, setBlockBookings] = useState(false);

  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const s = useMemo(() => createStyles(colors), [colors]);

  const handleConfirmNoShow = useCallback(() => {
    if (salonId) {
      apiMarkNoShow(salonId, cust.id);
    }
    (navigation as any).replace(Routes.BARBER.CONFIRM_NO_SHOW, {
      customer: cust,
      feeApplied: applyFee,
      feeAmount: applyFee ? feeAmount : '0',
      blocked: blockBookings,
      source,
    });
  }, [cust, navigation, applyFee, feeAmount, blockBookings, source, salonId, apiMarkNoShow]);

  const handleCancel = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const firstName = cust.customerName.split(' ')[0];

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgPrimary} />

      {/* Ambient glows */}
      <View style={s.ambientGlowCyan} />
      <View style={s.ambientGlowRed} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.closeBtn} onPress={handleCancel} activeOpacity={0.7}>
          <CloseIcon size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{t('noShow.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Main Content */}
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Section */}
        <View style={s.profileArea}>
          <View style={s.avatarGlow} />
          <Image source={{ uri: cust.avatarUrl || undefined }} style={s.avatar} />
          <Text style={s.custName}>{cust.customerName}</Text>
          <View style={s.servicePill}>
            <ScissorsIcon size={16} color="#06d0f9" />
            <Text style={s.serviceText}>{cust.serviceName}</Text>
          </View>
          {cust.scheduledAt && (
            <View style={s.schedRow}>
              <CalendarIcon size={16} color="rgba(148,163,184,0.6)" />
              <Text style={s.schedText}>
                Today, {new Date(String(cust.scheduledAt).replace('Z', '')).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          )}
        </View>

        {/* Warning Banner */}
        <View style={s.warningBanner}>
          <WarningIcon size={22} color="#F59E0B" />
          <Text style={s.warningText}>
            Are you sure you want to mark <Text style={s.warningBold}>{firstName}</Text> as a No-Show?
            This will be recorded in their history and may affect their reliability score.
          </Text>
        </View>

        {/* Fee Toggle Panel */}
        <View style={s.glassPanel}>
          <View style={s.panelRow}>
            <View style={s.panelLabel}>
              <Text style={s.panelTitle}>{t('noShow.chargeFee')}</Text>
              <Text style={s.panelSub}>Charge client for missed appointment</Text>
            </View>
            <Switch
              value={applyFee}
              onValueChange={setApplyFee}
              trackColor={{ false: isDark ? 'rgba(39,55,58,1)' : '#D1D5DB', true: colors.primary }}
              thumbColor="#fff"
            />
          </View>

          {applyFee && (
            <View style={s.feeInputArea}>
              <View style={s.feeInputRow}>
                <Text style={s.feeLabel}>{t('noShow.fee')}</Text>
              </View>
              <View style={s.feeInputWrap}>
                <Text style={s.feeCurrency}>₹</Text>
                <TextInput
                  style={s.feeInput}
                  value={feeAmount}
                  onChangeText={setFeeAmount}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>
          )}
        </View>

        {/* Block Future Bookings */}
        <TouchableOpacity
          style={s.blockPanel}
          onPress={() => setBlockBookings(!blockBookings)}
          activeOpacity={0.8}
        >
          <View style={s.blockInfo}>
            <Text style={[s.blockTitle, blockBookings && { color: '#EF4444' }]}>{t('noShow.blockCustomer')}</Text>
            <Text style={s.blockSub}>Prevent client from booking online</Text>
          </View>
          <View style={[s.checkbox, blockBookings && s.checkboxActive]}>
            {blockBookings && <CheckIcon size={16} color="#fff" />}
          </View>
        </TouchableOpacity>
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
            <TouchableOpacity style={s.confirmBtn} onPress={handleConfirmNoShow} activeOpacity={0.85}>
              <LinearGradient
                colors={['#DC2626', '#B91C1C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.confirmGrad}
              >
                <PersonOffIcon size={22} color="#fff" />
                <Text style={s.confirmBtnText}>{t('noShow.confirm')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    </View>
  );
};

export default NoShowScreen;

// ═══════════════════════════════════════════════════════════

const createStyles = (colors: any) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgPrimary },
  ambientGlowCyan: {
    position: 'absolute', top: -60, right: -100,
    width: 350, height: 350, borderRadius: 175,
    backgroundColor: 'rgba(6,208,249,0.04)',
  },
  ambientGlowRed: {
    position: 'absolute', bottom: -60, left: -100,
    width: 280, height: 280, borderRadius: 140,
    backgroundColor: 'rgba(220,38,38,0.03)',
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
    flex: 1, textAlign: 'center',
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 140 },

  // Profile
  profileArea: { alignItems: 'center', marginBottom: 28 },
  avatarGlow: {
    position: 'absolute', top: -20, width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(6,208,249,0.06)',
  },
  avatar: {
    width: 120, height: 120, borderRadius: 60, marginBottom: 16,
    borderWidth: 4, borderColor: colors.bgPrimary,
  },
  custName: {
    fontSize: 28, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5, marginBottom: 10, textAlign: 'center',
  },
  servicePill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(6,208,249,0.08)', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, borderColor: 'rgba(6,208,249,0.2)',
  },
  serviceText: { fontSize: 14, fontWeight: '700', color: '#06d0f9' },
  schedRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10,
  },
  schedText: { fontSize: 13, fontWeight: '500', color: colors.textMuted },

  // Warning
  warningBanner: {
    flexDirection: 'row', gap: 12, alignItems: 'flex-start',
    backgroundColor: 'rgba(245,158,11,0.06)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.15)',
    borderRadius: 16, padding: 16, marginBottom: 24,
  },
  warningText: { flex: 1, fontSize: 14, fontWeight: '500', color: colors.textSecondary, lineHeight: 22 },
  warningBold: { color: colors.textPrimary, fontWeight: '700' },

  // Glass panel
  glassPanel: {
    backgroundColor: colors.subtleBg, borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: colors.subtleBg, marginBottom: 16,
    overflow: 'hidden',
  },
  panelRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  panelLabel: { flex: 1, paddingRight: 12 },
  panelTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  panelSub: { fontSize: 12, fontWeight: '500', color: colors.textMuted },

  // Fee input
  feeInputArea: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.subtleBg },
  feeInputRow: { marginBottom: 8 },
  feeLabel: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginLeft: 2 },
  feeInputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.subtleBg, borderWidth: 1, borderColor: colors.subtleBorder,
    borderRadius: 14, paddingHorizontal: 16,
  },
  feeCurrency: { fontSize: 18, fontWeight: '600', color: colors.textMuted, marginRight: 4 },
  feeInput: {
    flex: 1, fontSize: 18, fontWeight: '700', color: colors.textPrimary, paddingVertical: 14,
  },

  // Block
  blockPanel: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.subtleBg, borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  blockInfo: { flex: 1, paddingRight: 12 },
  blockTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  blockSub: { fontSize: 12, fontWeight: '500', color: colors.textMuted },
  checkbox: {
    width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.subtleBorder,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxActive: { backgroundColor: '#EF4444', borderColor: '#EF4444' },

  // Footer
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  footerGrad: { paddingTop: 32, paddingHorizontal: 24, paddingBottom: 8 },
  footerRow: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.inactiveStars,
  },
  cancelText: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  confirmBtn: {
    flex: 1.5, height: 56, borderRadius: 28, overflow: 'hidden',
    shadowColor: '#DC2626', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 16, elevation: 8,
  },
  confirmGrad: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  confirmBtnText: { fontSize: 16, fontWeight: '800', color: '#FFF' },
});
