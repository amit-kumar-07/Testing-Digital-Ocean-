// ════════════════════════════════════════════════════════════
//  Customer Favorite Salons — Shows saved salons
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { ArrowBackIcon, StarIcon } from '../../components/Icons';
import { fetchFavorites, removeFavorite } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { Routes } from '../../navigation/routes';

// ─── Local icons ──────────────────────────────────────────
const HeartFilledIcon = ({ size = 20, color = '#EF4444' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill={color} />
  </Svg>
);
const StorefrontIcon = ({ size = 48, color = '#6b7280' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z" />
  </Svg>
);

interface FavoriteSalon {
  id: string;
  name: string;
  address: string;
  coverImageUrl: string | null;
  rating: number;
  reviewCount: number;
  startsFrom: number;
}

export default function FavoriteSalonsScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const nav = useNavigation<any>();
  const [salons, setSalons] = useState<FavoriteSalon[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFavorites = useCallback(() => {
    fetchFavorites()
      .then(res => {
        const items: FavoriteSalon[] = (res.data || []).map((f: any) => ({
          id: f.id,
          name: f.name || 'Salon',
          address: f.address || f.city || '',
          coverImageUrl: f.coverImageUrl,
          rating: f.rating ?? 0,
          reviewCount: f.reviewCount ?? 0,
          startsFrom: f.startsFrom ?? 0,
        }));
        setSalons(items);
      })
      .catch(() => setSalons([]))
      .finally(() => { setLoading(false); setRefreshing(false); });
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadFavorites();
    }, [loadFavorites])
  );

  const handleRemove = (salonId: string) => {
    // Optimistic removal
    setSalons(prev => prev.filter(s => s.id !== salonId));
    removeFavorite(salonId).catch(() => loadFavorites());
  };

  const handleViewSalon = (salon: FavoriteSalon) => {
    nav.navigate(Routes.CUSTOMER.SALON_DETAIL, {
      salon: {
        id: salon.id,
        name: salon.name,
        image: resolveImageUrl(salon.coverImageUrl) || '',
        rating: salon.rating,
        reviews: salon.reviewCount,
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ArrowBackIcon size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('favorites.salons')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadFavorites(); }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {salons.map((salon) => (
            <Pressable key={salon.id} style={styles.salonCard} onPress={() => handleViewSalon(salon)}>
              {/* Image */}
              <View style={styles.imgWrap}>
                {salon.coverImageUrl ? (
                  <Image
                    source={{ uri: resolveImageUrl(salon.coverImageUrl) || undefined }}
                    style={styles.salonImg}
                  />
                ) : (
                  <View style={[styles.salonImg, styles.placeholderImg]}>
                    <StorefrontIcon size={32} color="#4a5568" />
                  </View>
                )}
              </View>

              {/* Info */}
              <View style={styles.infoWrap}>
                <Text style={styles.salonName} numberOfLines={1}>{salon.name}</Text>
                {salon.address ? (
                  <Text style={styles.salonAddress} numberOfLines={1}>{salon.address}</Text>
                ) : null}
                <View style={styles.ratingRow}>
                  <StarIcon size={14} color="#FBBF24" />
                  <Text style={styles.ratingText}>
                    {salon.rating > 0 ? salon.rating.toFixed(1) : '0'}
                  </Text>
                  <Text style={styles.reviewsText}>• {salon.reviewCount} reviews</Text>
                </View>
                {salon.startsFrom > 0 && (
                  <Text style={styles.priceText}>From ₹{salon.startsFrom}</Text>
                )}
              </View>

              {/* Remove heart */}
              <Pressable
                style={styles.heartBtn}
                hitSlop={10}
                onPress={() => handleRemove(salon.id)}
              >
                <HeartFilledIcon size={22} />
              </Pressable>
            </Pressable>
          ))}

          {salons.length === 0 && !loading && (
            <View style={styles.emptyState}>
              <StorefrontIcon size={56} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{t('favorites.noSalons')}</Text>
              <Text style={styles.emptySub}>
                Tap the heart icon on any salon to save it here
              </Text>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: colors.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.subtleBg,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },

  salonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgSurface,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  imgWrap: {
    width: 72,
    height: 72,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.subtleBg,
  },
  salonImg: { width: '100%', height: '100%' },
  placeholderImg: { alignItems: 'center', justifyContent: 'center' },

  infoWrap: { flex: 1, gap: 3 },
  salonName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  salonAddress: { fontSize: 12, color: colors.textTertiary, marginTop: 1 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  ratingText: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  reviewsText: { fontSize: 12, color: colors.textTertiary },
  priceText: { fontSize: 12, fontWeight: '600', color: colors.primary, marginTop: 2 },

  heartBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyState: { alignItems: 'center', paddingTop: 100, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  emptySub: { fontSize: 14, color: colors.textTertiary, textAlign: 'center', paddingHorizontal: 40 },
});
