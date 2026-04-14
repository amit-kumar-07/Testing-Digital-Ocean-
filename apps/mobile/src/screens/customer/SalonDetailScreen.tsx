// ════════════════════════════════════════════════════════════
//  Salon Detail Screen — c_5 HTML reference
// ════════════════════════════════════════════════════════════

import React, { useRef, useState, useEffect, useMemo } from 'react';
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
  Easing,
  FlatList,
  ActivityIndicator,
  Platform,
  PermissionsAndroid,
  Alert,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Geolocation from '@react-native-community/geolocation';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { fetchSalonById, fetchSalonReviews } from '../../services/customer.api';
import { apiClient } from '../../services/api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

// Haversine distance helper (returns km)
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const { width: SW } = Dimensions.get('window');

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
  green400: '#4ade80',
  green500: '#22c55e',
  orange400: '#fb923c',
  orange500: '#f97316',
  orange600: '#ea580c',
  orange800: '#9a3412',
  orange900: '#7c2d12',
  orange950: '#431407',
  red400: '#f87171',
  white5: 'rgba(255,255,255,0.05)',
  white10: 'rgba(255,255,255,0.1)',
  white20: 'rgba(255,255,255,0.2)',
  white40: 'rgba(255,255,255,0.4)',
  white60: 'rgba(255,255,255,0.6)',
  black20: 'rgba(0,0,0,0.2)',
  headerBg: 'rgba(16, 31, 34, 0.8)',
  cardBg: 'rgba(28,37,39,0.5)',
  cardBgLight: 'rgba(28,37,39,0.4)',
  queueContentBg: 'rgba(255,255,255,0.05)',
};

