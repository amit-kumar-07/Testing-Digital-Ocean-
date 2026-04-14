// ════════════════════════════════════════════════════════════
//  Select Barber & Time Screen — c_8 HTML reference
// ════════════════════════════════════════════════════════════

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { fetchAvailability } from '../../services/customer.api';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

const { width: SW } = Dimensions.get('window');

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
  green500: '#22c55e',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
  white15: 'rgba(255,255,255,0.15)',
  black30: 'rgba(0,0,0,0.3)',
  bottomBarBg: 'rgba(10,14,26,0.97)',
};

// ─── SVG Icons ────────────────────────────────────────────
const BackIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);
const StarFill = ({ size = 10, color = DARK.yellow400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);
const ArrowForwardIcon = ({ size = 16, color = DARK.bg }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
  </Svg>
);

// ─── Time Slots (fetched dynamically from API) ───────────
type SlotData = { time: string; available: boolean; barberId?: string };
type GroupedSlots = { [period: string]: SlotData[] };

/** Categorize "HH:MM" into Morning / Afternoon / Evening */
function groupSlotsByPeriod(slots: SlotData[]): GroupedSlots {
  const groups: GroupedSlots = {};
  for (const s of slots) {
    const h = parseInt(s.time.split(':')[0], 10);
    const period = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
    if (!groups[period]) groups[period] = [];
    groups[period].push(s);
  }
  return groups;
}

// ════════════════════════════════════════════════════════════
export default function SelectBarberScreen() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);

  const salon = route.params?.salon ?? { name: 'Salon' };
  const services = route.params?.services ?? [];
  const stylists = route.params?.stylists ?? [];

  const [selectedBarber, setSelectedBarber] = useState<string | null>('any');
  const [mode, setMode] = useState<'live' | 'schedule'>('schedule');
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);

  // Dynamic slot state
  const [slots, setSlots] = useState<SlotData[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  // Generate next 5 days starting from tomorrow
  const dates = useMemo(() => {
    const arr: Array<{ dayName: string; dateNum: number; monthShort: string; full: Date; iso: string }> = [];
    const now = new Date();
    for (let i = 1; i <= 5; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const dayName = i === 1 ? 'Tomorrow'
        : d.toLocaleDateString('en-US', { weekday: 'short' });
      const dateNum = d.getDate();
      const monthShort = d.toLocaleDateString('en-US', { month: 'short' });
      const iso = d.toISOString().split('T')[0];
      arr.push({ dayName, dateNum, monthShort, full: d, iso });
    }
    return arr;
  }, []);

  const selectedDate = dates[selectedDateIdx];

  const totalPrice = services.reduce((s: number, svc: any) => s + svc.price, 0);
  const totalDuration = services.reduce((s: number, svc: any) => s + (svc.durationMinutes || 0), 0);

  // ─── Fetch availability when barber/date/mode changes ───
  const loadSlots = useCallback(async () => {
    if (mode !== 'schedule') return;
    const serviceId = services[0]?.id;
    if (!serviceId || !salon.id || !selectedDate?.iso) return;

    setSlotsLoading(true);
    setSlotsError(null);
    setSelectedTime(null);

    try {
      const barberId = selectedBarber === 'any' ? undefined : (selectedBarber || undefined);
      console.log('[Availability] Fetching:', { salonId: salon.id, date: selectedDate.iso, serviceId, barberId, totalDuration });
      const res = await fetchAvailability({
        salonId: salon.id,
        date: selectedDate.iso,
        serviceId,
        barberId,
        ...(totalDuration > 0 ? { totalDuration } : {}),
      });
      const data = res.data;
      if (!data.barberWorking && data.slots?.length === 0) {
        setSlotsError(
          selectedBarber === 'any'
            ? 'No barbers work on this day.'
            : 'This barber doesn\'t work on the selected day.',
        );
        setSlots([]);
      } else {
        setSlots(data.slots ?? []);
      }
    } catch (err: any) {
      console.error('[Availability] Error:', err?.message, 'Status:', err?.response?.status, 'Data:', JSON.stringify(err?.response?.data));
      const msg = err?.response?.data?.message;
      setSlotsError((Array.isArray(msg) ? msg[0] : msg) || 'Failed to load availability.');
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }, [salon.id, services, selectedBarber, selectedDate?.iso, mode]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const groupedSlots = useMemo(() => groupSlotsByPeriod(slots), [slots]);

  const getBarberData = () => {
    if (selectedBarber === 'any') {
      // For schedule mode, if a slot is selected, pass the suggested barber from the slot
      if (mode === 'schedule' && selectedTime) {
        const slot = slots.find(s => s.time === selectedTime);
        if (slot?.barberId) {
          // Find the barber name from stylists
          const found = stylists.find((s: any) => s.id === slot.barberId);
          return {
            id: slot.barberId,
            name: found ? found.name : 'Auto-assigned',
            avatar: found?.image || null,
            autoAssigned: true,
          };
        }
      }
      // Send empty id so backend auto-assigns the least busy barber
      return { id: '', name: 'Any Available', avatar: null, autoAssigned: true };
    }
    const found = stylists.find((s: any) => s.id === selectedBarber);
    return found ? { id: found.id, name: found.name, avatar: found.image, autoAssigned: false } : { id: '', name: 'Any Available', avatar: null, autoAssigned: true };
  };

  const handleConfirm = () => {
    const barber = getBarberData();
    const now = new Date();
    // For live queue, always use today; for schedule, use selected date
    const dateObj = mode === 'live' ? now : selectedDate.full;
    const dateLabel = mode === 'live'
      ? `Today, ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      : selectedDateIdx === 0
        ? `Tomorrow, ${selectedDate.full.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
        : `${dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`;
    // ISO date for API call (YYYY-MM-DD)
    const isoDate = dateObj.toISOString().split('T')[0];
    nav.navigate(Routes.CUSTOMER.CONFIRM_BOOKING, {
      salon,
      services,
      barber,
      mode,
      time: mode === 'schedule' ? selectedTime : null,
      totalPrice,
      dateLabel,
      isoDate,
    });
  };

  const canConfirm = selectedBarber && (mode === 'live' || selectedTime);

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <BackIcon color={C.white} />
        </Pressable>
        <Text style={st.headerTitle}>Select Barber & Time</Text>
        <View style={st.headerBtn2} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Select Barber ─── */}
        <View style={st.section}>
          <View style={st.sectionRow}>
            <Text style={st.sectionTitle}>{t('salon.selectBarber')}</Text>
            <Text style={st.salonTag}>{salon.name}</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 16, paddingBottom: 8 }}
          >
            {/* Any Available */}
            <Pressable onPress={() => setSelectedBarber('any')}>
              <View style={[
                st.barberCard,
                selectedBarber === 'any' && st.barberCardActive,
              ]}>
                {selectedBarber === 'any' && <View style={st.barberCardGlow} />}
                <View style={st.anyIconWrap}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill={C.white}>
                    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </Svg>
                </View>
                <View style={st.onlineDot} />
              </View>
              <View style={st.barberLabelWrap}>
                <Text style={[st.barberName, selectedBarber === 'any' && st.barberNameActive]}>
                  Any Available
                </Text>
                <Text style={st.barberRole2}>Fastest</Text>
              </View>
            </Pressable>

            {/* Barber cards */}
            {stylists.map((s: any) => (
              <Pressable key={s.id} onPress={() => setSelectedBarber(s.id)}>
                <View style={[
                  st.barberCard,
                  selectedBarber === s.id && st.barberCardActive,
                ]}>
                  {selectedBarber === s.id && <View style={st.barberCardGlow} />}
                  <Image source={{ uri: s.image }} style={st.barberAvatar} />
                  <View style={st.barberRating}>
                    <StarFill size={10} />
                    <Text style={st.barberRatingText}>{s.rating}</Text>
                  </View>
                </View>
                <View style={st.barberLabelWrap}>
                  <Text style={[st.barberName, selectedBarber === s.id && st.barberNameActive]}>
                    {s.name}
                  </Text>
                  <Text style={st.barberRole}>{s.role}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* ─── Select Time ─── */}
        <View style={[st.section, { marginTop: 32 }]}>
          {/* Only show header + date picker for schedule mode */}
          {mode === 'schedule' && (
            <>
              <View style={st.sectionRow}>
                <Text style={st.sectionTitle}>{t('salon.selectTime')}</Text>
              </View>

              {/* Date Picker */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, marginBottom: 16 }}
              >
                {dates.map((d, i) => (
                  <Pressable
                    key={i}
                    onPress={() => setSelectedDateIdx(i)}
                    style={[
                      st.dateChip,
                      selectedDateIdx === i && st.dateChipActive,
                    ]}
                  >
                    <Text style={[
                      st.dateChipDay,
                      selectedDateIdx === i && st.dateChipDayActive,
                    ]}>
                      {d.dayName}
                    </Text>
                    <Text style={[
                      st.dateChipNum,
                      selectedDateIdx === i && st.dateChipNumActive,
                    ]}>
                      {d.dateNum}
                    </Text>
                    <Text style={[
                      st.dateChipMonth,
                      selectedDateIdx === i && st.dateChipMonthActive,
                    ]}>
                      {d.monthShort}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}

          {/* Toggle: Live Queue vs Schedule */}
          <View style={st.toggle}>
            <View style={[
              st.toggleSlider,
              mode === 'schedule' ? { left: '50%' } : { left: 4 },
            ]} />
            <Pressable
              style={st.toggleBtn}
              onPress={() => setMode('live')}
            >
              <Text style={[st.toggleText, mode === 'live' && st.toggleTextActive]}>
                Live Queue
              </Text>
            </Pressable>
            <Pressable
              style={st.toggleBtn}
              onPress={() => setMode('schedule')}
            >
              <Text style={[st.toggleText, mode === 'schedule' && st.toggleTextActive]}>
                Schedule
              </Text>
            </Pressable>
          </View>

          {/* Time Slots — only show for Schedule mode */}
          {mode === 'schedule' ? (
            <View style={{ marginTop: 24, gap: 20 }}>
              {slotsLoading ? (
                <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                  <ActivityIndicator size="large" color={C.primary} />
                  <Text style={{ color: C.gray400, marginTop: 12, fontSize: 13 }}>
                    Loading available slots…
                  </Text>
                </View>
              ) : slotsError ? (
                <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                  <Text style={{ color: C.gray400, fontSize: 14, textAlign: 'center' }}>
                    {slotsError}
                  </Text>
                </View>
              ) : Object.keys(groupedSlots).length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                  <Text style={{ color: C.gray400, fontSize: 14, textAlign: 'center' }}>
                    No time slots available for this date.
                  </Text>
                </View>
              ) : (
                Object.entries(groupedSlots).map(([period, periodSlots]) => (
                  <View key={period}>
                    <Text style={st.periodLabel}>{period}</Text>
                    <View style={st.slotGrid}>
                      {periodSlots.map((slot) => (
                      <Pressable
                        key={slot.time}
                        style={[
                          st.slotBtn,
                          !slot.available && st.slotBtnDisabled,
                          selectedTime === slot.time && slot.available && st.slotBtnActive,
                        ]}
                        disabled={!slot.available}
                        onPress={() => setSelectedTime(slot.time)}
                      >
                        <Text style={[
                          st.slotText,
                          !slot.available && st.slotTextDisabled,
                          selectedTime === slot.time && slot.available && st.slotTextActive,
                        ]}>
                          {slot.time}
                        </Text>
                      </Pressable>
                    ))}
                    </View>
                  </View>
                ))
              )}
            </View>
          ) : (
            /* Live Queue info */
            <View style={st.liveQueueInfo}>
              <View style={st.liveQueueIconWrap}>
                <Svg width={28} height={28} viewBox="0 0 24 24" fill={C.primary}>
                  <Path d="M1 20v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.55-.775 3.15-1.163Q7.35 13 9 13t3.25.387q1.6.388 3.15 1.163.725.375 1.163 1.087Q17 16.35 17 17.2V20H1Zm18 0v-3q0-1.1-.612-2.113-.613-1.012-1.738-1.737 1.275.15 2.4.513 1.125.362 2.1.862.9.45 1.375 1.113Q23 16.3 23 17v3h-4ZM9 12q-1.65 0-2.825-1.175Q5 9.65 5 8q0-1.65 1.175-2.825Q7.35 4 9 4q1.65 0 2.825 1.175Q13 6.35 13 8q0 1.65-1.175 2.825Q10.65 12 9 12Z" />
                </Svg>
              </View>
              <Text style={st.liveQueueTitle}>Join the Live Queue</Text>
              <Text style={st.liveQueueDesc}>
                You'll be added to the current queue and served in order of arrival.
                Track your position in real-time.
              </Text>
              <View style={st.liveQueueStats}>
                <View style={st.liveQueueStat}>
                  <Text style={st.liveQueueStatVal}>{salon.waitCount ?? 3}</Text>
                  <Text style={st.liveQueueStatLabel}>In queue</Text>
                </View>
                <View style={st.liveQueueDivider} />
                <View style={st.liveQueueStat}>
                  <Text style={st.liveQueueStatVal}>~{salon.waitTime ?? 15}</Text>
                  <Text style={st.liveQueueStatLabel}>min wait</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ─── Bottom Confirm Button ─── */}
      <View style={[st.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable
          style={[st.confirmBtn, !canConfirm && st.confirmBtnDisabled]}
          disabled={!canConfirm}
          onPress={handleConfirm}
        >
          <LinearGradient
            colors={canConfirm ? [C.primary, '#059dc0'] : ['#333', '#333']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={st.confirmBtnGrad}
          >
            <Text style={[st.confirmBtnText, !canConfirm && { color: C.gray500 }]}>
              {mode === 'schedule'
                ? `Confirm ${selectedTime ? (() => { const h = parseInt(selectedTime.split(':')[0]); const m = selectedTime.split(':')[1]; const ampm = h >= 12 ? 'PM' : 'AM'; const h12 = h % 12 || 12; return `${h12}:${m} ${ampm}`; })() : ''}`
                : t('salon.joinQueue')}
            </Text>
            <ArrowForwardIcon size={16} color={canConfirm ? C.bg : C.gray500} />
          </LinearGradient>
        </Pressable>
        <Text style={st.cancelNote}>Free cancellation up to 2 hours before</Text>
      </View>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  // Header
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
  headerBtn2: { width: 40 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.white, letterSpacing: -0.3 },

  // Section
  section: {},
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: C.white },
  salonTag: { fontSize: 12, fontWeight: '500', color: C.gray400 },

  // Date Chips
  dateChip: {
    width: 64,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white8,
    alignItems: 'center',
    gap: 2,
  },
  dateChipActive: {
    backgroundColor: C.white8,
    borderColor: 'rgba(19,200,236,0.3)',
  },
  dateChipDay: { fontSize: 11, fontWeight: '600', color: C.gray400 },
  dateChipDayActive: { color: C.primary },
  dateChipNum: { fontSize: 20, fontWeight: '700', color: C.gray300 },
  dateChipNumActive: { color: C.white },
  dateChipMonth: { fontSize: 10, fontWeight: '500', color: C.gray500 },
  dateChipMonthActive: { color: C.primary },

  // Barber Cards
  barberCard: {
    width: 112,
    height: 140,
    borderRadius: 16,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  barberCardActive: {
    backgroundColor: C.white8,
    borderColor: 'rgba(19,200,236,0.3)',
  },
  barberCardGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(19,200,236,0.06)',
  },
  anyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(19,200,236,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.green500,
    borderWidth: 1,
    borderColor: C.white10,
  },
  barberAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: C.white10,
  },
  barberRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.black30,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  barberRatingText: { fontSize: 10, fontWeight: '700', color: C.white },
  barberLabelWrap: { alignItems: 'center', marginTop: 8 },
  barberName: { fontSize: 13, fontWeight: '700', color: C.gray300 },
  barberNameActive: { color: C.white },
  barberRole: { fontSize: 11, fontWeight: '500', color: C.gray500, marginTop: 1 },
  barberRole2: { fontSize: 11, fontWeight: '600', color: C.primary, marginTop: 1 },

  // Toggle
  toggle: {
    flexDirection: 'row',
    backgroundColor: C.white5,
    borderRadius: 9999,
    padding: 4,
    borderWidth: 1,
    borderColor: C.white10,
    position: 'relative',
  },
  toggleSlider: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    width: '48%',
    backgroundColor: C.white10,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: C.white5,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    zIndex: 1,
  },
  toggleText: { fontSize: 13, fontWeight: '600', color: C.gray400 },
  toggleTextActive: { fontWeight: '700', color: C.white },

  // Time Slots
  periodLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: C.gray400,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  slotBtn: {
    width: (SW - 40 - 36) / 4,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white8,
    alignItems: 'center',
  },
  slotBtnDisabled: {
    opacity: 0.4,
  },
  slotBtnActive: {
    backgroundColor: C.white8,
    borderColor: 'rgba(19,200,236,0.3)',
  },
  slotText: { fontSize: 13, fontWeight: '600', color: C.gray400 },
  slotTextDisabled: { textDecorationLine: 'line-through' },
  slotTextActive: { fontWeight: '700', color: C.white },

  // Live Queue Info
  liveQueueInfo: {
    marginTop: 24,
    backgroundColor: 'rgba(19,200,236,0.06)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.15)',
  },
  liveQueueIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(19,200,236,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  liveQueueTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: C.white,
    marginBottom: 8,
  },
  liveQueueDesc: {
    fontSize: 13,
    color: C.gray400,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  liveQueueStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white5,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  liveQueueStat: {
    flex: 1,
    alignItems: 'center',
  },
  liveQueueStatVal: {
    fontSize: 24,
    fontWeight: '700',
    color: C.white,
  },
  liveQueueStatLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: C.gray400,
    marginTop: 2,
  },
  liveQueueDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 16,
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
    alignItems: 'center',
  },
  confirmBtn: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: C.bg,
  },
  cancelNote: {
    fontSize: 11,
    fontWeight: '500',
    color: C.gray500,
    marginTop: 10,
  },
});
