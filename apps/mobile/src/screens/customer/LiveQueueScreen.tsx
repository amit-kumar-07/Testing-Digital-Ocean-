// ════════════════════════════════════════════════════════════
//  Customer Queue Preview Screen
//  Shows current queue & projected position if user joins
//  Now reads from salon route params for real-time data
// ════════════════════════════════════════════════════════════

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Animated,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { spacing, borderRadius, typography } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { fetchLiveQueue } from '../../services/customer.api';
import { apiClient } from '../../services/api';
import { useTranslation } from '../../i18n';

// ─── Helper: generate queue members from API or fallback ───
function buildQueueMembers(waitCount: number) {
  const members: { id: string; name: string; avatar: string; status: string; estimatedMin: number }[] = [];
  for (let i = 0; i < Math.min(waitCount, 6); i++) {
    members.push({
      id: String(i + 1),
      name: `Guest #${i + 1}`,
      avatar: `https://ui-avatars.com/api/?name=G${i + 1}&background=13c8ec&color=fff&size=150`,
      status: i === 0 ? 'in-chair' : 'waiting',
      estimatedMin: i === 0 ? 8 : (i + 1) * 10,
    });
  }
  return members;
}

// ─── Icons ─────────────────────────────────────────────────
const BackIcon = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="m7.825 13 4.9 4.9q.3.3.288.7-.013.4-.313.7-.3.3-.713.3-.412 0-.712-.3l-6.6-6.6q-.15-.15-.212-.325-.063-.175-.063-.375t.063-.375q.062-.175.212-.325l6.6-6.6q.275-.275.688-.288.412-.012.712.288.3.3.3.713 0 .412-.3.712L7.825 11H19q.425 0 .713.287Q20 11.575 20 12t-.287.712Q19.425 13 19 13Z" />
  </Svg>
);

const LocationIcon = ({ size = 20, color = 'rgba(255,255,255,0.7)' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 12q.825 0 1.413-.588Q14 10.825 14 10t-.587-1.413Q12.825 8 12 8q-.825 0-1.412.587Q10 9.175 10 10q0 .825.588 1.412Q11.175 12 12 12Zm0 7.35q3.05-2.8 4.525-5.088Q18 12.35 18 10.2q0-2.725-1.738-4.463Q14.525 4 12 4 9.475 4 7.737 5.737 6 7.475 6 10.2q0 2.15 1.475 4.437Q8.95 16.925 12 19.35ZM12 22q-4.025-3.425-6.012-6.363Q4 12.7 4 10.2q0-3.75 2.413-5.975Q8.825 2 12 2q3.175 0 5.588 2.225Q20 6.45 20 10.2q0 2.5-1.988 5.437Q16.025 18.575 12 22Z" />
  </Svg>
);

const PersonIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 12q-1.65 0-2.825-1.175Q8 9.65 8 8q0-1.65 1.175-2.825Q10.35 4 12 4q1.65 0 2.825 1.175Q16 6.35 16 8q0 1.65-1.175 2.825Q13.65 12 12 12Zm-8 8v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.55-.775 3.15-1.163Q10.35 13 12 13t3.25.387q1.6.388 3.15 1.163.725.375 1.163 1.087Q20 16.35 20 17.2V20Z" />
  </Svg>
);

