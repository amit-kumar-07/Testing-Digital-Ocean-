// ════════════════════════════════════════════════════════════
//  Confirm Booking Screen — c_9 HTML reference
// ════════════════════════════════════════════════════════════

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  ActivityIndicator,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, useRoute, CommonActions } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { createBooking, joinQueue } from '../../services/customer.api';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

// ─── Palette ──────────────────────────────────────────────
const DARK = {
  bg: '#0a0e1a',
  surface: '#1c2527',
  primary: '#13c8ec',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  yellow400: '#facc15',
  red400: '#f87171',
  white3: 'rgba(255,255,255,0.05)',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
  white15: 'rgba(255,255,255,0.15)',
  white20: 'rgba(255,255,255,0.2)',
  bottomBarBg: 'rgba(10,14,26,0.97)',
};

// ─── SVG Icons ────────────────────────────────────────────
const BackIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);
const LocationIcon = ({ size = 16, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
  </Svg>
);
const QueueIcon = ({ size = 20, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M1 20v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.55-.775 3.15-1.163Q7.35 13 9 13t3.25.387q1.6.388 3.15 1.163.725.375 1.163 1.087Q17 16.35 17 17.2V20H1Zm18 0v-3q0-1.1-.612-2.113-.613-1.012-1.738-1.737 1.275.15 2.4.513 1.125.362 2.1.862.9.45 1.375 1.113Q23 16.3 23 17v3h-4ZM9 12q-1.65 0-2.825-1.175Q5 9.65 5 8q0-1.65 1.175-2.825Q7.35 4 9 4q1.65 0 2.825 1.175Q13 6.35 13 8q0 1.65-1.175 2.825Q10.65 12 9 12Z" />
  </Svg>
);
const CreditCardIcon = ({ size = 22, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" />
  </Svg>
);
const InfoIcon = ({ size = 18, color = DARK.yellow400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
  </Svg>
);
const BlockIcon = ({ size = 18, color = DARK.red400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z" />
  </Svg>
);
const EventBusyIcon = ({ size = 18, color = DARK.gray400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9.29 17.47L12 14.76l2.71 2.71 1.06-1.06L13.06 13.7l2.71-2.71-1.06-1.06L12 12.64 9.29 9.93 8.24 10.99l2.71 2.71-2.71 2.71 1.05 1.06z" />
  </Svg>
);
const CheckCircleIcon = ({ size = 20, color = DARK.bg }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
  </Svg>
);

// ════════════════════════════════════════════════════════════
export default function ConfirmBookingScreen() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const dialog = useDialog();
  const st = useMemo(() => createSt(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();

  const salon = route.params?.salon ?? { name: 'Salon' };
  const services = route.params?.services ?? [];
  const barber = route.params?.barber ?? { name: 'Any Available' };
  const mode = route.params?.mode ?? 'schedule';
  const time = route.params?.time ?? '11:30';
  const totalPrice = route.params?.totalPrice ?? 0;
  const dateLabel = route.params?.dateLabel ?? '';
  // ISO date for API call (fallback to today if not provided)
  const isoDate = route.params?.isoDate ?? new Date().toISOString().split('T')[0];

  const taxes = Math.round(totalPrice * 0.06);
  const grandTotal = totalPrice + taxes;
  const serviceNames = services.map((s: any) => s.name).join(', ');
  const today = new Date();

  const getOrdinalSuffix = (num: number) => {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = num % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  };

  const queuePosition = (salon.waitCount ?? 2) + 1;
  const [confirming, setConfirming] = useState(false);

  const handleConfirmBook = async () => {
    setConfirming(true);
    try {
      const serviceId = services[0]?.id;
      const allServiceIds = services.map((s: any) => s.id);
      
      if (mode === 'live') {
        // Live queue: just create queue entry (no booking yet)
        const res = await joinQueue({
          salonId: salon.id || '',
          barberId: barber.id || undefined, // undefined if "Any Available"
          serviceId: serviceId || '',
          serviceIds: allServiceIds.length > 1 ? allServiceIds : undefined,
        });
        // Use the actual assigned barber from the API response
        const assignedBarber = res.data?.barber
          ? {
              id: res.data.barber.id,
              name: `${res.data.barber.firstName || ''} ${res.data.barber.lastName || ''}`.trim() || barber.name,
              avatar: res.data.barber.avatarUrl || barber.avatar || null,
            }
          : barber;
        nav.dispatch(
          CommonActions.reset({
            index: 1,
            routes: [
              { name: Routes.CUSTOMER.TABS },
              {
                name: Routes.CUSTOMER.BOOKING_CONFIRMED,
                params: {
                  salon,
                  services,
                  barber: assignedBarber,
                  mode,
                  time,
                  grandTotal,
                  dateLabel: 'Today',
                  queueEntryId: res.data?.id,
                  position: res.data?.position,
                },
              },
            ],
          }),
        );
      } else {
        // Scheduled appointment: create booking (no queue entry)
        const scheduledTime = time || '11:30';
        const res = await createBooking({
          salonId: salon.id || '',
          ...(barber.id ? { barberId: barber.id } : {}), // Omit barberId for "Any Available" — backend auto-assigns
          serviceId: serviceId || '',
          serviceIds: allServiceIds.length > 1 ? allServiceIds : undefined, // Multi-service support
          scheduledAt: `${isoDate}T${scheduledTime}:00`,
        });
        // Use assigned barber info from API response
        const assignedBarber = res.data?.barber
          ? {
              id: res.data.barber.id,
              name: `${res.data.barber.firstName || ''} ${res.data.barber.lastName || ''}`.trim() || barber.name,
              avatar: res.data.barber.avatarUrl || barber.avatar || null,
            }
          : barber;
        nav.dispatch(
          CommonActions.reset({
            index: 1,
            routes: [
              { name: Routes.CUSTOMER.TABS },
              {
                name: Routes.CUSTOMER.BOOKING_CONFIRMED,
                params: {
                  salon,
                  services,
                  barber: assignedBarber,
                  mode,
                  time,
                  grandTotal,
                  dateLabel,
                  bookingId: res.data?.id ? `#QC-${res.data.verificationCode || res.data.id.substring(0, 4)}` : `#QC-${Math.floor(1000 + Math.random() * 9000)}`,
                  realBookingId: res.data?.id,
                },
              },
            ],
          }),
        );
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      dialog.alert({ title: mode === 'live' ? 'Join Queue Failed' : 'Booking Failed', message: (Array.isArray(msg) ? msg.join('\n') : msg) || 'Could not complete. Please try again.', variant: 'error' });
    } finally {
      setConfirming(false);
    }
  };

  const dateStr = dateLabel || `Today, ${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <BackIcon color={C.white} />
        </Pressable>
        <Text style={st.headerTitle}>
          {mode === 'schedule' ? t('booking.confirmBooking') : 'Confirm Queue'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 160 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Booking Summary Card ─── */}
        <View style={st.summaryCard}>
          <View style={st.summaryGlow} />

          {/* Salon header */}
          <View style={st.summaryHeader}>
            <Image
              source={{ uri: salon.image ?? 'https://via.placeholder.com/150?text=Salon' }}
              style={st.salonImg}
            />
            <View style={{ flex: 1 }}>
              <Text style={st.salonName}>{salon.name}</Text>
              <View style={st.locationRow}>
                <LocationIcon size={14} />
                <Text style={st.locationText}>456 Style Street</Text>
              </View>
            </View>
          </View>

          <View style={st.divider} />

          {/* Details Grid */}
          <View style={st.detailsGrid}>
            <View style={st.detailItemFull}>
              <Text style={st.detailLabel}>{t('booking.barber')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {barber.avatar && (
                  <Image source={{ uri: barber.avatar }} style={st.barberMiniAvatar} />
                )}
                <Text style={st.detailValue} numberOfLines={2}>{barber.name}</Text>
              </View>
            </View>
            <View style={st.detailItemFull}>
              <Text style={st.detailLabel}>{t('booking.service')}</Text>
              <Text style={st.detailValue} numberOfLines={2}>{serviceNames}</Text>
            </View>
            <View style={st.detailItem}>
              <Text style={st.detailLabel}>{t('booking.date')}</Text>
              <Text style={st.detailValue}>{dateStr}</Text>
            </View>
            <View style={st.detailItem}>
              <Text style={st.detailLabel}>{t('booking.time')}</Text>
              <Text style={[st.detailValue, { color: C.primary }]}>
                {mode === 'schedule' ? `${time} AM` : 'Live Queue'}
              </Text>
            </View>
          </View>

          {/* Queue Position — only show for live queue mode */}
          {mode === 'live' && (
            <View style={st.queueRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <QueueIcon size={18} color={C.primary} />
                <Text style={st.queueLabel}>Position in Queue</Text>
              </View>
              <View style={st.queueBadge}>
                <Text style={st.queueBadgeText}>
                  {queuePosition}{getOrdinalSuffix(queuePosition)}
                </Text>
              </View>
            </View>
          )}

          <View style={st.divider} />

          {/* Pricing */}
          <View style={{ gap: 8, paddingTop: 4 }}>
            <View style={st.priceRow}>
              <Text style={st.priceLabel}>Service Cost</Text>
              <Text style={st.priceLabel}>₹{totalPrice}</Text>
            </View>
            <View style={st.priceRow}>
              <Text style={st.priceLabel}>Taxes & Fees</Text>
              <Text style={st.priceLabel}>₹{taxes}</Text>
            </View>
            <View style={[st.dividerDashed, { marginVertical: 8 }]} />
            <View style={st.priceRow}>
              <Text style={st.totalLabel}>Total</Text>
              <Text style={st.totalValue}>₹{grandTotal}</Text>
            </View>
          </View>
        </View>

        {/* ─── Payment Method ─── */}
        <View style={{ marginTop: 24 }}>
          <Text style={st.sectionLabel}>PAYMENT METHOD</Text>
          <Pressable style={st.paymentCard}>
            <View style={st.paymentLeft}>
              <View style={st.paymentIconWrap}>
                <CreditCardIcon size={20} color="#000" />
              </View>
              <View>
                <Text style={st.paymentName}>UPI Pay</Text>
                <Text style={st.paymentSub}>xxxx-1234</Text>
              </View>
            </View>
            <Text style={st.changeText}>Change</Text>
          </Pressable>
        </View>

        {/* ─── Cancellation Policy ─── */}
        <View style={{ marginTop: 24 }}>
          <Text style={st.sectionLabel}>CANCELLATION POLICY</Text>
          <View style={st.policyCard}>
            {/* Grace Period */}
            <View style={st.policyRow}>
              <InfoIcon size={18} color={C.yellow400} />
              <View style={{ flex: 1 }}>
                <Text style={st.policyTitle}>Grace Period</Text>
                <Text style={st.policyDesc}>
                  You can cancel for free within <Text style={{ color: C.white, fontWeight: '500' }}>15 minutes</Text> of booking.
                </Text>
              </View>
            </View>
            <View style={st.policyDivider} />
            {/* Late Cancellation */}
            <View style={st.policyRow}>
              <BlockIcon size={18} />
              <View style={{ flex: 1 }}>
                <Text style={st.policyTitle}>Late Cancellation</Text>
                <Text style={st.policyDesc}>
                  Cancellations less than <Text style={{ color: C.white, fontWeight: '500' }}>2 hours</Text> before will incur a <Text style={{ color: C.white, fontWeight: '500' }}>50% fee (₹{Math.round(grandTotal * 0.5)})</Text>.
                </Text>
              </View>
            </View>
            <View style={st.policyDivider} />
            {/* No-Show */}
            <View style={st.policyRow}>
              <EventBusyIcon size={18} />
              <View style={{ flex: 1 }}>
                <Text style={st.policyTitle}>No-Show</Text>
                <Text style={st.policyDesc}>
                  Failure to arrive without cancellation results in a <Text style={{ color: C.white, fontWeight: '500' }}>100% charge</Text>.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ─── Bottom Confirm ─── */}
      <View style={[st.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable style={st.bookBtn} onPress={handleConfirmBook}>
          <LinearGradient
            colors={[C.primary, '#06b6d4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={st.bookBtnGrad}
          >
            <Text style={st.bookBtnText}>{t('booking.confirmBooking')}</Text>
            <CheckCircleIcon size={20} color={C.bg} />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.white, letterSpacing: -0.3 },

  // Summary Card
  summaryCard: {
    backgroundColor: C.white3,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.15)',
    overflow: 'hidden',
    position: 'relative',
  },
  summaryGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(19,200,236,0.08)',
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingBottom: 20,
  },
  salonImg: {
    width: 56,
    height: 56,
    borderRadius: 16,
  },
  salonName: {
    fontSize: 20,
    fontWeight: '700',
    color: C.white,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: { fontSize: 12, color: C.gray400 },
  divider: {
    height: 1,
    backgroundColor: C.white5,
    marginVertical: 0,
  },
  dividerDashed: {
    height: 1,
    backgroundColor: C.white10,
    borderStyle: 'dashed',
  },

  // Details Grid
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    paddingVertical: 16,
  },
  detailItem: {
    width: '46%',
    gap: 4,
  },
  detailItemFull: {
    width: '100%',
    gap: 4,
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: C.gray400,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: C.white,
  },
  barberMiniAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.white20,
  },

  // Queue Row
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.white8,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.white15,
  },
  queueLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: C.white,
  },
  queueBadge: {
    backgroundColor: 'rgba(19,200,236,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.2)',
  },
  queueBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.primary,
  },

  // Pricing
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  priceLabel: {
    fontSize: 13,
    color: C.gray400,
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: C.white,
  },
  totalValue: {
    fontSize: 22,
    fontWeight: '700',
    color: C.primary,
  },

  // Section
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.gray400,
    letterSpacing: 1.5,
    marginBottom: 12,
    marginLeft: 4,
  },

  // Payment Card
  paymentCard: {
    backgroundColor: C.white3,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: C.white8,
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentName: { fontSize: 14, fontWeight: '700', color: C.white },
  paymentSub: { fontSize: 12, color: C.gray400 },
  changeText: { fontSize: 13, fontWeight: '700', color: C.primary },

  // Policy Card
  policyCard: {
    backgroundColor: C.white3,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: C.white8,
    gap: 16,
  },
  policyRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  policyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: C.white,
    marginBottom: 4,
  },
  policyDesc: {
    fontSize: 12,
    color: C.gray400,
    lineHeight: 18,
  },
  policyDivider: {
    height: 1,
    backgroundColor: C.white10,
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: C.bottomBarBg,
    borderTopWidth: 1,
    borderTopColor: C.white5,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  bookBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  bookBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  bookBtnText: {
    fontSize: 17,
    fontWeight: '800',
    color: C.bg,
  },
});
