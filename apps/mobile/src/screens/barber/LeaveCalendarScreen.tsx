// ════════════════════════════════════════════════════════════
//  Leave Calendar Screen — Month calendar with color-coded dots
// ════════════════════════════════════════════════════════════

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { spacing, borderRadius } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { Routes } from '../../navigation/routes';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';

// ─── Icons ───────────────────────────────────────────────
const BackIcon = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ChevronLeft = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ChevronRight = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const AddIcon = ({ size = 20, color = '#121212' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
  </Svg>
);

// ─── Leave data type ────────────────────────────────────
interface LeaveEntry {
  id: string;
  barberId: string;
  barberName: string;
  barberAvatar: string;
  type: string;
  startDate: string;
  endDate: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const statusColors: Record<string, { bg: string; border: string; text: string }> = {
  APPROVED: { bg: 'rgba(74,222,128,0.15)', border: 'rgba(74,222,128,0.3)', text: '#4ade80' },
  PENDING: { bg: 'rgba(251,191,36,0.15)', border: 'rgba(251,191,36,0.3)', text: '#fbbf24' },
  REJECTED: { bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.3)', text: '#ef4444' },
};

const LeaveCalendarScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [leaves, setLeaves] = useState<LeaveEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const goNext = () => setCurrentMonth(new Date(year, month + 1, 1));
  const goPrev = () => setCurrentMonth(new Date(year, month - 1, 1));

  const monthLabel = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Fetch leaves from API
  const fetchLeaves = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch all leaves (calendar endpoint or general list)
      const { data } = await apiClient.get(API_ROUTES.MY_SALON_LEAVE);
      const mapped: LeaveEntry[] = (Array.isArray(data) ? data : []).map((item: any) => ({
        id: item.id,
        barberId: item.barberId || item.barberProfileId || '',
        barberName: item.barber
          ? `${item.barber.firstName || ''} ${item.barber.lastName || ''}`.trim()
          : 'Unknown',
        barberAvatar: item.barber?.avatarUrl
          || `https://ui-avatars.com/api/?name=${encodeURIComponent((item.barber?.firstName || 'U') + '+' + (item.barber?.lastName || ''))}&background=1a3a3f&color=3cbcb0&size=150`,
        type: item.type || item.leaveType || 'Leave',
        startDate: item.startDate,
        endDate: item.endDate,
        status: item.status,
      }));
      setLeaves(mapped);
    } catch (err) {
      console.warn('Failed to fetch leave calendar', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  // Build date → leaves map
  const dateLeaveMap = useMemo(() => {
    const map: Record<string, LeaveEntry[]> = {};
    leaves.forEach(leave => {
      const start = new Date(leave.startDate + 'T00:00:00');
      const end = new Date(leave.endDate + 'T00:00:00');
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const key = d.toISOString().slice(0, 10);
        if (!map[key]) map[key] = [];
        map[key].push(leave);
      }
    });
    return map;
  }, [leaves]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selectedLeaves = selectedDate ? (dateLeaveMap[selectedDate] || []) : [];

  // Calendar grid
  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* ─── Header ─────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <BackIcon color={colors.textPrimary as string} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('leave.calendar')}</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate(Routes.BARBER.REQUEST_LEAVE)}
        >
          <AddIcon color={colors.primary as string} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ─── Month Navigation ──────────────── */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={goPrev} style={styles.monthArrow}>
            <ChevronLeft color={colors.textPrimary as string} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{monthLabel}</Text>
          <TouchableOpacity onPress={goNext} style={styles.monthArrow}>
            <ChevronRight color={colors.textPrimary as string} />
          </TouchableOpacity>
        </View>

        {/* ─── Calendar Grid ─────────────────── */}
        <View style={styles.calendarCard}>
          <View style={styles.dayNamesRow}>
            {DAY_NAMES.map(d => (
              <Text key={d} style={styles.dayName}>{d}</Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarDays.map((day, idx) => {
              if (day === null) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const leaves = dateLeaveMap[dateStr] || [];
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const hasApproved = leaves.some(l => l.status === 'APPROVED');
              const hasPending = leaves.some(l => l.status === 'PENDING');

              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dayCell,
                    isToday && styles.dayCellToday,
                    isSelected && styles.dayCellSelected,
                  ]}
                  onPress={() => setSelectedDate(isSelected ? null : dateStr)}
                  activeOpacity={0.6}
                >
                  <Text style={[
                    styles.dayText,
                    isToday && styles.dayTextToday,
                    isSelected && styles.dayTextSelected,
                  ]}>{day}</Text>
                  {(hasApproved || hasPending) && (
                    <View style={styles.dotsRow}>
                      {hasApproved && <View style={[styles.dot, { backgroundColor: '#4ade80' }]} />}
                      {hasPending && <View style={[styles.dot, { backgroundColor: '#fbbf24' }]} />}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ─── Legend ────────────────────────── */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: '#4ade80', width: 8, height: 8 }]} />
            <Text style={styles.legendText}>{t('leave.approved')}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: '#fbbf24', width: 8, height: 8 }]} />
            <Text style={styles.legendText}>{t('leave.pendingStatus')}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: '#ef4444', width: 8, height: 8 }]} />
            <Text style={styles.legendText}>{t('leave.rejected')}</Text>
          </View>
        </View>

        {/* ─── Selected Date Details ─────────── */}
        {selectedDate && (
          <View style={styles.selectedSection}>
            <Text style={styles.selectedTitle}>
              {new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </Text>
            {selectedLeaves.length > 0 ? (
              selectedLeaves.map(leave => {
                const sc = statusColors[leave.status];
                return (
                  <View key={leave.id} style={styles.leaveCard}>
                    <Image source={{ uri: leave.barberAvatar || undefined }} style={styles.leaveAvatar} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.leaveName}>{leave.barberName}</Text>
                      <Text style={styles.leaveType}>{leave.type}</Text>
                      <Text style={styles.leaveDates}>
                        {new Date(leave.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {leave.startDate !== leave.endDate && ` – ${new Date(leave.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                      <Text style={[styles.statusBadgeText, { color: sc.text }]}>{leave.status}</Text>
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={styles.noLeaves}>No leaves on this date</Text>
            )}
          </View>
        )}

        {/* ─── Upcoming Leaves ───────────────── */}
        <View style={styles.upcomingSection}>
          <Text style={styles.sectionTitle}>Upcoming Leaves</Text>
          {leaves.filter(l => l.status === 'APPROVED' && new Date(l.endDate) >= new Date()).map(leave => (
            <View key={leave.id} style={styles.leaveCard}>
              <Image source={{ uri: leave.barberAvatar || undefined }} style={styles.leaveAvatar} />
              <View style={{ flex: 1 }}>
                <Text style={styles.leaveName}>{leave.barberName}</Text>
                <Text style={styles.leaveType}>{leave.type}</Text>
                <Text style={styles.leaveDates}>
                  {new Date(leave.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  {' – '}
                  {new Date(leave.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusColors.APPROVED.bg, borderColor: statusColors.APPROVED.border }]}>
                <Text style={[styles.statusBadgeText, { color: statusColors.APPROVED.text }]}>APPROVED</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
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
    backgroundColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },

  // Month Nav
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },

  // Calendar
  calendarCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  dayNamesRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  dayName: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayCellToday: {
    backgroundColor: 'rgba(60,188,176,0.1)',
    borderRadius: 20,
  },
  dayCellSelected: {
    backgroundColor: colors.primary,
    borderRadius: 20,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dayTextToday: {
    color: colors.primary,
    fontWeight: '800',
  },
  dayTextSelected: {
    color: colors.bgDark,
    fontWeight: '800',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    position: 'absolute',
    bottom: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },

  // Legend
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // Selected
  selectedSection: {
    gap: spacing.sm,
  },
  selectedTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  noLeaves: {
    fontSize: 13,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },

  // Leave Cards
  leaveCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  leaveAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  leaveName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  leaveType: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  leaveDates: {
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Upcoming
  upcomingSection: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});

export default LeaveCalendarScreen;
