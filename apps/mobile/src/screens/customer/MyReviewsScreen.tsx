// ════════════════════════════════════════════════════════════
//  My Reviews Screen — lists all reviews submitted by customer
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { ArrowBackIcon, StarIcon, PersonIcon } from '../../components/Icons';
import { fetchMyReviews } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';

interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  barber?: { id: string; firstName: string; lastName: string; avatarUrl?: string };
  salon?: { id: string; name: string };
  booking?: { id: string; scheduledAt?: string };
}

export default function MyReviewsScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      fetchMyReviews()
        .then(res => { if (!cancelled) setReviews(res.data ?? []); })
        .catch(() => {})
        .finally(() => { if (!cancelled) setLoading(false); });
      return () => { cancelled = true; };
    }, []),
  );

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <ArrowBackIcon size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('reviews.title')}</Text>
        <View style={{ width: 22 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : reviews.length === 0 ? (
        <View style={styles.center}>
          <StarIcon size={48} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>{t('reviews.noReviews')}</Text>
          <Text style={styles.emptySubtitle}>
            After your appointments, you can rate and review your barbers here.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {reviews.map(review => (
            <View key={review.id} style={styles.card}>
              {/* Barber info */}
              <View style={styles.barberRow}>
                {review.barber?.avatarUrl ? (
                  <Image
                    source={{ uri: resolveImageUrl(review.barber.avatarUrl) || undefined }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <PersonIcon size={18} color={colors.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.barberName}>
                    {review.barber ? `${review.barber.firstName} ${review.barber.lastName}`.trim() : 'Barber'}
                  </Text>
                  {review.salon && <Text style={styles.salonName}>{review.salon.name}</Text>}
                </View>
                <Text style={styles.date}>{formatDate(review.createdAt)}</Text>
              </View>

              {/* Stars */}
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map(star => (
                  <StarIcon
                    key={star}
                    size={16}
                    color={star <= review.rating ? colors.gold : colors.inactiveStars}
                  />
                ))}
              </View>

              {/* Comment */}
              {review.comment ? (
                <Text style={styles.comment}>{review.comment}</Text>
              ) : null}
            </View>
          ))}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 52, paddingBottom: 16, paddingHorizontal: spacing.lg,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  emptySubtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  list: { paddingHorizontal: spacing.lg, paddingTop: 8 },
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: 16, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  barberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden' },
  avatarPlaceholder: {
    backgroundColor: 'rgba(60,188,176,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  barberName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  salonName: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  date: { fontSize: 11, color: colors.textMuted },
  starsRow: { flexDirection: 'row', gap: 3, marginBottom: 8 },
  comment: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
});
