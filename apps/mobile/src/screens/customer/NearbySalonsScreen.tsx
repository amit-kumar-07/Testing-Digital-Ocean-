// ════════════════════════════════════════════════════════════
//  Nearby Salons — Full list with search + filters
//  Opened from Explore → "View all"
// ════════════════════════════════════════════════════════════

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  Image,
  TextInput,
  Animated,
  Easing,
  Dimensions,
  Linking,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Geolocation from '@react-native-community/geolocation';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { fetchSalons, fetchFavoriteIds, addFavorite, removeFavorite } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

const { width: SW } = Dimensions.get('window');

// ─── Palette ──────────────────────────────────────────────
const DARK = {
  bg: '#0a0e1a',
  primary: '#13c8ec',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  yellow400: '#facc15',
  green500: '#22c55e',
  green400: '#4ade80',
  red500: '#ef4444',
  red400: '#f87171',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
  white15: 'rgba(255,255,255,0.15)',
  white50: 'rgba(255,255,255,0.5)',
};

// ─── SVG Icons ────────────────────────────────────────────
const BackIcon = ({ size = 22, color = DARK.white }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
  </Svg>
);
const SearchIcon = ({ size = 20, color = DARK.gray400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" fill={color} />
  </Svg>
);
const StarIcon = ({ size = 12, color = DARK.yellow400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);
const FavoriteIcon = ({ size = 20, color = DARK.white50, filled = false }: { size?: number; color?: string; filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill={color} />
    ) : (
      <Path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z" fill={color} />
    )}
  </Svg>
);
const LocationIcon = ({ size = 14, color = DARK.primary }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
  </Svg>
);
const CloseIcon = ({ size = 18, color = DARK.gray400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
  </Svg>
);
const SortIcon = ({ size = 18, color = DARK.gray400 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z" />
  </Svg>
);

// Haversine distance helper (returns km)
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Helper funcs ─────────────────────────────────────────
const parseDistKm = (d: string): number => {
  const n = parseFloat(d);
  return isNaN(n) ? 99 : n;
};
const priceLevel = (p: string | undefined | null) => (typeof p === 'string' ? (p.match(/₹/g) || []).length : 1);

type SalonType = {
  id: string;
  name: string;
  image: string | null;
  rating: number;
  reviews: number;
  distance: string;
  status: 'open' | 'closed';
  waitCount: number;
  waitTime: string;
  price: string;
  lat: number;
  lng: number;
};

// ─── Directions helper ─────────────────────────────────────
const openDirections = (salonLat: number, salonLng: number, salonName: string) => {
  const url = Platform.select({
    android: `google.navigation:q=${salonLat},${salonLng}&mode=d`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${salonLat},${salonLng}&travelmode=driving`,
  });
  Linking.openURL(url).catch(() => {
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${salonLat},${salonLng}&travelmode=driving`);
  });
};

// ─── Queue badge color helper ───────────────────────────────
const getQueueBadge = (salon: SalonType) => {
  if (salon.status === 'closed') {
    return { bg: 'rgba(107,114,128,0.1)', border: 'rgba(107,114,128,0.2)', dotColor: '#6b7280', textColor: '#9ca3af', label: 'Closed' };
  }
  if (salon.waitCount <= 1) {
    const label = salon.waitCount === 0 ? 'No wait' : `${salon.waitCount} person`;
    return { bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)', dotColor: '#22c55e', textColor: '#4ade80', label };
  }
  return { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)', dotColor: '#ef4444', textColor: '#f87171', label: `${salon.waitCount} people` };
};

// ─── Default data (in case no params) ─────────────────────
const DEFAULT_SALONS: SalonType[] = [
  {
    id: '1',
    name: 'Urban Clip Barbershop',
    image: null,
    rating: 4.8,
    reviews: 120,
    distance: '1.2 km',
    status: 'open',
    waitCount: 3,
    waitTime: '~45 min',
    price: '₹₹',
    lat: 28.6204,
    lng: 77.213,
  },
  {
    id: '2',
    name: "The Gentleman's Den",
    image: null,
    rating: 4.6,
    reviews: 85,
    distance: '0.8 km',
    status: 'open',
    waitCount: 1,
    waitTime: '~15 min',
    price: '₹₹₹',
    lat: 28.6109,
    lng: 77.203,
  },
  {
    id: '3',
    name: 'Luxe Hair Studio',
    image: null,
    rating: 4.9,
    reviews: 210,
    distance: '2.5 km',
    status: 'closed',
    waitCount: 0,
    waitTime: '-',
    price: '₹₹₹₹',
    lat: 28.6239,
    lng: 77.218,
  },
  {
    id: '4',
    name: 'Royal Barbers',
    image: null,
    rating: 4.7,
    reviews: 150,
    distance: '1.0 km',
    status: 'open',
    waitCount: 0,
    waitTime: 'No wait',
    price: '₹₹',
    lat: 28.6079,
    lng: 77.217,
  },
  {
    id: '5',
    name: 'Fresh Fades Studio',
    image: null,
    rating: 4.5,
    reviews: 72,
    distance: '0.5 km',
    status: 'open',
    waitCount: 0,
    waitTime: 'No wait',
    price: '₹',
    lat: 28.6179,
    lng: 77.206,
  },
  {
    id: '6',
    name: 'Blade & Co.',
    image: null,
    rating: 4.3,
    reviews: 45,
    distance: '1.8 km',
    status: 'closed',
    waitCount: 0,
    waitTime: '-',
    price: '₹₹₹',
    lat: 28.6259,
    lng: 77.204,
  },
];

type SortOption = 'nearest' | 'rating' | 'price';

// ════════════════════════════════════════════════════════════
export default function NearbySalonsScreen() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();

  const paramSalons: SalonType[] = route.params?.salons;
  const [apiSalons, setApiSalons] = useState<SalonType[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);

  // ─── Detect user location for distance calc ────────
  useEffect(() => {
    const onPosition = (pos: any) => {
      setUserLat(pos.coords.latitude);
      setUserLng(pos.coords.longitude);
    };

    (async () => {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
          );
        }
      }
      Geolocation.getCurrentPosition(
        onPosition,
        () => {
          // High-accuracy failed — retry with low-accuracy
          Geolocation.getCurrentPosition(
            onPosition,
            () => {
              console.warn('NearbySalons: could not get location');
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
          );
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    })();
  }, []);

  // Favorite salon IDs
  const [favIds, setFavIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchFavoriteIds()
      .then(res => {
        const ids: string[] = Array.isArray(res.data) ? res.data : [];
        setFavIds(new Set(ids));
      })
      .catch(() => {});
  }, []);

  const toggleFavorite = useCallback((salonId: string) => {
    const isFav = favIds.has(salonId);
    setFavIds(prev => {
      const next = new Set(prev);
      if (isFav) next.delete(salonId);
      else next.add(salonId);
      return next;
    });
    (isFav ? removeFavorite(salonId) : addFavorite(salonId)).catch(() => {
      setFavIds(prev => {
        const next = new Set(prev);
        if (isFav) next.add(salonId);
        else next.delete(salonId);
        return next;
      });
    });
  }, [favIds]);

  useEffect(() => {
    if (paramSalons?.length) { setLoading(false); return; }
    const now = new Date();
    const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const todayDay = dayNames[now.getDay()];
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    fetchSalons(1, 50)
      .then(res => {
        const mapped = (res.data?.items || []).map((s: any) => {
          let isOpen = s.status === 'ACTIVE';
          if (isOpen && s.operatingHours?.length) {
            const todayHours = s.operatingHours.find((oh: any) => oh.day === todayDay);
            if (!todayHours || todayHours.isClosed) {
              isOpen = false;
            } else {
              const [openH, openM] = (todayHours.openTime || '00:00').split(':').map(Number);
              const [closeH, closeM] = (todayHours.closeTime || '23:59').split(':').map(Number);
              isOpen = nowMinutes >= (openH * 60 + openM) && nowMinutes <= (closeH * 60 + closeM);
            }
          }
          const salonLat = s.latitude || 0;
          const salonLng = s.longitude || 0;
          let dist = '';
          if (userLat != null && userLng != null && salonLat && salonLng) {
            const km = haversineKm(userLat, userLng, salonLat, salonLng);
            dist = km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)} km`;
          }
          return {
            id: s.id,
            name: s.name,
            image: resolveImageUrl(s.coverImageUrl || s.galleryImages?.[0]) || null,
            rating: s.avgRating ?? 0,
            reviews: s.reviewCount ?? s._count?.reviews ?? 0,
            distance: dist,
            status: (isOpen ? 'open' : 'closed') as 'open' | 'closed',
            waitCount: 0,
            waitTime: isOpen ? 'No wait' : 'Closed',
            price: '₹₹',
            lat: salonLat,
            lng: salonLng,
          };
        });
        setApiSalons(mapped);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userLat, userLng]);

  const salons: SalonType[] = paramSalons?.length ? paramSalons : apiSalons;

  const [searchText, setSearchText] = useState('');
  const [filterRating, setFilterRating] = useState(false);
  const [filterDistance, setFilterDistance] = useState(false);
  const [filterPrice, setFilterPrice] = useState(false);
  const [filterAvailable, setFilterAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('nearest');

  const filteredSalons = useMemo(() => {
    let list = [...salons];
    // Text search
    if (searchText.trim()) {
      const q = searchText.toLowerCase().trim();
      list = list.filter(s => s.name.toLowerCase().includes(q));
    }
    // Rating 4.5+
    if (filterRating) list = list.filter(s => s.rating >= 4.5);
    // Distance < 2km
    if (filterDistance) list = list.filter(s => parseDistKm(s.distance) < 2);
    // Price <= ₹₹
    if (filterPrice) list = list.filter(s => priceLevel(s.price) <= 2);
    // Available (open)
    if (filterAvailable) list = list.filter(s => s.status === 'open');
    // Sort
    if (sortBy === 'nearest') list.sort((a, b) => parseDistKm(a.distance) - parseDistKm(b.distance));
    else if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'price') list.sort((a, b) => priceLevel(a.price) - priceLevel(b.price));
    return list;
  }, [salons, searchText, filterRating, filterDistance, filterPrice, filterAvailable, sortBy]);

  const activeFilterCount = [filterRating, filterDistance, filterPrice, filterAvailable].filter(Boolean).length;

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={st.header}>
        <Pressable style={st.headerBtn} onPress={() => nav.goBack()}>
          <BackIcon />
        </Pressable>
        <Text style={st.headerTitle}>{t('explore.nearbySalons')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search Bar */}
      <View style={st.searchWrap}>
        <View style={st.searchBar}>
          <SearchIcon size={18} />
          <TextInput
            style={st.searchInput}
            placeholder="Search salons..."
            placeholderTextColor={C.gray500}
            value={searchText}
            onChangeText={setSearchText}
            returnKeyType="search"
          />
          {searchText.length > 0 && (
            <Pressable hitSlop={8} onPress={() => setSearchText('')}>
              <CloseIcon size={18} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Filter Chips */}
      <View style={st.filtersWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={st.filtersRow}
        >
          <Pressable
            onPress={() => setFilterRating(v => !v)}
            style={filterRating ? st.chipActive : st.chip}
          >
            <Text style={filterRating ? st.chipActiveText : st.chipText}>Rating 4.5+</Text>
            <StarIcon size={12} color={filterRating ? C.primary : C.yellow400} />
          </Pressable>
          <Pressable
            onPress={() => setFilterDistance(v => !v)}
            style={filterDistance ? st.chipActive : st.chip}
          >
            <LocationIcon size={12} color={filterDistance ? C.primary : C.gray400} />
            <Text style={filterDistance ? st.chipActiveText : st.chipText}>Under 2 km</Text>
          </Pressable>
          <Pressable
            onPress={() => setFilterPrice(v => !v)}
            style={filterPrice ? st.chipActive : st.chip}
          >
            <Text style={filterPrice ? st.chipActiveText : st.chipText}>Budget ₹₹</Text>
          </Pressable>
          <Pressable
            onPress={() => setFilterAvailable(v => !v)}
            style={filterAvailable ? st.chipActive : st.chip}
          >
            <View style={[st.liveDot, filterAvailable && st.liveDotActive]} />
            <Text style={filterAvailable ? st.chipActiveText : st.chipText}>Open Now</Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* Sort + Count Row */}
      <View style={st.sortRow}>
        <Text style={st.resultCount}>
          {filteredSalons.length} salon{filteredSalons.length !== 1 ? 's' : ''} found
        </Text>
        <View style={st.sortBtns}>
          {(['nearest', 'rating', 'price'] as SortOption[]).map((opt) => (
            <Pressable
              key={opt}
              style={[st.sortChip, sortBy === opt && st.sortChipActive]}
              onPress={() => setSortBy(opt)}
            >
              <Text style={[st.sortChipText, sortBy === opt && st.sortChipTextActive]}>
                {opt === 'nearest' ? 'Nearest' : opt === 'rating' ? 'Top Rated' : 'Cheapest'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Salon List */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {filteredSalons.length === 0 ? (
          <View style={st.emptyWrap}>
            <SearchIcon size={48} color={C.gray500} />
            <Text style={st.emptyTitle}>No salons found</Text>
            <Text style={st.emptySub}>Try adjusting your filters or search</Text>
            <Pressable
              style={st.clearFiltersBtn}
              onPress={() => {
                setSearchText('');
                setFilterRating(false);
                setFilterDistance(false);
                setFilterPrice(false);
                setFilterAvailable(false);
              }}
            >
              <Text style={st.clearFiltersBtnText}>Clear All Filters</Text>
            </Pressable>
          </View>
        ) : (
          filteredSalons.map((salon) => (
            <Pressable
              key={salon.id}
              style={[st.salonCard, salon.status === 'closed' && st.salonCardClosed]}
              onPress={() => nav.navigate(Routes.CUSTOMER.SALON_DETAIL, { salon })}
            >
              {salon.image ? (
                <Image source={{ uri: salon.image }} style={st.salonImg} />
              ) : (
                <LinearGradient
                  colors={['#1a1a2e', '#16213e', '#0f3460']}
                  style={st.salonImg}
                >
                  <View style={st.imgPlaceholderContent}>
                    <Text style={st.imgPlaceholderInitial}>
                      {salon.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                </LinearGradient>
              )}
              <View style={st.salonBody}>
                <View style={st.salonNameRow}>
                  <Text style={st.salonName} numberOfLines={1}>{salon.name}</Text>
                  <Pressable hitSlop={8} onPress={() => toggleFavorite(salon.id)}>
                    <FavoriteIcon size={18} color={favIds.has(salon.id) ? '#EF4444' : C.white50} filled={favIds.has(salon.id)} />
                  </Pressable>
                </View>
                <View style={st.salonMeta}>
                  <Text style={st.ratingText}>{salon.rating > 0 ? Number(salon.rating).toFixed(1) : '0'}</Text>
                  <StarIcon size={12} />
                  <Text style={st.metaDot}> · </Text>
                  <Text style={st.metaText}>{salon.reviews} reviews</Text>
                  <Text style={st.metaDot}> · </Text>
                  <Text style={st.metaText}>{salon.distance}</Text>
                </View>
                <View style={st.salonBottom}>
                  {(() => {
                    const badge = getQueueBadge(salon);
                    return (
                      <View style={[st.statusBadgeDynamic, { backgroundColor: badge.bg, borderColor: badge.border }]}>
                        <View style={[st.statusDotDynamic, { backgroundColor: badge.dotColor }]} />
                        <Text style={[st.statusTextDynamic, { color: badge.textColor }]}>{badge.label}</Text>
                      </View>
                    );
                  })()}
                  <Text style={st.priceText}>{salon.price}</Text>
                </View>
                {salon.status === 'open' && (
                  <View style={st.btnRow}>
                    <Pressable
                      style={st.viewBtn}
                      onPress={() => openDirections(salon.lat, salon.lng, salon.name)}
                    >
                      <Text style={st.viewBtnText}>Directions</Text>
                    </Pressable>
                    <Pressable
                      style={st.bookBtn}
                      onPress={() => nav.navigate(Routes.CUSTOMER.SALON_DETAIL, { salon })}
                    >
                      <Text style={st.bookBtnText}>Book Now</Text>
                    </Pressable>
                  </View>
                )}
                {salon.status === 'closed' && (
                  <View style={st.btnRow}>
                    <Pressable
                      style={st.viewBtn}
                      onPress={() => openDirections(salon.lat, salon.lng, salon.name)}
                    >
                      <Text style={st.viewBtnText}>Directions</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </Pressable>
          ))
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: C.white,
    letterSpacing: -0.3,
  },

  // Search
  searchWrap: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white8,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: C.white,
    padding: 0,
  },

  // Filters
  filtersWrap: {
    marginBottom: 8,
  },
  filtersRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
    color: C.gray300,
  },
  chipActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: 'rgba(19,200,236,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.4)',
  },
  chipActiveText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.primary,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.gray500,
  },
  liveDotActive: {
    backgroundColor: C.green500,
  },

  // Sort row
  sortRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  resultCount: {
    fontSize: 13,
    fontWeight: '500',
    color: C.gray400,
  },
  sortBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: C.white5,
  },
  sortChipActive: {
    backgroundColor: 'rgba(19,200,236,0.15)',
  },
  sortChipText: {
    fontSize: 11,
    fontWeight: '500',
    color: C.gray500,
  },
  sortChipTextActive: {
    color: C.primary,
    fontWeight: '600',
  },

  // Salon Card
  salonCard: {
    flexDirection: 'row',
    marginBottom: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: C.white8,
    overflow: 'hidden',
  },
  salonCardClosed: {
    opacity: 0.5,
  },
  salonImg: {
    width: 100,
    height: '100%',
    minHeight: 120,
  },
  imgPlaceholderContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imgPlaceholderInitial: {
    fontSize: 36,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
  },
  salonBody: {
    flex: 1,
    padding: 12,
    gap: 6,
  },
  salonNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  salonName: {
    fontSize: 15,
    fontWeight: '700',
    color: C.white,
    flex: 1,
    marginRight: 8,
  },
  salonMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.yellow400,
  },
  metaDot: {
    fontSize: 12,
    color: C.gray500,
  },
  metaText: {
    fontSize: 12,
    color: C.gray400,
  },
  salonBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadgeDynamic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 9999,
    borderWidth: 1,
  },
  statusDotDynamic: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusTextDynamic: {
    fontSize: 10,
    fontWeight: '500',
  },
  priceText: {
    fontSize: 12,
    fontWeight: '500',
    color: C.gray400,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  viewBtn: {
    flex: 1,
    height: 32,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.white10,
    backgroundColor: C.white5,
  },
  viewBtnText: {
    fontSize: 11,
    fontWeight: '500',
    color: C.white,
  },
  bookBtn: {
    flex: 1,
    height: 32,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primary,
  },
  bookBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.bg,
  },

  // Empty State
  emptyWrap: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: C.white,
    marginTop: 8,
  },
  emptySub: {
    fontSize: 14,
    color: C.gray400,
  },
  clearFiltersBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 9999,
    backgroundColor: 'rgba(19,200,236,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.3)',
  },
  clearFiltersBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.primary,
  },
});
