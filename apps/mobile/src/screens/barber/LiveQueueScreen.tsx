// ════════════════════════════════════════════════════════════
//  Live Queue Screen — Full Queue List View
//  Matches Stitch b_36 design
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  Image,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { spacing, borderRadius, typography } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
import { Routes } from '../../navigation/routes';
import { QueueEntryStatus, QueueEntryType } from '@quick-cuts/shared';
import { useQueueStore } from '../../stores/queue.store';
import { useSalonStore } from '../../stores/salon.store';
import { useQueueSocket } from '../../hooks/useQueueSocket';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useTranslation } from '../../i18n';

// ─── Icons ─────────────────────────────────────────────────
const ArrowBackIcon = ({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="m9.55 18-6-6 6-6 1.4 1.45L6.4 12l4.55 4.55Z" fill={color} />
  </Svg>
);

const FilterListIcon = ({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11 18q-.425 0-.713-.288Q10 17.425 10 17v-6L4.2 4.6q-.375-.5-.113-1.05Q4.35 3 5 3h14q.65 0 .912.55.263.55-.112 1.05L14 11v6q0 .425-.287.712Q13.425 18 13 18Z" fill={color} />
  </Svg>
);

const SearchIcon = ({ size = 24, color = 'rgba(255,255,255,0.4)' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="m19.6 21-6.3-6.3q-.75.6-1.725.95Q10.6 16 9.5 16q-2.725 0-4.612-1.887Q3 12.225 3 9.5q0-2.725 1.888-4.613Q6.775 3 9.5 3t4.613 1.887Q16 6.775 16 9.5q0 1.1-.35 2.075-.35.975-.95 1.725l6.3 6.3ZM9.5 14q1.875 0 3.188-1.312Q14 11.375 14 9.5q0-1.875-1.312-3.188Q11.375 5 9.5 5 7.625 5 6.312 6.312 5 7.625 5 9.5q0 1.875 1.312 3.188Q7.625 14 9.5 14Z" fill={color} />
  </Svg>
);

const TuneIcon = ({ size = 24, color = 'rgba(255,255,255,0.4)' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 21v-6h2v2h6v2h-6v2Zm-12-2v-2h10v2Zm6-4V9h2v2h10v2H10v2Zm-8-2V9h6v2Zm6-4V3h2v2h10v2H8v2Z" fill={color} />
  </Svg>
);

const PersonCheckIcon = ({ size = 18, color = 'rgba(255,255,255,0.4)' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 12q-1.65 0-2.825-1.175Q5 9.65 5 8q0-1.65 1.175-2.825Q7.35 4 9 4q1.65 0 2.825 1.175Q13 6.35 13 8q0 1.65-1.175 2.825Q10.65 12 9 12Zm8.3.6-2.15-2.15 1.4-1.4 .75.75 2-2L20.7 9.2ZM1 20v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.55-.775 3.15-1.163Q7.35 13 9 13t3.25.387q1.6.388 3.15 1.163.725.375 1.162 1.087Q17 16.35 17 17.2V20Z" fill={color} />
  </Svg>
);

const NotificationsActiveIcon = ({ size = 20, color = '#121212' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 19v-2h2v-7q0-2.075 1.25-3.688Q8.5 4.7 10.5 4.2v-.7q0-.625.438-1.063Q11.375 2 12 2t1.062.437Q13.5 2.875 13.5 3.5v.7q2 .5 3.25 2.112Q18 7.925 18 10v7h2v2Zm8-7.5ZM12 22q-.825 0-1.412-.587Q10 20.825 10 20h4q0 .825-.587 1.413Q12.825 22 12 22Zm-4-5h8v-7q0-1.65-1.175-2.825Q13.65 6 12 6q-1.65 0-2.825 1.175Q8 8.35 8 10Z" fill={color} />
  </Svg>
);

const ReceiptLongIcon = ({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 17h8v-2H6Zm0-4h8v-2H6Zm-2 9-1-.5-1 .5-.5-1-.5 1-1-.5-1 .5V2l1 .5 1-.5.5 1 .5-1 1 .5 1-.5.5 1 .5-1 1 .5 1-.5.5 1 .5-1 1 .5 1-.5.5 1 .5-1 1 .5 1-.5v20l-1-.5-1 .5-.5-1-.5 1-1-.5-1 .5-.5-1-.5 1-1-.5-1 .5-.5-1Zm2-1h8V4H6ZM6 4v16Z" fill={color} />
  </Svg>
);

const MoreVertIcon = ({ size = 24, color = 'rgba(255,255,255,0.6)' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 20c-.55 0-1.02-.196-1.412-.587-.391-.392-.588-.863-.588-1.413s.196-1.02.588-1.413c.391-.391.862-.587 1.412-.587s1.02.196 1.412.587c.392.392.588.863.588 1.413s-.196 1.02-.588 1.413c-.391.391-.862.587-1.412.587Zm0-6c-.55 0-1.02-.196-1.412-.587-.391-.392-.588-.863-.588-1.413s.196-1.02.588-1.413c.391-.391.862-.587 1.412-.587s1.02.196 1.412.587c.392.392.588.863.588 1.413s-.196 1.02-.588 1.413c-.391.391-.862.587-1.412.587Zm0-6c-.55 0-1.02-.196-1.412-.588C10.196 7.021 10 6.55 10 6s.196-1.02.588-1.412C10.979 4.196 11.45 4 12 4s1.02.196 1.412.588C13.804 4.979 14 5.45 14 6s-.196 1.02-.588 1.412C13.021 7.804 12.55 8 12 8Z" fill={color} />
  </Svg>
);

const CloseIcon = ({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5l5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6Z" fill={color} />
  </Svg>
);

const SkipNextIcon = ({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="m16 18-8.5-6 8.5-6Zm2 0V6h2v12Z" fill={color} />
  </Svg>
);

const PersonOffIcon = ({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="m19.1 21.9-4.6-4.6V20H1v-2.8q0-.85.438-1.563.437-.712 1.162-1.087 1.275-.65 2.6-1.012Q6.525 13.175 7.85 13.05L1.1 6.3l1.4-1.4 18 18ZM8 12q-1.65 0-2.825-1.175Q4 9.65 4 8q0-.825.35-1.575.35-.75.95-1.275L8.15 8H8q-1.65 0-2.825 1.175Q4.125 10.35 4.125 12ZM17 20v-3.525l-2-2V20ZM20.6 16.225l-1.475-1.475Q19.7 14.4 20.1 14.025 20.5 13.65 21 13.2V20ZM12.2 8l-2.025-2.025Q10.675 5 11.325 4.5q.65-.5 1.475-.5 1.65 0 2.825 1.175Q16.8 6.35 16.8 8q0 .825-.5 1.475-.5.65-1.475 1.15Z" fill={color} />
  </Svg>
);

const SwapVertIcon = ({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M16 17.01V10h-2v7.01h-3L15 21l4-3.99ZM9 3 5 6.99h3V14h2V6.99h3Z" fill={color} />
  </Svg>
);

// ─── Filter Status Type ────────────────────────────────────
type FilterStatus = 'all' | 'waiting' | 'in_chair';

// ─── Main Screen ───────────────────────────────────────────
const LiveQueueScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const salon = useSalonStore(s => s.salon);
  const salonId = salon?.id;
  const globalQueue = useQueueStore();
  const allEntries = globalQueue.entries;

  // Derive barbers from salon — include owner if actsAsBarber
  const barbers = (salon?.barbers ?? [])
    .filter(b => !b.isOwner || (b as any).actsAsBarber)
    .map(b => ({
      id: b.id,
      name: `${b.firstName} ${b.lastName}`.trim(),
      avatarUrl: resolveImageUrl(b.avatarUrl) || `https://ui-avatars.com/api/?name=${encodeURIComponent(b.firstName + '+' + (b.lastName || ''))}&background=1a3a3f&color=3cbcb0&size=150`,
      isAvailable: b.isAvailable,
    }));

  // Connect WebSocket + join salon room for real-time updates
  useQueueSocket();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [selectedBarberFilter, setSelectedBarberFilter] = useState<string>('all');
  const [showActionsModal, setShowActionsModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [showReassignSheet, setShowReassignSheet] = useState(false);

  // Fetch from API on mount
  useEffect(() => {
    if (salonId) {
      globalQueue.fetchQueue(salonId);
    }
  }, [salonId]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredQueue = allEntries.filter(entry => {
    const matchesSearch = entry.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          entry.serviceName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || 
                         (filterStatus === 'waiting' && entry.status === QueueEntryStatus.WAITING) ||
                         (filterStatus === 'in_chair' && entry.status === QueueEntryStatus.IN_CHAIR);
    const matchesBarber = selectedBarberFilter === 'all' || entry.barberId === selectedBarberFilter;
    return matchesSearch && matchesFilter && matchesBarber;
  });

  const getStatusColor = (status: QueueEntryStatus, position: number) => {
    if (status === QueueEntryStatus.WAITING && position === 1) return colors.success;
    if (status === QueueEntryStatus.WAITING) return colors.warning;
    if (status === QueueEntryStatus.IN_CHAIR) return colors.primary;
    return colors.textMuted;
  };

  const getStatusLabel = (status: QueueEntryStatus, position: number) => {
    if (status === QueueEntryStatus.WAITING && position === 1) return 'Next Up';
    if (status === QueueEntryStatus.WAITING) return t('barberQueue.waiting');
    if (status === QueueEntryStatus.IN_CHAIR) return t('barberQueue.serving');
    return status;
  };

  const waitingCount = allEntries.filter(e => e.status === QueueEntryStatus.WAITING).length;
  const inChairCount = allEntries.filter(e => e.status === QueueEntryStatus.IN_CHAIR).length;

  // ─── Action Handlers ────────────────────────────────────
  const handleCallNext = useCallback((entry: any) => {
    // Check if this entry's barber is already serving someone (IN_CHAIR)
    const barberBusy = allEntries.some(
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
    if (salonId) {
      globalQueue.apiCallNext(salonId, entry.id);
    } else {
      globalQueue.updateEntryStatus(entry.id, QueueEntryStatus.CALLED);
    }
    (navigation as any).navigate(Routes.BARBER.CHECK_IN, {
      customer: {
        id: entry.id,
        customerName: entry.customerName,
        service: entry.bookingServices && entry.bookingServices.length > 0
          ? entry.bookingServices.map((s: any) => s.name).join(', ')
          : entry.serviceName,
        duration: `${entry.bookingServices && entry.bookingServices.length > 0
          ? entry.bookingServices.reduce((s: number, sv: any) => s + (sv.durationMinutes || 0), 0)
          : (entry.serviceDurationMinutes || 30)} min`,
        avatarUrl: entry.customerAvatar,
        phoneLastDigits: (entry as any).customerPhone?.slice(-2) || '',
        queueEntryId: entry.id,
        type: entry.type,
      },
    });
  }, [navigation, salonId, globalQueue, dialog]);

  const handleCheckout = useCallback((entry: any) => {
    if (salonId) {
      globalQueue.apiCompleteService(salonId, entry.id);
    } else {
      globalQueue.removeEntry(entry.id);
    }
  }, [salonId, globalQueue]);

  const handleOpenMore = useCallback((entry: any) => {
    setSelectedEntry(entry);
    setShowActionsModal(true);
  }, []);

  const handleSkip = useCallback(() => {
    if (selectedEntry) {
      (navigation as any).navigate(Routes.BARBER.SKIP_CUSTOMER, {
        customer: {
          id: selectedEntry.id,
          customerName: selectedEntry.customerName,
          serviceName: selectedEntry.serviceName,
          avatarUrl: selectedEntry.customerAvatar,
          type: selectedEntry.type,
          scheduledAt: selectedEntry.scheduledAt,
          estimatedWaitMinutes: selectedEntry.estimatedWaitMinutes,
        },
        source: 'queue',
      });
    }
    setShowActionsModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, navigation]);

  const handleNoShow = useCallback(() => {
    if (selectedEntry) {
      (navigation as any).navigate(Routes.BARBER.NO_SHOW, {
        customer: {
          id: selectedEntry.id,
          customerName: selectedEntry.customerName,
          serviceName: selectedEntry.serviceName,
          avatarUrl: selectedEntry.customerAvatar,
          type: selectedEntry.type,
          scheduledAt: selectedEntry.scheduledAt,
          estimatedWaitMinutes: selectedEntry.estimatedWaitMinutes,
        },
        source: 'queue',
      });
    }
    setShowActionsModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, navigation]);

  const handleMoveUp = useCallback(() => {
    // Move-up is a local-only optimistic reorder (no backend endpoint yet)
    if (selectedEntry) {
      const entries = [...globalQueue.entries];
      const idx = entries.findIndex(e => e.id === selectedEntry.id);
      if (idx > 0) {
        const temp = entries[idx - 1];
        entries[idx - 1] = { ...entries[idx], position: temp.position };
        entries[idx] = { ...temp, position: entries[idx].position };
        globalQueue.setQueue(entries, globalQueue.totalWaiting, globalQueue.estimatedWaitMinutes);
      }
    }
    setShowActionsModal(false);
    setSelectedEntry(null);
  }, [selectedEntry, globalQueue]);

  const handleFilterToggle = useCallback(() => {
    setFilterStatus(prev => {
      if (prev === 'all') return 'waiting';
      if (prev === 'waiting') return 'in_chair';
      return 'all';
    });
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.headerButton} 
          onPress={() => navigation.goBack()}
        >
          <ArrowBackIcon size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('barberQueue.title')}</Text>
        <TouchableOpacity style={styles.headerButton} onPress={handleFilterToggle}>
          <FilterListIcon size={24} color={filterStatus !== 'all' ? colors.primary : colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <View style={styles.searchIconLeft}>
            <SearchIcon size={24} color={colors.textMuted as string} />
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder={t('barberQueue.searchCustomer')}
            placeholderTextColor={colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity style={styles.searchIconRight} onPress={() => setSearchQuery('')}>
            {searchQuery ? (
              <CloseIcon size={20} color={colors.textTertiary} />
            ) : (
              <TuneIcon size={24} color={colors.textMuted as string} />
            )}
          </TouchableOpacity>
        </View>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChips}
        >
          <TouchableOpacity
            style={[styles.filterChip, filterStatus === 'all' && styles.filterChipActive]}
            onPress={() => setFilterStatus('all')}
          >
            <Text style={[styles.filterChipText, filterStatus === 'all' && styles.filterChipTextActive]}>
              All ({allEntries.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterStatus === 'waiting' && styles.filterChipActive]}
            onPress={() => setFilterStatus('waiting')}
          >
            <Text style={[styles.filterChipText, filterStatus === 'waiting' && styles.filterChipTextActive]}>
              {t('barberQueue.waiting')} ({waitingCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filterStatus === 'in_chair' && styles.filterChipActive]}
            onPress={() => setFilterStatus('in_chair')}
          >
            <Text style={[styles.filterChipText, filterStatus === 'in_chair' && styles.filterChipTextActive]}>
              {t('barberQueue.serving')} ({inChairCount})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Barber Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChips}
        >
          <TouchableOpacity
            style={[styles.filterChip, selectedBarberFilter === 'all' && styles.filterChipActive]}
            onPress={() => setSelectedBarberFilter('all')}
          >
            <Text style={[styles.filterChipText, selectedBarberFilter === 'all' && styles.filterChipTextActive]}>
              All Barbers
            </Text>
          </TouchableOpacity>
          {barbers.map(barber => {
            const count = allEntries.filter(e => e.barberId === barber.id).length;
            return (
              <TouchableOpacity
                key={barber.id}
                style={[styles.filterChip, selectedBarberFilter === barber.id && styles.filterChipActive]}
                onPress={() => setSelectedBarberFilter(barber.id)}
              >
                <Image source={{ uri: barber.avatarUrl || undefined }} style={styles.barberFilterAvatar} />
                <Text style={[styles.filterChipText, selectedBarberFilter === barber.id && styles.filterChipTextActive]}>
                  {barber.name} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Queue List */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredQueue.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>{t('barberQueue.noCustomers')}</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery ? 'Try a different search term' : 'No customers match this filter'}
            </Text>
          </View>
        ) : (
          filteredQueue.map((entry) => (
            <View key={entry.id} style={styles.queueCard}>
              {/* Left Accent Bar */}
              <View style={[
                styles.accentBar,
                { backgroundColor: getStatusColor(entry.status, entry.position) }
              ]} />

              {/* Card Content */}
              <View style={styles.cardContent}>
                {/* Top Row: Avatar + Info + Status */}
                <View style={styles.topRow}>
                  <View style={styles.customerRow}>
                    <Image
                      source={{ uri: entry.customerAvatar || undefined }}
                      style={[
                        styles.avatar,
                        entry.position === 1 && entry.status === QueueEntryStatus.WAITING && styles.avatarNextUp,
                      ]}
                    />
                    <View style={styles.customerInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.customerName}>{entry.customerName}</Text>
                        {(entry as any).type && (
                          <View style={{
                            paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
                            backgroundColor: (entry as any).type === QueueEntryType.BOOKING
                              ? 'rgba(6,208,249,0.12)' : 'rgba(34,197,94,0.12)',
                          }}>
                            <Text style={{
                              fontSize: 9, fontWeight: '700',
                              color: (entry as any).type === QueueEntryType.BOOKING ? '#06d0f9' : '#22c55e',
                            }}>
                              {(entry as any).type === QueueEntryType.BOOKING ? '📅 APT' : '🚶 WALK-IN'}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.serviceName}>
                        {entry.bookingServices && entry.bookingServices.length > 0
                          ? entry.bookingServices.map((s: any) => s.name).join(', ')
                          : entry.serviceName}
                      </Text>
                      {(() => {
                        const services: any[] = entry.bookingServices && entry.bookingServices.length > 0
                          ? entry.bookingServices
                          : [{ name: entry.serviceName, durationMinutes: entry.serviceDurationMinutes, price: entry.servicePrice ?? 0 }];
                        const totalMin = services.reduce((s: number, sv: any) => s + sv.durationMinutes, 0);
                        const totalPrice = services.reduce((s: number, sv: any) => s + sv.price, 0);
                        return (
                          <Text style={[styles.serviceName, { fontSize: 12, opacity: 0.6, marginTop: 2 }]}>
                            {totalMin} min · ₹{totalPrice}
                          </Text>
                        );
                      })()}
                    </View>
                  </View>

                  <View style={styles.statusColumn}>
                    <View style={[
                      styles.statusBadge,
                      { 
                        backgroundColor: `${getStatusColor(entry.status, entry.position)}20`,
                        borderColor: `${getStatusColor(entry.status, entry.position)}20`,
                      },
                    ]}>
                      {entry.position === 1 && entry.status === QueueEntryStatus.WAITING && (
                        <View style={styles.pulseDot} />
                      )}
                      <Text style={[
                        styles.statusText,
                        { color: getStatusColor(entry.status, entry.position) },
                      ]}>
                        {getStatusLabel(entry.status, entry.position)}
                      </Text>
                    </View>
                    <View style={styles.waitTimeBadge}>
                      <Text style={styles.waitTimeText}>
                        {entry.status === QueueEntryStatus.IN_CHAIR ? 'Finishing' : `~${entry.estimatedWaitMinutes} min`}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Barber Assignment */}
                <View style={styles.barberRow}>
                  <PersonCheckIcon size={18} color={colors.textTertiary} />
                  <Text style={styles.barberLabel}>
                    with <Text style={styles.barberName}>{entry.barberName || 'Unassigned'}</Text>
                  </Text>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionRow}>
                  {entry.status === QueueEntryStatus.IN_CHAIR ? (
                    <TouchableOpacity style={styles.secondaryAction} onPress={() => handleCheckout(entry)}>
                      <ReceiptLongIcon size={20} color={colors.textPrimary} />
                      <Text style={styles.secondaryActionText}>{t('barberQueue.completed')}</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.primaryAction} onPress={() => handleCallNext(entry)}>
                      <LinearGradient
                        colors={[colors.primary, '#04a6c7']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.primaryActionGradient}
                      >
                        <NotificationsActiveIcon size={20} color={colors.bgDark} />
                        <Text style={styles.primaryActionText}>{t('barberQueue.callNext')}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )}
                  
                  <TouchableOpacity style={styles.moreButton} onPress={() => handleOpenMore(entry)}>
                    <MoreVertIcon size={24} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Actions Bottom Sheet Modal */}
      <Modal visible={showActionsModal} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => {
            setShowActionsModal(false);
            setSelectedEntry(null);
          }}
        >
          <View style={styles.actionsSheet}>
            <View style={styles.sheetHandle} />
            {selectedEntry && (
              <>
                <Text style={styles.actionsTitle}>
                  Actions for {selectedEntry.customerName}
                </Text>

                {/* Skip */}
                <TouchableOpacity style={styles.actionItem} onPress={handleSkip}>
                  <View style={[styles.actionIcon, { backgroundColor: 'rgba(251,146,60,0.15)' }]}>
                    <SkipNextIcon size={24} color={colors.warning} />
                  </View>
                  <View style={styles.actionContent}>
                    <Text style={styles.actionLabel}>{t('barberQueue.skip')}</Text>
                    <Text style={styles.actionDesc}>Move to end of queue</Text>
                  </View>
                </TouchableOpacity>

                {/* No-Show */}
                <TouchableOpacity style={styles.actionItem} onPress={handleNoShow}>
                  <View style={[styles.actionIcon, { backgroundColor: 'rgba(239,68,68,0.15)' }]}>
                    <PersonOffIcon size={24} color={colors.error} />
                  </View>
                  <View style={styles.actionContent}>
                    <Text style={styles.actionLabel}>{t('barberQueue.noShow')}</Text>
                    <Text style={styles.actionDesc}>Remove from queue</Text>
                  </View>
                </TouchableOpacity>

                {/* Move Up */}
                {selectedEntry.position > 1 && (
                  <TouchableOpacity style={styles.actionItem} onPress={handleMoveUp}>
                    <View style={[styles.actionIcon, { backgroundColor: 'rgba(6,208,249,0.15)' }]}>
                      <SwapVertIcon size={24} color={colors.primary} />
                    </View>
                    <View style={styles.actionContent}>
                      <Text style={styles.actionLabel}>Move Up in Queue</Text>
                      <Text style={styles.actionDesc}>Swap with previous customer</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Reassign to Another Barber */}
                <TouchableOpacity style={styles.actionItem} onPress={() => {
                  setShowActionsModal(false);
                  setShowReassignSheet(true);
                }}>
                  <View style={[styles.actionIcon, { backgroundColor: 'rgba(139,92,246,0.15)' }]}>
                    <SwapVertIcon size={24} color="#8b5cf6" />
                  </View>
                  <View style={styles.actionContent}>
                    <Text style={styles.actionLabel}>Reassign Barber</Text>
                    <Text style={styles.actionDesc}>Move to another barber's queue</Text>
                  </View>
                </TouchableOpacity>

                {/* Cancel */}
                <TouchableOpacity
                  style={styles.cancelAction}
                  onPress={() => {
                    setShowActionsModal(false);
                    setSelectedEntry(null);
                  }}
                >
                  <Text style={styles.cancelActionText}>{t('common.cancel')}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Reassign Barber Sheet */}
      <Modal visible={showReassignSheet} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => {
            setShowReassignSheet(false);
            setSelectedEntry(null);
          }}
        >
          <View style={styles.actionsSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.actionsTitle}>
              Reassign {selectedEntry?.customerName} to:
            </Text>

            {barbers.filter(b => b.id !== selectedEntry?.barberId).map(barber => {
              const barberCount = allEntries.filter(e => e.barberId === barber.id && e.status === QueueEntryStatus.WAITING).length;
              return (
                <TouchableOpacity
                  key={barber.id}
                  style={[styles.actionItem, !barber.isAvailable && { opacity: 0.4 }]}
                  disabled={!barber.isAvailable}
                  onPress={() => {
                    if (selectedEntry && salonId) {
                      globalQueue.apiReassign(salonId, selectedEntry.id, barber.id);
                    } else if (selectedEntry) {
                      globalQueue.reassignEntry(selectedEntry.id, barber.id, barber.name, barber.avatarUrl);
                    }
                    setShowReassignSheet(false);
                    setSelectedEntry(null);
                  }}
                >
                  <Image source={{ uri: barber.avatarUrl || undefined }} style={styles.reassignAvatar} />
                  <View style={styles.actionContent}>
                    <Text style={styles.actionLabel}>{barber.name}</Text>
                    <Text style={styles.actionDesc}>
                      {barber.isAvailable ? `${barberCount} in queue` : 'Unavailable'}
                    </Text>
                  </View>
                  {barber.isAvailable && (
                    <View style={styles.reassignBadge}>
                      <Text style={styles.reassignBadgeText}>{barberCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.cancelAction}
              onPress={() => {
                setShowReassignSheet(false);
                setSelectedEntry(null);
              }}
            >
              <Text style={styles.cancelActionText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

// ─── Styles ────────────────────────────────────────────────
const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  searchSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    backgroundColor: colors.inputBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  searchIconLeft: {
    paddingLeft: 16,
    paddingRight: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    padding: 0,
  },
  searchIconRight: {
    paddingHorizontal: 16,
  },
  filterChips: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
  },
  filterChip: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleFill,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: colors.subtleBg,
    marginHorizontal: 20,
    marginVertical: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  queueCard: {
    backgroundColor: colors.subtleBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
    overflow: 'hidden',
    position: 'relative',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  cardContent: {
    padding: 20,
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.subtleFill,
  },
  avatarNextUp: {
    borderColor: 'rgba(34, 197, 94, 0.3)',
    shadowColor: 'rgba(34, 197, 94, 0.2)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 5,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  serviceName: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusColumn: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  waitTimeBadge: {
    backgroundColor: colors.subtleBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  waitTimeText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  barberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 4,
  },
  barberLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  barberName: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 8,
  },
  primaryAction: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
  },
  primaryActionGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.bgDark,
  },
  secondaryAction: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  moreButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.subtleBg,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // ─── Actions Modal ─────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  actionsSheet: {
    backgroundColor: colors.bgDarkAlt,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.divider,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  actionsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 20,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.subtleBg,
    borderRadius: 16,
    marginBottom: 8,
    gap: 16,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionContent: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  actionDesc: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  cancelAction: {
    alignItems: 'center',
    padding: 16,
    marginTop: 8,
  },
  cancelActionText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  barberFilterAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 6,
  },
  reassignAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  reassignBadge: {
    backgroundColor: 'rgba(6,208,249,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  reassignBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
});

export default LiveQueueScreen;
