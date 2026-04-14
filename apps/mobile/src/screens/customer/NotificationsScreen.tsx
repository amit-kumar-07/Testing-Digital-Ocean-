// ════════════════════════════════════════════════════════════
//  Customer Notifications Screen — pixel-match c_16
//  Wired to Zustand store, mark-as-read and real-time
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useNotificationStore, type AppNotification } from '../../stores/notification.store';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

// ─── Colors ──────────────────────────────────────────────
const DARK = {
  bg: '#101f22',
  card: '#18282b',
  primary: '#13c8ec',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  greenBg: 'rgba(16,185,129,0.10)',
  greenFg: '#34d399',
  cyanBg: 'rgba(6,182,212,0.10)',
  cyanFg: '#22d3ee',
  purpleBg: 'rgba(168,85,247,0.10)',
  purpleFg: '#c084fc',
  orangeBg: 'rgba(249,115,22,0.10)',
  orangeFg: '#fb923c',
  slateIcon: 'rgba(255,255,255,0.05)',
  slateFg: '#9ca3af',
  border: 'rgba(255,255,255,0.05)',
  primaryGlow: 'rgba(19,200,236,0.6)',
};

// ─── Icons ───────────────────────────────────────────────
const BackIcon = ({ size = 24, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" fill={color} />
  </Svg>
);

const ChairIcon = ({ size = 24, color = DARK.greenFg }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9a4 4 0 0 0-4-4z" fill={color} />
  </Svg>
);

const CalendarCheckIcon = ({ size = 24, color = DARK.cyanFg }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM10.29 15.71l-2.59-2.59L9.12 11.7l1.17 1.17 3.59-3.59 1.41 1.42-5 5z" fill={color} />
  </Svg>
);

const PercentIcon = ({ size = 24, color = DARK.purpleFg }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7.5 11C9.43 11 11 9.43 11 7.5S9.43 4 7.5 4 4 5.57 4 7.5 5.57 11 7.5 11zm0-5C8.33 6 9 6.67 9 7.5S8.33 9 7.5 9 6 8.33 6 7.5 6.67 6 7.5 6zM16.5 13c-1.93 0-3.5 1.57-3.5 3.5s1.57 3.5 3.5 3.5 3.5-1.57 3.5-3.5-1.57-3.5-3.5-3.5zm0 5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5.41 20L4 18.59 18.59 4 20 5.41 5.41 20z" fill={color} />
  </Svg>
);

const UpdateIcon = ({ size = 24, color = DARK.slateFg }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" fill={color} />
  </Svg>
);

const StarIcon = ({ size = 24, color = DARK.orangeFg }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" fill={color} />
  </Svg>
);

const CheckAllIcon = ({ size = 20, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z" fill={color} />
  </Svg>
);

const TrashIcon = ({ size = 20, color = '#f87171' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill={color} />
  </Svg>
);

// ─── Filter Tabs ─────────────────────────────────────────
const FILTERS = ['All', 'Queue', 'Bookings', 'Loyalty'] as const;
type FilterType = (typeof FILTERS)[number];

// ─── Category mapping from NotificationType ──────────────
type NotifCategory = 'queue' | 'booking' | 'loyalty' | 'review' | 'system';

function mapCategory(type: string): NotifCategory {
  const t = type.toUpperCase();
  if (t.startsWith('QUEUE_') || t.startsWith('SERVICE_')) return 'queue';
  if (t.startsWith('BOOKING_')) return 'booking';
  if (t.startsWith('LOYALTY_')) return 'loyalty';
  if (t === 'REVIEW_RECEIVED') return 'review';
  return 'system';
}

function getCategoryMeta(cat: NotifCategory) {
  switch (cat) {
    case 'queue':
      return { Icon: ChairIcon, bg: DARK.greenBg, fg: DARK.greenFg };
    case 'booking':
      return { Icon: CalendarCheckIcon, bg: DARK.cyanBg, fg: DARK.cyanFg };
    case 'loyalty':
      return { Icon: PercentIcon, bg: DARK.purpleBg, fg: DARK.purpleFg };
    case 'review':
      return { Icon: StarIcon, bg: DARK.orangeBg, fg: DARK.orangeFg };
    case 'system':
      return { Icon: UpdateIcon, bg: DARK.slateIcon, fg: DARK.slateFg };
  }
}

// ─── Helper: group notifications by date ─────────────────
function groupByDate(items: AppNotification[]): { section: string; items: AppNotification[] }[] {
  const buckets: Record<string, AppNotification[]> = {};
  const now = Date.now();
  items.forEach((n) => {
    const diff = now - new Date(n.createdAt).getTime();
    const days = Math.floor(diff / 86400000);
    const section = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : 'Earlier';
    (buckets[section] ??= []).push(n);
  });
  const order = ['Today', 'Yesterday', 'Earlier'];
  return order.filter((s) => buckets[s]).map((s) => ({ section: s, items: buckets[s] }));
}

// ─── Time Ago helper ──────────────────────────────────────
function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

function filterNotifications(
  sections: { section: string; items: AppNotification[] }[],
  filter: FilterType,
) {
  if (filter === 'All') return sections;
  const result: { section: string; items: AppNotification[] }[] = [];
  for (const section of sections) {
    const items = section.items.filter((n) => {
      const cat = mapCategory(n.type);
      if (filter === 'Queue') return cat === 'queue';
      if (filter === 'Bookings') return cat === 'booking';
      if (filter === 'Loyalty') return cat === 'loyalty' || cat === 'review';
      return true;
    });
    if (items.length > 0) result.push({ section: section.section, items });
  }
  return result;
}

// ════════════════════════════════════════════════════════════
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const s = useMemo(() => createS(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation();
  const dialog = useDialog();
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');
  const [refreshing, setRefreshing] = useState(false);

  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markRead,
    markAllRead,
    clearAll,
    deleteOne,
  } = useNotificationStore();

  // Fetch on focus
  useFocusEffect(
    useCallback(() => {
      fetchNotifications('CUSTOMER', true);
    }, []),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchNotifications('CUSTOMER', true);
    setRefreshing(false);
  }, []);

  const handleMarkAllRead = useCallback(() => {
    if (unreadCount > 0) markAllRead('CUSTOMER');
  }, [unreadCount]);

  const handleClearAll = useCallback(() => {
    if (notifications.length === 0) return;
    dialog.confirm({
      title: 'Clear All Notifications',
      message: 'Are you sure you want to delete all notifications? This cannot be undone.',
      confirmText: t('notif.clearAll'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
    }).then((confirmed) => {
      if (confirmed) clearAll('CUSTOMER');
    });
  }, [notifications.length]);

  const handlePress = useCallback((notif: AppNotification) => {
    if (!notif.isRead) markRead('CUSTOMER', notif.id);
  }, []);

  const handleLongPress = useCallback((notif: AppNotification) => {
    dialog.confirm({
      title: 'Delete Notification',
      message: 'Are you sure you want to delete this notification?',
      confirmText: 'Delete',
      cancelText: t('common.cancel'),
      variant: 'destructive',
    }).then((confirmed) => {
      if (confirmed) deleteOne('CUSTOMER', notif.id);
    });
  }, []);

  const sections = groupByDate(notifications);
  const data = filterNotifications(sections, activeFilter);

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={C.bg} />

      {/* ═══ Header ═══ */}
      <View style={s.header}>
        <Pressable onPress={() => nav.goBack()} style={s.backBtn} hitSlop={12}>
          <BackIcon size={24} color={C.white} />
        </Pressable>
        <Text style={s.headerTitle}>{t('notif.title')}</Text>
        <View style={s.headerActions}>
          {unreadCount > 0 && (
            <Pressable onPress={handleMarkAllRead} style={s.markAllBtn} hitSlop={8}>
              <CheckAllIcon size={20} color={C.primary} />
            </Pressable>
          )}
          {notifications.length > 0 && (
            <Pressable onPress={handleClearAll} style={s.markAllBtn} hitSlop={8}>
              <TrashIcon size={20} color="#f87171" />
            </Pressable>
          )}
          {notifications.length === 0 && <View style={{ width: 40 }} />}
        </View>
      </View>

      {/* ═══ Filters ═══ */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterRow}
      >
        {FILTERS.map((f) => {
          const active = f === activeFilter;
          return (
            <Pressable
              key={f}
              onPress={() => setActiveFilter(f)}
              style={[s.filterChip, active && s.filterChipActive]}
            >
              <Text style={[s.filterText, active && s.filterTextActive]}>{f}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* ═══ Notifications ═══ */}
      {loading && notifications.length === 0 ? (
        <View style={s.emptyWrap}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 32 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={C.primary}
              colors={[C.primary]}
            />
          }
        >
          {data.length === 0 && (
            <View style={s.emptyWrap}>
              <Text style={s.emptyText}>{t('notif.noNotifications')}</Text>
            </View>
          )}

          {data.map((section) => (
            <View key={section.section} style={s.sectionWrap}>
              <Text style={s.sectionLabel}>{section.section}</Text>

              {section.items.map((notif) => {
                const cat = mapCategory(notif.type);
                const meta = getCategoryMeta(cat);
                return (
                  <Pressable
                    key={notif.id}
                    onPress={() => handlePress(notif)}
                    onLongPress={() => handleLongPress(notif)}
                    style={({ pressed }) => [
                      s.card,
                      notif.isRead && s.cardRead,
                      pressed && { transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    {/* Unread dot */}
                    {!notif.isRead && <View style={s.unreadDot} />}

                    {/* Icon */}
                    <View style={[s.iconCircle, { backgroundColor: meta.bg }]}>
                      <meta.Icon size={24} color={meta.fg} />
                    </View>

                    {/* Content */}
                    <View style={s.cardBody}>
                      <Text style={s.cardTitle}>{notif.title}</Text>
                      <Text style={s.cardDesc}>{notif.body}</Text>
                      <Text style={s.cardTime}>{timeAgo(notif.createdAt)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

// ════════════════════════════════════════════════════════════
const createS = (C: typeof DARK) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markAllBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerTitle: {
    color: C.white,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },

  // Filters
  filterRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  filterChip: {
    height: 36,
    paddingHorizontal: 20,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  filterText: {
    color: C.gray300,
    fontSize: 14,
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#0a1a1f',
    fontWeight: '700',
  },

  // List
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 24,
  },

  // Section
  sectionWrap: {
    gap: 12,
  },
  sectionLabel: {
    color: C.gray500,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    paddingHorizontal: 8,
  },

  // Card
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 16,
    borderRadius: 24,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardRead: {
    opacity: 0.7,
  },

  unreadDot: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.primary,
    shadowColor: C.primaryGlow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },

  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardBody: {
    flex: 1,
    gap: 4,
    paddingRight: 16,
  },
  cardTitle: {
    color: C.white,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  cardDesc: {
    color: C.gray400,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
  },
  cardTime: {
    color: C.gray500,
    fontSize: 11,
    marginTop: 4,
  },

  // Empty state
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: C.gray500,
    fontSize: 15,
    fontWeight: '500',
  },
});
