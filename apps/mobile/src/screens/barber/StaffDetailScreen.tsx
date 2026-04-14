// ════════════════════════════════════════════════════════════
//  Staff Detail Screen — Individual staff profile + queue + leave
// ════════════════════════════════════════════════════════════

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { spacing, borderRadius } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { Routes } from '../../navigation/routes';
import { useSalonStore, StaffBarber } from '../../stores/salon.store';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useTranslation } from '../../i18n';

// ─── Icons ───────────────────────────────────────────────
const BackIcon = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const EditIcon = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ChevronRight = ({ size = 18, color = 'rgba(255,255,255,0.3)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// ─── Data from store + API, no more mock data ──────────

interface LeaveHistoryItem {
  id: string;
  type: string;
  start: string;
  end: string;
  status: string;
}

const StaffDetailScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ params: { staffId: string } }, 'params'>>();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { salon, fetchMySalon } = useSalonStore();
  const staffId = route.params?.staffId;

  // Find staff from salon store
  const barber = salon?.barbers?.find(b => b.id === staffId);
  const [recentLeaves, setRecentLeaves] = useState<LeaveHistoryItem[]>([]);
  const [isAvailable, setIsAvailable] = useState(barber?.isAvailable ?? false);

  useEffect(() => {
    // Refresh salon data if not loaded
    if (!salon) fetchMySalon();
  }, [salon, fetchMySalon]);

  useEffect(() => {
    if (barber) setIsAvailable(barber.isAvailable);
  }, [barber]);

  // Fetch leave history for this barber
  useEffect(() => {
    if (!staffId) return;
    apiClient.get(API_ROUTES.MY_SALON_LEAVE)
      .then(({ data }) => {
        const items = (Array.isArray(data) ? data : [])
          .filter((l: any) => l.barberId === staffId || l.barberProfileId === staffId)
          .slice(0, 5)
          .map((l: any) => ({
            id: l.id,
            type: l.type || l.leaveType || 'Leave',
            start: l.startDate,
            end: l.endDate,
            status: l.status,
          }));
        setRecentLeaves(items);
      })
      .catch(() => {});
  }, [staffId]);

  // Build display data from barber or show fallback
  const staff = barber ? {
    firstName: barber.firstName,
    lastName: barber.lastName,
    avatarUrl: resolveImageUrl(barber.avatarUrl) || `https://ui-avatars.com/api/?name=${encodeURIComponent(barber.firstName + '+' + (barber.lastName || ''))}&background=1a3a3f&color=3cbcb0&size=150`,
    role: barber.staffRole === 'OWNER' ? 'Owner' : barber.staffRole === 'MANAGER' ? 'Manager' : 'Barber',
    staffRole: barber.staffRole,
    specialties: barber.specialties || [],
    yearsOfExperience: barber.yearsOfExperience || 0,
    bio: barber.bio || '',
    isOnLeave: barber.isOnLeave || false,
    workingDays: barber.workingDays || [],
    startTime: barber.startTime || '--',
    endTime: barber.endTime || '--',
    currentQueueCount: barber.currentQueueCount || 0,
    recentLeaves,
  } : null;

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* ─── Header ─────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <BackIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('staffMgmt.title')}</Text>
        <TouchableOpacity style={styles.editBtn}>
          <EditIcon size={18} />
        </TouchableOpacity>
      </View>

      {!staff ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.primary} />
          <Text style={{ color: colors.textTertiary, marginTop: 12 }}>{t('common.loading')}</Text>
        </View>
      ) : (
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ─── Profile Card ─────────────────── */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatarLarge}>
              <Image source={{ uri: staff.avatarUrl }} style={styles.avatarImg} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{staff.firstName} {staff.lastName}</Text>
              <Text style={styles.profileRole}>{staff.role}</Text>
              <View style={styles.profileBadges}>
                {staff.isOnLeave ? (
                  <View style={styles.badgeOnLeave}>
                    <Text style={styles.badgeOnLeaveText}>On Leave</Text>
                  </View>
                ) : isAvailable ? (
                  <View style={styles.badgeActive}>
                    <Text style={styles.badgeActiveText}>{t('staffMgmt.active')}</Text>
                  </View>
                ) : (
                  <View style={styles.badgeInactive}>
                    <Text style={styles.badgeInactiveText}>{t('staffMgmt.inactive')}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Toggle availability */}
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Available for Queue</Text>
            <Switch
              value={isAvailable}
              onValueChange={setIsAvailable}
              trackColor={{ false: colors.subtleFill, true: 'rgba(60,188,176,0.3)' }}
              thumbColor={isAvailable ? colors.primary : 'rgba(255,255,255,0.4)'}
            />
          </View>
        </View>

        {/* ─── Stats Grid ───────────────────── */}
        <View style={styles.statsGrid}>
          {[
            { label: 'Queue', value: `${staff.currentQueueCount}`, sub: 'in queue' },
            { label: 'Experience', value: `${staff.yearsOfExperience}`, sub: 'years' },
            { label: 'Leaves', value: `${staff.recentLeaves.length}`, sub: 'recent' },
          ].map((s, i) => (
            <View key={i} style={styles.statBox}>
              <Text style={styles.statBoxValue}>{s.value}</Text>
              <Text style={styles.statBoxLabel}>{s.label}</Text>
              <Text style={styles.statBoxSub}>{s.sub}</Text>
            </View>
          ))}
        </View>

        {/* ─── Details ──────────────────────── */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>Details</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Role</Text>
            <Text style={styles.detailValue}>{staff.role}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Bio</Text>
            <Text style={styles.detailValue}>{staff.bio || '--'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Experience</Text>
            <Text style={styles.detailValue}>{staff.yearsOfExperience} years</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Shift</Text>
            <Text style={styles.detailValue}>{staff.startTime} – {staff.endTime}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Working Days</Text>
            <Text style={styles.detailValue}>{staff.workingDays.join(', ')}</Text>
          </View>
          <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.detailLabel}>Specialties</Text>
            <View style={styles.specialtyTags}>
              {staff.specialties.map(s => (
                <View key={s} style={styles.specialtyTag}>
                  <Text style={styles.specialtyTagText}>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ─── Queue Preview ────────────────── */}
        <View style={styles.detailsCard}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>Current Queue</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate(Routes.BARBER.LIVE_QUEUE)}
            >
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {staff.currentQueueCount > 0 ? (
            <View style={styles.queueEntry}>
              <View style={styles.queueDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.queueEntryName}>{staff.currentQueueCount} customer(s) waiting</Text>
                <Text style={styles.queueEntrySub}>Tap "View All" to see queue details</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.emptyText}>No customers in queue</Text>
          )}
        </View>

        {/* ─── Recent Leave ─────────────────── */}
        <View style={styles.detailsCard}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>Leave History</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate(Routes.BARBER.LEAVE_CALENDAR)}
            >
              <Text style={styles.viewAllText}>Calendar</Text>
            </TouchableOpacity>
          </View>
          {staff.recentLeaves.length > 0 ? (
            staff.recentLeaves.map(leave => (
              <View key={leave.id} style={styles.leaveRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.leaveType}>{leave.type}</Text>
                  <Text style={styles.leaveDates}>
                    {formatDate(leave.start)} – {formatDate(leave.end)}
                  </Text>
                </View>
                <View style={[
                  styles.leaveBadge,
                  leave.status === 'APPROVED' && { backgroundColor: 'rgba(74,222,128,0.1)', borderColor: 'rgba(74,222,128,0.2)' },
                ]}>
                  <Text style={[styles.leaveBadgeText, leave.status === 'APPROVED' && { color: '#4ade80' }]}>
                    {leave.status}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No leave history</Text>
          )}
        </View>

        {/* ─── Quick Actions ────────────────── */}
        <View style={styles.actionsCard}>
          <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate(Routes.BARBER.LEAVE_CALENDAR)}>
            <Text style={styles.actionRowText}>Request Leave</Text>
            <ChevronRight />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionRow}>
            <Text style={styles.actionRowText}>View Performance</Text>
            <ChevronRight />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionRow, { borderBottomWidth: 0 }]}>
            <Text style={[styles.actionRowText, { color: '#ef4444' }]}>Remove Staff</Text>
            <ChevronRight color="#ef4444" />
          </TouchableOpacity>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
      )}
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
  editBtn: {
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

  // Profile Card
  profileCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    gap: spacing.md,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: 'rgba(60,188,176,0.3)',
    padding: 2,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 34,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  profileRole: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  profileBadges: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  badgeActive: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    backgroundColor: 'rgba(74,222,128,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(74,222,128,0.2)',
  },
  badgeActiveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4ade80',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  badgeOnLeave: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    backgroundColor: 'rgba(249,115,22,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.2)',
  },
  badgeOnLeaveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#f97316',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  badgeInactive: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  badgeInactiveText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.subtleBg,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  statBoxValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statBoxLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  statBoxSub: {
    fontSize: 10,
    color: colors.textTertiary,
  },

  // Details Card
  detailsCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    gap: spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textTertiary,
    fontWeight: '500',
    width: 100,
  },
  detailValue: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  specialtyTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    justifyContent: 'flex-end',
    flex: 1,
  },
  specialtyTag: {
    backgroundColor: 'rgba(60,188,176,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: 'rgba(60,188,176,0.2)',
  },
  specialtyTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },

  // Queue Preview
  queueEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  queueDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#f59e0b',
  },
  queueEntryName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  queueEntrySub: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  queueEntryWait: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  // Leave History
  leaveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  leaveType: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  leaveDates: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: 2,
  },
  leaveBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  leaveBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },

  // Actions Card
  actionsCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  actionRowText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});

export default StaffDetailScreen;
