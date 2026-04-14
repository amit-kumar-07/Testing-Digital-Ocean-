// ════════════════════════════════════════════════════════════
//  Customer Favorite Barbers — c_21 Stitch Design
//  List of saved barbers with Book Now action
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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
import {
  ArrowBackIcon,
  StarIcon,
  PersonIcon,
} from '../../components/Icons';
import { fetchFavorites, removeFavorite } from '../../services/customer.api';
import { useTranslation } from '../../i18n';

interface FavoriteBarber {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  specialty: string;
  initials: string;
  verified: boolean;
}

const MOCK_BARBERS: FavoriteBarber[] = [];

export default function FavoriteBarbersScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [barbers, setBarbers] = useState<FavoriteBarber[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchFavorites()
        .then(res => {
          const items: FavoriteBarber[] = (res.data || []).map((f: any) => ({
            id: f.barberId || f.id,
            name: f.barberName || `${f.firstName || ''} ${f.lastName || ''}`.trim() || 'Barber',
            rating: f.avgRating ?? 0,
            reviews: f.reviewCount ?? 0,
            specialty: f.specialty || f.specialties?.[0] || 'Styling',
            initials: (f.barberName || f.firstName || 'B').substring(0, 2).toUpperCase(),
            verified: !!f.verified,
          }));
          setBarbers(items);
        })
        .catch(() => setBarbers(MOCK_BARBERS))
        .finally(() => setLoading(false));
    }, [])
  );

  const handleBookNow = (barber: FavoriteBarber) => {
    dialog.alert({ title: 'Book Now', message: `Booking with ${barber.name}...`, variant: 'info' });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} android_ripple={null}>
          <ArrowBackIcon size={24} color="#FFF" />
        </Pressable>
        <Text style={styles.headerTitle}>{t('favorites.barbers')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {barbers.map((barber) => (
          <View key={barber.id} style={styles.barberCard}>
            {/* Avatar */}
            <View style={styles.avatarWrap}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{barber.initials}</Text>
              </View>
              {barber.verified && (
                <View style={styles.verifiedDot}>
                  <Text style={{ fontSize: 8, color: colors.primary }}>✓</Text>
                </View>
              )}
            </View>

            {/* Info */}
            <View style={styles.infoWrap}>
              <Text style={styles.barberName}>{barber.name}</Text>
              <View style={styles.ratingRow}>
                <StarIcon size={14} color="#FBBF24" />
                <Text style={styles.ratingText}>{barber.rating}</Text>
                <Text style={styles.reviewsText}>• {barber.reviews} reviews</Text>
              </View>
              <View style={styles.specialtyBadge}>
                <Text style={styles.specialtyText}>{barber.specialty}</Text>
              </View>
            </View>

            {/* Book Now */}
            <Pressable
              style={styles.bookBtn}
              onPress={() => handleBookNow(barber)}
              android_ripple={null}
            >
              <Text style={styles.bookBtnText}>Book Now</Text>
            </Pressable>
          </View>
        ))}

        {barbers.length === 0 && (
          <View style={styles.emptyState}>
            <PersonIcon size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>{t('favorites.noBarbers')}</Text>
            <Text style={styles.emptySubtext}>Heart a barber to save them here</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 52, paddingBottom: 16, paddingHorizontal: 16,
    backgroundColor: colors.headerBg,
    borderBottomWidth: 1, borderBottomColor: colors.subtleBg,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },

  barberCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.bgSurface,
    padding: 16, borderRadius: 16,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.subtleFill,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700', color: colors.primary },
  verifiedDot: {
    position: 'absolute', bottom: -2, right: -2,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: colors.bgDark,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.primary,
  },

  infoWrap: { flex: 1, gap: 4 },
  barberName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  reviewsText: { fontSize: 12, color: colors.textMuted },
  specialtyBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(19, 200, 236, 0.1)',
    borderWidth: 1, borderColor: 'rgba(19, 200, 236, 0.2)',
  },
  specialtyText: { fontSize: 10, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.5 },

  bookBtn: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.primary,
  },
  bookBtnText: { fontSize: 12, fontWeight: '700', color: colors.bgDark },

  emptyState: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyText: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  emptySubtext: { fontSize: 14, color: colors.textMuted },
});
