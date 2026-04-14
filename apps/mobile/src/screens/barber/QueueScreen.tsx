// ════════════════════════════════════════════════════════════
//  Barber Queue Screen — Queue & Flow Management
//  Matches Stitch b_35/b_36 designs
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  Modal,
  TextInput,
  Image,
  Animated,
  Pressable,
  Easing,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { spacing, borderRadius, typography, shadow } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { Routes } from '../../navigation/routes';
import { GlassCard } from '../../components';
import { useQueueStore, QueueEntryLocal } from '../../stores/queue.store';
import { useSalonStore, StaffBarber, SalonService } from '../../stores/salon.store';
import { useQueueSocket } from '../../hooks/useQueueSocket';
import { useBarberIdentity } from '../../hooks/useBarberIdentity';
import { QueueEntryStatus, QueueEntryType } from '@quick-cuts/shared';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Mock data removed — all data comes from queue/salon stores

interface BarberDisplay {
  id: string;
  name: string;
  avatarUrl: string;
  isAvailable: boolean;
  isOnLeave: boolean;
  isBusy: boolean; // true when barber has someone IN_CHAIR
}

interface ServiceDisplay {
  id: string;
  name: string;
  duration: number;
  price: number;
}

// ─── Icons ─────────────────────────────────────────────────
const GroupsIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M0 18v-1.575q0-1.1 1.113-1.763Q2.225 14 4 14q.325 0 .625.012.3.013.575.063-.35.5-.525 1.075-.175.575-.175 1.225V18Zm6 0v-1.625q0-1.625 1.663-2.625 1.662-1 4.337-1 2.7 0 4.35 1 1.65 1 1.65 2.625V18Zm13.5 0v-1.625q0-.65-.163-1.225-.162-.575-.487-1.075.275-.05.563-.063Q19.7 14 20 14q1.8 0 2.9.662 1.1.663 1.1 1.763V18ZM4 13q-.825 0-1.412-.588Q2 11.825 2 11t.588-1.413Q3.175 9 4 9t1.413.587Q6 10.175 6 11q0 .825-.587 1.412Q4.825 13 4 13Zm16 0q-.825 0-1.413-.588Q18 11.825 18 11t.587-1.413Q19.175 9 20 9q.825 0 1.413.587Q22 10.175 22 11q0 .825-.587 1.412Q20.825 13 20 13Zm-8-1q-1.25 0-2.125-.875T9 9q0-1.275.875-2.138Q10.75 6 12 6q1.275 0 2.137.862Q15 7.725 15 9q0 1.25-.863 2.125Q13.275 12 12 12Z" fill={color} />
  </Svg>
);

