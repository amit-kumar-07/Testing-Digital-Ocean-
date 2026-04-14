// ════════════════════════════════════════════════════════════
//  Customer Home Screen — Pixel-perfect match of c_2 HTML
// ════════════════════════════════════════════════════════════

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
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
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Geolocation from '@react-native-community/geolocation';
import { Routes } from '../../navigation/routes';
import { BookingStore, UserStore } from '../../store/BookingStore';
import { useAuthStore } from '../../stores/auth.store';
import { fetchSalons, fetchMyBookings, fetchLiveQueue } from '../../services/customer.api';
import { connectSocket, getSocket } from '../../services/socket';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useNotificationStore } from '../../stores/notification.store';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

// Haversine distance helper (returns km)
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Screen-local palette (matches c_2 HTML exactly) ──────
const DARK = {
  bg: '#0a0e1a',
  primary: '#13c8ec',
  primaryDim: 'rgba(19,200,236,0.2)',
  primaryBorder: 'rgba(19,200,236,0.2)',
  glass: 'rgba(255,255,255,0.05)',
  glassBorder: 'rgba(255,255,255,0.08)',
  glassActive: 'rgba(255,255,255,0.08)',
  glassActiveBorder: 'rgba(255,255,255,0.15)',
  white: '#ffffff',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  yellow400: '#facc15',
  green500: '#22c55e',
  red500: '#ef4444',
  white5: 'rgba(255,255,255,0.05)',
  white10: 'rgba(255,255,255,0.1)',
  purpleFg: '#c084fc',
  purpleBg: 'rgba(168,85,247,0.2)',
  orangeFg: '#fb923c',
  orangeBg: 'rgba(249,115,22,0.2)',
  purple900: '#581C87',
  indigo900: '#312E81',
  cyan900: '#164E63',
  blue900: '#1E40AF',
};

// ─── SVG Icon Components (Material Symbols style) ─────────

