// ════════════════════════════════════════════════════════════
//  Leave Requests Screen — Approve / Reject with tabs
// ════════════════════════════════════════════════════════════

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { spacing, borderRadius } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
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

const CalendarIcon = ({ size = 18, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 4H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zM16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CheckIcon = ({ size = 18, color = '#4ade80' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const XIcon = ({ size = 18, color = '#ef4444' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// ─── Data types ─────────────────────────────────────────
interface LeaveRequest {
  id: string;
  barberName: string;
  barberAvatar: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

type Tab = 'pending' | 'approved' | 'rejected';

const statusColors: Record<string, { bg: string; border: string; text: string }> = {
  APPROVED: { bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.2)', text: '#4ade80' },
  PENDING: { bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.2)', text: '#fbbf24' },
  REJECTED: { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)', text: '#ef4444' },
};

const LeaveRequestsScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [tab, setTab] = useState<Tab>('pending');
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeaveRequests = useCallback(async () => {
    try {
      const { data } = await apiClient.get(API_ROUTES.MY_SALON_LEAVE);
      const mapped: LeaveRequest[] = (Array.isArray(data) ? data : []).map((item: any) => ({
        id: item.id,
        barberName: item.barber
          ? `${item.barber.firstName || ''} ${item.barber.lastName || ''}`.trim()
          : 'Unknown',
        barberAvatar: item.barber?.avatarUrl
          || `https://ui-avatars.com/api/?name=${encodeURIComponent((item.barber?.firstName || 'U') + '+' + (item.barber?.lastName || ''))}&background=1a3a3f&color=3cbcb0&size=150`,
        type: item.type || item.leaveType || 'Leave',
        startDate: item.startDate,
        endDate: item.endDate,
        reason: item.reason || '',
        status: item.status,
        createdAt: item.createdAt,
      }));
      setRequests(mapped);
    } catch (err) {
      console.warn('Failed to fetch leave requests', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaveRequests();
  }, [fetchLeaveRequests]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchLeaveRequests();
  }, [fetchLeaveRequests]);

  const filtered = requests.filter(r => r.status.toLowerCase() === tab);

  const handleApprove = async (id: string) => {
    const confirmed = await dialog.confirm({
      title: 'Approve Leave',
      message: 'Are you sure you want to approve this leave request?',
      variant: 'info',
      confirmText: 'Approve',
    });
    if (confirmed) {
      try {
        await apiClient.patch(API_ROUTES.MY_SALON_LEAVE_APPROVE(id));
        setRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'APPROVED' as const } : r));
      } catch (err: any) {
        dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Failed to approve leave', variant: 'error' });
      }
    }
  };

  const handleReject = async (id: string) => {
    const confirmed = await dialog.confirm({
      title: 'Reject Leave',
      message: 'Are you sure you want to reject this leave request?',
      variant: 'destructive',
      confirmText: 'Reject',
    });
    if (confirmed) {
      try {
        await apiClient.patch(API_ROUTES.MY_SALON_LEAVE_REJECT(id));
        setRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'REJECTED' as const } : r));
      } catch (err: any) {
        dialog.alert({ title: 'Error', message: err.response?.data?.message || 'Failed to reject leave', variant: 'error' });
      }
    }
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const getDuration = (start: string, end: string) => {
    const days = Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1);
    return `${days} day${days > 1 ? 's' : ''}`;
  };

  const pendingCount = requests.filter(r => r.status === 'PENDING').length;
  const approvedCount = requests.filter(r => r.status === 'APPROVED').length;
  const rejectedCount = requests.filter(r => r.status === 'REJECTED').length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* ─── Header ─────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <BackIcon color={colors.textPrimary as string} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('leave.requests')}</Text>
        <TouchableOpacity
          style={styles.calBtn}
          onPress={() => navigation.navigate(Routes.BARBER.LEAVE_CALENDAR)}
        >
          <CalendarIcon />
        </TouchableOpacity>
      </View>

      {/* ─── Tabs ───────────────────────────── */}
      <View style={styles.tabBar}>
        {([
          { key: 'pending' as Tab, label: t('leave.pendingStatus'), count: pendingCount },
          { key: 'approved' as Tab, label: t('leave.approved'), count: approvedCount },
          { key: 'rejected' as Tab, label: t('leave.rejected'), count: rejectedCount },
        ]).map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>
              {t.label}
            </Text>
            {t.count > 0 && (
              <View style={[styles.tabBadge, tab === t.key && styles.tabBadgeActive]}>
                <Text style={[styles.tabBadgeText, tab === t.key && styles.tabBadgeTextActive]}>
                  {t.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ paddingVertical: 60 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyTitle}>No {tab} requests</Text>
            <Text style={styles.emptyDesc}>Leave requests will appear here</Text>
          </View>
        ) : (
          filtered.map(request => {
            const sc = statusColors[request.status];
            return (
              <View key={request.id} style={styles.requestCard}>
                {/* Top row */}
                <View style={styles.requestTop}>
                  <Image source={{ uri: request.barberAvatar || undefined }} style={styles.requestAvatar} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.requestName}>{request.barberName}</Text>
                    <Text style={styles.requestType}>{request.type}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                    <Text style={[styles.statusText, { color: sc.text }]}>{request.status}</Text>
                  </View>
                </View>

                {/* Details */}
                <View style={styles.requestDetails}>
                  <View style={styles.requestDetailItem}>
                    <Text style={styles.detailLabel}>Duration</Text>
                    <Text style={styles.detailValue}>
                      {formatDate(request.startDate)} – {formatDate(request.endDate)}
                    </Text>
                    <Text style={styles.detailSub}>{getDuration(request.startDate, request.endDate)}</Text>
                  </View>
                  {request.reason ? (
                    <View style={styles.requestDetailItem}>
                      <Text style={styles.detailLabel}>Reason</Text>
                      <Text style={styles.detailValue}>{request.reason}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.requestedOn}>
                    Requested {formatDate(request.createdAt)}
                  </Text>
                </View>

                {/* Action Buttons (only for pending) */}
                {request.status === 'PENDING' && (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleReject(request.id)}
                    >
                      <XIcon />
                      <Text style={styles.rejectBtnText}>{t('leave.reject')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleApprove(request.id)}
                    >
                      <LinearGradient
                        colors={['#4ade80', '#22c55e']}
                        style={styles.approveBtnGradient}
                      >
                        <CheckIcon color={colors.bgDark} />
                        <Text style={styles.approveBtnText}>{t('leave.approve')}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })
        )}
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
  calBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textTertiary,
  },
  tabTextActive: {
    color: colors.bgDark,
  },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.subtleFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  tabBadgeActive: {
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textTertiary,
  },
  tabBadgeTextActive: {
    color: colors.bgDark,
  },

  // Content
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: spacing.sm,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyDesc: {
    fontSize: 14,
    color: colors.textTertiary,
  },

  // Request Card
  requestCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    gap: spacing.md,
  },
  requestTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  requestAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  requestName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  requestType: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.xs,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Details
  requestDetails: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.subtleBg,
  },
  requestDetailItem: {
    gap: 2,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  detailSub: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  requestedOn: {
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },

  // Action Buttons
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.subtleBg,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  rejectBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ef4444',
  },
  approveBtn: {
    flex: 1,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  approveBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: 44,
    borderRadius: borderRadius.md,
  },
  approveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.bgDark,
  },
});

export default LeaveRequestsScreen;
