// ════════════════════════════════════════════════════════════
//  Live Queue Tracking Screen — c_12 HTML reference
//  Shows your position, estimated wait, queue progress timeline
// ════════════════════════════════════════════════════════════

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  Animated,
  Easing,
  Share,
  Alert,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, useRoute, CommonActions } from '@react-navigation/native';
import { BookingStore } from '../../store/BookingStore';
import { fetchLiveQueue } from '../../services/customer.api';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

// ─── Palette ──────────────────────────────────────────────
const DARK = {
  bg: '#0a0e1a',
  primary: '#13c8ec',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  green500: '#22c55e',
  red400: '#f87171',
  white3: 'rgba(255,255,255,0.05)',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
  white15: 'rgba(255,255,255,0.15)',
  white20: 'rgba(255,255,255,0.2)',
};

// ─── SVG Icons ────────────────────────────────────────────
const BackIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);
const MoreIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
  </Svg>
);
const ChatIcon = ({ size = 20, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z" />
  </Svg>
);
const CalendarIcon = ({ size = 18, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z" />
  </Svg>
);
const CancelIcon = ({ size = 18, color = DARK.red400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z" />
  </Svg>
);
const ContentCutIcon = ({ size = 16, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z" />
  </Svg>
);
const PersonIcon = ({ size = 16, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </Svg>
);
const PersonOutlineIcon = ({ size = 16, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 5.9c1.16 0 2.1.94 2.1 2.1s-.94 2.1-2.1 2.1S9.9 9.16 9.9 8s.94-2.1 2.1-2.1m0 9c2.97 0 6.1 1.46 6.1 2.1v1.1H5.9V17c0-.64 3.13-2.1 6.1-2.1M12 4C9.79 4 8 5.79 8 8s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 9c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4z" />
  </Svg>
);
const FaceIcon = ({ size = 18, color = '#0a0e1a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9 11.75c-.69 0-1.25.56-1.25 1.25s.56 1.25 1.25 1.25 1.25-.56 1.25-1.25-.56-1.25-1.25-1.25zm6 0c-.69 0-1.25.56-1.25 1.25s.56 1.25 1.25 1.25 1.25-.56 1.25-1.25-.56-1.25-1.25-1.25zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8 0-.29.02-.58.05-.86 2.36-1.05 4.23-2.98 5.21-5.37C11.07 8.33 14.05 10 17.42 10c.78 0 1.53-.09 2.25-.26.21.71.33 1.47.33 2.26 0 4.41-3.59 8-8 8z" />
  </Svg>
);
const QueueListIcon = ({ size = 20, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z" />
  </Svg>
);

// ─── Build dynamic timeline from real queue data ─────────
function buildTimeline(
  entries: any[],
  myEntryId: string | undefined,
  position: number,
  waitTime: number,
) {
  const items: { id: string; label: string; subLabel: string; badge: string; type: 'in-chair' | 'next' | 'you' | 'future' }[] = [];

  if (!Array.isArray(entries) || entries.length === 0) {
    // Fallback when no real data
    items.push({
      id: 'you',
      label: 'You',
      subLabel: waitTime > 0 ? `~${waitTime} mins wait` : 'No wait',
      badge: 'Your Turn',
      type: 'you',
    });
    return items;
  }

  // Sort entries by position
  const sorted = [...entries].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  let foundYou = false;

  for (const entry of sorted) {
    const isMe = entry.id === myEntryId;
    const isInChair = entry.status === 'IN_CHAIR';
    const name = entry.customerName || entry.customer?.firstName
      ? `${entry.customer?.firstName ?? ''} ${(entry.customer?.lastName ?? '').charAt(0)}.`.trim()
      : `Guest #${entry.position}`;

    if (isMe) {
      foundYou = true;
      items.push({
        id: 'you',
        label: 'You',
        subLabel: isInChair ? 'In chair' : (waitTime > 0 ? `~${waitTime} mins wait` : 'No wait'),
        badge: isInChair ? 'In Chair' : 'Your Turn',
        type: 'you',
      });
    } else if (isInChair) {
      items.push({
        id: entry.id,
        label: `${name} (In Chair)`,
        subLabel: entry.serviceName ? `Getting ${entry.serviceName}` : 'Being served',
        badge: 'In Chair',
        type: 'in-chair',
      });
    } else {
      items.push({
        id: entry.id,
        label: name,
        subLabel: `~${entry.estimatedWaitMinutes ?? 0} mins wait`,
        badge: foundYou ? 'Behind You' : 'Ahead',
        type: foundYou ? 'future' : 'next',
      });
    }
  }

  // If didn't find our entry, add at end
  if (!foundYou) {
    items.push({
      id: 'you',
      label: 'You',
      subLabel: waitTime > 0 ? `~${waitTime} mins wait` : 'No wait',
      badge: 'Your Turn',
      type: 'you',
    });
  }

  return items;
}

// ════════════════════════════════════════════════════════════
class TicketErrorBoundary extends React.Component<{children: React.ReactNode}, {error: any}> {
  state = { error: null as any };
  static getDerivedStateFromError(error: any) { return { error }; }
  componentDidCatch(error: any, info: any) {
    console.error('[LiveQueueTicket] CRASH:', error?.message, error?.stack, info?.componentStack);
    Alert.alert('Debug Crash', `${error?.message}\n\nStack: ${(error?.stack || '').slice(0, 500)}`);
  }
  render() {
    if (this.state.error) {
      return (
        <View style={{flex:1,backgroundColor:'#0a0e1a',alignItems:'center',justifyContent:'center',padding:20}}>
          <Text style={{color:'#f87171',fontSize:16,fontWeight:'700',marginBottom:8}}>Screen Crashed</Text>
          <Text style={{color:'#9ca3af',fontSize:12,textAlign:'center'}}>{String(this.state.error?.message || this.state.error)}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function LiveQueueTicketScreen() {
  return (
    <TicketErrorBoundary>
      <LiveQueueTicketContent />
    </TicketErrorBoundary>
  );
}

function LiveQueueTicketContent() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const dialog = useDialog();

  // Read from BookingStore for real-time data, fallback to route params
  const queueData = BookingStore.getQueue() || {};
  const params = route.params || {};
  const salonId = params.salon?.id || queueData.salonId || '';
  const barberObj = queueData.barber || { name: '', avatar: null };
  const barberName = queueData.isInQueue
    ? (barberObj.name || 'Any Available')
    : (params.barber?.name ?? 'Any Available');
  const barberAvatar = queueData.isInQueue
    ? (barberObj.avatar || null)
    : (params.barber?.avatar ?? params.barber?.image ?? null);
  const myEntryId = queueData.queueEntryId;

  const [livePosition, setLivePosition] = useState(queueData.isInQueue ? (queueData.position || 1) : (params.position ?? 1));
  const [liveWaitTime, setLiveWaitTime] = useState(queueData.isInQueue ? (queueData.waitTime || 0) : (params.waitTime ?? 0));
  const [liveEntries, setLiveEntries] = useState<any[]>([]);

  // Poll live queue data
  useEffect(() => {
    if (!salonId) return;
    const poll = () => {
      fetchLiveQueue(salonId)
        .then(res => {
          const raw = res.data?.entries ?? res.data;
          const entries = Array.isArray(raw) ? raw : [];
          setLiveEntries(entries);
          // Find our entry by ID
          const myEntry = entries.find((e: any) => e.id === myEntryId || e.isCurrentUser);
          if (myEntry) {
            setLivePosition(myEntry.position ?? livePosition);
            setLiveWaitTime(myEntry.estimatedWaitMinutes ?? liveWaitTime);
            // Also update BookingStore so HomeScreen stays in sync
            BookingStore.updateQueueLive({
              waitTime: myEntry.estimatedWaitMinutes ?? liveWaitTime,
              position: myEntry.position ?? livePosition,
            });
          }
        })
        .catch(() => {});
    };
    poll();
    const interval = setInterval(poll, 10000);
    return () => clearInterval(interval);
  }, [salonId]);

  const position = livePosition;
  const waitTime = liveWaitTime;

  const QUEUE_TIMELINE = buildTimeline(liveEntries, myEntryId, position, waitTime);

  // Pulse for LIVE badge
  const pulseAnim = useRef(new Animated.Value(0)).current;
  // Pulse for "You" timeline node
  const youPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // LIVE badge ping
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // You node pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(youPulse, {
          toValue: 1.4,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(youPulse, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const getOrdinal = (n: number) => {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* BG glows */}
      <View style={st.bgGlow1} />
      <View style={st.bgGlow2} />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <BackIcon />
        </Pressable>
        <Text style={st.headerTitle}>{t('booking.liveQueue')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Hero Status Card ─── */}
        <View style={st.heroWrap}>
          {/* Pulsing glow behind card */}
          <Animated.View style={[st.heroPulse, {
            opacity: pulseAnim.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0.3, 0.6, 0.3],
            }),
          }]} />

          <View style={st.heroCard}>
            {/* Top Row: Position + Waiting badge */}
            <View style={st.heroTop}>
              <View>
                <Text style={st.heroLabel}>{t('queue.yourPosition')}</Text>
                <View style={st.heroPositionRow}>
                  <Text style={st.heroPositionNum}>{getOrdinal(position)}</Text>
                  <Text style={st.heroPositionSuffix}> in line</Text>
                </View>
              </View>
              <View style={st.waitingBadge}>
                <View style={st.waitingDotWrap}>
                  <Animated.View style={[st.waitingDotPing, {
                    opacity: pulseAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.75, 0],
                    }),
                    transform: [{ scale: pulseAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 2.2],
                    })}],
                  }]} />
                  <View style={st.waitingDot} />
                </View>
                <Text style={st.waitingText}>Waiting</Text>
              </View>
            </View>

            {/* Wait Time */}
            <View style={st.waitTimeWrap}>
              <Text style={st.waitTimeValue}>{waitTime === 0 ? 'No wait' : `~${waitTime} mins`}</Text>
              <Text style={st.waitTimeSub}>{t('queue.estimatedWait')}</Text>
            </View>

            {/* Divider */}
            <View style={st.heroDivider} />

            {/* Barber Profile */}
            <View style={st.barberRow}>
              <View style={st.barberLeft}>
                <View style={st.barberAvatarWrap}>
                  {barberAvatar ? (
                    <Image source={{ uri: barberAvatar }} style={st.barberAvatar} />
                  ) : (
                    <View style={[st.barberAvatar, { backgroundColor: 'rgba(19,200,236,0.15)', alignItems: 'center', justifyContent: 'center' }]}>
                      <PersonIcon size={20} color={C.primary} />
                    </View>
                  )}
                  <View style={st.barberOnline} />
                </View>
                <View>
                  <Text style={st.barberLabel}>Session with</Text>
                  <Text style={st.barberName}>{barberName}</Text>
                </View>
              </View>
              <Pressable style={st.chatBtn}>
                <ChatIcon size={20} color={C.primary} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* ─── Action Buttons Row ─── */}
        <View style={st.actionsRow}>
          <Pressable
            style={st.actionBtn}
            onPress={async () => {
              try {
                await Share.share({
                  message: `I'm ${getOrdinal(position)} in line at the queue! Estimated wait: ${waitTime === 0 ? 'No wait' : `~${waitTime} mins`}. Track live on Quick Cuts!`,
                });
              } catch (_e) {}
            }}
          >
            <CalendarIcon size={18} color={C.white} />
            <Text style={st.actionBtnText}>{t('queue.sharePosition') ?? 'Share Position'}</Text>
          </Pressable>
          <Pressable
            style={[st.actionBtn, st.actionBtnCancel]}
            onPress={async () => {
              const confirmed = await dialog.confirm({
                title: 'Leave Queue?',
                message: 'You will lose your current position in the queue. This cannot be undone.',
                variant: 'destructive',
                confirmText: 'Leave Queue',
                cancelText: 'Stay',
              });
              if (confirmed) {
                BookingStore.leaveQueue();
                nav.dispatch(
                  CommonActions.reset({
                    index: 0,
                    routes: [{ name: 'Customer/Tabs' }],
                  }),
                );
              }
            }}
          >
            <CancelIcon size={18} color={C.red400} />
            <Text style={[st.actionBtnText, { color: C.red400 }]}>{t('common.cancel')}</Text>
          </Pressable>
        </View>

        {/* ─── Queue Progress ─── */}
        <View style={st.progressSection}>
          <View style={st.progressHeader}>
            <QueueListIcon size={20} color={C.primary} />
            <Text style={st.progressTitle}>{t('queue.title')}</Text>
          </View>

          <View style={st.timeline}>
            {QUEUE_TIMELINE.map((item, idx) => {
              const isLast = idx === QUEUE_TIMELINE.length - 1;
              const isYou = item.type === 'you';
              const isInChair = item.type === 'in-chair';
              const isNext = item.type === 'next';
              const isFuture = item.type === 'future';
              const dimOpacity = (isInChair || isFuture) ? 0.5 : 1;

              return (
                <View key={item.id} style={st.timelineItem}>
                  {/* Left column: node + line */}
                  <View style={st.timelineLeft}>
                    {/* Node */}
                    {isYou ? (
                      <View style={st.youNodeWrap}>
                        <Animated.View style={[st.youNodePing, {
                          transform: [{ scale: youPulse }],
                          opacity: youPulse.interpolate({
                            inputRange: [1, 1.4],
                            outputRange: [0.3, 0],
                          }),
                        }]} />
                        <View style={st.youNode}>
                          <FaceIcon size={18} color={C.bg} />
                        </View>
                      </View>
                    ) : (
                      <View style={[
                        st.timelineNode,
                        isNext && st.timelineNodeNext,
                      ]}>
                        {isInChair ? (
                          <ContentCutIcon size={16} color={'#9CA3AF'} />
                        ) : isNext ? (
                          <PersonIcon size={16} color={C.white} />
                        ) : (
                          <PersonOutlineIcon size={16} color={'#9CA3AF'} />
                        )}
                      </View>
                    )}
                    {/* Connecting line */}
                    {!isLast && (
                      <View style={[
                        st.timelineLine,
                        isNext && st.timelineLineGradient,
                      ]} />
                    )}
                  </View>

                  {/* Right column: content */}
                  <View style={[st.timelineRight, isLast && { paddingBottom: 0 }]}>
                    {isYou ? (
                      <View style={st.youCard}>
                        <View style={st.youCardInner}>
                          <View>
                            <Text style={st.youCardName}>{item.label}</Text>
                            <Text style={st.youCardSub}>{item.subLabel}</Text>
                          </View>
                          <View style={st.youBadge}>
                            <Text style={st.youBadgeText}>{item.badge}</Text>
                          </View>
                        </View>
                      </View>
                    ) : (
                      <View style={[st.timelineContent, { opacity: dimOpacity }]}>
                        <View>
                          <Text style={st.timelineLabel}>{item.label}</Text>
                          <Text style={[
                            st.timelineSub,
                            isNext && { color: C.primary },
                          ]}>{item.subLabel}</Text>
                        </View>
                        <View style={st.timelineBadge}>
                          <Text style={st.timelineBadgeText}>{item.badge}</Text>
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────
const createSt = (C: Record<string, string>) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  bgGlow1: {
    position: 'absolute',
    top: '-10%',
    right: '-10%',
    width: 500,
    height: 500,
    borderRadius: 250,
    backgroundColor: 'rgba(19,200,236,0.1)',
  },
  bgGlow2: {
    position: 'absolute',
    bottom: '-10%',
    left: '-20%',
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(59,130,246,0.1)',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.white5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  // Hero Status Card
  heroWrap: {
    marginTop: 12,
    marginBottom: 20,
    position: 'relative',
  },
  heroPulse: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(19,200,236,0.2)',
    borderRadius: 20,
  },
  heroCard: {
    backgroundColor: C.white3,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: C.white5,
    overflow: 'hidden',
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#D1D5DB',
    marginBottom: 4,
  },
  heroPositionRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  heroPositionNum: {
    fontSize: 48,
    fontWeight: '800',
    color: C.primary,
    letterSpacing: -2,
  },
  heroPositionSuffix: {
    fontSize: 20,
    fontWeight: '500',
    color: '#FFFFFF',
    marginLeft: 4,
  },
  waitingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(19,200,236,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  waitingDotWrap: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waitingDotPing: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.primary,
  },
  waitingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.primary,
  },
  waitingText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.primary,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  // Wait Time
  waitTimeWrap: {
    marginBottom: 28,
  },
  waitTimeValue: {
    fontSize: 24,
    fontWeight: '700',
    color: C.white,
    marginBottom: 4,
  },
  waitTimeSub: {
    fontSize: 13,
    color: '#D1D5DB',
  },

  // Hero Divider
  heroDivider: {
    height: 1,
    backgroundColor: 'transparent',
    marginBottom: 20,
    // gradient-like divider via border
    borderBottomWidth: 1,
    borderBottomColor: C.white10,
  },

  // Barber Row
  barberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  barberAvatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: C.white10,
    overflow: 'hidden',
    position: 'relative',
  },
  barberAvatar: {
    width: '100%',
    height: '100%',
  },
  barberOnline: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.green500,
    borderWidth: 2,
    borderColor: C.bg,
  },
  barberLabel: {
    fontSize: 12,
    color: '#D1D5DB',
    marginBottom: 2,
  },
  barberName: {
    fontSize: 16,
    fontWeight: '700',
    color: C.white,
  },
  chatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Action Buttons
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.white10,
    backgroundColor: C.white5,
  },
  actionBtnCancel: {},
  actionBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Queue Progress
  progressSection: {
    marginBottom: 24,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: C.white,
  },

  // Timeline
  timeline: {},
  timelineItem: {
    flexDirection: 'row',
  },
  timelineLeft: {
    width: 32,
    alignItems: 'center',
    marginRight: 16,
  },
  timelineNode: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineNodeNext: {
    backgroundColor: C.white10,
    borderColor: C.white20,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: C.white5,
    marginVertical: 4,
  },
  timelineLineGradient: {
    backgroundColor: 'rgba(19,200,236,0.3)',
  },
  timelineRight: {
    flex: 1,
    paddingBottom: 32,
    paddingTop: 4,
  },
  timelineContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  timelineLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: C.white,
  },
  timelineSub: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 2,
  },
  timelineBadge: {
    backgroundColor: C.white5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timelineBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#D1D5DB',
  },

  // You node
  youNodeWrap: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  youNodePing: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.primary,
  },
  youNode: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  youCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(19,200,236,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.2)',
  },
  youCardInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  youCardName: {
    fontSize: 15,
    fontWeight: '700',
    color: C.white,
  },
  youCardSub: {
    fontSize: 13,
    color: 'rgba(19,200,236,0.8)',
    marginTop: 2,
  },
  youBadge: {
    backgroundColor: C.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  youBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.bg,
  },
});