const ScheduleIcon = ({ size = 20, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 22q-2.075 0-3.9-.788-1.825-.787-3.175-2.137-1.35-1.35-2.137-3.175Q2 14.075 2 12t.788-3.9q.787-1.825 2.137-3.175 1.35-1.35 3.175-2.138Q9.925 2 12 2t3.9.787q1.825.788 3.175 2.138 1.35 1.35 2.137 3.175Q22 9.925 22 12t-.788 3.9q-.787 1.825-2.137 3.175-1.35 1.35-3.175 2.137Q14.075 22 12 22Zm2.8-4.8 1.4-1.4-3.2-3.2V7h-2v5.4Z" fill={color} />
  </Svg>
);

const AddCircleIcon = ({ size = 20, color = '#121212' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" fill="none" />
    <Path d="M12 8v8M8 12h8" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

const PhoneIcon = ({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19.95 21q-3.125 0-6.175-1.362-3.05-1.363-5.55-3.863-2.5-2.5-3.862-5.55Q3 7.175 3 4.05q0-.45.3-.75.3-.3.75-.3H8.1q.35 0 .625.238.275.237.325.562l.65 3.5q.05.4-.025.675-.075.275-.3.5L6.975 10.9q.5.925 1.187 1.787.688.863 1.513 1.663.775.775 1.625 1.437.85.663 1.825 1.163l2.35-2.35q.225-.225.588-.338.362-.112.712-.062l3.45.7q.35.1.575.363.225.262.225.587v4.1q0 .45-.3.75-.3.3-.75.3Z" />
  </Svg>
);

const ChatIcon = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M6 14h8v-2H6Zm0-3h12V9H6Zm0-3h12V6H6ZM2 22V4q0-.825.588-1.413Q3.175 2 4 2h16q.825 0 1.413.587Q22 3.175 22 4v12q0 .825-.587 1.413Q20.825 18 20 18H6Z" />
  </Svg>
);

const MoreVertIcon = ({ size = 20, color = '#94A3B8' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 20c-.55 0-1.02-.196-1.412-.587-.391-.392-.588-.863-.588-1.413s.196-1.02.588-1.413c.391-.391.862-.587 1.412-.587s1.02.196 1.412.587c.392.392.588.863.588 1.413s-.196 1.02-.588 1.413c-.391.391-.862.587-1.412.587Zm0-6c-.55 0-1.02-.196-1.412-.587-.391-.392-.588-.863-.588-1.413s.196-1.02.588-1.413c.391-.391.862-.587 1.412-.587s1.02.196 1.412.587c.392.392.588.863.588 1.413s-.196 1.02-.588 1.413c-.391.391-.862.587-1.412.587Zm0-6c-.55 0-1.02-.196-1.412-.588C10.196 7.021 10 6.55 10 6s.196-1.02.588-1.412C10.979 4.196 11.45 4 12 4s1.02.196 1.412.588C13.804 4.979 14 5.45 14 6s-.196 1.02-.588 1.412C13.021 7.804 12.55 8 12 8Z" />
  </Svg>
);

const CloseIcon = ({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5l5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6Z" />
  </Svg>
);

const PersonAddIcon = ({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M18 14v-3h-3V9h3V6h2v3h3v2h-3v3Zm-9-2q-1.65 0-2.825-1.175Q5 9.65 5 8q0-1.65 1.175-2.825Q7.35 4 9 4q1.65 0 2.825 1.175Q13 6.35 13 8q0 1.65-1.175 2.825Q10.65 12 9 12Zm-8 8v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.55-.775 3.15-1.163Q7.35 13 9 13t3.25.387q1.6.388 3.15 1.163.725.375 1.162 1.087Q17 16.35 17 17.2V20Z" />
  </Svg>
);

const TrendingDownIcon = ({ size = 16, color = '#94A3B8' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="m16 18-4-4-4.225 4.225-1.425-1.4L12 11.175l4 4 5.6-5.6H18v-2h6v6h-2v-3.6Z" />
  </Svg>
);

const ContentCutIcon = ({ size = 16, color = '#3CBCB0' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="m12 14.025-2.05 2.05q.175.4.263.813.087.412.087.862 0 1.65-1.175 2.825Q7.95 21.75 6.3 21.75t-2.825-1.175Q2.3 19.4 2.3 17.75q0-1.65 1.175-2.825Q4.65 13.75 6.3 13.75q.45 0 .862.088.413.087.813.262l2.05-2.1-2.05-2.025q-.4.175-.813.263-.412.087-.862.087-1.65 0-2.825-1.175Q2.3 7.975 2.3 6.325q0-1.65 1.175-2.825Q4.65 2.325 6.3 2.325q1.65 0 2.825 1.175Q10.3 4.675 10.3 6.325q0 .45-.088.863-.087.412-.262.812l9.6 9.6v2.15h-2.125Zm6.45-8.475-6.6 6.575-1.4-1.4 6.6-6.6h2.125v2.15ZM6.3 8.325q.825 0 1.413-.588.587-.587.587-1.412t-.587-1.412Q7.125 4.325 6.3 4.325q-.825 0-1.412.588-.588.587-.588 1.412t.588 1.413q.587.587 1.412.587Zm0 11.425q.825 0 1.413-.588.587-.587.587-1.412t-.587-1.412q-.588-.588-1.413-.588-.825 0-1.412.588-.588.587-.588 1.412t.588 1.412q.587.588 1.412.588Z" />
  </Svg>
);

const PersonIcon = ({ size = 20, color = '#3CBCB0' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 12q-1.65 0-2.825-1.175Q8 9.65 8 8q0-1.65 1.175-2.825Q10.35 4 12 4q1.65 0 2.825 1.175Q16 6.35 16 8q0 1.65-1.175 2.825Q13.65 12 12 12Zm-8 8v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.55-.775 3.15-1.163Q10.35 13 12 13t3.25.387q1.6.388 3.15 1.163.725.375 1.163 1.087Q20 16.35 20 17.2V20Z" fill={color} />
  </Svg>
);

const InfoIcon = ({ size = 14, color = '#6b7d82' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 17q.425 0 .713-.288Q13 16.425 13 16v-4q0-.425-.287-.713Q12.425 11 12 11q-.425 0-.712.287Q11 11.575 11 12v4q0 .425.288.712Q11.575 17 12 17Zm0-8q.425 0 .713-.288Q13 8.425 13 8q0-.425-.287-.713Q12.425 7 12 7q-.425 0-.712.287Q11 7.575 11 8q0 .425.288.712Q11.575 9 12 9Zm0 13q-2.075 0-3.9-.788-1.825-.787-3.175-2.137-1.35-1.35-2.137-3.175Q2 14.075 2 12t.788-3.9q.787-1.825 2.137-3.175 1.35-1.35 3.175-2.138Q9.925 2 12 2t3.9.787q1.825.788 3.175 2.138 1.35 1.35 2.137 3.175Q22 9.925 22 12t-.788 3.9q-.787 1.825-2.137 3.175-1.35 1.35-3.175 2.137Q14.075 22 12 22Z" fill={color} />
  </Svg>
);

const SwapHorizIcon = ({ size = 24, color = '#8b5cf6' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z" />
  </Svg>
);

const EditNoteIcon = ({ size = 20, color = '#3CBCB0' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 21v-2h8v2Zm0-4v-2h12v2Zm0-4v-2h12v2Zm0-4V7h12v2Zm0-4V3h12v2Zm14.175 12L14 13.825l.7-.7q.275-.275.688-.288.412-.012.712.288l.6.6q.3.3.288.7-.013.4-.288.675ZM12 21v-2.175l5.05-5.05 2.175 2.175-5.05 5.05Z" fill={color} />
  </Svg>
);

const CheckIcon = ({ size = 22, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.55 18l-5.7-5.7 1.425-1.425L9.55 15.15l9.175-9.175L20.15 7.4Z" fill={color} />
  </Svg>
);

const QueueIcon = ({ size = 20, color = '#121212' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 16v-2h8v2Zm0-4v-2h12v2Zm0-4V6h12v2Zm14 8v-3h-3v-2h3V8h2v3h3v2h-3v3Z" fill={color} />
  </Svg>
);

// ─── Main Screen ───────────────────────────────────────────
const BarberQueueScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [showActionsModal, setShowActionsModal] = useState(false);
  const [showReassignSheet, setShowReassignSheet] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [selectedFilterBarber, setSelectedFilterBarber] = useState<string>('all');

  // ─── Entrance animations ───────────────────────────────
  const headerAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const barbersAnim = useRef(new Animated.Value(0)).current;
  const queueAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.stagger(100, [
      Animated.spring(headerAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
      Animated.spring(statsAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
      Animated.spring(barbersAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
      Animated.spring(queueAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
    ]).start();

    // Pulse loop for LIVE badge
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.3, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    ).start();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const salon = useSalonStore(s => s.salon);
  const salonId = salon?.id;
  const isShopOpen = salon?.status === 'ACTIVE';
  const { isBarber, barberProfileId } = useBarberIdentity();
  const allEntries = useQueueStore(s => s.entries);
  const totalWaiting = useQueueStore(s => s.totalWaiting);
  const estimatedWait = useQueueStore(s => s.estimatedWaitMinutes);
  const globalQueue = useQueueStore();

  // Compute ALL active queue entries (no barber scoping — chips handle that)
  const queue = useMemo(() => {
    return allEntries.filter(
      e =>
        e.status === QueueEntryStatus.WAITING ||
        e.status === QueueEntryStatus.CALLED ||
        e.status === QueueEntryStatus.IN_CHAIR,
    );
  }, [allEntries]);

  // Derive barbers & services from real salon data — exclude owner (isOwner: true)
  const barbers: BarberDisplay[] = (salon?.barbers ?? [])
    .filter(b => !b.isOwner)
    .map(b => {
      const isBusy = allEntries.some(
        e => e.barberId === b.id && e.status === QueueEntryStatus.IN_CHAIR,
      );
      return {
        id: b.id,
        name: `${b.firstName} ${b.lastName}`.trim(),
        avatarUrl: resolveImageUrl(b.avatarUrl) || `https://ui-avatars.com/api/?name=${encodeURIComponent(b.firstName + '+' + (b.lastName || ''))}&background=1a3a3f&color=3cbcb0&size=150`,
        isAvailable: b.isAvailable,
        isOnLeave: !!b.isOnLeave,
        isBusy,
      };
    });
  const services: ServiceDisplay[] = (salon?.services ?? []).map(s => ({
    id: s.id,
    name: s.name,
    duration: s.durationMinutes,
    price: s.price,
  }));

  // Connect WebSocket + join salon room for real-time updates
  useQueueSocket();

  // Auto-scope: barbers see own queue chip pre-selected; owners see all
  useEffect(() => {
    if (isBarber && barberProfileId) {
      setSelectedFilterBarber(barberProfileId);
    } else {
      setSelectedFilterBarber('all');
    }
  }, [isBarber, barberProfileId]);

  // Fetch queue from API on mount + when salonId available + on screen focus
  useFocusEffect(
    useCallback(() => {
      if (salonId) {
        globalQueue.fetchQueue(salonId);
      }
    }, [salonId]), // eslint-disable-line react-hooks/exhaustive-deps
  );

  const handleCallNext = useCallback((entry: any) => {
    if (!isShopOpen) {
      dialog.alert({ title: 'Shop Closed', message: 'Turn on your shop status from the Dashboard to manage the queue.', variant: 'warning' });
      return;
    }
    // Check if this entry's barber is already serving someone (IN_CHAIR)
    const barberBusy = globalQueue.entries.some(
      e => e.barberId === entry.barberId && e.status === QueueEntryStatus.IN_CHAIR && e.id !== entry.id,
    );
    if (barberBusy) {
      const barberName = entry.barberName || 'This barber';
      dialog.alert({
        title: 'Barber Busy',
        message: `${barberName} is currently serving another customer. Please wait until the current service is completed, or reassign this customer to a free barber.`,
        variant: 'warning',
      });
      return;
    }
    setSelectedEntry(entry);
    setShowCallModal(true);
  }, [globalQueue, isShopOpen]);

  const handleConfirmCall = useCallback(() => {
    if (selectedEntry && salonId) {
      globalQueue.apiCallNext(salonId, selectedEntry.id);
    } else if (selectedEntry) {
      globalQueue.updateEntryStatus(selectedEntry.id, QueueEntryStatus.CALLED);
    }
    setShowCallModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, salonId, globalQueue]);

  const handleVerifyCheckIn = useCallback(() => {
    if (selectedEntry) {
      // Mark as CALLED via API
      if (salonId) {
        globalQueue.apiCallNext(salonId, selectedEntry.id);
      } else {
        globalQueue.updateEntryStatus(selectedEntry.id, QueueEntryStatus.CALLED);
      }
      (navigation as any).navigate(Routes.BARBER.CHECK_IN, {
        customer: {
          id: selectedEntry.id,
          customerName: selectedEntry.customerName,
          service: selectedEntry.serviceName,
          duration: `${selectedEntry.serviceDurationMinutes || 30} min`,
          avatarUrl: selectedEntry.customerAvatar,
          phoneLastDigits: (selectedEntry as any).customerPhone?.slice(-2) || '',
          queueEntryId: selectedEntry.id,
          type: (selectedEntry as any).type || QueueEntryType.WALK_IN,
        },
      });
    }
    setShowCallModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, navigation, salonId, globalQueue]);

  const handleMoreActions = useCallback((entry: any) => {
    setSelectedEntry(entry);
    setShowActionsModal(true);
  }, []);

  const handleMarkNoShow = useCallback(() => {
    if (selectedEntry) {
      (navigation as any).navigate(Routes.BARBER.NO_SHOW, {
        customer: {
          id: selectedEntry.id,
          customerName: selectedEntry.customerName,
          serviceName: selectedEntry.serviceName,
          avatarUrl: selectedEntry.customerAvatar,
          type: (selectedEntry as any).type,
          scheduledAt: (selectedEntry as any).scheduledAt,
          estimatedWaitMinutes: selectedEntry.estimatedWaitMinutes,
        },
        source: 'queue',
      });
    }
    setShowActionsModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, navigation]);

  const handleSkip = useCallback(() => {
    if (selectedEntry) {
      (navigation as any).navigate(Routes.BARBER.SKIP_CUSTOMER, {
        customer: {
          id: selectedEntry.id,
          customerName: selectedEntry.customerName,
          serviceName: selectedEntry.serviceName,
          avatarUrl: selectedEntry.customerAvatar,
          type: (selectedEntry as any).type,
          scheduledAt: (selectedEntry as any).scheduledAt,
          estimatedWaitMinutes: selectedEntry.estimatedWaitMinutes,
        },
        source: 'queue',
      });
    }
    setShowActionsModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, navigation]);

  const getStatusColor = (status: QueueEntryStatus) => {
    switch (status) {
      case QueueEntryStatus.WAITING: return colors.warning;
      case QueueEntryStatus.CALLED: return colors.success;
      case QueueEntryStatus.IN_CHAIR: return colors.primary;
      default: return colors.textMuted;
    }
  };

  const getStatusLabel = (status: QueueEntryStatus, position: number) => {
    switch (status) {
      case QueueEntryStatus.WAITING: return position === 1 ? 'Next Up' : t('barberQueue.waiting');
      case QueueEntryStatus.CALLED: return 'Called';
      case QueueEntryStatus.IN_CHAIR: return t('barberQueue.serving');
      default: return status;
    }
  };

  // Filtered queue for display (local barber chip filter)
  const displayQueue = useMemo(() => {
    if (selectedFilterBarber === 'all') return queue;
    return queue.filter(e => e.barberId === selectedFilterBarber);
  }, [queue, selectedFilterBarber]);

  // Show max 3 on main screen
  const visibleQueue = displayQueue.slice(0, 3);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgPrimary} />

      {/* Header */}
      <Animated.View style={[styles.header, {
        opacity: headerAnim,
        transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
      }]}>
        <TouchableOpacity style={styles.dateButton}>
          <Text style={styles.dateButtonText}>Today</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('barberQueue.title')}</Text>
        <TouchableOpacity
          style={[styles.walkInButton, !isShopOpen && { opacity: 0.4 }]}
          onPress={() => {
            if (!isShopOpen) {
              dialog.alert({ title: 'Shop Closed', message: 'Turn on your shop status from the Dashboard before adding walk-ins.', variant: 'warning' });
              return;
            }
            setShowWalkInModal(true);
          }}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#3CBCB0', '#2AA69C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.walkInGradient}
          >
            <AddCircleIcon size={18} color={'#111' as any} />
            <Text style={styles.walkInText}>Walk-in</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {/* Shop Closed Banner */}
      {!isShopOpen && (
        <View style={{
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          borderWidth: 1,
          borderColor: 'rgba(239, 68, 68, 0.3)',
          borderRadius: 12,
          marginHorizontal: 16,
          marginTop: 8,
          padding: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' }} />
          <Text style={{ color: '#F87171', fontSize: 13, fontWeight: '600', flex: 1 }}>
            Shop is closed — queue operations are disabled. Turn on from Dashboard.
          </Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Cards */}
        <Animated.View style={{
          opacity: statsAnim,
          transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
        }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statsContainer}
          >
            {/* Live Queue Card */}
            <View style={styles.statCard}>
              <LinearGradient
                colors={['rgba(60,188,176,0.08)', 'rgba(60,188,176,0.02)']}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <View style={styles.statGlow} />
              <View style={styles.statHeader}>
                <View style={styles.statIconBg}>
                  <GroupsIcon size={20} color={colors.primary} />
                </View>
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot}>
                    <Animated.View style={[styles.liveDotPulse, { transform: [{ scale: pulseAnim }] }]} />
                    <View style={styles.liveDotCore} />
                  </View>
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              </View>
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>{t('barberQueue.title')}</Text>
                <View style={styles.statValueRow}>
                  <Text style={styles.statValue}>{totalWaiting}</Text>
                  <Text style={styles.statUnit}>ppl</Text>
                </View>
              </View>
            </View>

            {/* Estimated Wait Card */}
            <View style={styles.statCard}>
              <LinearGradient
                colors={['rgba(139,92,246,0.06)', 'rgba(139,92,246,0.01)']}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <View style={styles.statHeader}>
                <View style={styles.statIconBg}>
                  <ScheduleIcon size={20} color={colors.primary} />
                </View>
                <TrendingDownIcon size={16} color={colors.textMuted} />
              </View>
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>Est. Wait</Text>
                <View style={styles.statValueRow}>
                  <Text style={styles.statValue}>~{Math.round(estimatedWait)}</Text>
                  <Text style={styles.statUnit}>min</Text>
                </View>
              </View>
            </View>

            {/* In Chair Card */}
            <View style={styles.statCard}>
              <LinearGradient
                colors={['rgba(245,158,11,0.06)', 'rgba(245,158,11,0.01)']}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <View style={styles.statHeader}>
                <View style={styles.statIconBg}>
                  <ContentCutIcon size={20} color={colors.primary} />
                </View>
              </View>
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>In Chair</Text>
                <View style={styles.statValueRow}>
                  <Text style={styles.statValue}>{queue.filter(e => e.status === QueueEntryStatus.IN_CHAIR).length}</Text>
                  <Text style={styles.statUnit}>ppl</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </Animated.View>

        {/* Barbers Row */}
        <Animated.View style={{
          opacity: barbersAnim,
          transform: [{ translateY: barbersAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.barbersContainer}
          >
            {barbers.map((barber, i) => {
              const statusLabel = barber.isOnLeave
                ? 'On Leave'
                : barber.isBusy
                  ? 'Busy'
                  : barber.isAvailable
                    ? 'Free'
                    : 'Offline';
              const statusColor = barber.isOnLeave
                ? '#F59E0B'
                : barber.isBusy
                  ? colors.error
                  : barber.isAvailable
                    ? colors.success
                    : colors.textTertiary;
              const dotColor = barber.isOnLeave
                ? '#F59E0B'
                : barber.isBusy
                  ? colors.error
                  : barber.isAvailable
                    ? colors.success
                    : colors.error;
              return (
                <TouchableOpacity key={barber.id} style={styles.barberItem} activeOpacity={0.7}>
                  <View style={[
                    styles.barberAvatarBorder,
                    barber.isAvailable && !barber.isBusy && !barber.isOnLeave && styles.barberAvailableBorder,
                  ]}>
                    <Image
                      source={{ uri: barber.avatarUrl || undefined }}
                      style={styles.barberAvatar}
                    />
                    <View style={[
                      styles.barberStatusDot,
                      { backgroundColor: dotColor },
                    ]} />
                  </View>
                  <Text style={styles.barberName} numberOfLines={1}>{barber.name}</Text>
                  <Text style={[styles.barberStatus, { color: statusColor }]}>
                    {statusLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Barber Filter Chips */}
        <Animated.View style={{
          opacity: queueAnim,
          transform: [{ translateY: queueAnim.interpolate({ inputRange: [0, 1], outputRange: [15, 0] }) }],
        }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.barberFilterRow}
          >
            <TouchableOpacity
              style={[
                styles.barberFilterChip,
                selectedFilterBarber === 'all' && styles.barberFilterChipActive,
              ]}
              onPress={() => setSelectedFilterBarber('all')}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.barberFilterChipText,
                selectedFilterBarber === 'all' && styles.barberFilterChipTextActive,
              ]}>
                All ({queue.length})
              </Text>
            </TouchableOpacity>
            {barbers.map((barber) => {
              const count = queue.filter(e => e.barberId === barber.id).length;
              return (
                <TouchableOpacity
                  key={barber.id}
                  style={[
                    styles.barberFilterChip,
                    selectedFilterBarber === barber.id && styles.barberFilterChipActive,
                  ]}
                  onPress={() => setSelectedFilterBarber(barber.id)}
                  activeOpacity={0.7}
                >
                  <Image source={{ uri: barber.avatarUrl || undefined }} style={styles.barberFilterAvatar} />
                  <Text style={[
                    styles.barberFilterChipText,
                    selectedFilterBarber === barber.id && styles.barberFilterChipTextActive,
                  ]}>
                    {barber.name} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* Active Queue Section */}
        <Animated.View style={{
          opacity: queueAnim,
          transform: [{ translateY: queueAnim.interpolate({ inputRange: [0, 1], outputRange: [25, 0] }) }],
        }}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Queue</Text>
            <TouchableOpacity 
              onPress={() => navigation.navigate(Routes.BARBER.LIVE_QUEUE as never)}
              style={styles.viewAllBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>View All</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill={colors.primary}>
                <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
              </Svg>
            </TouchableOpacity>
          </View>

          {visibleQueue.length === 0 ? (
            <View style={styles.emptyQueue}>
              <View style={styles.emptyIconBg}>
                <GroupsIcon size={32} color={colors.divider as any} />
              </View>
              <Text style={styles.emptyTitle}>{t('barberQueue.noCustomers')}</Text>
              <Text style={styles.emptySubtitle}>Add a walk-in or wait for bookings</Text>
            </View>
          ) : (
            visibleQueue.map((entry, index) => {
              const isFirst = index === 0;
              const isInChair = entry.status === QueueEntryStatus.IN_CHAIR;
              const accentColor = isInChair ? colors.primary : isFirst ? colors.success : colors.warning;

              return (
                <Animated.View 
                  key={entry.id} 
                  style={[
                    styles.queueCard,
                    index === 2 && { opacity: 0.75, marginBottom: 4 },
                  ]}
                >
                  {/* Accent bar */}
                  <LinearGradient
                    colors={[accentColor, `${accentColor}60`]}
                    style={styles.queueCardAccent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                  />

                  <View style={styles.queueCardContent}>
                    {/* Customer Info Row */}
                    <View style={styles.customerRow}>
                      <View style={styles.customerAvatarWrap}>
                        <Image
                          source={{ uri: entry.customerAvatar || undefined }}
                          style={styles.customerAvatar}
                        />
                        {isFirst && !isInChair && (
                          <View style={styles.nextUpDot}>
                            <View style={[styles.nextUpDotInner, { backgroundColor: colors.success }]} />
                          </View>
                        )}
                      </View>
                      <View style={styles.customerInfo}>
                        <View style={styles.customerNameRow}>
                          <Text style={styles.customerName} numberOfLines={1}>{entry.customerName}</Text>
                          {(entry as any).type && (
                            <View style={[styles.typeBadge, {
                              backgroundColor: (entry as any).type === QueueEntryType.BOOKING
                                ? 'rgba(6,208,249,0.12)' : 'rgba(34,197,94,0.12)',
                            }]}>
                              <Text style={[styles.typeBadgeText, {
                                color: (entry as any).type === QueueEntryType.BOOKING ? '#06d0f9' : '#22c55e',
                              }]}>
                                {(entry as any).type === QueueEntryType.BOOKING ? '📅 APT' : '🚶 WALK-IN'}
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.serviceName}>{entry.serviceName}</Text>
                      </View>
                      <View style={styles.statusColumn}>
                        <View style={[styles.statusBadge, {
                          backgroundColor: `${accentColor}18`,
                          borderColor: `${accentColor}30`,
                        }]}>
                          <Text style={[styles.statusText, { color: accentColor }]}>
                            {getStatusLabel(entry.status, entry.position)}
                          </Text>
                        </View>
                        <Text style={styles.waitTime}>
                          {isInChair ? 'In progress' : `~${entry.estimatedWaitMinutes} min`}
                        </Text>
                      </View>
                    </View>

                    {/* Assign & Actions */}
                    <View style={styles.actionsRow}>
                      <View style={styles.assignSection}>
                        <PersonIcon size={14} color={colors.textTertiary} />
                        {entry.barberName ? (
                          <View style={styles.assignedBarber}>
                            <Image source={{ uri: entry.barberAvatar || undefined }} style={styles.assignedAvatar} />
                            <Text style={styles.assignedName}>{entry.barberName}</Text>
                          </View>
                        ) : (
                          <Text style={styles.unassignedText}>Unassigned</Text>
                        )}
                      </View>
                      <View style={styles.actionButtons}>
                        {entry.status === QueueEntryStatus.WAITING && (
                          <TouchableOpacity
                            style={styles.callButton}
                            onPress={() => handleCallNext(entry)}
                            activeOpacity={0.7}
                          >
                            <LinearGradient
                              colors={['rgba(60,188,176,0.18)', 'rgba(60,188,176,0.08)']}
                              style={styles.callButtonGradient}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                            >
                              <Svg width={14} height={14} viewBox="0 0 24 24" fill={colors.primary}>
                                <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14v-4H8l4-5v4h3l-4 5z" />
                              </Svg>
                              <Text style={styles.callButtonText}>{t('barberQueue.callNext')}</Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        )}
                        {isInChair && (
                          <TouchableOpacity
                            style={styles.checkoutButton}
                            onPress={() => {
                              if (salonId) globalQueue.apiCompleteService(salonId, entry.id);
                              else globalQueue.removeEntry(entry.id);
                            }}
                            activeOpacity={0.7}
                          >
                            <Svg width={14} height={14} viewBox="0 0 24 24" fill={colors.primary}>
                              <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                            </Svg>
                            <Text style={styles.checkoutText}>Checkout</Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          style={styles.moreButton}
                          onPress={() => handleMoreActions(entry)}
                          activeOpacity={0.6}
                        >
                          <MoreVertIcon size={18} color={colors.textTertiary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </Animated.View>
              );
            })
          )}

          {/* Show "more" indicator if queue has > 3 items */}
          {displayQueue.length > 3 && (
            <TouchableOpacity
              style={styles.showMoreBar}
              onPress={() => navigation.navigate(Routes.BARBER.LIVE_QUEUE as never)}
              activeOpacity={0.7}
            >
              <Text style={styles.showMoreText}>+{displayQueue.length - 3} more in queue</Text>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill={colors.primary}>
                <Path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
              </Svg>
            </TouchableOpacity>
          )}
        </Animated.View>
      </ScrollView>

      {/* Walk-in Modal */}
      <WalkInModal
        visible={showWalkInModal}
        onClose={() => setShowWalkInModal(false)}
        barbers={barbers}
        services={services}
        onAdd={(data) => {
          if (salonId && data.serviceId) {
            globalQueue.apiAddWalkIn(salonId, {
              barberId: data.barberId || undefined,
              customerName: data.customerName,
              customerPhone: data.customerPhone || undefined,
              serviceId: data.serviceId,
            });
          } else {
            const newEntry: QueueEntryLocal = {
              id: Date.now().toString(),
              position: queue.length + 1,
              customerName: data.customerName,
              serviceName: data.serviceName,
              status: QueueEntryStatus.WAITING,
              type: QueueEntryType.WALK_IN,
              estimatedWaitMinutes: data.duration,
              barberId: data.barberId,
              barberName: data.barberName,
              barberAvatar: data.barberAvatar,
              customerAvatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(data.customerName || 'Walk-In')}&background=1a3a3f&color=3cbcb0&size=150`,
              serviceDurationMinutes: data.duration ?? 30,
            };
            globalQueue.addEntry(newEntry);
          }
          setShowWalkInModal(false);
        }}
      />

      {/* Call Customer Modal */}
      <CallModal
        visible={showCallModal}
        entry={selectedEntry}
        onClose={() => {
          setShowCallModal(false);
          setSelectedEntry(null);
        }}
        onConfirm={handleConfirmCall}
        onVerify={handleVerifyCheckIn}
      />

      {/* Actions Modal (Skip/No-Show/Reassign) */}
      <ActionsModal
        visible={showActionsModal}
        entry={selectedEntry}
        onClose={() => {
          setShowActionsModal(false);
          setSelectedEntry(null);
        }}
        onNoShow={handleMarkNoShow}
        onSkip={handleSkip}
        onReassign={() => {
          setShowActionsModal(false);
          setShowReassignSheet(true);
        }}
      />

      {/* Reassign Barber Sheet */}
      <Modal visible={showReassignSheet} transparent animationType="slide">
        <Pressable
          style={styles.actionsOverlay}
          onPress={() => {
            setShowReassignSheet(false);
            setSelectedEntry(null);
          }}
        >
          <View style={styles.actionsSheet}>
            <View style={styles.actionsHandle} />
            <Text style={styles.actionsTitle}>
              Reassign {selectedEntry?.customerName} to:
            </Text>

            {barbers
              .filter(b => b.id !== selectedEntry?.barberId)
              .map(barber => {
                const barberCount = queue.filter(e => e.barberId === barber.id).length;
                return (
                  <TouchableOpacity
                    key={barber.id}
                    style={styles.actionItem}
                    onPress={() => {
                      if (salonId && selectedEntry) {
                        globalQueue.apiReassign(salonId, selectedEntry.id, barber.id);
                      } else if (selectedEntry) {
                        globalQueue.reassignEntry(selectedEntry.id, barber.id, barber.name, barber.avatarUrl);
                      }
                      setShowReassignSheet(false);
                      setSelectedEntry(null);
                    }}
                  >
                    <Image source={{ uri: barber.avatarUrl || undefined }} style={styles.reassignAvatar} />
                    <View style={styles.actionText}>
                      <Text style={styles.actionLabel}>{barber.name}</Text>
                      <Text style={styles.actionDesc}>
                        {barber.isAvailable ? 'Available' : 'Busy'} · {barberCount} in queue
                      </Text>
                    </View>
                    <View style={styles.reassignBadge}>
                      <Text style={styles.reassignBadgeText}>{barberCount}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setShowReassignSheet(false);
                setSelectedEntry(null);
              }}
            >
              <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

// ─── Walk-in Modal ─────────────────────────────────────────
interface WalkInModalProps {
  visible: boolean;
  onClose: () => void;
  barbers: any[];
  services: any[];
  onAdd: (data: any) => void;
}

const WalkInModal: React.FC<WalkInModalProps> = ({ visible, onClose, barbers, services, onAdd }) => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const [customerName, setCustomerName] = useState('Walk-in #' + Math.floor(Math.random() * 100));
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedBarber, setSelectedBarber] = useState<string>('any');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const toggleService = (serviceId: string) => {
    setSelectedServices(prev =>
      prev.includes(serviceId)
        ? prev.filter(id => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleAdd = () => {
    if (!customerName || selectedServices.length === 0) return;
    const firstService = services.find((s: any) => s.id === selectedServices[0]);
    const barber = selectedBarber && selectedBarber !== 'any'
      ? barbers.find((b: any) => b.id === selectedBarber)
      : null;
    const totalDuration = selectedServices.reduce((sum: number, id: string) => {
      const svc = services.find((s: any) => s.id === id);
      return sum + (svc?.duration || 0);
    }, 0);
    onAdd({
      customerName,
      customerPhone,
      barberId: barber?.id,
      barberName: barber?.name,
      barberAvatar: barber?.avatarUrl,
      serviceId: firstService?.id,
      serviceName: selectedServices.map(id => services.find((s: any) => s.id === id)?.name).join(', '),
      duration: totalDuration,
      notes,
    });
    setCustomerName('Walk-in #' + Math.floor(Math.random() * 100));
    setCustomerPhone('');
    setSelectedBarber('any');
    setSelectedServices([]);
    setNotes('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.walkInSheet}>
          {/* Handle Bar */}
          <View style={styles.sheetHandleRow}>
            <View style={styles.sheetHandle} />
          </View>

          {/* Top App Bar */}
          <View style={styles.sheetTopBar}>
            <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
              <CloseIcon size={22} color={colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.sheetTitle}>{t('barberQueue.addWalkIn')}</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Section 1: Customer Details */}
            <View style={styles.glassPanel}>
              <View style={styles.glassPanelHeader}>
                <PersonIcon size={20} color={colors.primary} />
                <Text style={styles.glassPanelLabel}>CUSTOMER DETAILS</Text>
              </View>
              <View style={styles.glassPanelBody}>
                <View style={styles.iconInput}>
                  <PersonIcon size={20} color="#9bb6bb" />
                  <TextInput
                    style={styles.iconInputField}
                    placeholder="New Customer Name"
                    placeholderTextColor="#6b7d82"
                    value={customerName}
                    onChangeText={setCustomerName}
                  />
                </View>
                <View style={styles.iconInput}>
                  <PhoneIcon size={20} color="#9bb6bb" />
                  <TextInput
                    style={styles.iconInputField}
                    placeholder="Phone Number (Optional)"
                    placeholderTextColor="#6b7d82"
                    value={customerPhone}
                    onChangeText={setCustomerPhone}
                    keyboardType="phone-pad"
                  />
                </View>
                <View style={styles.infoRow}>
                  <InfoIcon size={14} color="#6b7d82" />
                  <Text style={styles.infoText}>Optional: Add number to send queue updates via SMS.</Text>
                </View>
              </View>
            </View>

            {/* Section 2: Select Services */}
            <View style={styles.glassPanel}>
              <View style={styles.glassPanelHeader}>
                <ContentCutIcon size={20} color={colors.primary} />
                <Text style={styles.glassPanelLabel}>SELECT SERVICES</Text>
              </View>
              <View style={styles.servicePillsWrap}>
                {services.map((service: any) => {
                  const isSelected = selectedServices.includes(service.id);
                  return (
                    <TouchableOpacity
                      key={service.id}
                      style={[styles.servicePill, isSelected && styles.servicePillSelected]}
                      onPress={() => toggleService(service.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.servicePillName, isSelected && styles.servicePillNameSelected]}>
                        {service.name}
                      </Text>
                      <Text style={[styles.servicePillPrice, isSelected && styles.servicePillPriceSelected]}>
                        ₹{service.price}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Section 3: Assign Barber */}
            <View style={styles.glassPanel}>
              <View style={styles.glassPanelHeader}>
                <ContentCutIcon size={20} color={colors.primary} />
                <Text style={styles.glassPanelLabel}>ASSIGN BARBER</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.barberRadioRow}
              >
                {/* Any Available */}
                <TouchableOpacity
                  style={styles.barberRadioItem}
                  onPress={() => setSelectedBarber('any')}
                >
                  <View style={[
                    styles.barberRadioAvatar,
                    styles.barberRadioAnyBg,
                    selectedBarber === 'any' && styles.barberRadioAvatarSelected,
                  ]}>
                    <GroupsIcon size={28} color={colors.primary} />
                    {selectedBarber === 'any' && (
                      <View style={styles.barberCheckOverlay}>
                        <CheckIcon size={22} color={colors.textPrimary} />
                      </View>
                    )}
                  </View>
                  <Text style={[
                    styles.barberRadioName,
                    selectedBarber === 'any' && styles.barberRadioNameSelected,
                  ]}>Any</Text>
                </TouchableOpacity>

                {barbers.map((barber: any) => (
                  <TouchableOpacity
                    key={barber.id}
                    style={styles.barberRadioItem}
                    onPress={() => setSelectedBarber(barber.id)}
                  >
                    <View style={[
                      styles.barberRadioAvatar,
                      selectedBarber === barber.id && styles.barberRadioAvatarSelected,
                    ]}>
                      <Image source={{ uri: barber.avatarUrl || undefined }} style={styles.barberRadioImg} />
                      {selectedBarber === barber.id && (
                        <View style={styles.barberCheckOverlay}>
                          <CheckIcon size={22} color={colors.textPrimary} />
                        </View>
                      )}
                    </View>
                    <Text style={[
                      styles.barberRadioName,
                      selectedBarber === barber.id && styles.barberRadioNameSelected,
                    ]}>
                      {barber.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Section 4: Notes */}
            <View style={styles.glassPanel}>
              <View style={styles.glassPanelHeader}>
                <EditNoteIcon size={20} color={colors.primary} />
                <Text style={styles.glassPanelLabel}>NOTES</Text>
              </View>
              <TextInput
                style={styles.notesInput}
                placeholder="Add special notes, preferences, or requests..."
                placeholderTextColor="#6b7d82"
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* Sticky Footer */}
          <View style={styles.sheetFooter}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addQueueBtn, (!customerName || selectedServices.length === 0) && { opacity: 0.5 }]}
              onPress={handleAdd}
              disabled={!customerName || selectedServices.length === 0}
            >
              <LinearGradient
                colors={[colors.primary, '#04a6c7']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.addQueueBtnGradient}
              >
                <QueueIcon size={20} color={colors.bgDark} />
                <Text style={styles.addQueueBtnText}>Add to Queue</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ─── Call Customer Modal ───────────────────────────────────
interface CallModalProps {
  visible: boolean;
  entry: any;
  onClose: () => void;
  onConfirm: () => void;
  onVerify: () => void;
}

const CallModal: React.FC<CallModalProps> = ({ visible, entry, onClose, onConfirm, onVerify }) => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  if (!entry) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.callModalContent}>
          {/* Ambient Glow */}
          <View style={styles.callModalGlow} />

          {/* Header */}
          <View style={styles.callModalHeader}>
            <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
              <CloseIcon size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.callModalTitle}>{t('barberQueue.callNext')}</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Customer Card */}
          <View style={styles.callCustomerCard}>
            <View style={styles.callAvatarGlow} />
            <Image
              source={{ uri: entry.customerAvatar || undefined }}
              style={styles.callAvatar}
            />
            <View style={styles.callStatusDot} />
          </View>

          <Text style={styles.callCustomerName}>{entry.customerName}</Text>
          <Text style={styles.callServiceName}>{entry.serviceName}</Text>

          {entry.barberName && (
            <View style={styles.callAssignBadge}>
              <ContentCutIcon size={16} color={colors.primary} />
              <Text style={styles.callAssignText}>Assigned to: {entry.barberName}</Text>
            </View>
          )}

          {/* Actions */}
          <TouchableOpacity style={styles.callPrimaryButton} onPress={() => {
            const phone = (entry as any).customerPhone;
            if (phone) {
              Linking.openURL(`tel:${phone}`);
            }
            onConfirm();
          }}>
            <LinearGradient
              colors={[colors.primary, '#04a6c7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.callPrimaryGradient}
            >
              <PhoneIcon size={28} color={colors.bgDark} />
              <Text style={styles.callPrimaryText}>Call Customer Now</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.callVerifyButton} onPress={onVerify}>
            <View style={styles.callVerifyInner}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <Text style={styles.callVerifyText}>{t('barberQueue.checkIn')}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.callSecondaryButton} onPress={() => {
            dialog.alert({ title: 'Coming Soon', message: 'Send Reminder Message feature is coming soon!', variant: 'info' });
          }}>
            <ChatIcon size={20} color={colors.textPrimary} />
            <Text style={styles.callSecondaryText}>Send Reminder Message</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// ─── Actions Modal (Skip/No-Show/Reassign) ──────────────────
interface ActionsModalProps {
  visible: boolean;
  entry: any;
  onClose: () => void;
  onNoShow: () => void;
  onSkip: () => void;
  onReassign: () => void;
}

const ActionsModal: React.FC<ActionsModalProps> = ({ visible, entry, onClose, onNoShow, onSkip, onReassign }) => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  if (!entry) return null;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.actionsOverlay} onPress={onClose}>
        <View style={styles.actionsSheet}>
          <View style={styles.actionsHandle} />
          <Text style={styles.actionsTitle}>Actions for {entry.customerName}</Text>

          <TouchableOpacity style={styles.actionItem} onPress={onSkip}>
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill={colors.warning}>
                <Path d="M6 18V6h2v12Zm10 0-5-6 5-6v12Z" />
              </Svg>
            </View>
            <View style={styles.actionText}>
              <Text style={styles.actionLabel}>{t('barberQueue.skip')}</Text>
              <Text style={styles.actionDesc}>Move to end of queue</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionItem} onPress={onNoShow}>
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill={colors.error}>
                <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm0 18c-4.42 0-8-3.58-8-8 0-1.85.63-3.55 1.69-4.9L16.9 18.31A7.902 7.902 0 0 1 12 20Zm6.31-3.1L7.1 5.69A7.902 7.902 0 0 1 12 4c4.42 0 8 3.58 8 8 0 1.85-.63 3.55-1.69 4.9Z" />
              </Svg>
            </View>
            <View style={styles.actionText}>
              <Text style={[styles.actionLabel, { color: colors.error }]}>{t('barberQueue.noShow')}</Text>
              <Text style={styles.actionDesc}>Customer didn't arrive</Text>
            </View>
          </TouchableOpacity>

          {/* Reassign Barber */}
          <TouchableOpacity style={styles.actionItem} onPress={onReassign}>
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(139,92,246,0.15)' }]}>
              <SwapHorizIcon size={24} color="#8b5cf6" />
            </View>
            <View style={styles.actionText}>
              <Text style={styles.actionLabel}>Reassign Barber</Text>
              <Text style={styles.actionDesc}>Move to another barber's queue</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Modal>
  );
};

// ─── Styles ────────────────────────────────────────────────
const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  dateButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: colors.inactiveStars,
    backgroundColor: colors.subtleBg,
  },
  dateButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: 0.3,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  walkInButton: {
    borderRadius: 9999,
    overflow: 'hidden',
    ...shadow.glow,
  },
  walkInGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingLeft: 12,
    paddingVertical: 9,
    gap: 5,
  },
  walkInText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111',
    letterSpacing: 0.2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  // ─── Stats ─────────────────────────────────────
  statsContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 12,
  },
  statCard: {
    width: 155,
    height: 120,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    justifyContent: 'space-between',
    overflow: 'hidden',
    backgroundColor: colors.subtleBg,
  },
  statGlow: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}12`,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  statIconBg: {
    padding: 8,
    borderRadius: 9999,
    backgroundColor: colors.subtleBg,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(249, 115, 22, 0.18)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.15)',
    gap: 5,
  },
  liveDot: {
    width: 8,
    height: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  liveDotPulse: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(251, 146, 60, 0.6)',
  },
  liveDotCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F97316',
  },
  liveText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FB923C',
    letterSpacing: 1.2,
  },
  statContent: {
    gap: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
    letterSpacing: 0.3,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  statUnit: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  // ─── Barbers ─────────────────────────────────────
  barbersContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 16,
  },
  barberItem: {
    alignItems: 'center',
    minWidth: 68,
  },
  barberAvatarBorder: {
    padding: 2,
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: colors.subtleBorder,
    marginBottom: 6,
  },
  barberAvailableBorder: {
    borderColor: `${colors.success}40`,
  },
  barberAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  barberStatusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2.5,
    borderColor: colors.bgPrimary,
  },
  barberName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
    maxWidth: 68,
    textAlign: 'center',
  },
  barberStatus: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: colors.subtleBg,
    marginHorizontal: 20,
    marginVertical: 4,
  },
  // ─── Filter Chips ─────────────────────────────────
  barberFilterRow: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 8,
  },
  barberFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9999,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
    gap: 6,
  },
  barberFilterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  barberFilterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  barberFilterChipTextActive: {
    color: '#111',
    fontWeight: '700',
  },
  barberFilterAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  // ─── Active Queue Section ─────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  // ─── Empty Queue ─────────────────────────────────
  emptyQueue: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    marginHorizontal: 20,
    backgroundColor: colors.subtleBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    borderStyle: 'dashed',
  },
  emptyIconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.subtleBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textTertiary,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.divider,
  },
  // ─── Queue Card ─────────────────────────────────
  queueCard: {
    marginHorizontal: 20,
    marginBottom: 10,
    backgroundColor: colors.subtleBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    overflow: 'hidden',
  },
  queueCardAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
  },
  queueCardContent: {
    padding: 14,
    paddingLeft: 16,
    gap: 10,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  customerAvatarWrap: {
    position: 'relative',
    marginRight: 12,
  },
  customerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.subtleBorder,
  },
  nextUpDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.bgPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextUpDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  customerInfo: {
    flex: 1,
  },
  customerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  serviceName: {
    fontSize: 13,
    fontWeight: '400',
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusColumn: {
    alignItems: 'flex-end',
    gap: 4,
    marginLeft: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  waitTime: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.subtleBg,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  assignSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  assignLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  assignedBarber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  assignedAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  assignedName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  unassignedText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textTertiary,
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  callButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  callButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: `${colors.primary}25`,
  },
  callButtonText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.3,
  },
  checkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(60,188,176,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(60,188,176,0.2)',
    gap: 5,
  },
  checkoutText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  moreButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.subtleBg,
  },
  // ─── Show More ─────────────────────────────────
  showMoreBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginTop: 2,
    marginBottom: 8,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(60,188,176,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(60,188,176,0.12)',
    gap: 4,
  },
  showMoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.bgDarkAlt,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '90%',
    paddingBottom: spacing.xxxl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  modalBody: {
    padding: spacing.lg,
  },
  inputLabel: {
    ...typography.bodySmBold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.subtleBg,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...typography.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  optionsGrid: {
    gap: spacing.sm,
  },
  optionCard: {
    backgroundColor: colors.subtleBg,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
  },
  optionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}10`,
  },
  optionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  optionTitleSelected: {
    color: colors.primary,
  },
  optionSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
  },
  barberSelect: {
    marginTop: spacing.sm,
  },
  barberOption: {
    alignItems: 'center',
    marginRight: spacing.lg,
    padding: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  barberOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}10`,
  },
  barberOptionAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginBottom: spacing.sm,
  },
  barberOptionName: {
    ...typography.captionBold,
    color: colors.textSecondary,
  },
  barberOptionNameSelected: {
    color: colors.primary,
  },
  addButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
  },
  addButtonDisabled: {
    opacity: 0.5,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  addButtonText: {
    ...typography.bodyBold,
    color: colors.bgDark,
  },
  // ─── Walk-in Sheet Styles ────────────────────────────────
  walkInSheet: {
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: '92%',
    overflow: 'hidden',
  },
  sheetHandleRow: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  sheetHandle: {
    width: 48,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.textTertiary,
  },
  sheetTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 16,
    paddingTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  sheetCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  sheetScroll: {
    flex: 1,
  },
  sheetScrollContent: {
    padding: 24,
    gap: 24,
    paddingBottom: 130,
  },
  glassPanel: {
    backgroundColor: isDark ? 'rgba(26, 38, 41, 0.6)' : colors.bgSurface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
    padding: 20,
  },
  glassPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  glassPanelLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1.5,
  },
  glassPanelBody: {
    gap: 16,
  },
  iconInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 16,
    height: 56,
    paddingHorizontal: 16,
    gap: 12,
  },
  iconInputField: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    padding: 0,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 4,
  },
  infoText: {
    fontSize: 12,
    color: colors.textTertiary,
    flex: 1,
  },
  servicePillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  servicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 20,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    backgroundColor: colors.subtleBg,
    gap: 12,
  },
  servicePillSelected: {
    backgroundColor: 'rgba(6, 208, 249, 0.15)',
    borderColor: colors.primary,
  },
  servicePillName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  servicePillNameSelected: {
    color: colors.textPrimary,
  },
  servicePillPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
  },
  servicePillPriceSelected: {
    color: colors.textPrimary,
  },
  barberRadioRow: {
    gap: 16,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  barberRadioItem: {
    alignItems: 'center',
    gap: 8,
    minWidth: 72,
  },
  barberRadioAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: colors.inputBg,
  },
  barberRadioAnyBg: {
    backgroundColor: 'rgba(6, 208, 249, 0.2)',
  },
  barberRadioAvatarSelected: {
    borderColor: colors.primary,
  },
  barberRadioImg: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
  } as any,
  barberCheckOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(6, 208, 249, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 32,
  } as any,
  barberRadioName: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  barberRadioNameSelected: {
    color: colors.textPrimary,
  },
  notesInput: {
    backgroundColor: colors.inputBg,
    borderRadius: 16,
    padding: 20,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 24,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: colors.subtleBg,
    backgroundColor: isDark ? 'rgba(15, 31, 35, 0.95)' : colors.bgSurface,
  },
  cancelBtn: {
    height: 56,
    paddingHorizontal: 32,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  addQueueBtn: {
    flex: 1,
    height: 56,
    borderRadius: 9999,
    overflow: 'hidden',
    ...shadow.glow,
  },
  addQueueBtnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addQueueBtnText: {
    color: colors.bgDark,
    fontSize: 16,
    fontWeight: '700',
  },
  // Call Modal
  callModalContent: {
    backgroundColor: colors.bgDarkAlt,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    alignItems: 'center',
  },
  callModalGlow: {
    position: 'absolute',
    top: -50,
    left: '20%',
    width: '60%',
    height: 200,
    backgroundColor: `${colors.primary}10`,
    borderRadius: 100,
    transform: [{ scaleX: 2 }],
  },
  callModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: spacing.xxl,
  },
  callModalTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  callCustomerCard: {
    marginBottom: spacing.lg,
  },
  callAvatarGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 64,
    backgroundColor: colors.primary,
    opacity: 0.2,
    transform: [{ scale: 1.1 }],
  },
  callAvatar: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 4,
    borderColor: `${colors.primary}30`,
  },
  callStatusDot: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.success,
    borderWidth: 4,
    borderColor: colors.bgDarkAlt,
  },
  callCustomerName: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  callServiceName: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  callAssignBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.subtleFill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.subtleBg,
    marginBottom: spacing.xxl,
  },
  callAssignText: {
    ...typography.bodySm,
    color: colors.textSecondary,
  },
  callPrimaryButton: {
    width: '100%',
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadow.glow,
  },
  callPrimaryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  callPrimaryText: {
    ...typography.bodyBold,
    color: colors.bgDark,
    fontSize: 18,
  },
  callVerifyButton: {
    width: '100%',
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  callVerifyInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg - 2,
    gap: spacing.sm,
  },
  callVerifyText: {
    ...typography.bodyBold,
    color: colors.primary,
    fontSize: 16,
  },
  callSecondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.divider,
    gap: spacing.sm,
  },
  callSecondaryText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  // Actions Sheet
  actionsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  actionsSheet: {
    backgroundColor: colors.bgDarkAlt,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  actionsHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.divider,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  actionsTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.subtleBg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    flex: 1,
  },
  actionLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  actionDesc: {
    ...typography.caption,
    color: colors.textMuted,
  },
  cancelButton: {
    alignItems: 'center',
    padding: spacing.lg,
    marginTop: spacing.sm,
  },
  cancelButtonText: {
    ...typography.bodyBold,
    color: colors.textMuted,
  },
  reassignAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  reassignBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(139,92,246,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reassignBadgeText: {
    ...typography.captionBold,
    color: '#8b5cf6',
  },
});

export default BarberQueueScreen;
