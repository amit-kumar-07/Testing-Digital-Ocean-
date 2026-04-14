// ════════════════════════════════════════════════════════════
//  Barber Public Profile — c_6 UI reference
// ════════════════════════════════════════════════════════════

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  Dimensions,
  Animated,
  ActivityIndicator,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { fetchBarberReviews } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

const { width: SW } = Dimensions.get('window');

const DARK = {
  bg: '#101f22',
  surface: '#1c2527',
  primary: '#13c8ec',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  yellow400: '#facc15',
  green400: '#4ade80',
  green500: '#22c55e',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
  headerBg: 'rgba(16, 31, 34, 0.8)',
};

// ─── Icons ────────────────────────────────────────────────
const BackIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);
const StarIcon = ({ size = 16, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);
const CheckIcon = ({ size = 14, color = DARK.bg }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
  </Svg>
);
const ArrowForwardIcon = ({ size = 20, color = DARK.bg }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
  </Svg>
);
const MoreIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
  </Svg>
);

// ─── Helper: day name from DayOfWeek enum ─────────────────
const DAY_NAMES: Record<string, string> = {
  MONDAY: 'Mon', TUESDAY: 'Tue', WEDNESDAY: 'Wed',
  THURSDAY: 'Thu', FRIDAY: 'Fri', SATURDAY: 'Sat', SUNDAY: 'Sun',
};
const TODAY_DAY = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'][new Date().getDay()];

// Helper to format time "09:00" → "09:00 AM"
const fmt12 = (t: string) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2,'0')}:${String(m).padStart(2,'0')} ${period}`;
};

// Helper to format date strings  
const formatReviewDate = (dateStr: string) => {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? 's' : ''} ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? 's' : ''} ago`;
  return d.toLocaleDateString();
};

