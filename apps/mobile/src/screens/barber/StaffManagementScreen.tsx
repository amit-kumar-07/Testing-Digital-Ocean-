// ════════════════════════════════════════════════════════════
//  Staff Management Screen — Matches Stitch b_28 design
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { spacing, borderRadius, typography } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { Routes } from '../../navigation/routes';
import { useSalonStore, StaffBarber } from '../../stores/salon.store';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { resolveImageUrl } from '../../utils/resolveImageUrl';

// ─── Icons ───────────────────────────────────────────────
const BackIcon = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const AddIcon = ({ size = 20, color = '#121212' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
  </Svg>
);

const GroupIcon = ({ size = 22, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ClockIcon = ({ size = 22, color = '#4ade80' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" stroke={color} strokeWidth={2} />
    <Path d="M12 6v6l4 2" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const MoreVertIcon = ({ size = 20, color = 'rgba(255,255,255,0.4)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 13a1 1 0 100-2 1 1 0 000 2zM12 7a1 1 0 100-2 1 1 0 000 2zM12 19a1 1 0 100-2 1 1 0 000 2z" fill={color} stroke={color} strokeWidth={1.5} />
  </Svg>
);

const CalendarIcon = ({ size = 14, color = '#3CBCB0' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 4H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zM16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const LeaveIcon = ({ size = 22, color = '#f97316' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// ─── Mock Data removed — using salon store ─────────────

type FilterTab = 'all' | 'active' | 'on_leave';

const StaffManagementScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const { salon, loading, fetchMySalon } = useSalonStore();
  const staff = (salon?.barbers ?? []).filter(s => s.staffRole !== 'OWNER' && !s.isOwner);

  // Fetch salon data on mount
  useEffect(() => {
    fetchMySalon();
    // Fetch pending leave requests count
    apiClient.get(API_ROUTES.MY_SALON_LEAVE, { params: { status: 'PENDING' } })
      .then(({ data }) => setPendingLeaveCount(Array.isArray(data) ? data.length : 0))
      .catch(() => {});
  }, []);

  const filteredStaff = staff.filter(s => {
    if (filterTab === 'active') return s.isAvailable && !s.isOnLeave;
    if (filterTab === 'on_leave') return s.isOnLeave;
    return true;
  });

  const totalBarbers = staff.length;
  const activeShifts = staff.filter(s => s.isAvailable && !s.isOnLeave).length;
  const onLeaveCount = staff.filter(s => s.isOnLeave).length;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchMySalon();
    apiClient.get(API_ROUTES.MY_SALON_LEAVE, { params: { status: 'PENDING' } })
      .then(({ data }) => setPendingLeaveCount(Array.isArray(data) ? data.length : 0))
      .catch(() => {});
    setRefreshing(false);
  }, [fetchMySalon]);

  const formatShiftTime = (start?: string, end?: string) => {
    if (!start || !end) return '';
    const fmt = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      const period = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${h12} ${period}`;
    };
    return `Today ${fmt(start)} - ${fmt(end)}`;
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* ─── Header ─────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <BackIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('staffMgmt.title')}</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate(Routes.BARBER.ADD_BARBER)}
        >
          <LinearGradient
            colors={[colors.primary, '#00a3cc']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.addBtnGradient}
          >
            <AddIcon />
            <Text style={styles.addBtnText}>{t('staffMgmt.addStaff')}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* ─── Stats Cards ─────────────────────── */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <GroupIcon />
            </View>
            <Text style={styles.statLabel}>Total Barbers</Text>
            <Text style={styles.statValue}>{totalBarbers}</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <ClockIcon />
            </View>
            <Text style={styles.statLabel}>Active Shifts</Text>
            <Text style={styles.statValue}>{activeShifts}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <LeaveIcon />
            </View>
            <Text style={styles.statLabel}>On Leave</Text>
            <Text style={styles.statValue}>{onLeaveCount}</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <CalendarIcon size={22} color="#a78bfa" />
            </View>
            <Text style={styles.statLabel}>Leave Requests</Text>
            <Text style={styles.statValue}>{pendingLeaveCount}</Text>
          </View>
        </View>

        {/* ─── Filter Tabs ────────────────────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterTabs}
        >
          {([
            { key: 'all' as FilterTab, label: `All (${totalBarbers})` },
            { key: 'active' as FilterTab, label: `Active (${activeShifts})` },
            { key: 'on_leave' as FilterTab, label: `On Leave (${onLeaveCount})` },
          ]).map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.filterTab, filterTab === tab.key && styles.filterTabActive]}
              onPress={() => setFilterTab(tab.key)}
            >
              <Text style={[styles.filterTabText, filterTab === tab.key && styles.filterTabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ─── Staff List ─────────────────────── */}
        <View style={styles.staffList}>
          {loading && staff.length === 0 ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: 40 }} />
          ) : filteredStaff.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 40 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>{t('staffMgmt.noStaff')}</Text>
              <Text style={{ fontSize: 13, color: colors.textTertiary, marginTop: 4 }}>
                {staff.length === 0 ? 'Add your first staff member to get started' : 'No staff match this filter'}
              </Text>
            </View>
          ) : filteredStaff.map(member => (
            <TouchableOpacity
              key={member.id}
              style={styles.staffCard}
              onPress={() => navigation.navigate(Routes.BARBER.STAFF_DETAIL, { staffId: member.id })}
              activeOpacity={0.7}
            >
              <View style={[styles.avatarWrap, member.isOnLeave && styles.avatarWrapInactive]}>
                <Image
                  source={{ uri: resolveImageUrl(member.avatarUrl) || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.firstName + '+' + member.lastName)}&background=1a3a3f&color=3cbcb0&size=150` }}
                  style={[styles.avatar, member.isOnLeave && styles.avatarGrayscale]}
                />
              </View>

              <View style={styles.staffInfo}>
                <View style={styles.staffNameRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.staffName, member.isOnLeave && { color: colors.textSecondary }]}>
                      {member.firstName} {member.lastName}
                    </Text>
                    <Text style={styles.staffSub}>
                      {member.staffRole === 'OWNER' ? 'Owner' : 
                       member.staffRole === 'MANAGER' ? 'Manager' : 'Barber'}
                      {member.specialties?.length ? ` • ${member.specialties[0]}` : ''}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.moreBtn}>
                    <MoreVertIcon />
                  </TouchableOpacity>
                </View>

                <View style={styles.staffBadges}>
                  {member.isOnLeave ? (
                    <>
                      <View style={styles.badgeOnLeave}>
                        <Text style={styles.badgeOnLeaveText}>On Leave</Text>
                      </View>
                      {member.leaveEndDate && (
                        <View style={styles.shiftBadge}>
                          <CalendarIcon size={12} color={colors.textTertiary} />
                          <Text style={styles.shiftBadgeText}>
                            Returns {new Date(member.leaveEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </Text>
                        </View>
                      )}
                    </>
                  ) : (
                    <>
                      <View style={styles.badgeActive}>
                        <Text style={styles.badgeActiveText}>{t('staffMgmt.active')}</Text>
                      </View>
                      <View style={styles.shiftBadge}>
                        <CalendarIcon size={12} />
                        <Text style={styles.shiftBadgeText}>
                          {formatShiftTime(member.startTime, member.endTime)}
                        </Text>
                      </View>
                      {(member.currentQueueCount ?? 0) > 0 && (
                        <View style={styles.queueBadge}>
                          <Text style={styles.queueBadgeText}>
                            {member.currentQueueCount} in queue
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
        {/* ─── Leave Management Entry ──────── */}
        <TouchableOpacity
          style={styles.leaveEntryCard}
          onPress={() => navigation.navigate(Routes.BARBER.LEAVE_REQUESTS)}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={['rgba(139,92,246,0.15)', 'rgba(139,92,246,0.05)']}
            style={styles.leaveEntryInner}
          >
            <View style={styles.leaveEntryIcon}>
              <CalendarIcon size={24} color="#a78bfa" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.leaveEntryTitle}>Leave Management</Text>
              <Text style={styles.leaveEntrySub}>View calendar, approve requests</Text>
            </View>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path d="M9 18l6-6-6-6" stroke={colors.textTertiary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </LinearGradient>
        </TouchableOpacity>

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
};

// ─── Styles ─────────────────────────────────────────────
const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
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
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  addBtn: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  addBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 4,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.bgDark,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  filterTabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  filterTab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  filterTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
  },
  filterTabTextActive: {
    color: colors.bgDark,
  },
  staffList: {
    gap: spacing.md,
  },
  staffCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: isDark ? 'rgba(30,50,54,0.5)' : colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(60,188,176,0.2)',
    padding: 2,
  },
  avatarWrapInactive: {
    borderColor: colors.subtleFill,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  avatarGrayscale: {
    opacity: 0.6,
  },
  staffInfo: {
    flex: 1,
  },
  staffNameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  staffName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  staffSub: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textTertiary,
    marginTop: 2,
  },
  moreBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staffBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm + 2,
  },
  badgeActive: {
    paddingHorizontal: 10,
    paddingVertical: 4,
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
    paddingVertical: 4,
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
  shiftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: isDark ? 'rgba(15,32,35,0.5)' : colors.subtleBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  shiftBadgeText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  queueBadge: {
    backgroundColor: 'rgba(6,208,249,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
    borderColor: 'rgba(6,208,249,0.2)',
  },
  queueBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  leaveEntryCard: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(139,92,246,0.2)',
  },
  leaveEntryInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  leaveEntryIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(139,92,246,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveEntryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  leaveEntrySub: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: 2,
  },
});

export default StaffManagementScreen;