const LocationOnIcon = ({ size = 18, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
  </Svg>
);

const NotificationsIcon = ({ size = 24, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
  </Svg>
);

const SearchIcon = ({ size = 20, color = DARK.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
  </Svg>
);

const TuneIcon = ({ size = 20, color = DARK.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" />
  </Svg>
);

const BoltIcon = ({ size = 20, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z" />
  </Svg>
);

const CalendarAddOnIcon = ({ size = 24, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM11 10h2v3h3v2h-3v3h-2v-3H8v-2h3v-3z" />
  </Svg>
);

const QueueIcon = ({ size = 24, color = DARK.purpleFg }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M4 10.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm0-6c-.83 0-1.5.67-1.5 1.5S3.17 7.5 4 7.5 5.5 6.83 5.5 6 4.83 4.5 4 4.5zm0 12c-.83 0-1.5.68-1.5 1.5s.68 1.5 1.5 1.5 1.5-.68 1.5-1.5-.67-1.5-1.5-1.5zM7 19h14v-2H7v2zm0-6h14v-2H7v2zm0-8v2h14V5H7z" />
  </Svg>
);

const HistoryIcon = ({ size = 24, color = DARK.orangeFg }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M13 3a9 9 0 00-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0013 21a9 9 0 000-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" />
  </Svg>
);

const StarFilledIcon = ({ size = 14, color = DARK.yellow400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
  </Svg>
);

const ArrowForwardIcon = ({ size = 14, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
  </Svg>
);

const ContentCopyIcon = ({ size = 14, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" />
  </Svg>
);

// ─── Types ─────────────────────────────────────────────────
type SalonItem = {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  distance: string;
  services: string[];
  image: string | null;
};

// ════════════════════════════════════════════════════════════
//  Main Screen
// ════════════════════════════════════════════════════════════

export default function CustomerHomeScreen() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const dialog = useDialog();
  const st = useMemo(() => createSt(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const firstName = useAuthStore(s => s.firstName);
  const notifUnread = useNotificationStore(s => s.unreadCount);
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);

  // Load customer profile avatar
  useEffect(() => {
    apiClient.get(API_ROUTES.CUSTOMER_PROFILE)
      .then(({ data }) => {
        if (data?.avatarUrl) {
          UserStore.setUser({ avatar: resolveImageUrl(data.avatarUrl) || data.avatarUrl });
        }
        const name = [data?.firstName, data?.lastName].filter(Boolean).join(' ');
        if (name) UserStore.setUser({ name });
      })
      .catch(() => {});
  }, []);

  // User from UserStore
  const [user, setUser] = useState(UserStore.getUser());

  // Dynamic state for queue & appointment
  const [queueState, setQueueState] = useState(BookingStore.getQueue());
  const [appointmentState, setAppointmentState] = useState(BookingStore.getAppointment());

  // Salons from API
  const [salons, setSalons] = useState<SalonItem[]>([]);
  const [salonsLoading, setSalonsLoading] = useState(true);

  // Re-read from stores every time this screen gains focus
  useFocusEffect(
    useCallback(() => {
      setQueueState(BookingStore.getQueue());
      setAppointmentState(BookingStore.getAppointment());
      setUser(UserStore.getUser());

      // Restore queue/appointment state from server if not already set
      if (!BookingStore.getQueue().isInQueue && !BookingStore.getAppointment().hasAppointment) {
        fetchMyBookings()
          .then(res => {
            if (res.data && Array.isArray(res.data)) {
              BookingStore.restoreFromApi(res.data);
            }
          })
          .catch(() => {});
      }

      // Fetch salons from API
      setSalonsLoading(true);
      fetchSalons(1, 20)
        .then(res => {
          const items = (res.data?.items || []).map((s: any) => {
            let dist = '';
            let distKm: number | null = null;
            if (userLat != null && userLng != null && s.latitude && s.longitude) {
              distKm = haversineKm(userLat, userLng, s.latitude, s.longitude);
              dist = distKm < 1 ? `${Math.round(distKm * 1000)}m` : `${distKm.toFixed(1)} km`;
            }
            return {
              id: s.id,
              name: s.name,
              rating: s.avgRating ?? (s._count?.reviews > 0 ? 4.5 : 0),
              reviews: s.reviewCount ?? s._count?.reviews ?? 0,
              distance: dist,
              distKm,
              services: (s.services || []).slice(0, 2).map((svc: any) => svc.name),
              image: resolveImageUrl(s.coverImageUrl || s.galleryImages?.[0]) || null,
            };
          })
          // Sort: nearest first (salons with known distance before unknown)
          .sort((a: any, b: any) => {
            if (a.distKm == null && b.distKm == null) return 0;
            if (a.distKm == null) return 1;
            if (b.distKm == null) return -1;
            return a.distKm - b.distKm;
          })
          .slice(0, 5);
          setSalons(items);
        })
        .catch(() => {})
        .finally(() => setSalonsLoading(false));
    }, [userLat, userLng]),
  );

  // Connect the socket for real-time events (service started/completed)
  useEffect(() => {
    if (!getSocket()?.connected) {
      connectSocket();
    }
  }, []);

  // Also listen for live updates while screen is mounted
  useEffect(() => {
    const unsub1 = BookingStore.subscribe(() => {
      const q = BookingStore.getQueue();
      setQueueState(q);
      setAppointmentState(BookingStore.getAppointment());

      // Auto-navigate to CheckInScreen when service starts
      if (q.serviceInProgress) {
        console.log('[HomeScreen] Service in progress detected, navigating to CheckIn');
        nav.navigate(Routes.CUSTOMER.CHECK_IN as never, {
          barber: q.barber,
          salon: q.salon,
          salonId: q.salonId,
        } as never);
      }
    });
    const unsub2 = UserStore.subscribe(() => {
      setUser(UserStore.getUser());
    });
    return () => { unsub1(); unsub2(); };
  }, []);

  // ─── Poll live queue to keep wait time dynamic ────────────
  useEffect(() => {
    const q = BookingStore.getQueue();
    if (!q.isInQueue || !q.salonId || q.serviceInProgress) return;
    const poll = () => {
      const cur = BookingStore.getQueue();
      if (!cur.isInQueue || !cur.salonId || cur.serviceInProgress) return;
      fetchLiveQueue(cur.salonId)
        .then(res => {
          const raw = res.data?.entries ?? res.data;
          const entries = Array.isArray(raw) ? raw : [];
          const myEntry = entries.find(
            (e: any) => e.id === cur.queueEntryId || e.isCurrentUser,
          );
          if (myEntry) {
            const newWait = myEntry.estimatedWaitMinutes ?? cur.waitTime;
            const newPos = myEntry.position ?? cur.position;
            if (newWait !== cur.waitTime || newPos !== cur.position) {
              BookingStore.updateQueueLive({ waitTime: newWait, position: newPos });
            }
          }
        })
        .catch(() => {});
    };
    poll();
    const interval = setInterval(poll, 10000);
    return () => clearInterval(interval);
  }, [queueState.isInQueue, queueState.salonId, queueState.serviceInProgress]);

  // ─── Detect user location ────────────────────────────────
  useEffect(() => {
    const reverseGeocode = async (latitude: number, longitude: number) => {
      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&zoom=14&accept-language=en`,
          {
            headers: {
              'User-Agent': 'QuickCutsApp/1.0 (contact@quickcuts.app)',
              'Accept': 'application/json',
            },
          },
        );
        if (!resp.ok) throw new Error('Nominatim failed');
        const data = await resp.json();
        const addr = data.address || {};
        const city =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.suburb ||
          addr.state_district ||
          addr.county ||
          '';
        const country = addr.country || '';
        const loc = city
          ? `${city}, ${country}`
          : country || `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
        UserStore.setUser({ location: loc });
      } catch {
        // Fallback: use Google Maps Geocoding API
        try {
          const gResp = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=AIzaSyBRLSM63VfGCZBh4Ay_3d-RDyIROJF-b8Q&result_type=locality|administrative_area_level_1`,
          );
          const gData = await gResp.json();
          if (gData.results?.[0]?.formatted_address) {
            const parts = gData.results[0].formatted_address.split(',').map((s: string) => s.trim());
            const loc = parts.length >= 2
              ? `${parts[0]}, ${parts[parts.length - 1]}`
              : parts[0];
            UserStore.setUser({ location: loc });
          } else {
            throw new Error('No results');
          }
        } catch {
          UserStore.setUser({
            location: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
          });
        }
      }
    };

    const onPosition = (pos: any) => {
      const { latitude, longitude } = pos.coords;
      setUserLat(latitude);
      setUserLng(longitude);
      reverseGeocode(latitude, longitude);
    };

    const onError = () => {
      // High-accuracy failed — retry once with low-accuracy (network/cell tower) as fallback
      Geolocation.getCurrentPosition(
        onPosition,
        () => {
          // Both high and low accuracy failed — retry high-accuracy one more time
          Geolocation.getCurrentPosition(
            onPosition,
            () => {
              UserStore.setUser({ location: 'Location unavailable — please enable GPS' });
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
          );
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
      );
    };

    const detectLocation = async () => {
      try {
        if (Platform.OS === 'android') {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
              title: 'Location Permission',
              message: 'Quick Cuts needs your location to find nearby salons.',
              buttonPositive: 'Allow',
              buttonNegative: 'Deny',
            },
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            // Fine location denied — try coarse
            const coarse = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
            );
            if (coarse !== PermissionsAndroid.RESULTS.GRANTED) {
              UserStore.setUser({ location: 'Location unavailable' });
              return;
            }
          }
        }

        // Try high-accuracy first, fallback to low-accuracy on error
        Geolocation.getCurrentPosition(
          onPosition,
          onError,
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        );
      } catch {
        UserStore.setUser({ location: 'Location unavailable' });
      }
    };

    detectLocation();
  }, []);

  // ─── Pulse animation for queue card glow ─────────────────
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const pingScale = useRef(new Animated.Value(1)).current;
  const pingOpacity = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    // Queue card ambient pulse glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    ).start();

    // Live dot ping
    Animated.loop(
      Animated.parallel([
        Animated.timing(pingScale, {
          toValue: 2.2,
          duration: 1000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pingOpacity, {
          toValue: 0,
          duration: 1000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const glowShadowOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.1, 0.4],
  });
  const glowShadowRadius = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 20],
  });

  const getOrdinal = (n: number) => {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return (s[(v - 20) % 10] || s[v] || s[0]);
  };

  return (
    <View style={st.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <ScrollView
        style={st.scroll}
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 128 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ═══ Header ═══ */}
        <View style={st.header}>
          <View style={st.headerLeft}>
            <View style={st.avatarWrap}>
              {user.avatar && !user.avatar.includes('ui-avatars.com') ? (
                <Image source={{ uri: user.avatar }} style={st.avatar} />
              ) : (
                <View style={[st.avatar, { backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: '#fff' }}>
                    {(() => {
                      const displayName = firstName || user.name || '';
                      const parts = displayName.trim().split(/\s+/);
                      if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
                      return (parts[0]?.[0] || '?').toUpperCase();
                    })()}
                  </Text>
                </View>
              )}
              <View style={st.onlineDot} />
            </View>
            <View>
              <Text style={st.greeting}>Hello, {firstName || user.name}!</Text>
              <View style={st.locRow}>
                <LocationOnIcon size={18} color={C.primary} />
                <Text style={st.locText}>{user.location}</Text>
              </View>
            </View>
          </View>
          <Pressable style={st.notifBtn} onPress={() => nav.navigate(Routes.CUSTOMER.NOTIFICATIONS as never)}>
            <NotificationsIcon size={24} color={C.white} />
            {notifUnread > 0 && <View style={st.notifDot} />}
          </Pressable>
        </View>

        {/* ═══ Search Bar ═══ */}
        <Pressable style={st.searchWrap} onPress={() => nav.navigate(Routes.CUSTOMER.EXPLORE)}>
          <View style={st.searchBar}>
            <SearchIcon size={20} color={C.gray400} />
            <View style={st.searchInput} pointerEvents="none">
              <Text style={{ fontSize: 16, color: C.gray500 }}>{t('home.searchPlaceholder')}</Text>
            </View>
            <View style={st.searchDivider} />
            <Pressable hitSlop={8} onPress={() => nav.navigate(Routes.CUSTOMER.EXPLORE)}>
              <TuneIcon size={20} color={C.gray400} />
            </Pressable>
          </View>
        </Pressable>

        {/* ═══ Live Queue Status Card ═══ */}
        {queueState.isInQueue && (
          <Animated.View
            style={[
              st.queueCard,
              {
                shadowColor: C.primary,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: glowShadowOpacity as any,
                shadowRadius: glowShadowRadius as any,
                elevation: 12,
              },
            ]}
          >
            {/* Gradient glow overlay */}
            <LinearGradient
              colors={['transparent', 'transparent', 'rgba(19,200,236,0.08)', 'rgba(19,200,236,0.18)']}
              locations={[0, 0.3, 0.7, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0 }}
              style={st.queueGradient}
            />
            {/* Accent line on left */}
            <View style={st.queueAccent} />

            <View style={st.queueContent}>
              {/* Top: Live status + wait time */}
              <View style={st.queueTop}>
                <View style={st.queueTopLeft}>
                  <View style={st.liveBadge}>
                    <View style={st.liveDotWrap}>
                      <Animated.View
                        style={[
                          st.liveDotPing,
                          { transform: [{ scale: pingScale }], opacity: pingOpacity },
                        ]}
                      />
                      <View style={st.liveDot} />
                    </View>
                    <Text style={st.liveText}>LIVE STATUS</Text>
                  </View>
                  <Text style={st.queueTitle}>
                    {queueState.position <= 1
                      ? "Next Up: Your Turn Soon"
                      : `You're ${queueState.position}${getOrdinal(queueState.position)} in Queue`}
                  </Text>
                </View>
                <View style={st.waitBox}>
                  <Text style={st.waitLabel}>EST. WAIT</Text>
                  <Text style={st.waitValue}>{queueState.waitTime}</Text>
                  <Text style={st.waitUnit}>mins</Text>
                </View>
              </View>

              {/* Barber row */}
              <Pressable
                style={st.barberRow}
                onPress={() => nav.navigate(Routes.CUSTOMER.LIVE_QUEUE_TICKET as never, {
                  barber: queueState.barber,
                  position: queueState.position,
                  waitTime: queueState.waitTime,
                  salon: { id: queueState.salonId, name: queueState.salon },
                } as never)}
              >
                <View style={st.barberLeft}>
                  <View style={st.barberAvatarWrap}>
                    <Image source={{ uri: resolveImageUrl(queueState.barber.avatar) || undefined }} style={st.barberAvatar} />
                  </View>
                  <View>
                    <Text style={st.barberLbl}>Barber</Text>
                    <Text style={st.barberName}>{queueState.barber.name}</Text>
                  </View>
                </View>
                <Pressable
                  style={[st.checkInBtn, queueState.position <= 1 && st.checkInBtnActive]}
                  onPress={() => {
                    if (queueState.serviceInProgress || queueState.position <= 1) {
                      nav.navigate(Routes.CUSTOMER.CHECK_IN as never, {
                        barber: queueState.barber,
                        salon: queueState.salon,
                        salonId: queueState.salonId,
                      } as never);
                    } else {
                      nav.navigate(Routes.CUSTOMER.LIVE_QUEUE_TICKET as never, {
                        barber: queueState.barber,
                        position: queueState.position,
                        waitTime: queueState.waitTime,
                        salon: { id: queueState.salonId, name: queueState.salon },
                      } as never);
                    }
                  }}
                >
                  <Text style={[st.checkInText, (queueState.serviceInProgress || queueState.position <= 1) && st.checkInTextActive]}>
                    {queueState.serviceInProgress ? 'In Progress' : queueState.position <= 1 ? 'Check In' : 'View Ticket'}
                  </Text>
                </Pressable>
              </Pressable>
            </View>
          </Animated.View>
        )}

        {/* ═══ Upcoming Scheduled Appointment ═══ */}
        {appointmentState.hasAppointment && (
          <View style={st.apptCard}>
            <View style={st.apptAccent} />
            <View style={st.apptContent}>
              <View style={st.apptHeader}>
                <View style={st.apptBadge}>
                  <CalendarAddOnIcon size={14} color={C.primary} />
                  <Text style={st.apptBadgeText}>UPCOMING</Text>
                </View>
              </View>
              <View style={st.apptBody}>
                <Image
                  source={{ uri: resolveImageUrl(appointmentState.salonImage) || undefined }}
                  style={st.apptSalonImg}
                />
                <View style={{ flex: 1 }}>
                  <Text style={st.apptSalonName}>{appointmentState.salon}</Text>
                  <Text style={st.apptDetail}>
                    {appointmentState.date} • {appointmentState.time}
                  </Text>
                  <Text style={st.apptDetail}>
                    {appointmentState.service} with {appointmentState.barber}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ═══ Quick Actions ═══ */}
        <View style={st.section}>
          <View style={st.sectionIconHeader}>
            <BoltIcon size={20} color={C.primary} />
            <Text style={st.sectionTitle}>Quick Actions</Text>
          </View>
          <View style={st.quickGrid}>
            <Pressable style={st.quickBtn} onPress={() => nav.navigate(Routes.CUSTOMER.EXPLORE as never)}>
              <View style={[st.quickIconCircle, { backgroundColor: C.primaryDim }]}>
                <CalendarAddOnIcon size={24} color={C.primary} />
              </View>
              <Text style={st.quickLbl}>{t('home.bookNow')}</Text>
            </Pressable>
            <Pressable style={st.quickBtn} onPress={() => nav.navigate(Routes.CUSTOMER.EXPLORE as never)}>
              <View style={[st.quickIconCircle, { backgroundColor: C.purpleBg }]}>
                <QueueIcon size={24} color={C.purpleFg} />
              </View>
              <Text style={st.quickLbl}>Join Queue</Text>
            </Pressable>
            <Pressable style={st.quickBtn} onPress={async () => {
              try {
                const res = await fetchMyBookings();
                const bookings = res.data ?? [];
                // Find the most recent completed booking
                const lastCompleted = bookings.find(
                  (b: any) => b.status === 'COMPLETED' && b.salon,
                );
                if (lastCompleted) {
                  // Collect service IDs from the completed booking
                  const preSelectedServiceIds: string[] = lastCompleted.bookingServices?.length
                    ? lastCompleted.bookingServices.map((bs: any) => bs.serviceId || bs.service?.id).filter(Boolean)
                    : lastCompleted.serviceId ? [lastCompleted.serviceId] : [];

                  nav.navigate(Routes.CUSTOMER.SALON_DETAIL as never, {
                    salon: {
                      id: lastCompleted.salon.id,
                      name: lastCompleted.salon.name,
                      image: resolveImageUrl(lastCompleted.salon.coverImageUrl) || '',
                    },
                    preSelectedServiceIds,
                  } as never);
                } else {
                  dialog.confirm({ title: 'No Previous Booking', message: 'You have no completed bookings yet. Browse salons to make your first booking.', confirmText: 'Browse Salons', variant: 'info' }).then(ok => { if (ok) nav.navigate(Routes.CUSTOMER.EXPLORE as never); });
                }
              } catch {
                dialog.confirm({ title: 'No Previous Booking', message: 'Browse salons to make your first booking.', confirmText: 'Browse Salons', variant: 'info' }).then(ok => { if (ok) nav.navigate(Routes.CUSTOMER.EXPLORE as never); });
              }
            }}>
              <View style={[st.quickIconCircle, { backgroundColor: C.orangeBg }]}>
                <HistoryIcon size={24} color={C.orangeFg} />
              </View>
              <Text style={st.quickLbl}>Rebook Last</Text>
            </Pressable>
          </View>
        </View>

        {/* ═══ Exclusive Offers ═══ */}
        <View style={st.section}>
          <View style={st.sectionRowHeader}>
            <Text style={st.sectionTitle}>Exclusive Offers</Text>
            <Pressable>
              <Text style={st.viewAll}>{t('home.viewAll')}</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={st.offersScroll}
          >
            {/* Promo card */}
            <LinearGradient
              colors={[C.purple900, C.indigo900]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={st.offerCard}
            >
              <View style={[st.offerBlob, { top: -40, right: -40, backgroundColor: 'rgba(168,85,247,0.2)' }]} />
              <View style={st.offerBody}>
                <View style={st.offerTag}>
                  <Text style={st.offerTagText}>PROMO</Text>
                </View>
                <Text style={st.offerTitle}>20% Off Beard Trim</Text>
                <Text style={st.offerSub}>With any haircut booking</Text>
                <View style={st.offerCta}>
                  <Text style={st.offerCtaText}>Claim Offer</Text>
                  <ArrowForwardIcon size={14} color={C.primary} />
                </View>
              </View>
            </LinearGradient>

            {/* Student card */}
            <LinearGradient
              colors={[C.cyan900, C.blue900]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={st.offerCard}
            >
              <View style={[st.offerBlob, { bottom: -40, left: -40, backgroundColor: 'rgba(19,200,236,0.2)' }]} />
              <View style={st.offerBody}>
                <View style={st.offerTag}>
                  <Text style={st.offerTagText}>STUDENT</Text>
                </View>
                <Text style={st.offerTitle}>₹50 Student Discount</Text>
                <Text style={st.offerSub}>Valid Mon-Thu with ID</Text>
                <View style={st.offerCta}>
                  <Text style={st.offerCtaText}>Use Code: STU5</Text>
                  <ContentCopyIcon size={14} color={C.primary} />
                </View>
              </View>
            </LinearGradient>
          </ScrollView>
        </View>

        {/* ═══ Recommended Salons ═══ */}
        <View style={st.section}>
          <View style={st.sectionRowHeader}>
            <Text style={st.sectionTitle}>Recommended Salons</Text>
            <Pressable style={st.filterBtn} onPress={() => nav.navigate(Routes.CUSTOMER.EXPLORE)}>
              <TuneIcon size={18} color={C.gray400} />
            </Pressable>
          </View>
          <View style={st.salonList}>
            {salonsLoading ? (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={C.primary} />
                <Text style={{ color: C.gray400, marginTop: 12, fontSize: 14 }}>Loading salons...</Text>
              </View>
            ) : salons.length === 0 ? (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Text style={{ color: C.gray400, fontSize: 14 }}>No salons found. Create one from a barber account.</Text>
              </View>
            ) : salons.map((salon) => (
              <Pressable key={salon.id} style={st.salonCard} onPress={() => nav.navigate(Routes.CUSTOMER.SALON_DETAIL, { salon })}>
                {salon.image
                  ? <Image source={{ uri: salon.image }} style={st.salonImg} />
                  : <View style={[st.salonImg, { backgroundColor: '#0e2a3d', alignItems: 'center', justifyContent: 'center', borderRadius: 12 }]}><Text style={{ fontSize: 28, fontWeight: '700', color: 'rgba(255,255,255,0.3)' }}>{salon.name?.charAt(0)?.toUpperCase() || 'S'}</Text></View>
                }
                <View style={st.salonBody}>
                  <View style={st.salonTopRow}>
                    <Text style={st.salonName} numberOfLines={1}>
                      {salon.name}
                    </Text>
                    <View style={st.distBadge}>
                      <Text style={st.distText}>{salon.distance}</Text>
                    </View>
                  </View>
                  <View style={st.ratingRow}>
                    <StarFilledIcon size={14} color={C.yellow400} />
                    <Text style={st.ratingVal}>{salon.rating > 0 ? Number(salon.rating).toFixed(1) : '0'}</Text>
                    <Text style={st.ratingCnt}>({salon.reviews} reviews)</Text>
                  </View>
                  <View style={st.tagRow}>
                    {salon.services.map((svc, i) => (
                      <View key={i} style={st.tag}>
                        <Text style={st.tagText} numberOfLines={1}>{svc}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ════════════════════════════════════════════════════════════
//  Styles — pixel-matched to c_2 HTML design
// ════════════════════════════════════════════════════════════

const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },

  // ─── Header ──────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarWrap: { width: 48, height: 48 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.green500,
    borderWidth: 2,
    borderColor: C.bg,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: C.white,
    letterSpacing: -0.3,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  locText: { fontSize: 14, color: C.gray400 },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.red500,
  },

  // ─── Search ──────────────────────────────────────────
  searchWrap: { paddingHorizontal: 20, marginTop: 8, marginBottom: 16 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassBorder,
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: { flex: 1, fontSize: 16, color: C.white, padding: 0 },
  searchDivider: {
    width: 1,
    height: 20,
    backgroundColor: C.white10,
    marginHorizontal: 4,
  },

  // ─── Queue Card ──────────────────────────────────────
  queueCard: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 32,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(42, 52, 71, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.25)',
  },
  queueGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  queueAccent: {
    position: 'absolute',
    left: 0,
    top: 16,
    bottom: 16,
    width: 3,
    borderRadius: 2,
    backgroundColor: C.primary,
  },
  queueContent: {
    padding: 20,
    position: 'relative',
    zIndex: 1,
  },
  queueTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  queueTopLeft: {
    flex: 1,
    marginRight: 16,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(19,200,236,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.3)',
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  liveDotWrap: { width: 8, height: 8, alignItems: 'center', justifyContent: 'center' },
  liveDotPing: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.primary,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },
  liveText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.primary,
    letterSpacing: 1,
  },
  queueTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: C.white,
    lineHeight: 24,
  },
  waitBox: {
    alignItems: 'flex-end',
  },
  waitLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: C.gray400,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  waitValue: {
    fontSize: 28,
    fontWeight: '700',
    color: C.primary,
    lineHeight: 32,
  },
  waitUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: C.primary,
    marginTop: -2,
  },
  barberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  barberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  barberAvatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  barberAvatar: {
    width: '100%',
    height: '100%',
  },
  barberLbl: {
    fontSize: 12,
    color: C.gray400,
    marginBottom: 1,
  },
  barberName: {
    fontSize: 14,
    fontWeight: '700',
    color: C.white,
  },
  checkInBtn: {
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: C.primary,
  },
  checkInBtnActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  checkInText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.primary,
  },
  checkInTextActive: {
    color: C.bg,
  },

  // ─── Section ─────────────────────────────────────────
  section: { marginBottom: 32 },
  sectionIconHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  sectionRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: C.white },
  viewAll: { fontSize: 14, fontWeight: '600', color: C.primary },

  // ─── Quick Actions ───────────────────────────────────
  quickGrid: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  quickBtn: {
    flex: 1,
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassBorder,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 112,
  },
  quickIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLbl: {
    fontSize: 12,
    fontWeight: '600',
    color: C.white,
    textAlign: 'center',
    lineHeight: 16,
  },

  // ─── Offers ──────────────────────────────────────────
  offersScroll: { paddingHorizontal: 20, gap: 16 },
  offerCard: {
    width: 288,
    height: 144,
    borderRadius: 16,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.white10,
    justifyContent: 'center',
  },
  offerBlob: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 64,
  },
  offerBody: { position: 'relative', zIndex: 1 },
  offerTag: {
    backgroundColor: C.white10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: C.white10,
  },
  offerTagText: { fontSize: 10, fontWeight: '700', color: C.white, letterSpacing: 0.8 },
  offerTitle: { fontSize: 20, fontWeight: '700', color: C.white, marginBottom: 4 },
  offerSub: { fontSize: 14, color: C.gray300, marginBottom: 12 },
  offerCta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  offerCtaText: { fontSize: 12, fontWeight: '700', color: C.primary },

  // ─── Filter Btn ──────────────────────────────────────
  filterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ─── Salon Cards ─────────────────────────────────────
  salonList: { paddingHorizontal: 20, gap: 16 },
  salonCard: {
    flexDirection: 'row',
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassBorder,
    borderRadius: 16,
    padding: 12,
    gap: 16,
  },
  salonImg: {
    width: 96,
    height: 96,
    borderRadius: 12,
    backgroundColor: C.glassActive,
  },
  salonBody: { flex: 1, justifyContent: 'center' },
  salonTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  salonName: { fontSize: 18, fontWeight: '700', color: C.white, flex: 1, marginRight: 8 },
  distBadge: {
    backgroundColor: C.white5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  distText: { fontSize: 12, fontWeight: '500', color: C.gray400 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, marginBottom: 8 },
  ratingVal: { fontSize: 14, fontWeight: '700', color: C.white },
  ratingCnt: { fontSize: 12, color: C.gray400 },
  tagRow: { flexDirection: 'row', gap: 8, overflow: 'hidden' },
  tag: { backgroundColor: C.white5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, maxWidth: 140, flexShrink: 1 },
  tagText: { fontSize: 12, color: C.gray300 },

  // ─── Appointment Card ────────────────────────────────
  apptCard: {
    marginHorizontal: 20,
    marginBottom: 32,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: C.glassBorder,
    position: 'relative',
  },
  apptAccent: {
    position: 'absolute',
    left: 0,
    top: 16,
    bottom: 16,
    width: 3,
    borderRadius: 2,
    backgroundColor: '#a78bfa',
  },
  apptContent: {
    padding: 16,
  },
  apptHeader: {
    marginBottom: 12,
  },
  apptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(167,139,250,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.25)',
    alignSelf: 'flex-start',
  },
  apptBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#a78bfa',
    letterSpacing: 1,
  },
  apptBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  apptSalonImg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.white10,
  },
  apptSalonName: {
    fontSize: 16,
    fontWeight: '700',
    color: C.white,
    marginBottom: 4,
  },
  apptDetail: {
    fontSize: 12,
    color: C.gray400,
    lineHeight: 18,
  },
});