// ════════════════════════════════════════════════════════════
export default function BarberProfileScreen() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);

  const barber = route.params?.barber ?? {
    id: '1',
    name: 'Rahul',
    role: 'Fade Pro',
    rating: 4.8,
    image: 'https://ui-avatars.com/api/?name=Rahul&background=13c8ec&color=fff&size=200',
  };
  const salon = route.params?.salon ?? {};
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState(0);
  const [avgRating, setAvgRating] = useState(barber.rating || 0);
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    if (barber.id) {
      fetchBarberReviews(barber.id)
        .then(res => {
          const data = res.data;
          setReviewCount(data?.total ?? data?.items?.length ?? 0);
          setAvgRating(data?.averageRating ?? barber.rating ?? 0);
          setReviews(data?.items ?? []);
        })
        .catch(() => {});
    }
  }, [barber.id]);

  // ─── Dynamic data ──────────────────────────────────────
  const specialties: string[] = barber.specialties?.length ? barber.specialties : [];
  const experience = barber.yearsOfExperience ? `${barber.yearsOfExperience}y` : '-';

  // Gallery: use salon gallery images (resolved)
  const galleryImages: string[] = React.useMemo(() => {
    const imgs: string[] = [];
    if (salon.galleryImages?.length) {
      salon.galleryImages.forEach((g: string) => {
        const resolved = resolveImageUrl(g);
        if (resolved) imgs.push(resolved);
      });
    }
    return imgs;
  }, [salon.galleryImages]);

  // Operating hours from salon
  const operatingHours: any[] = salon.operatingHours || [];
  const todayHours = operatingHours.find((oh: any) => oh.day === TODAY_DAY);

  const fullName = barber.name;

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <BackIcon />
        </Pressable>
        <Text style={st.headerTitle}>Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Avatar + Name ─── */}
        <View style={st.profileSection}>
          <View style={st.avatarOuter}>
            <View style={st.avatarGlow} />
            <View style={st.avatarRing}>
              <Image source={{ uri: barber.image }} style={st.avatarImg} />
            </View>
            <View style={st.verifiedBadge}>
              <CheckIcon size={12} />
            </View>
          </View>
          <Text style={st.profileName}>{fullName}</Text>
          <Text style={st.profileRole}>{barber.role ?? 'Barber'}</Text>
          <View style={st.profileRating}>
            <StarIcon size={16} />
            <Text style={st.profileRatingVal}>{avgRating > 0 ? avgRating.toFixed(1) : barber.rating}</Text>
            <Text style={st.profileRatingCount}>({reviewCount} reviews)</Text>
          </View>
        </View>

        {/* ─── Stats Grid ─── */}
        <View style={st.statsGrid}>
          <View style={st.statCard}>
            <Text style={st.statVal}>{experience}</Text>
            <Text style={st.statLabel}>EXP</Text>
          </View>
          <View style={[st.statCard, st.statCardAccent]}>
            <View style={st.statAccentCorner} />
            <Text style={st.statVal}>{avgRating > 0 ? avgRating.toFixed(1) : '0'}/5</Text>
            <Text style={st.statLabel}>RATING</Text>
          </View>
          <View style={st.statCard}>
            <Text style={st.statVal}>{reviewCount || '-'}</Text>
            <Text style={st.statLabel}>REVIEWS</Text>
          </View>
        </View>

        {/* ─── Specialties ─── */}
        {specialties.length > 0 && (
        <View style={st.sectionWrap}>
          <Text style={st.sectionTitle}>Specialties</Text>
          <View style={st.chipRow}>
            {specialties.map((s) => (
              <View key={s} style={st.specChip}>
                <Text style={st.specChipText}>{s}</Text>
              </View>
            ))}
          </View>
        </View>
        )}

        {/* ─── Recent Work ─── */}
        {galleryImages.length > 0 && (
        <View style={st.sectionWrap}>
          <View style={st.sectionRow}>
            <Text style={st.sectionTitle}>Recent Work</Text>
            {galleryImages.length > 4 && <Text style={st.seeAll}>{t('common.seeAll')}</Text>}
          </View>
          <View style={st.galleryGrid}>
            {galleryImages.slice(0, 4).map((url, i) => (
              <View key={i} style={st.galleryItem}>
                <Image source={{ uri: url }} style={st.galleryImg} />
              </View>
            ))}
            {galleryImages.length > 4 && (
            <View style={st.galleryMore}>
              <Text style={st.galleryMoreText}>+{galleryImages.length - 4}</Text>
            </View>
            )}
          </View>
        </View>
        )}

        {/* ─── Working Hours ─── */}
        {operatingHours.length > 0 && (
        <View style={st.sectionWrap}>
          <Text style={st.sectionTitle}>Working Hours</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingRight: 20 }}
          >
            {operatingHours.map((oh: any, i: number) => {
              const isToday = oh.day === TODAY_DAY;
              return (
                <View
                  key={i}
                  style={[
                    st.slotCard,
                    isToday && st.slotCardActive,
                    oh.isClosed && st.slotCardDisabled,
                  ]}
                >
                  <Text style={[
                    st.slotTime,
                    isToday && st.slotTimeActive,
                    oh.isClosed && st.slotTimeDisabled,
                  ]}>
                    {DAY_NAMES[oh.day] || oh.day}
                  </Text>
                  <Text style={[
                    st.slotPeriod,
                    isToday && st.slotPeriodActive,
                    oh.isClosed && st.slotPeriodDisabled,
                  ]}>
                    {oh.isClosed ? 'Closed' : `${oh.openTime}-${oh.closeTime}`}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
        )}

        {/* ─── Reviews ─── */}
        {reviews.length > 0 ? (
        <View style={st.sectionWrap}>
          <View style={st.sectionRow}>
            <Text style={st.sectionTitle}>{t('salon.reviews')}</Text>
            {reviews.length > 3 && <Text style={st.seeAll}>{t('common.seeAll')}</Text>}
          </View>
          {reviews.slice(0, 5).map((review: any) => {
            const customerName = review.customer
              ? `${review.customer.firstName || ''} ${(review.customer.lastName || '').charAt(0)}.`.trim()
              : 'Customer';
            return (
            <View key={review.id} style={st.reviewCard}>
              <View style={st.reviewHeader}>
                <View style={st.reviewAvatar}>
                  <Text style={st.reviewInitial}>{customerName[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.reviewName}>{customerName}</Text>
                  <Text style={st.reviewDate}>{formatReviewDate(review.createdAt)}</Text>
                </View>
                <View style={st.reviewStars}>
                  {Array.from({ length: review.rating }, (_, i) => (
                    <StarIcon key={i} size={12} color={C.yellow400} />
                  ))}
                </View>
              </View>
              {review.comment ? <Text style={st.reviewText}>{review.comment}</Text> : null}
            </View>
            );
          })}
        </View>
        ) : (
        <View style={st.sectionWrap}>
          <Text style={st.sectionTitle}>{t('salon.reviews')}</Text>
          <View style={st.emptyState}>
            <Text style={st.emptyText}>{t('salon.noReviews')}</Text>
          </View>
        </View>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
  },
  headerBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.white5, borderWidth: 1, borderColor: C.white8,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.white, letterSpacing: -0.3 },

  // Profile
  profileSection: { alignItems: 'center', paddingTop: 8, paddingBottom: 20 },
  avatarOuter: { width: 128, height: 128, position: 'relative', marginBottom: 16 },
  avatarGlow: {
    position: 'absolute', borderRadius: 64,
    backgroundColor: C.primary, opacity: 0.25,
    // blur simulated via size
    width: 140, height: 140, left: -6, top: -6,
  },
  avatarRing: {
    width: 128, height: 128, borderRadius: 64,
    padding: 3,
    borderWidth: 2, borderColor: C.primary,
  },
  avatarImg: {
    width: '100%', height: '100%', borderRadius: 64,
    borderWidth: 3, borderColor: C.bg,
  },
  verifiedBadge: {
    position: 'absolute', bottom: 4, right: 4,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: C.primary, borderWidth: 2, borderColor: C.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  profileName: { fontSize: 24, fontWeight: '800', color: C.white, letterSpacing: -0.5 },
  profileRole: { fontSize: 14, fontWeight: '500', color: C.gray400, marginTop: 2 },
  profileRating: {
    flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8,
  },
  profileRatingVal: { fontSize: 16, fontWeight: '800', color: C.white },
  profileRatingCount: { fontSize: 13, fontWeight: '500', color: C.gray500 },

  // Stats
  statsGrid: {
    flexDirection: 'row', gap: 10,
    paddingHorizontal: 20, marginBottom: 20,
  },
  statCard: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, borderRadius: 16,
    backgroundColor: C.white5, borderWidth: 1, borderColor: C.white5,
  },
  statCardAccent: { position: 'relative', overflow: 'hidden' },
  statAccentCorner: {
    position: 'absolute', top: 0, right: 0,
    width: 32, height: 32, borderBottomLeftRadius: 16,
    backgroundColor: 'rgba(19,200,236,0.1)',
  },
  statVal: { fontSize: 18, fontWeight: '800', color: C.white, marginBottom: 4 },
  statLabel: { fontSize: 10, fontWeight: '600', color: C.gray400, letterSpacing: 1.5 },

  // Section
  sectionWrap: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: C.white, marginBottom: 12 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  seeAll: { fontSize: 13, fontWeight: '600', color: C.primary },

  // Specialties
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specChip: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 9999,
    backgroundColor: C.white5, borderWidth: 1, borderColor: C.white10,
  },
  specChipText: { fontSize: 13, fontWeight: '500', color: C.gray300 },

  // Gallery
  galleryGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10,
  },
  galleryItem: {
    width: (SW - 40 - 10) / 2, aspectRatio: 1,
    borderRadius: 16, overflow: 'hidden',
  },
  galleryImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  galleryMore: {
    width: (SW - 40 - 10) / 2, aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: C.white5, borderWidth: 1, borderColor: C.white5,
    alignItems: 'center', justifyContent: 'center',
  },
  galleryMoreText: { fontSize: 16, fontWeight: '600', color: C.gray400 },

  // Time Slots
  slotCard: {
    minWidth: 76, height: 68,
    borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.white5, borderWidth: 1, borderColor: C.white10,
  },
  slotCardActive: {
    backgroundColor: C.primary, borderColor: C.primary,
  },
  slotCardDisabled: {
    opacity: 0.45,
  },
  slotTime: { fontSize: 14, fontWeight: '700', color: C.white },
  slotTimeActive: { color: C.bg },
  slotTimeDisabled: { color: C.gray500 },
  slotPeriod: { fontSize: 10, fontWeight: '500', color: C.gray400, marginTop: 2, textTransform: 'uppercase' },
  slotPeriodActive: { color: C.headerBg },
  slotPeriodDisabled: { color: C.gray500 },

  // Reviews
  reviewCard: {
    backgroundColor: C.surface, borderRadius: 16, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: C.white5,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  reviewAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(19,200,236,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  reviewInitial: { fontSize: 14, fontWeight: '700', color: C.primary },
  reviewName: { fontSize: 13, fontWeight: '600', color: C.white },
  reviewDate: { fontSize: 11, fontWeight: '400', color: C.gray500, marginTop: 1 },
  reviewStars: { flexDirection: 'row', gap: 2 },
  reviewText: { fontSize: 13, fontWeight: '400', color: C.gray300, lineHeight: 19 },

  // Empty state
  emptyState: {
    paddingVertical: 24,
    alignItems: 'center',
    backgroundColor: C.white5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.white10,
  },
  emptyText: { fontSize: 14, fontWeight: '500', color: C.gray500 },

  // CTA
  ctaWrap: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 12,
    backgroundColor: C.headerBg,
    borderTopWidth: 1, borderTopColor: C.white10,
  },
  ctaBtn: { borderRadius: 9999, overflow: 'hidden' },
  ctaGrad: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 56, gap: 8,
  },
  ctaText: { fontSize: 17, fontWeight: '700', color: C.bg },
});