// ─── SVG Icons ────────────────────────────────────────────
const ArrowBackIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill={DARK.white} />
  </Svg>
);
const HeartIcon = ({ filled = false }: { filled?: boolean }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill={DARK.primary} />
    ) : (
      <Path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z" fill={DARK.white} />
    )}
  </Svg>
);
const StarFill = ({ size = 12, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill={color} />
  </Svg>
);
const ClockIcon = ({ size = 16 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z" fill={DARK.primary} />
  </Svg>
);
const AddIcon = ({ size = 24 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill={DARK.primary} />
  </Svg>
);
const HourglassIcon = ({ size = 24 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5l-4-4V4h8v3.5l-4 4z" fill="rgba(255,220,180,1)" />
  </Svg>
);
const NearMeIcon = ({ size = 16, color = DARK.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 3L3 10.53v.98l6.84 2.65L12.48 21h.98L21 3z" fill={color} />
  </Svg>
);
const InfoIcon = ({ size = 16, color = DARK.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" fill={color} />
  </Svg>
);
const WifiIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3a4.237 4.237 0 00-6 0zm-4-4l2 2a7.074 7.074 0 0110 0l2-2C15.14 9.14 8.87 9.14 5 13z" fill={DARK.primary} />
  </Svg>
);
const ParkingIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M13 3H6v18h4v-6h3c3.31 0 6-2.69 6-6s-2.69-6-6-6zm.2 8H10V7h3.2c1.1 0 2 .9 2 2s-.9 2-2 2z" fill={DARK.primary} />
  </Svg>
);
const AcIcon = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M22 11h-4.17l3.24-3.24-1.41-1.42L15 11h-2V9l4.66-4.66-1.42-1.41L13 6.17V2h-2v4.17L7.76 2.93 6.34 4.34 11 9v2H9L4.34 6.34 2.93 7.76 6.17 11H2v2h4.17l-3.24 3.24 1.41 1.42L9 13h2v2l-4.66 4.66 1.42 1.41L11 17.83V22h2v-4.17l3.24 3.24 1.42-1.41L13 15v-2h2l4.66 4.66 1.41-1.42L17.83 13H22z" fill={DARK.primary} />
  </Svg>
);

// ─── Mock Data ────────────────────────────────────────────

const STYLISTS = [
  { id: '1', name: 'Rahul', role: 'Fade Pro', rating: 4.8, active: true, image: 'https://ui-avatars.com/api/?name=Rahul&background=13c8ec&color=fff&size=200' },
  { id: '2', name: 'Amit', role: 'Stylist', rating: 4.9, active: false, image: 'https://ui-avatars.com/api/?name=Amit&background=13c8ec&color=fff&size=200' },
  { id: '3', name: 'Vikram', role: 'Beards', rating: 4.7, active: false, image: 'https://ui-avatars.com/api/?name=Vikram&background=13c8ec&color=fff&size=200' },
  { id: '4', name: 'Sarah', role: 'Colorist', rating: 5.0, active: false, image: 'https://ui-avatars.com/api/?name=Sarah&background=13c8ec&color=fff&size=200' },
];

const SERVICES = [
  { id: '1', name: 'Haircut & Beard Trim', desc: 'Complete grooming package with hot towel finish and precision styling.', duration: '45 mins', price: 450 },
  { id: '2', name: 'Classic Fade', desc: 'Precision fade with razor line-up and texture.', duration: '30 mins', price: 300 },
  { id: '3', name: 'Head Massage', desc: 'Relaxing oil massage with steam treatment.', duration: '20 mins', price: 200 },
];

// ─── Amenity Icons (static config) ────────────────────────
const AMENITY_ICONS: Record<string, React.FC<{ size?: number }>> = {
  'Free WiFi': WifiIcon,
  'Parking': ParkingIcon,
  'AC': AcIcon,
  'WiFi': WifiIcon,
};

const TABS = ['Services', 'Gallery', 'Reviews'];

// Helper to format review dates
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
//  SalonDetailScreen
// ════════════════════════════════════════════════════════════
export default function SalonDetailScreen() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const scrollRef = useRef<ScrollView>(null);
  const [isFav, setIsFav] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [addedServices, setAddedServices] = useState<Set<string>>(new Set());
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Salon data from route params or defaults
  const salonParam = route.params?.salon ?? { name: 'Loading...', id: '' };

  // User location for distance computation
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);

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
          Geolocation.getCurrentPosition(
            onPosition,
            () => { console.warn('SalonDetail: could not get location'); },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
          );
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    })();
  }, []);

  // Dynamic data from API
  const [salonDetail, setSalonDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [salonReviews, setSalonReviews] = useState<any[]>([]);
  const [salonAvgRating, setSalonAvgRating] = useState(0);
  const [salonReviewCount, setSalonReviewCount] = useState(0);
  const [liveWaitCount, setLiveWaitCount] = useState<number | null>(null);
  const [liveWaitTime, setLiveWaitTime] = useState<string | null>(null);

  // Pre-selected service IDs from route params (e.g. Rebook Last)
  const preSelectedServiceIds: string[] = route.params?.preSelectedServiceIds ?? [];

  useEffect(() => {
    const salonId = salonParam.id;
    if (!salonId) { setLoading(false); return; }
    fetchSalonById(salonId)
      .then(res => {
        setSalonDetail(res.data);
        // Use aggregate rating from backend
        if (res.data?.avgRating !== undefined) {
          setSalonAvgRating(res.data.avgRating);
        }
        if (res.data?.reviewCount !== undefined) {
          setSalonReviewCount(res.data.reviewCount);
        }
        // Set reviews from salon detail (includes barber info)
        if (res.data?.reviews?.length) {
          setSalonReviews(res.data.reviews);
        }
        // Auto-select pre-selected services (from Rebook Last)
        if (preSelectedServiceIds.length > 0 && res.data?.services?.length) {
          const availableIds = new Set(res.data.services.map((s: any) => s.id));
          const toSelect = preSelectedServiceIds.filter((id: string) => availableIds.has(id));
          if (toSelect.length > 0) {
            setAddedServices(new Set(toSelect));
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [salonParam.id]);

  // Fetch live queue summary for this salon
  useEffect(() => {
    const salonId = salonParam.id;
    if (!salonId) return;
    const fetchQueueSummary = () => {
      apiClient.get(`/salons/${salonId}/queue/summary`)
        .then(res => {
          const data = res.data;
          setLiveWaitCount(data.totalWaiting ?? 0);
          const minWait = data.estimatedWaitMinutes ?? 0;
          setLiveWaitTime(minWait === 0 ? 'No wait' : `~${minWait} min`);
        })
        .catch(() => {});
    };
    fetchQueueSummary();
    const interval = setInterval(fetchQueueSummary, 15000);
    return () => clearInterval(interval);
  }, [salonParam.id]);

  // Merge API data with route params
  const salon = salonDetail ? (() => {
    // Compute distance from user location if not provided via params
    let dist = salonParam.distance ?? '';
    if (!dist && userLat != null && userLng != null && salonDetail.latitude && salonDetail.longitude) {
      const km = haversineKm(userLat, userLng, salonDetail.latitude, salonDetail.longitude);
      dist = km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)} km`;
    }
    return {
      ...salonParam,
      name: salonDetail.name || salonParam.name,
      address: salonDetail.address,
      rating: salonAvgRating || salonParam.rating || 0,
      reviews: salonReviewCount || salonParam.reviews || salonDetail.reviews?.length || 0,
      distance: dist,
      status: salonDetail.status === 'ACTIVE' ? 'open' : 'closed',
      waitCount: liveWaitCount ?? salonParam.waitCount ?? 0,
      waitTime: liveWaitTime ?? salonParam.waitTime ?? 'No wait',
      image: resolveImageUrl(salonParam.image || salonDetail.coverImageUrl || salonDetail.galleryImages?.[0]) || undefined,
      amenities: salonDetail.amenities || [],
      galleryImages: salonDetail.galleryImages || [],
      latitude: salonDetail.latitude,
      longitude: salonDetail.longitude,
      operatingHours: salonDetail.operatingHours || [],
    };
  })() : salonParam;

  // Build hero images list (cover + gallery)
  const heroImages: string[] = React.useMemo(() => {
    const imgs: string[] = [];
    if (salon.image) imgs.push(salon.image);
    if (salon.galleryImages?.length) {
      salon.galleryImages.forEach((g: string) => {
        const resolved = resolveImageUrl(g);
        if (resolved && !imgs.includes(resolved)) imgs.push(resolved);
      });
    }
    return imgs;
  }, [salon.image, salon.galleryImages]);

  const STYLISTS: { id: string; name: string; role: string; rating: number; active: boolean; image: string; specialties: string[]; yearsOfExperience: number; bio: string; workingDays: string[]; startTime: string; endTime: string; reviewCount: number }[] = (salonDetail?.barbers || [])
    .filter((b: any) => !b.isOwner || b.actsAsBarber)
    .map((b: any) => ({
      id: b.id,
      name: b.firstName + (b.lastName ? ' ' + b.lastName : ''),
      role: b.specialties?.[0] || b.staffRole || 'Barber',
      rating: b.avgRating ?? 0,
      active: b.isAvailable,
      image: b.avatarUrl
        ? (resolveImageUrl(b.avatarUrl) || '')
        : `https://ui-avatars.com/api/?name=${b.firstName}&background=13c8ec&color=fff&size=200`,
      specialties: b.specialties || [],
      yearsOfExperience: b.yearsOfExperience || 0,
      bio: b.bio || '',
      workingDays: b.workingDays || [],
      startTime: b.startTime || '',
      endTime: b.endTime || '',
      reviewCount: b.reviewCount ?? 0,
    }));

  const SERVICES: { id: string; name: string; desc: string; duration: string; durationMinutes: number; price: number }[] = salonDetail?.services?.map((s: any) => ({
    id: s.id,
    name: s.name,
    desc: s.description || '',
    duration: `${s.durationMinutes} mins`,
    durationMinutes: s.durationMinutes || 0,
    price: s.price,
  })) || [];

  const AMENITIES: { id: string; name: string; Icon: any }[] = (salon.amenities || []).map((a: string, i: number) => ({
    id: String(i),
    name: a,
    Icon: AMENITY_ICONS[a] || WifiIcon,
  }));

  const isClosed = salon.status === 'closed';
  const isLowQueue = !isClosed && (salon.waitCount ?? 0) <= 1;
  const isHighQueue = !isClosed && (salon.waitCount ?? 0) > 1;

  // Queue banner color scheme
  const queueColors = isClosed
    ? { grad: ['#374151', '#1f2937'] as [string, string], glow: 'rgba(107,114,128,0.2)', icon: 'rgba(55,65,81,0.5)', iconBorder: 'rgba(107,114,128,0.3)', dot: '#6b7280', label: 'rgba(156,163,175,0.8)', btnBg: 'rgba(255,255,255,0.7)', btnText: '#374151', pingColor: '#6b7280' }
    : isLowQueue
      ? { grad: ['#16a34a', '#15803d'] as [string, string], glow: 'rgba(34,197,94,0.2)', icon: 'rgba(20,83,45,0.5)', iconBorder: 'rgba(34,197,94,0.3)', dot: '#22c55e', label: 'rgba(187,247,208,0.8)', btnBg: 'rgba(255,255,255,0.9)', btnText: '#15803d', pingColor: '#4ade80' }
      : { grad: ['#ea580c', '#9a3412'] as [string, string], glow: 'rgba(251,146,60,0.2)', icon: 'rgba(67,20,7,0.5)', iconBorder: 'rgba(249,115,22,0.3)', dot: '#f97316', label: 'rgba(254,215,170,0.8)', btnBg: 'rgba(255,255,255,0.9)', btnText: '#9a3412', pingColor: '#fb923c' };

  // Pulse animation for queue badge
  const pingAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pingAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(pingAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    ).start();
  }, [pingAnim]);

  const toggleService = (id: string) => {
    setAddedServices(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const HERO_H = 280;

  return (
    <View style={st.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
      >
        {/* ═══ HERO IMAGE CAROUSEL ═══ */}
        <View style={[st.heroWrap, { height: HERO_H }]}>
          {heroImages.length > 0 ? (
            <FlatList
              data={heroImages}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(_, i) => String(i)}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SW);
                setActiveImageIndex(idx);
              }}
              renderItem={({ item }) => (
                <Image source={{ uri: item }} style={{ width: SW, height: HERO_H }} resizeMode="cover" />
              )}
            />
          ) : (
            <LinearGradient
              colors={['#0d2137', '#0a3d62', '#1a1a2e']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: SW, height: HERO_H, alignItems: 'center', justifyContent: 'center', gap: 12 }}
            >
              <Svg width={64} height={64} viewBox="0 0 24 24" fill="none">
                <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z" fill="rgba(6,208,249,0.6)" />
              </Svg>
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, fontWeight: '600', letterSpacing: 1 }}>NO PHOTO UPLOADED</Text>
            </LinearGradient>
          )}
          <LinearGradient
            colors={['rgba(0,0,0,0.6)', 'transparent', C.bg]}
            locations={[0, 0.4, 1]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />

          {/* Back + Fav */}
          <View style={[st.heroHeader, { paddingTop: insets.top + 8 }]}>
            <Pressable style={st.heroBtn} onPress={() => nav.goBack()}>
              <ArrowBackIcon />
            </Pressable>
            <Pressable style={[st.heroBtn, isFav && st.heroBtnActive]} onPress={() => setIsFav(!isFav)}>
              <HeartIcon filled={isFav} />
            </Pressable>
          </View>

          {/* Image dots */}
          <View style={st.heroDots}>
            {heroImages.map((_, i) => (
              <View key={i} style={activeImageIndex === i ? st.dotActive : st.dot} />
            ))}
          </View>
        </View>

        {/* ═══ STICKY TAB BAR (stickyHeaderIndices=[1]) ═══ */}
        <View style={st.stickyTabWrap}>
          {/* Salon name + meta (above tabs) */}
          <View style={st.nameBlock}>
            <Text style={st.salonName}>{salon.name ?? 'Urban Cuts Studio'}</Text>

            <View style={st.metaRow}>
              <View style={st.ratingBadge}>
                <StarFill size={14} color={C.primary} />
                <Text style={st.ratingVal}>{salon.rating > 0 ? salon.rating.toFixed(1) : '—'}</Text>
                <Text style={st.ratingCount}>({salon.reviews} reviews)</Text>
              </View>
              <View style={st.metaDot} />
              <View style={st.metaGroup}>
                <NearMeIcon size={14} color={C.gray400} />
                <Text style={st.metaText}>{salon.distance || ''} away</Text>
              </View>
              <View style={st.metaDot} />
              {isClosed ? (
                <View style={st.closedBadge}>
                  <Text style={st.closedText}>CLOSED</Text>
                </View>
              ) : (
                <View style={st.openBadge}>
                  <Text style={st.openText}>OPEN</Text>
                </View>
              )}
            </View>
          </View>

          {/* ─── Live Queue Banner ─── */}
          <View style={st.queueBannerOuter}>
            <LinearGradient
              colors={queueColors.grad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={st.queueBannerGrad}
            >
              {/* Glow blob */}
              <View style={[st.queueGlow, { backgroundColor: queueColors.glow }]} />

              <View style={st.queueContent}>
                <View style={st.queueLeft}>
                  {/* Ping circle */}
                  <View style={st.queueIconWrap}>
                    {!isClosed && (
                      <Animated.View
                        style={[
                          st.queuePing,
                          {
                            backgroundColor: queueColors.pingColor,
                            opacity: pingAnim.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0] }),
                            transform: [{ scale: pingAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }],
                          },
                        ]}
                      />
                    )}
                    <View style={[st.queueIconCircle, { backgroundColor: queueColors.icon, borderColor: queueColors.iconBorder }]}>
                      <HourglassIcon size={24} />
                    </View>
                    <View style={[st.queueDotIndicator, { backgroundColor: queueColors.dot, borderColor: isClosed ? '#374151' : isLowQueue ? '#15803d' : C.orange800 }]} />
                  </View>
                  <View style={{ flex: 1, overflow: 'hidden' }}>
                    <Text style={[st.queueLabel, { color: queueColors.label }]}>LIVE QUEUE</Text>
                    <Text style={st.queueWait} numberOfLines={1} ellipsizeMode="tail">
                      {isClosed ? 'Currently Closed' : `Est. Wait: ${salon.waitCount === 0 ? 'No wait' : (salon.waitTime ?? '~15 min')}`}
                    </Text>
                    <Text style={st.queuePeople} numberOfLines={1} ellipsizeMode="tail">
                      {isClosed ? 'Check back later' : `${salon.waitCount ?? 0} people waiting ahead`}
                    </Text>
                  </View>
                </View>
                {!isClosed && (
                  <Pressable style={[st.viewQueueBtn, { backgroundColor: queueColors.btnBg }]} onPress={() => nav.navigate(Routes.CUSTOMER.LIVE_QUEUE, { salon })}>
                    <Text style={[st.viewQueueText, { color: queueColors.btnText }]}>View Queue</Text>
                  </Pressable>
                )}
              </View>
            </LinearGradient>
          </View>

          {/* ─── Tab Switcher ─── */}
          <View style={st.tabBar}>
            <View style={st.tabBarInner}>
              {TABS.map((tab, i) => (
                <Pressable
                  key={tab}
                  style={[st.tabItem, activeTab === i && st.tabItemActive]}
                  onPress={() => setActiveTab(i)}
                >
                  <Text style={[st.tabText, activeTab === i && st.tabTextActive]}>
                    {i === 0 ? t('salon.services') : i === 1 ? t('salon.gallery') : t('salon.reviews')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* ═══ Content Below Tabs ═══ */}
        <View style={st.body}>
          {/* ─── Top Stylists (always visible) ─── */}
          <View style={st.section}>
            <View style={st.sectionRow}>
              <Text style={st.sectionTitle}>Top Stylists</Text>
              <Pressable onPress={() => nav.navigate(Routes.CUSTOMER.ALL_BARBERS, { salon, stylists: STYLISTS })}>
                <Text style={st.seeAll}>See All</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingRight: 16 }}>
              {STYLISTS.map((s) => (
                <Pressable key={s.id} onPress={() => nav.navigate(Routes.CUSTOMER.BARBER_PROFILE, { barber: s, salon })}>
                  <View style={st.stylistCard}>
                    <View style={st.stylistImgWrap}>
                      <Image
                        source={{ uri: s.image }}
                        style={[st.stylistImg, s.active && st.stylistImgActive]}
                      />
                      <View style={st.stylistRating}>
                        <StarFill size={10} color={C.primary} />
                        <Text style={st.stylistRatingText}>{s.rating > 0 ? s.rating.toFixed(1) : '—'}</Text>
                      </View>
                    </View>
                    <Text style={[st.stylistName, s.active && st.stylistNameActive]}>{s.name}</Text>
                    <Text style={st.stylistRole}>{s.role}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* ─── TAB: Services (tab 0) ─── */}
          {activeTab === 0 && (
          <>
          {/* ─── Services Menu ─── */}
          <View style={st.section}>
            <Text style={st.sectionTitle}>Menu</Text>
            {SERVICES.map((svc) => {
              const added = addedServices.has(svc.id);
              return (
                <View key={svc.id} style={[st.serviceCard, added && st.serviceCardAdded]}>
                  <View style={st.serviceInfo}>
                    <Text style={st.serviceName}>{svc.name}</Text>
                    <Text style={st.serviceDesc} numberOfLines={2}>{svc.desc}</Text>
                    <View style={st.serviceMeta}>
                      <View style={st.serviceTime}>
                        <ClockIcon size={14} />
                        <Text style={st.serviceTimeText}>{svc.duration}</Text>
                      </View>
                      <Text style={st.servicePrice}>₹ {svc.price}</Text>
                    </View>
                  </View>
                  <Pressable
                    style={[st.addBtn, added && st.addBtnAdded]}
                    onPress={() => toggleService(svc.id)}
                  >
                    {added ? (
                      <Text style={st.addBtnCheck}>✓</Text>
                    ) : (
                      <AddIcon size={22} />
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>

          {/* ─── Amenities ─── */}
          <View style={st.section}>
            <Text style={st.sectionTitle}>Amenities</Text>
            <View style={st.amenitiesGrid}>
              {AMENITIES.map((a) => (
                <View key={a.id} style={st.amenityCard}>
                  <View style={st.amenityIcon}>
                    <a.Icon size={20} />
                  </View>
                  <Text style={st.amenityText}>{a.name}</Text>
                </View>
              ))}
            </View>
          </View>
          </>
          )}

          {/* ─── TAB: Gallery (tab 1) ─── */}
          {activeTab === 1 && (
          <View style={st.section}>
            <Text style={st.sectionTitle}>Gallery</Text>
            {heroImages.length > 0 ? (
              <View style={st.galleryGrid}>
                {heroImages.map((img, idx) => (
                  <View key={idx} style={st.galleryItem}>
                    <Image source={{ uri: img }} style={st.galleryImage} />
                  </View>
                ))}
              </View>
            ) : (
              <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                <Text style={{ color: C.gray400, fontSize: 14 }}>No gallery photos yet</Text>
              </View>
            )}
          </View>
          )}

          {/* ─── TAB: Reviews (tab 2) ─── */}
          {activeTab === 2 && (
          <>
          {/* ─── Reviews Section ─── */}
          {salonReviews.length > 0 && (
          <View style={st.section}>
            <View style={st.sectionRow}>
              <Text style={st.sectionTitle}>Recent Reviews</Text>
              <Text style={st.seeAllLight}>{salonReviewCount} total</Text>
            </View>
            {/* Rating Summary */}
            <View style={st.ratingSummary}>
              <View style={st.ratingBig}>
                <Text style={st.ratingBigNum}>{salonAvgRating > 0 ? salonAvgRating.toFixed(1) : '—'}</Text>
                <View style={st.ratingBigStars}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <StarFill key={i} size={14} color={i < Math.round(salonAvgRating) ? C.yellow400 : C.gray600} />
                  ))}
                </View>
                <Text style={st.ratingBigCount}>{salonReviewCount} reviews</Text>
              </View>
            </View>
            {/* Review Cards */}
            {salonReviews.slice(0, 5).map((review: any) => {
              const customerName = review.customer
                ? `${review.customer.firstName || ''} ${(review.customer.lastName || '').charAt(0)}.`.trim()
                : 'Customer';
              const barberName = review.barber
                ? `${review.barber.firstName || ''}${review.barber.lastName ? ' ' + review.barber.lastName.charAt(0) + '.' : ''}`.trim()
                : null;
              const dateStr = review.createdAt ? formatReviewDate(review.createdAt) : '';
              return (
                <View key={review.id} style={st.reviewCard}>
                  <View style={st.reviewHeader}>
                    <View style={st.reviewAvatar}>
                      {review.customer?.avatarUrl ? (
                        <Image source={{ uri: resolveImageUrl(review.customer.avatarUrl) || undefined }} style={st.reviewAvatarImg} />
                      ) : (
                        <Text style={st.reviewInitial}>{customerName[0]}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={st.reviewCustomerName}>{customerName}</Text>
                      {barberName ? <Text style={st.reviewBarberName}>for {barberName}</Text> : null}
                    </View>
                    <View>
                      <View style={st.reviewStarsRow}>
                        {Array.from({ length: review.rating }, (_, i) => (
                          <StarFill key={i} size={12} color={C.yellow400} />
                        ))}
                      </View>
                      <Text style={st.reviewDate}>{dateStr}</Text>
                    </View>
                  </View>
                  {review.comment ? <Text style={st.reviewText}>{review.comment}</Text> : null}
                </View>
              );
            })}
          </View>
          )}
          </>
          )}

          {/* ─── Policy ─── */}
          <View style={st.policyCard}>
            <View style={st.policyAccent} />
            <View style={st.policyHeader}>
              <InfoIcon size={14} color={C.gray400} />
              <Text style={st.policyTitle}>Policy</Text>
            </View>
            <Text style={st.policyText}>
              Cancellations allowed up to 1 hr before appointment. Late cancellations may incur a 50% fee. Please arrive 5 minutes early.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* ═══ CONTINUE BOTTOM BAR ═══ */}
      {addedServices.size > 0 && (
        <View style={[st.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
          <View style={st.bottomBarContent}>
            <View>
              <Text style={st.bottomServiceCount}>
                {addedServices.size} {addedServices.size === 1 ? 'service' : 'services'} selected
              </Text>
              <Text style={st.bottomTotalPrice}>
                ₹ {SERVICES.filter(s => addedServices.has(s.id)).reduce((sum, s) => sum + s.price, 0)}
              </Text>
            </View>
            <Pressable
              style={[st.continueBtn, isClosed && { opacity: 0.5 }]}
              onPress={() => {
                if (isClosed) {
                  Alert.alert('Salon Closed', 'This salon is currently closed. Please try again during operating hours.');
                  return;
                }
                const selectedSvcs = SERVICES.filter(s => addedServices.has(s.id));
                nav.navigate(Routes.CUSTOMER.SELECT_BARBER, {
                  salon: { ...salon, image: salon.image ?? null },
                  services: selectedSvcs,
                  stylists: STYLISTS,
                });
              }}
            >
              <LinearGradient
                colors={[C.primary, '#059dc0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={st.continueBtnGrad}
              >
                <Text style={st.continueBtnText}>Continue</Text>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill={C.bg}>
                  <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
                </Svg>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  // ─── Hero ───────────────────────────────────────
  heroWrap: { width: '100%', overflow: 'hidden', borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  heroImg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%', resizeMode: 'cover' },
  heroHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  heroBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: C.white10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBtnActive: {
    backgroundColor: 'rgba(19,200,236,0.15)',
    borderColor: 'rgba(19,200,236,0.3)',
  },
  heroDots: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    zIndex: 10,
  },
  dotActive: { width: 24, height: 6, borderRadius: 3, backgroundColor: C.white },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.white40 },

  // ─── Sticky section ─────────────────────────────
  stickyTabWrap: {
    backgroundColor: C.bg,
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  nameBlock: { marginBottom: 16, marginTop: -16 },
  salonName: { fontSize: 28, fontWeight: '800', color: C.white, letterSpacing: -0.5, lineHeight: 32 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.cardBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.white5,
  },
  ratingVal: { fontSize: 14, fontWeight: '800', color: C.white },
  ratingCount: { fontSize: 11, fontWeight: '600', color: C.gray500 },
  metaDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.gray600 },
  metaGroup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, fontWeight: '500', color: C.gray400 },
  openBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.2)',
  },
  openText: { fontSize: 10, fontWeight: '700', color: C.green400, letterSpacing: 1 },
  closedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(107,114,128,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(107,114,128,0.25)',
  },
  closedText: { fontSize: 10, fontWeight: '700', color: C.gray400, letterSpacing: 1 },

  // ─── Live Queue Banner ──────────────────────────
  queueBannerOuter: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  queueBannerGrad: {
    padding: 1,
    borderRadius: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  queueGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  queueContent: {
    backgroundColor: C.queueContentBg,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  queueLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1, overflow: 'hidden' },
  queueIconWrap: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  queuePing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.orange400,
  },
  queueIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueDotIndicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  queueLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(254,215,170,0.8)',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  queueWait: { fontSize: 14, fontWeight: '700', color: C.white, lineHeight: 20 },
  queuePeople: { fontSize: 12, fontWeight: '500', color: C.white60, marginTop: 1 },
  viewQueueBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9999,
    marginLeft: 12,
    flexShrink: 0,
  },
  viewQueueText: { fontSize: 12, fontWeight: '700' },

  // ─── Tab Switcher ───────────────────────────────
  tabBar: {
    backgroundColor: C.headerBg,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.white5,
  },
  tabBarInner: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 4,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabItemActive: {
    backgroundColor: C.primary,
  },
  tabText: { fontSize: 13, fontWeight: '500', color: C.gray400 },
  tabTextActive: { fontSize: 13, fontWeight: '700', color: C.bg },

  // ─── Body ───────────────────────────────────────
  body: { paddingHorizontal: 20 },
  section: { marginTop: 20, marginBottom: 8 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: C.white, letterSpacing: 0.3, marginBottom: 12 },
  seeAll: { fontSize: 12, fontWeight: '700', color: C.primary },
  seeAllLight: { fontSize: 12, fontWeight: '600', color: C.gray500 },

  // ─── Stylists ───────────────────────────────────
  stylistCard: { alignItems: 'center', width: 72 },
  stylistImgWrap: { width: 72, height: 72, marginBottom: 4, position: 'relative' },
  stylistImg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  stylistImgActive: { borderColor: C.primary },
  stylistRating: {
    position: 'absolute',
    bottom: -4,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: C.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: C.gray700,
  },
  stylistRatingText: { fontSize: 10, fontWeight: '700', color: C.white },
  stylistName: { fontSize: 12, fontWeight: '600', color: C.gray400, marginTop: 6 },
  stylistNameActive: { color: C.white },
  stylistRole: { fontSize: 10, fontWeight: '500', color: C.gray600, marginTop: -1 },

  // ─── Service Card ───────────────────────────────
  serviceCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  serviceCardAdded: {
    borderColor: 'rgba(19,200,236,0.2)',
  },
  serviceInfo: { flex: 1, paddingRight: 16 },
  serviceName: { fontSize: 15, fontWeight: '700', color: C.white, marginBottom: 4 },
  serviceDesc: { fontSize: 12, color: C.gray400, lineHeight: 18, marginBottom: 10 },
  serviceMeta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  serviceTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.black20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  serviceTimeText: { fontSize: 12, fontWeight: '500', color: C.gray300 },
  servicePrice: { fontSize: 14, fontWeight: '800', color: C.primary, letterSpacing: 0.5 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.gray700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnAdded: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  addBtnCheck: { fontSize: 16, fontWeight: '700', color: C.bg },

  // ─── Amenities ──────────────────────────────────
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  amenityCard: {
    width: '30%',
    flexGrow: 1,
    backgroundColor: C.cardBg,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: C.white5,
  },
  amenityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(19,200,236,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amenityText: { fontSize: 12, fontWeight: '500', color: C.gray300 },

  // ─── Gallery ────────────────────────────────────
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  galleryItem: {
    width: '48%',
    flexGrow: 1,
    aspectRatio: 4 / 3,
    borderRadius: 12,
    overflow: 'hidden',
  },
  galleryImage: { width: '100%', height: '100%', borderRadius: 12 },

  // ─── Policy ─────────────────────────────────────
  policyCard: {
    marginTop: 20,
    marginBottom: 16,
    backgroundColor: C.cardBgLight,
    borderRadius: 12,
    padding: 16,
    paddingLeft: 20,
    borderWidth: 1,
    borderColor: C.white5,
    position: 'relative',
    overflow: 'hidden',
  },
  policyAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: 'rgba(19,200,236,0.5)',
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  policyHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  policyTitle: { fontSize: 13, fontWeight: '700', color: C.white },
  policyText: { fontSize: 12, color: C.gray400, lineHeight: 18 },

  // ─── Reviews ─────────────────────────────────────────
  ratingSummary: {
    backgroundColor: C.cardBg,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.white5,
  },
  ratingBig: { alignItems: 'center' },
  ratingBigNum: { fontSize: 36, fontWeight: '800', color: C.white, marginBottom: 4 },
  ratingBigStars: { flexDirection: 'row', gap: 4, marginBottom: 6 },
  ratingBigCount: { fontSize: 12, fontWeight: '500', color: C.gray500 },
  reviewCard: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: C.white5,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(19,200,236,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  reviewAvatarImg: { width: 36, height: 36, borderRadius: 18 },
  reviewInitial: { fontSize: 14, fontWeight: '700', color: C.primary },
  reviewCustomerName: { fontSize: 13, fontWeight: '600', color: C.white },
  reviewBarberName: { fontSize: 11, fontWeight: '500', color: C.gray500, marginTop: 1 },
  reviewStarsRow: { flexDirection: 'row', gap: 2, justifyContent: 'flex-end' },
  reviewDate: { fontSize: 10, fontWeight: '400', color: C.gray500, textAlign: 'right' as const, marginTop: 2 },
  reviewText: { fontSize: 13, fontWeight: '400', color: C.gray300, lineHeight: 19 },

  // ─── Bottom Bar ─────────────────────────────────
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: C.headerBg,
    borderTopWidth: 1,
    borderTopColor: C.white10,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  bottomBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomServiceCount: {
    fontSize: 12,
    fontWeight: '500',
    color: C.gray400,
  },
  bottomTotalPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: C.white,
    marginTop: 2,
  },
  continueBtn: {
    borderRadius: 9999,
    overflow: 'hidden',
  },
  continueBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 14,
    gap: 8,
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: C.bg,
  },
});