const ChairIcon = ({ size = 20, color = '#22C55E' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M7 18v-2h10v2H7Zm-2-4h2V8h6v6h2V8h1.5q.825 0 1.413.588Q19 9.175 19 10v4h2v2H3v-2h2Z" />
  </Svg>
);

const QueueIcon = ({ size = 20, color = '#3CBCB0' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M1 20v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.55-.775 3.15-1.163Q7.35 13 9 13t3.25.387q1.6.388 3.15 1.163.725.375 1.163 1.087Q17 16.35 17 17.2V20H1Zm18 0v-3q0-1.1-.612-2.113-.613-1.012-1.738-1.737 1.275.15 2.4.513 1.125.362 2.1.862.9.45 1.375 1.113Q23 16.3 23 17v3h-4ZM9 12q-1.65 0-2.825-1.175Q5 9.65 5 8q0-1.65 1.175-2.825Q7.35 4 9 4q1.65 0 2.825 1.175Q13 6.35 13 8q0 1.65-1.175 2.825Q10.65 12 9 12Zm10-4q0 1.65-1.175 2.825Q16.65 12 15 12q-.275 0-.7-.063-.425-.062-.7-.137.675-.8 1.038-1.775Q15 9.05 15 8t-.362-2.025Q14.275 5 13.6 4.2q.35-.125.7-.163Q14.65 4 15 4q1.65 0 2.825 1.175Q19 6.35 19 8Z" />
  </Svg>
);

const StarIcon = ({ size = 14, color = '#F59E0B' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="m12 17.27 4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72 3.67-3.18c.67-.58.31-1.68-.57-1.75l-4.83-.41-1.89-4.46c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18-1.1 4.72c-.2.86.73 1.54 1.49 1.08l4.15-2.5Z" />
  </Svg>
);

// ─── Main Screen ───────────────────────────────────────────
const CustomerLiveQueueScreen: React.FC = () => {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Read salon from route params
  const salon = route.params?.salon ?? { name: 'Salon', rating: 4.8, waitCount: 0, distance: '0.5 km' };
  const waitCount = salon.waitCount ?? 0;

  // Fetch live queue from API (using summary endpoint for accurate per-barber data)
  const [apiMembers, setApiMembers] = useState<any[]>([]);
  const [perBarber, setPerBarber] = useState<any[]>([]);

  // Poll queue data every 10s for real-time updates
  useEffect(() => {
    if (!salon.id) return;
    const fetchData = () => {
      apiClient.get(`/salons/${salon.id}/queue/summary`)
        .then(res => {
          const data = res.data;
          const entries = data?.entries || [];
          const mapped = entries.map((e: any, i: number) => {
            const custName = e.customer?.firstName
              ? `${e.customer.firstName} ${(e.customer.lastName || '').charAt(0)}.`
              : (e.customerName || `Guest #${i + 1}`);
            const avatarBase = e.customer?.avatarUrl;
            const avatar = avatarBase && avatarBase.startsWith('http')
              ? avatarBase
              : avatarBase
                ? `http://134.209.147.178${avatarBase.startsWith('/') ? '' : '/'}${avatarBase}`
                : `https://ui-avatars.com/api/?name=${encodeURIComponent(custName)}&background=13c8ec&color=fff&size=150`;
            return {
              id: e.id || String(i),
              name: custName,
              avatar,
              status: e.status === 'IN_CHAIR' ? 'in-chair' : 'waiting',
              estimatedMin: e.estimatedWaitMinutes ?? 0,
              barberName: e.barber ? `${e.barber.firstName} ${e.barber.lastName}`.trim() : null,
              serviceName: e.serviceName || null,
            };
          });
          setApiMembers(mapped);
          if (data?.perBarber) setPerBarber(data.perBarber);
        })
        .catch(() => {
          // Fallback to regular queue endpoint
          fetchLiveQueue(salon.id)
            .then(res => {
              const raw = res.data?.entries ?? res.data;
              const entries = Array.isArray(raw) ? raw : [];
              const mapped = entries.map((e: any, i: number) => {
                const custName = e.customer?.firstName
                  ? `${e.customer.firstName} ${(e.customer.lastName || '').charAt(0)}.`
                  : (e.customerName || `Guest #${i + 1}`);
                const avatarBase = e.customer?.avatarUrl;
                const avatar = avatarBase && avatarBase.startsWith('http')
                  ? avatarBase
                  : avatarBase
                    ? `http://134.209.147.178${avatarBase.startsWith('/') ? '' : '/'}${avatarBase}`
                    : `https://ui-avatars.com/api/?name=${encodeURIComponent(custName)}&background=13c8ec&color=fff&size=150`;
                return {
                  id: e.id || String(i),
                  name: custName,
                  avatar,
                  status: e.status === 'IN_CHAIR' ? 'in-chair' : 'waiting',
                  estimatedMin: e.estimatedWaitMinutes ?? 0,
                  barberName: e.barber ? `${e.barber.firstName} ${e.barber.lastName}`.trim() : null,
                };
              });
              setApiMembers(mapped);
            })
            .catch(() => {});
        });
    };
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [salon.id]);

  const QUEUE_MEMBERS = apiMembers.length > 0 ? apiMembers : buildQueueMembers(waitCount);
  const waitingMembers = QUEUE_MEMBERS.filter((m: any) => m.status !== 'in-chair');
  const PROJECTED_POSITION = waitingMembers.length + 1;
  // Use per-barber min wait if available, otherwise estimate from waiting members
  const PROJECTED_WAIT = perBarber.length > 0
    ? Math.min(...perBarber.map((b: any) => b.estimatedWaitForNew))
    : (waitingMembers.length === 0 ? 0 : waitingMembers.reduce((s: number, m: any) => s + (m.estimatedMin ?? 10), 0));
  const isOpen = salon.status !== 'closed';

  // Pulse animation for LIVE badge
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Entry slide animation
  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const getOrdinalSuffix = (num: number) => {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = num % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  };

  const currentlyServing = QUEUE_MEMBERS.filter(m => m.status === 'in-chair');
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Gradient Background */}
      <LinearGradient
        colors={isDark ? ['#0d1e23', '#0f252b', '#0d1e23'] : [colors.bgPrimary, colors.bgDarkAlt, colors.bgPrimary]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <BackIcon size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('queue.title')}</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Salon Info */}
        <View style={styles.salonCard}>
          <View style={styles.salonRow}>
            <View style={styles.salonIconBg}>
              <LocationIcon size={22} color={colors.primary} />
            </View>
            <View style={styles.salonInfo}>
              <Text style={styles.salonName}>{salon.name}</Text>
              <Text style={styles.salonAddress}>{salon.distance ?? '0.5 km'} away</Text>
            </View>
            <View style={styles.ratingBadge}>
              <StarIcon size={12} />
              <Text style={styles.ratingText}>{salon.rating ?? 4.8}</Text>
            </View>
          </View>
          {isOpen && (
            <View style={styles.openBadge}>
              <View style={styles.openDot} />
              <Text style={styles.openText}>Open Now</Text>
            </View>
          )}
        </View>

        {/* Queue Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryGlow} />

          {/* LIVE Badge */}
          <Animated.View style={[styles.liveBadge, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </Animated.View>

          {/* Queue Count */}
          <View style={styles.queueCountRow}>
            <QueueIcon size={22} color={colors.primary} />
            <Text style={styles.queueCountText}>
              {QUEUE_MEMBERS.length} {QUEUE_MEMBERS.length === 1 ? 'person' : 'people'} in queue
            </Text>
          </View>

          {/* Currently Serving */}
          {currentlyServing.length > 0 && (
            <View style={styles.servingRow}>
              <ChairIcon size={16} color={colors.success} />
              <Text style={styles.servingText}>
                {currentlyServing.length} currently being served
              </Text>
            </View>
          )}
        </View>

        {/* Queue Members List */}
        <View style={styles.queueListCard}>
          {/* Per-Barber Breakdown */}
          {perBarber.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Barber Queues</Text>
              {perBarber.map((b: any) => (
                <View key={b.barberId} style={[styles.memberRow, { paddingVertical: 10 }]}>  
                  {b.barberAvatar ? (
                    <Image source={{ uri: b.barberAvatar }} style={styles.memberAvatar} />
                  ) : (
                    <View style={[styles.memberAvatar, { backgroundColor: colors.primary + '33', justifyContent: 'center', alignItems: 'center' }]}>
                      <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>
                        {(b.barberName || '?')[0].toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{b.barberName || 'Barber'}</Text>
                    {b.currentlyServing ? (
                      <Text style={styles.memberStatusServing}>Serving: {b.currentlyServing.customerName}</Text>
                    ) : (
                      <Text style={styles.memberStatusWaiting}>Available</Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.memberTime}>{b.waitingCount} waiting</Text>
                    <Text style={{ fontSize: 11, color: colors.textSecondary }}>~{b.estimatedWaitForNew} min</Text>
                  </View>
                </View>
              ))}
              <View style={{ height: 16 }} />
            </>
          )}

          <Text style={styles.sectionTitle}>Current Queue</Text>

          {QUEUE_MEMBERS.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.success, marginBottom: 4 }}>No one in queue!</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>You'll be served immediately</Text>
            </View>
          ) : QUEUE_MEMBERS.map((member, index) => {
            const isInChair = member.status === 'in-chair';
            // Compute the waiting position (only count non-in-chair entries)
            const waitingPosition = isInChair
              ? 0
              : QUEUE_MEMBERS.slice(0, index).filter(m => m.status !== 'in-chair').length + 1;
            return (
              <Animated.View
                key={member.id}
                style={[
                  styles.memberRow,
                  index === QUEUE_MEMBERS.length - 1 && styles.memberRowLast,
                  {
                    opacity: slideAnim,
                    transform: [{
                      translateX: slideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [40, 0],
                      }),
                    }],
                  },
                ]}
              >
                {/* Position Number */}
                <View style={[
                  styles.positionBadge,
                  isInChair && styles.positionBadgeServing,
                ]}>
                  {isInChair ? (
                    <ChairIcon size={14} color={colors.success} />
                  ) : (
                    <Text style={styles.positionBadgeText}>{waitingPosition}</Text>
                  )}
                </View>

                {/* Avatar */}
                <Image
                  source={{ uri: member.avatar }}
                  style={[
                    styles.memberAvatar,
                    isInChair && styles.memberAvatarServing,
                  ]}
                />

                {/* Name */}
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  {isInChair ? (
                    <Text style={styles.memberStatusServing}>In chair{member.barberName ? ` · ${member.barberName}` : ''}</Text>
                  ) : (
                    <Text style={styles.memberStatusWaiting}>Waiting{member.barberName ? ` · ${member.barberName}` : ''}</Text>
                  )}
                </View>

                {/* Estimated Time */}
                <Text style={[
                  styles.memberTime,
                  isInChair && styles.memberTimeServing,
                ]}>
                  ~{member.estimatedMin} min
                </Text>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};

// ─── Styles ────────────────────────────────────────────────
const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.subtleBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  headerRight: {
    width: 40,
  },
  // ScrollView
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 40,
  },
  // Salon Card
  salonCard: {
    backgroundColor: colors.subtleBg,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
  },
  salonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  salonIconBg: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.lg,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  salonInfo: {
    flex: 1,
  },
  salonName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    fontSize: 16,
    marginBottom: 2,
  },
  salonAddress: {
    ...typography.bodySm,
    color: colors.textSecondary,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F59E0B',
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    gap: 6,
    marginTop: spacing.md,
    marginLeft: 60,
  },
  openDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  openText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.success,
  },
  // Queue Summary Card
  summaryCard: {
    backgroundColor: 'rgba(6, 208, 249, 0.07)',
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: `${colors.primary}20`,
    overflow: 'hidden',
  },
  summaryGlow: {
    position: 'absolute',
    top: -80,
    width: 260,
    height: 160,
    backgroundColor: colors.primary,
    opacity: 0.08,
    borderRadius: 130,
    transform: [{ scaleX: 1.5 }],
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
    letterSpacing: 1.5,
  },
  queueCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  queueCountText: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  servingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  servingText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.success,
  },
  // Queue List Card
  queueListCard: {
    backgroundColor: colors.subtleBg,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
    fontSize: 15,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBorder,
  },
  memberRowLast: {
    borderBottomWidth: 0,
    marginBottom: 0,
    paddingBottom: 0,
  },
  positionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.subtleBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  positionBadgeServing: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  positionBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  memberAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: spacing.md,
    borderWidth: 2,
    borderColor: colors.subtleBorder,
  },
  memberAvatarServing: {
    borderColor: `${colors.success}40`,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    fontSize: 14,
  },
  memberStatusServing: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.success,
    marginTop: 2,
  },
  memberStatusWaiting: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 2,
  },
  memberTime: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  memberTimeServing: {
    color: colors.success,
  },
  // Projected Position Card
  projectedCard: {
    backgroundColor: 'rgba(6, 208, 249, 0.06)',
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: `${colors.primary}25`,
    overflow: 'hidden',
  },
  projectedGlow: {
    position: 'absolute',
    bottom: -60,
    right: -40,
    width: 200,
    height: 140,
    backgroundColor: colors.primary,
    opacity: 0.06,
    borderRadius: 100,
    transform: [{ scaleX: 1.3 }],
  },
  projectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  projectedTitle: {
    ...typography.bodyBold,
    color: colors.primary,
    fontSize: 14,
  },
  projectedBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectedStat: {
    flex: 1,
    alignItems: 'center',
  },
  projectedStatValue: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  projectedStatLabel: {
    ...typography.bodySm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  projectedDivider: {
    width: 1,
    height: 50,
    backgroundColor: colors.subtleFill,
    marginHorizontal: spacing.lg,
  },
  // Info Card
  infoCard: {
    backgroundColor: colors.subtleBg,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
  },
  infoTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
    fontSize: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  infoStepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: `${colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoStepText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  infoText: {
    ...typography.bodySm,
    color: colors.textSecondary,
    flex: 1,
  },
  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.headerBg,
    borderTopWidth: 1,
    borderTopColor: colors.subtleBorder,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  joinButton: {
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
  },
  joinButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: spacing.sm,
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.bgDark,
    letterSpacing: 0.5,
  },
});

export default CustomerLiveQueueScreen;
