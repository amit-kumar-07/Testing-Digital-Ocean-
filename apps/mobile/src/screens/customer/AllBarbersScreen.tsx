// ════════════════════════════════════════════════════════════
//  All Barbers Screen — Full list from "See All"
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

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
};

const BackIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);
const StarIcon = ({ size = 14, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);
const CheckIcon = ({ size = 14, color = DARK.bg }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
  </Svg>
);

type Barber = {
  id: string;
  name: string;
  role: string;
  rating: number;
  active?: boolean;
  image: string;
};

export default function AllBarbersScreen() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);

  const salon = route.params?.salon ?? {};
  const stylists: Barber[] = route.params?.stylists ?? [];

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <BackIcon />
        </Pressable>
        <View>
          <Text style={st.headerTitle}>{t('explore.allBarbers')}</Text>
          <Text style={st.headerSub}>{salon.name ?? 'Salon'}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {stylists.map((barber) => (
          <Pressable
            key={barber.id}
            style={st.barberCard}
            onPress={() => nav.navigate(Routes.CUSTOMER.BARBER_PROFILE, { barber, salon })}
          >
            <View style={st.barberRow}>
              {/* Avatar */}
              <View style={st.avatarWrap}>
                <Image source={{ uri: barber.image }} style={st.avatar} />
                <View style={st.verifiedBadge}>
                  <CheckIcon size={10} />
                </View>
              </View>

              {/* Info */}
              <View style={st.barberInfo}>
                <Text style={st.barberName}>{barber.name}</Text>
                <Text style={st.barberRole}>{barber.role}</Text>
                <View style={st.ratingRow}>
                  <StarIcon size={12} />
                  <Text style={st.ratingText}>{barber.rating}</Text>
                  <View style={st.availDot} />
                  <Text style={st.availText}>Available</Text>
                </View>
              </View>

              {/* Book btn */}
              <Pressable
                style={st.bookBtn}
                onPress={() => nav.navigate(Routes.CUSTOMER.BARBER_PROFILE, { barber, salon })}
              >
                <Text style={st.bookBtnText}>View</Text>
              </Pressable>
            </View>
          </Pressable>
        ))}

        {stylists.length === 0 && (
          <View style={st.emptyWrap}>
            <Text style={st.emptyText}>No barbers available</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
  },
  headerBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.white5, borderWidth: 1, borderColor: C.white8,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.white, letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontWeight: '500', color: C.gray400, marginTop: 1 },

  barberCard: {
    marginBottom: 12,
    borderRadius: 18,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.white5,
    padding: 16,
  },
  barberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    width: 64, height: 64, position: 'relative',
  },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    borderWidth: 2, borderColor: C.primary,
  },
  verifiedBadge: {
    position: 'absolute', bottom: -2, right: -2,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: C.primary,
    borderWidth: 2, borderColor: C.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  barberInfo: {
    flex: 1, marginLeft: 14,
  },
  barberName: { fontSize: 16, fontWeight: '700', color: C.white },
  barberRole: { fontSize: 12, fontWeight: '500', color: C.gray400, marginTop: 2 },
  ratingRow: {
    flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6,
  },
  ratingText: { fontSize: 13, fontWeight: '700', color: C.white },
  availDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: C.green500, marginLeft: 8,
  },
  availText: { fontSize: 11, fontWeight: '500', color: C.green400 },

  bookBtn: {
    paddingHorizontal: 18, paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1, borderColor: C.white10,
    backgroundColor: C.white5,
  },
  bookBtnText: { fontSize: 12, fontWeight: '600', color: C.white },

  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 14, color: C.gray400 },
});
