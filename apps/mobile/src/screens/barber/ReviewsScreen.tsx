// ════════════════════════════════════════════════════════════
//  Barber Reviews Screen — Shows reviews for the current barber
// ════════════════════════════════════════════════════════════

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useBarberIdentity } from '../../hooks/useBarberIdentity';
import { fetchSalonReviews } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

// ─── Palette ──────────────────────────────────────────────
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
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
};

// ─── Icons ────────────────────────────────────────────────
const BackIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);
const StarIcon = ({ size = 16, fill = DARK.yellow400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill}>
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);
const EmptyIcon = ({ size = 64 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={DARK.gray600}>
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);

// ─── Helpers ──────────────────────────────────────────────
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
export default function BarberReviewsScreen() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const { salonId } = useBarberIdentity();
  const { t } = useTranslation();

  const [reviews, setReviews] = useState<any[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReviews = useCallback(async () => {
    if (!salonId) return;
    try {
      const res = await fetchSalonReviews(salonId);
      const data = res.data;
      setReviews(data?.items ?? []);
      setAvgRating(data?.averageRating ?? 0);
      setTotalCount(data?.total ?? data?.items?.length ?? 0);
    } catch (e) {
      // silent fail
    }
  }, [salonId]);

  useEffect(() => {
    loadReviews().finally(() => setLoading(false));
  }, [loadReviews]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReviews();
    setRefreshing(false);
  };

  const st = useMemo(() => createSt(C), [C]);

  // Rating distribution
  const ratingDist = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: reviews.filter(r => r.rating === star).length,
  }));
  const maxDist = Math.max(...ratingDist.map(d => d.count), 1);

  if (loading) {
    return (
      <View style={[st.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
        <View style={st.header}>
          <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
            <BackIcon />
          </Pressable>
          <Text style={st.headerTitle}>{t('barberReviews.title')}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={st.loadingWrap}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <BackIcon />
        </Pressable>
        <Text style={st.headerTitle}>{t('barberReviews.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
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
        {/* ─── Rating Summary Card ─── */}
        <View style={st.summaryCard}>
          <View style={st.summaryLeft}>
            <Text style={st.summaryBigNum}>
              {avgRating > 0 ? avgRating.toFixed(1) : '—'}
            </Text>
            <View style={st.summaryStars}>
              {Array.from({ length: 5 }, (_, i) => (
                <StarIcon
                  key={i}
                  size={18}
                  fill={i < Math.round(avgRating) ? C.yellow400 : C.gray600}
                />
              ))}
            </View>
            <Text style={st.summaryCount}>{totalCount} reviews</Text>
          </View>
          <View style={st.summaryRight}>
            {ratingDist.map(({ star, count }) => (
              <View key={star} style={st.distRow}>
                <Text style={st.distStar}>{star}</Text>
                <StarIcon size={10} fill={C.yellow400} />
                <View style={st.distBarBg}>
                  <View
                    style={[
                      st.distBarFill,
                      { width: `${(count / maxDist) * 100}%` },
                    ]}
                  />
                </View>
                <Text style={st.distCount}>{count}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ─── Review Cards ─── */}
        {reviews.length > 0 ? (
          <View style={st.reviewsWrap}>
            {reviews.map((review: any) => {
              const customerName = review.customer
                ? `${review.customer.firstName || ''} ${(review.customer.lastName || '').charAt(0)}.`.trim()
                : 'Customer';
              const avatarUrl = review.customer?.avatarUrl
                ? resolveImageUrl(review.customer.avatarUrl)
                : null;

              return (
                <View key={review.id} style={st.reviewCard}>
                  <View style={st.reviewHeader}>
                    <View style={st.reviewAvatar}>
                      {avatarUrl ? (
                        <Image source={{ uri: avatarUrl }} style={st.reviewAvatarImg} />
                      ) : (
                        <Text style={st.reviewInitial}>{customerName[0]}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={st.reviewName}>{customerName}</Text>
                      <Text style={st.reviewDate}>{formatReviewDate(review.createdAt)}</Text>
                    </View>
                    <View style={st.reviewStars}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <StarIcon
                          key={i}
                          size={12}
                          fill={i < review.rating ? C.yellow400 : C.gray600}
                        />
                      ))}
                    </View>
                  </View>
                  {review.comment ? (
                    <Text style={st.reviewText}>{review.comment}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : (
          <View style={st.emptyWrap}>
            <EmptyIcon />
            <Text style={st.emptyTitle}>{t('barberReviews.noReviews')}</Text>
            <Text style={st.emptySubtitle}>
              Reviews from your customers will appear here
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.white, letterSpacing: -0.3 },

  // Summary
  summaryCard: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 20,
    backgroundColor: C.surface,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: C.white5,
  },
  summaryLeft: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 20,
    borderRightWidth: 1,
    borderRightColor: C.white5,
    minWidth: 100,
  },
  summaryBigNum: { fontSize: 40, fontWeight: '800', color: C.white },
  summaryStars: { flexDirection: 'row', gap: 3, marginTop: 6 },
  summaryCount: { fontSize: 12, fontWeight: '500', color: C.gray500, marginTop: 6 },
  summaryRight: { flex: 1, paddingLeft: 16, justifyContent: 'center', gap: 6 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  distStar: { fontSize: 12, fontWeight: '600', color: C.gray400, width: 10, textAlign: 'center' },
  distBarBg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.white5,
    overflow: 'hidden',
  },
  distBarFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: C.yellow400,
  },
  distCount: { fontSize: 11, fontWeight: '500', color: C.gray500, width: 20, textAlign: 'right' },

  // Reviews
  reviewsWrap: { paddingHorizontal: 20 },
  reviewCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.white5,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(19,200,236,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  reviewAvatarImg: { width: 40, height: 40, borderRadius: 20 },
  reviewInitial: { fontSize: 16, fontWeight: '700', color: C.primary },
  reviewName: { fontSize: 14, fontWeight: '600', color: C.white },
  reviewDate: { fontSize: 11, fontWeight: '400', color: C.gray500, marginTop: 2 },
  reviewStars: { flexDirection: 'row', gap: 2 },
  reviewText: {
    fontSize: 14,
    fontWeight: '400',
    color: C.gray300,
    lineHeight: 20,
  },

  // Empty
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: C.white,
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: C.gray500,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
});
