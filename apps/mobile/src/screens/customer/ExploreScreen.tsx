// ════════════════════════════════════════════════════════════
//  Explore Salons — Interactive Map (Leaflet + OSM dark) + List
// ════════════════════════════════════════════════════════════

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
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
  Platform,
  PermissionsAndroid,
  ActivityIndicator,
  Linking,
  Modal,
  Switch,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { WebView } from 'react-native-webview';
import Geolocation from '@react-native-community/geolocation';
import { useNavigation } from '@react-navigation/native';
import { Routes } from '../../navigation/routes';
import { fetchSalons, fetchFavoriteIds, addFavorite, removeFavorite } from '../../services/customer.api';
import { apiClient } from '../../services/api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useAdaptivePalette } from '../../hooks/useAdaptivePalette';
import { useThemeStore } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// ─── Palette ──────────────────────────────────────────────
const DARK = {
  bg: '#101f22',
  primary: '#13c8ec',
  white: '#ffffff',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  yellow400: '#facc15',
  green500: '#22c55e',
  green400: '#4ade80',
  red500: '#ef4444',
  red400: '#f87171',
  glassInput: 'rgba(0,0,0,0.35)',
  glassInputBorder: 'rgba(255,255,255,0.1)',
  cardBg: 'rgba(18,35,38,0.95)',
  cardBorder: 'rgba(255,255,255,0.05)',
  white5: 'rgba(255,255,255,0.05)',
  white10: 'rgba(255,255,255,0.1)',
  white50: 'rgba(255,255,255,0.5)',
  mapBg: '#0e1b1e',
  imgPlaceholder: '#0e2025',
  glassOverlay: 'rgba(0,0,0,0.55)',
  glassOverlayLight: 'rgba(0,0,0,0.5)',
  modalSheetBg: '#0f1e21',
  labelBg: 'rgba(16,31,34,0.9)',
};

// ─── SVG Icons ────────────────────────────────────────────
const SearchIcon = ({ size = 24, color = DARK.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" fill={color} />
  </Svg>
);
const TuneIcon = ({ size = 24, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" fill={color} />
  </Svg>
);
const StarIcon = ({ size = 12, color = DARK.yellow400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill={color} />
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
const LocateIcon = ({ size = 22, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0013 3.06V1h-2v2.06A8.994 8.994 0 003.06 11H1v2h2.06A8.994 8.994 0 0011 20.94V23h2v-2.06A8.994 8.994 0 0020.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" fill={color} />
  </Svg>
);
const CloseIcon = ({ size = 24, color = DARK.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" fill={color} />
  </Svg>
);
const CheckSmallIcon = ({ size = 18, color = DARK.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill={color} />
  </Svg>
);

// ─── Mock Salons ─────────────────────────────────────────
const SALON_OFFSETS = [
  { dlat: 0.0065, dlng: 0.004 },   // ~800m NE
  { dlat: -0.003, dlng: -0.006 },  // ~700m SW
  { dlat: 0.010, dlng: 0.009 },    // ~1.4km NE (farther)
  { dlat: -0.006, dlng: 0.008 },   // ~1km SE
  { dlat: 0.004, dlng: -0.003 },   // ~500m NW
  { dlat: 0.012, dlng: -0.005 },   // ~1.3km N
];

type SalonItem = {
  id: string; name: string; image: string | null; rating: number; reviews: number;
  distance: string; status: 'open' | 'closed'; waitCount: number; waitTime: string;
  startsFrom: number; lat: number; lng: number;
};
const MOCK_SALONS: SalonItem[] = [
  {
    id: '1',
    name: 'Urban Clip Barbershop',
    image: null,
    rating: 4.8,
    reviews: 120,
    distance: '1.2 km',
    status: 'open' as const,
    waitCount: 3,
    waitTime: '~45 min',
    startsFrom: 250,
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
    status: 'open' as const,
    waitCount: 1,
    waitTime: '~15 min',
    startsFrom: 400,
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
    status: 'closed' as const,
    waitCount: 0,
    waitTime: '-',
    startsFrom: 600,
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
    status: 'open' as const,
    waitCount: 0,
    waitTime: 'No wait',
    startsFrom: 200,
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
    status: 'open' as const,
    waitCount: 0,
    waitTime: 'No wait',
    startsFrom: 100,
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
    status: 'closed' as const,
    waitCount: 0,
    waitTime: '-',
    startsFrom: 350,
    lat: 28.6259,
    lng: 77.204,
  },
];

// Haversine distance helper (returns km)
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Build Leaflet HTML ──────────────────────────────────
function buildMapHtml(lat: number | null, lng: number | null, salonList: { lat: number; lng: number; name: string; status: string }[], dark = true) {
  // Default to first salon's position, or Delhi as ultimate fallback
  const centerLat = lat ?? salonList[0]?.lat ?? 28.6139;
  const centerLng = lng ?? salonList[0]?.lng ?? 77.209;
  const salons = salonList.map((s) => ({
    lat: s.lat,
    lng: s.lng,
    name: s.name,
    active: s.status === 'open',
    closed: s.status === 'closed',
  }));

  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body,#map{width:100%;height:100%;background:${dark ? '#0e1b1e' : '#E8ECEF'}}
  .leaflet-control-zoom{display:none!important}
  .leaflet-control-attribution{display:none!important}
  .pin{display:flex;flex-direction:column;align-items:center}
  .pin-dot{width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,0.85);display:flex;align-items:center;justify-content:center}
  .pin-dot-inner{width:12px;height:12px;border-radius:50%;background:#6b7280}
  .pin-active .pin-dot{width:34px;height:34px;background:#13c8ec;box-shadow:0 0 16px 4px rgba(19,200,236,0.45)}
  .pin-active .pin-dot-inner{width:14px;height:14px;background:#fff}
  .pin-tail{width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid rgba(255,255,255,0.85);margin-top:-2px}
  .pin-active .pin-tail{border-top-color:#13c8ec}
  .pin-closed .pin-dot{background:rgba(107,114,128,0.6)}
  .pin-closed .pin-dot-inner{background:#4b5563}
  .pin-closed .pin-tail{border-top-color:rgba(107,114,128,0.6)}
  .pulse{position:absolute;width:34px;height:34px;border-radius:50%;background:rgba(19,200,236,0.3);animation:pulse 2s ease-out infinite}
  @keyframes pulse{0%{transform:scale(1);opacity:0.6}100%{transform:scale(2.5);opacity:0}}
  .user-dot{width:16px;height:16px;border-radius:50%;background:#13c8ec;border:3px solid #fff;box-shadow:0 0 12px 4px rgba(19,200,236,0.5)}
  .user-pulse{position:absolute;width:16px;height:16px;border-radius:50%;background:rgba(19,200,236,0.3);animation:pulse 2s ease-out infinite}
  .user-wrap{display:flex;align-items:center;justify-content:center;position:relative}
  .label{background:${dark ? 'rgba(16,31,34,0.9)' : 'rgba(255,255,255,0.92)'};color:${dark ? '#fff' : '#1a1a1a'};font-size:11px;font-weight:600;padding:3px 8px;border-radius:8px;border:1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'};margin-top:4px;white-space:nowrap;text-align:center}
</style>
</head><body>
<div id="map"></div>
<script>
  var map = L.map('map',{
    center:[${centerLat},${centerLng}],
    zoom:14,
    zoomControl:false,
    attributionControl:false
  });

  // Tile layer (dark or light)
  L.tileLayer('${dark ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'}',{
    maxZoom:19,
    subdomains:'abcd'
  }).addTo(map);

  // User location marker (only if real GPS available)
  ${lat != null && lng != null ? `
  var userIcon = L.divIcon({
    className:'',
    html:'<div class="user-wrap"><div class="user-pulse"></div><div class="user-dot"></div></div>',
    iconSize:[22,22],
    iconAnchor:[11,11]
  });
  L.marker([${lat},${lng}],{icon:userIcon,zIndexOffset:1000}).addTo(map);
  ` : '// GPS not yet available'}

  // Salon markers
  var salons = ${JSON.stringify(salons)};
  salons.forEach(function(s){
    var cls = s.closed ? 'pin pin-closed' : (s.active ? 'pin pin-active' : 'pin');
    var pulseHtml = (!s.closed && s.active) ? '<div class="pulse"></div>' : '';
    var icon = L.divIcon({
      className:'',
      html:'<div class="'+cls+'" style="position:relative">'+pulseHtml+'<div class="pin-dot"><div class="pin-dot-inner"></div></div><div class="pin-tail"></div></div><div class="label">'+s.name+'</div>',
      iconSize:[120,60],
      iconAnchor:[60,40]
    });
    L.marker([s.lat,s.lng],{icon:icon}).addTo(map);
  });
</script>
</body></html>`;
}

// ─── Directions helper ────────────────────────────────────
const openDirections = (salonLat: number, salonLng: number, salonName: string) => {
  const url = Platform.select({
    android: `google.navigation:q=${salonLat},${salonLng}&mode=d`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${salonLat},${salonLng}&destination_place_id=${encodeURIComponent(salonName)}&travelmode=driving`,
  });
  Linking.openURL(url).catch(() => {
    // Fallback to web Google Maps
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${salonLat},${salonLng}&travelmode=driving`);
  });
};

// ─── Queue badge color helper ─────────────────────────────
const getQueueBadge = (salon: SalonItem) => {
  if (salon.status === 'closed') {
    return {
      bg: 'rgba(107,114,128,0.1)',
      border: 'rgba(107,114,128,0.2)',
      dotColor: '#6b7280',
      textColor: '#9ca3af',
      label: 'Closed',
    };
  }
  if (salon.waitCount <= 1) {
    const label = salon.waitCount === 0
      ? `No wait`
      : `${salon.waitCount} person`;
    return {
      bg: 'rgba(34,197,94,0.1)',
      border: 'rgba(34,197,94,0.2)',
      dotColor: '#22c55e',
      textColor: '#4ade80',
      label,
    };
  }
  return {
    bg: 'rgba(239,68,68,0.1)',
    border: 'rgba(239,68,68,0.2)',
    dotColor: '#ef4444',
    textColor: '#f87171',
    label: `${salon.waitCount} people`,
  };
};

// ─── Salon Card ───────────────────────────────────────────
const SalonCard = ({ salon, isClosed, onViewSalon, onBookNow, isFavorited, onToggleFavorite }: {
  salon: SalonItem;
  isClosed?: boolean;
  onViewSalon?: () => void;
  onBookNow?: () => void;
  isFavorited?: boolean;
  onToggleFavorite?: () => void;
}) => {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);
  const badge = getQueueBadge(salon);
  return (
    <View style={[st.salonCard, isClosed && st.salonCardClosed]}>
      <View style={st.salonCardTop}>
        <View style={st.salonImgWrap}>
          {salon.image ? (
            <Image source={{ uri: salon.image }} style={st.salonImg} />
          ) : (
            <LinearGradient
              colors={['#1a1a2e', '#16213e', '#0f3460']}
              style={[st.salonImg, st.imgPlaceholder]}
            >
              <Text style={st.imgPlaceholderInitial}>
                {salon.name.charAt(0).toUpperCase()}
              </Text>
            </LinearGradient>
          )}
        </View>
        <View style={st.salonInfo}>
          <View>
            <View style={st.salonNameRow}>
              <Text style={st.salonName} numberOfLines={1}>{salon.name}</Text>
              <Pressable hitSlop={8} onPress={onToggleFavorite}>
                <FavoriteIcon size={20} color={isFavorited ? '#EF4444' : C.white50} filled={!!isFavorited} />
              </Pressable>
            </View>
            <View style={st.salonMeta}>
              <Text style={st.salonRatingText}>{salon.rating > 0 ? Number(salon.rating).toFixed(1) : '0'} </Text>
              <StarIcon size={12} />
              <Text style={st.salonMetaDot}> · </Text>
              <Text style={st.salonMetaText}>{salon.reviews} reviews</Text>
              <Text style={st.salonMetaDot}> · </Text>
              <Text style={st.salonMetaText}>{salon.distance}</Text>
            </View>
          </View>
          <View style={st.salonStatusRow}>
            <View style={[st.statusBadgeDynamic, { backgroundColor: badge.bg, borderColor: badge.border }]}>
              <View style={[st.statusDotDynamic, { backgroundColor: badge.dotColor }]} />
              <Text style={[st.statusTextDynamic, { color: badge.textColor }]}>{badge.label}</Text>
            </View>
            <Text style={st.salonPrice}>From ₹{salon.startsFrom}</Text>
          </View>
        </View>
      </View>
      <View style={st.salonActions}>
        <Pressable style={st.btnOutline} onPress={() => openDirections(salon.lat, salon.lng, salon.name)}>
          <Text style={st.btnOutlineText}>Directions</Text>
        </Pressable>
        {salon.status === 'open' && (
          <Pressable style={st.btnPrimary} onPress={onBookNow}>
            <Text style={st.btnPrimaryText}>{t('home.bookNow')}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

// ════════════════════════════════════════════════════════════
//  ExploreScreen
// ════════════════════════════════════════════════════════════
// ─── Helper: parse distance string to number (km) ────────
const parseDistKm = (d: string): number => {
  if (!d) return 99;
  const n = parseFloat(d);
  if (isNaN(n)) return 99;
  // If the string ends with 'm' but NOT 'km', it's in meters
  const lower = d.trim().toLowerCase();
  if (lower.endsWith('m') && !lower.endsWith('km')) {
    return n / 1000;
  }
  return n;
};

// ─── Helper: count ₹ symbols ─────────────────────────────
const priceLevel = (p: number) => p;

export default function ExploreScreen() {
  const C = useAdaptivePalette(DARK);
  const isDark = useThemeStore(s => s.isDark);
  const { t } = useTranslation();
  const st = useMemo(() => createSt(C), [C]);
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const webRef = useRef<WebView>(null);
  const [mapReady, setMapReady] = useState(false);

  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [gotLocation, setGotLocation] = useState(false);

  // API-loaded salons
  const [apiSalons, setApiSalons] = useState<SalonItem[]>([]);
  const [salonsLoading, setSalonsLoading] = useState(true);

  // Favorite salon IDs
  const [favIds, setFavIds] = useState<Set<string>>(new Set());

  // Fetch favorite IDs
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
    // Optimistic update
    setFavIds(prev => {
      const next = new Set(prev);
      if (isFav) next.delete(salonId);
      else next.add(salonId);
      return next;
    });
    // API call
    (isFav ? removeFavorite(salonId) : addFavorite(salonId)).catch(() => {
      // Revert on error
      setFavIds(prev => {
        const next = new Set(prev);
        if (isFav) next.add(salonId);
        else next.delete(salonId);
        return next;
      });
    });
  }, [favIds]);

  // Fetch salons from API
  useEffect(() => {
    fetchSalons(1, 50)
      .then(res => {
        const now = new Date();
        const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
        const todayDay = dayNames[now.getDay()];
        const nowMinutes = now.getHours() * 60 + now.getMinutes();

        const items = (res.data?.items || []).map((s: any, i: number) => {
          const salonLat = s.latitude || 0;
          const salonLng = s.longitude || 0;
          let dist = '';
          if (salonLat && salonLng && userLat != null && userLng != null) {
            const km = haversineKm(userLat, userLng, salonLat, salonLng);
            dist = km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)} km`;
          }

          // Determine if salon is currently open based on operating hours
          let isOpen = s.status === 'ACTIVE';
          if (isOpen && s.operatingHours?.length) {
            const todayHours = s.operatingHours.find((oh: any) => oh.day === todayDay);
            if (!todayHours || todayHours.isClosed) {
              isOpen = false;
            } else {
              const [openH, openM] = (todayHours.openTime || '00:00').split(':').map(Number);
              const [closeH, closeM] = (todayHours.closeTime || '23:59').split(':').map(Number);
              const openMin = openH * 60 + openM;
              const closeMin = closeH * 60 + closeM;
              isOpen = nowMinutes >= openMin && nowMinutes <= closeMin;
            }
          }

          return {
            id: s.id,
            name: s.name,
            image: resolveImageUrl(s.coverImageUrl || s.galleryImages?.[0]) || null,
            rating: s.avgRating ?? (s._count?.reviews > 0 ? 4.5 : 0),
            reviews: s.reviewCount ?? s._count?.reviews ?? 0,
            distance: dist,
            status: (isOpen ? 'open' : 'closed') as 'open' | 'closed',
            waitCount: isOpen ? (s.waitingCount ?? s.queueCount ?? 0) : 0,
            waitTime: !isOpen
              ? 'Closed'
              : (s.waitingCount ?? 0) > 0
                ? `~${(s.waitingCount ?? 0) * 15} min`
                : 'No wait',
            startsFrom: s.services?.[0]?.price || 0,
            lat: salonLat,
            lng: salonLng,
          };
        });
        setApiSalons(items);

        // Fetch live queue counts for each open salon
        const openSalons = items.filter((s: SalonItem) => s.status === 'open');
        openSalons.forEach((salon: SalonItem) => {
          apiClient.get(`/salons/${salon.id}/queue/summary`)
            .then(qRes => {
              const data = qRes.data;
              const totalWaiting = data?.totalWaiting ?? 0;
              const estWait = data?.estimatedWaitMinutes ?? 0;
              setApiSalons(prev => prev.map(s =>
                s.id === salon.id
                  ? {
                    ...s,
                    waitCount: totalWaiting,
                    waitTime: totalWaiting > 0 ? `~${estWait} min` : 'No wait',
                  }
                  : s
              ));
            })
            .catch(() => {});
        });
      })
      .catch(() => {})
      .finally(() => setSalonsLoading(false));
  }, [userLat, userLng]);

  // ─── Search + Filter state ─────────────────────────
  const [searchText, setSearchText] = useState('');
  const [filterRating, setFilterRating] = useState(false);
  const [filterDistance, setFilterDistance] = useState(false);
  const [filterPrice, setFilterPrice] = useState(false);
  const [filterAvailable, setFilterAvailable] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'price'>('distance');
  const activeFilterCount = [filterRating, filterDistance, filterPrice, filterAvailable].filter(Boolean).length;

  // Apply search + filters
  const filteredSalons = React.useMemo(() => {
    let list = [...apiSalons];
    // Text search
    if (searchText.trim()) {
      const q = searchText.toLowerCase().trim();
      list = list.filter(s => s.name.toLowerCase().includes(q));
    }
    // Rating 4.5+
    if (filterRating) list = list.filter(s => s.rating >= 4.5);
    // Distance < 2km
    if (filterDistance) list = list.filter(s => parseDistKm(s.distance) < 2);
    // Price ≤ ₹300
    if (filterPrice) list = list.filter(s => s.startsFrom <= 300);
    // Available (open)
    if (filterAvailable) list = list.filter(s => s.status === 'open');
    // Sort
    if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'price') list.sort((a, b) => a.startsFrom - b.startsFrom);
    else list.sort((a, b) => parseDistKm(a.distance) - parseDistKm(b.distance));
    return list;
  }, [searchText, filterRating, filterDistance, filterPrice, filterAvailable, sortBy, apiSalons]);

  // ─── Ask permission + get GPS ──────────────────────
  useEffect(() => {
    const onPosition = (pos: any) => {
      setUserLat(pos.coords.latitude);
      setUserLng(pos.coords.longitude);
      setGotLocation(true);
    };

    (async () => {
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
            console.warn('Location permission denied');
            setGotLocation(true); // use fallback defaults
            return;
          }
        }
      }
      // Try high-accuracy first
      Geolocation.getCurrentPosition(
        onPosition,
        () => {
          // High-accuracy failed — retry with low-accuracy fallback
          Geolocation.getCurrentPosition(
            onPosition,
            () => {
              // Both failed — retry high-accuracy one final time
              Geolocation.getCurrentPosition(
                onPosition,
                (err) => {
                  console.warn('GPS error after retries:', err);
                  setGotLocation(true); // use fallback defaults
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
              );
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
          );
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    })();
  }, []);

  // ─── Pulse animation for "Available Now" chip ─────
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.75)).current;
  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 2.2, duration: 1200, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, { toValue: 0, duration: 1200, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseOpacity, { toValue: 0.75, duration: 0, useNativeDriver: true }),
        ]),
      ]),
    ).start();
  }, [pulseAnim, pulseOpacity]);

  // ─── Re-center map on user ─────────────────────────
  const recenter = useCallback(() => {
    if (userLat == null || userLng == null) return;
    webRef.current?.injectJavaScript(`
      map.flyTo([${userLat},${userLng}],14,{duration:0.8});
      true;
    `);
  }, [userLat, userLng]);

  const MAP_H = SCREEN_H * 0.44;
  const mapHtml = buildMapHtml(userLat, userLng, filteredSalons, isDark);

  return (
    <View style={st.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* ═══ MAP (WebView + Leaflet) ═══ */}
      <View style={[st.mapWrap, { height: MAP_H }]}>
        {gotLocation ? (
          <WebView
            ref={webRef}
            source={{ html: mapHtml }}
            {...{ style: st.webview } as any}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            overScrollMode="never"
            onLoadEnd={() => setMapReady(true)}
            originWhitelist={['*']}
            setSupportMultipleWindows={false}
            androidLayerType="hardware"
          />
        ) : (
          <View style={st.mapLoader}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={st.mapLoaderText}>Getting your location...</Text>
          </View>
        )}

        {/* Bottom fade */}
        <View pointerEvents="none">
          <LinearGradient
            colors={['transparent', isDark ? 'rgba(16,31,34,0.6)' : 'rgba(240,245,245,0.6)', C.bg]}
            locations={[0, 0.5, 1]}
            style={st.mapFade}
          />
        </View>

        {/* Re-center button */}
        <Pressable style={[st.locateBtn, { top: insets.top + 62 }]} onPress={recenter}>
          <LocateIcon color={C.white} />
        </Pressable>

        {/* Search bar overlay — only the bar + chips, NOT covering map touches */}
        <View style={[st.searchOverlay, { paddingTop: insets.top + 8 }]}>
          <View style={st.searchRow}>
            <View style={st.searchBar}>
              <SearchIcon size={20} />
              <TextInput
                style={st.searchInput}
                placeholder={t('explore.searchSalons')}
                placeholderTextColor={C.gray400}
                value={searchText}
                onChangeText={setSearchText}
                returnKeyType="search"
              />
            </View>
            <Pressable style={[st.filterBtn, activeFilterCount > 0 && st.filterBtnActive]} onPress={() => setShowFilterModal(true)}>
              <TuneIcon size={22} color={activeFilterCount > 0 ? C.bg : C.white} />
              {activeFilterCount > 0 && (
                <View style={st.filterBadge}>
                  <Text style={st.filterBadgeText}>{activeFilterCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        {/* Filter chips — positioned below search */}
        <View style={[st.chipsOverlay, { top: insets.top + 62 }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={st.chipsScroll}
          >
            <Pressable onPress={() => setFilterRating(v => !v)} style={filterRating ? st.chipActive : st.chip}>
              <Text style={filterRating ? st.chipActiveText : st.chipText}>Rating 4.5+</Text>
              <StarIcon size={14} />
            </Pressable>
            <Pressable onPress={() => setFilterDistance(v => !v)} style={filterDistance ? st.chipActive : st.chip}>
              <Text style={filterDistance ? st.chipActiveText : st.chipText}>Distance &lt;2km</Text>
            </Pressable>
            <Pressable onPress={() => setFilterPrice(v => !v)} style={filterPrice ? st.chipActive : st.chip}>
              <Text style={filterPrice ? st.chipActiveText : st.chipText}>Under ₹300</Text>
            </Pressable>
            <Pressable onPress={() => setFilterAvailable(v => !v)} style={filterAvailable ? st.chipActive : st.chip}>
              <Text style={filterAvailable ? st.chipActiveText : st.chipText}>Available Now</Text>
              <View style={st.availDotWrap}>
                <Animated.View
                  style={[st.availDotPing, { transform: [{ scale: pulseAnim }], opacity: pulseOpacity }]}
                />
                <View style={st.availDot} />
              </View>
            </Pressable>
          </ScrollView>
        </View>
      </View>

      {/* ═══ BOTTOM SHEET ═══ */}
      <View style={st.sheet}>
        <View style={st.handleWrap}>
          <View style={st.handle} />
        </View>
        <ScrollView
          style={st.sheetScroll}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 4 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={st.sheetHeader}>
            <Text style={st.sheetTitle}>{t('explore.nearbySalons')}</Text>
            <Pressable onPress={() => nav.navigate(Routes.CUSTOMER.NEARBY_SALONS as never, { salons: apiSalons.map(s => ({ ...s, price: s.startsFrom <= 200 ? '₹' : s.startsFrom <= 400 ? '₹₹' : s.startsFrom <= 700 ? '₹₹₹' : '₹₹₹₹' })) } as never)}>
              <Text style={st.viewAll}>{t('home.viewAll')}</Text>
            </Pressable>
          </View>
          {filteredSalons.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 32 }}>
              <Text style={{ color: C.gray400, fontSize: 14 }}>No salons match your filters</Text>
            </View>
          ) : (
            filteredSalons.map((salon) => (
              <SalonCard
                key={salon.id}
                salon={salon}
                isClosed={salon.status === 'closed'}
                isFavorited={favIds.has(salon.id)}
                onToggleFavorite={() => toggleFavorite(salon.id)}
                onViewSalon={() => nav.navigate(Routes.CUSTOMER.SALON_DETAIL, { salon })}
                onBookNow={() => nav.navigate(Routes.CUSTOMER.SALON_DETAIL, { salon })}
              />
            ))
          )}
        </ScrollView>
      </View>

      {/* ═══ FILTER MODAL ═══ */}
      <Modal visible={showFilterModal} transparent animationType="slide" onRequestClose={() => setShowFilterModal(false)}>
        <Pressable style={st.modalOverlay} onPress={() => setShowFilterModal(false)}>
          <Pressable style={st.modalSheet} onPress={() => {}}>
            <View style={st.modalHandle} />
            <View style={st.modalHeader}>
              <Text style={st.modalTitle}>{t('explore.filters')}</Text>
              <Pressable style={st.modalCloseBtn} onPress={() => setShowFilterModal(false)}>
                <CloseIcon size={18} />
              </Pressable>
            </View>

            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {/* ─── Filter Toggles ─── */}
              <Text style={st.modalSectionTitle}>Filter By</Text>

              <View style={st.filterRow}>
                <View style={st.filterRowLeft}>
                  <View style={[st.filterRowIcon, { backgroundColor: 'rgba(250,204,21,0.15)' }]}>
                    <StarIcon size={18} color={C.yellow400} />
                  </View>
                  <View>
                    <Text style={st.filterRowLabel}>High Rating</Text>
                    <Text style={st.filterRowDesc}>Only salons rated 4.5+</Text>
                  </View>
                </View>
                <Switch
                  value={filterRating}
                  onValueChange={setFilterRating}
                  trackColor={{ false: C.white10, true: 'rgba(19,200,236,0.4)' }}
                  thumbColor={filterRating ? C.primary : '#555'}
                />
              </View>

              <View style={st.filterRow}>
                <View style={st.filterRowLeft}>
                  <View style={[st.filterRowIcon, { backgroundColor: 'rgba(19,200,236,0.15)' }]}>
                    <LocateIcon size={18} />
                  </View>
                  <View>
                    <Text style={st.filterRowLabel}>Nearby Only</Text>
                    <Text style={st.filterRowDesc}>Within 2 km distance</Text>
                  </View>
                </View>
                <Switch
                  value={filterDistance}
                  onValueChange={setFilterDistance}
                  trackColor={{ false: C.white10, true: 'rgba(19,200,236,0.4)' }}
                  thumbColor={filterDistance ? C.primary : '#555'}
                />
              </View>

              <View style={st.filterRow}>
                <View style={st.filterRowLeft}>
                  <View style={[st.filterRowIcon, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: C.green500 }}>₹</Text>
                  </View>
                  <View>
                    <Text style={st.filterRowLabel}>Budget Friendly</Text>
                    <Text style={st.filterRowDesc}>Starting price under ₹300</Text>
                  </View>
                </View>
                <Switch
                  value={filterPrice}
                  onValueChange={setFilterPrice}
                  trackColor={{ false: C.white10, true: 'rgba(19,200,236,0.4)' }}
                  thumbColor={filterPrice ? C.primary : '#555'}
                />
              </View>

              <View style={st.filterRow}>
                <View style={st.filterRowLeft}>
                  <View style={[st.filterRowIcon, { backgroundColor: 'rgba(19,200,236,0.15)' }]}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.green400 }} />
                  </View>
                  <View>
                    <Text style={st.filterRowLabel}>Available Now</Text>
                    <Text style={st.filterRowDesc}>Currently open salons</Text>
                  </View>
                </View>
                <Switch
                  value={filterAvailable}
                  onValueChange={setFilterAvailable}
                  trackColor={{ false: C.white10, true: 'rgba(19,200,236,0.4)' }}
                  thumbColor={filterAvailable ? C.primary : '#555'}
                />
              </View>

              {/* ─── Sort By ─── */}
              <Text style={st.modalSectionTitle}>{t('explore.sortBy')}</Text>

              {([
                { key: 'distance' as const, label: 'Nearest First', desc: 'Closest to you' },
                { key: 'rating' as const, label: 'Highest Rating', desc: 'Best reviewed' },
                { key: 'price' as const, label: 'Lowest Price', desc: 'Most affordable' },
              ]).map((opt) => (
                <Pressable
                  key={opt.key}
                  style={[st.sortOption, sortBy === opt.key && st.sortOptionActive]}
                  onPress={() => setSortBy(opt.key)}
                >
                  <View>
                    <Text style={[st.sortOptionText, sortBy === opt.key && st.sortOptionActiveText]}>{opt.label}</Text>
                    <Text style={{ fontSize: 11, color: C.gray400, marginTop: 1 }}>{opt.desc}</Text>
                  </View>
                  {sortBy === opt.key && <CheckSmallIcon size={20} />}
                </Pressable>
              ))}
            </ScrollView>

            {/* ─── Actions ─── */}
            <View style={st.modalActions}>
              <Pressable
                style={st.modalClearBtn}
                onPress={() => {
                  setFilterRating(false);
                  setFilterDistance(false);
                  setFilterPrice(false);
                  setFilterAvailable(false);
                  setSortBy('distance');
                  setSearchText('');
                }}
              >
                <Text style={st.modalClearText}>Clear All</Text>
              </Pressable>
              <Pressable style={st.modalApplyBtn} onPress={() => setShowFilterModal(false)}>
                <Text style={st.modalApplyText}>
                  Apply{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────
const createSt = (C: typeof DARK) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  // ─── Map ─────────────────────────────────────────
  mapWrap: { width: '100%', position: 'relative', overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: C.mapBg },
  mapLoader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.mapBg },
  mapLoaderText: { color: C.gray400, fontSize: 13, marginTop: 12 },
  mapFade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80 },

  // ─── Re-center button ────────────────────────────
  locateBtn: {
    position: 'absolute',
    right: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.glassOverlayLight,
    borderWidth: 1,
    borderColor: C.glassInputBorder,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },

  // ─── Search Overlay ──────────────────────────────
  searchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 25,
    paddingHorizontal: 16,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  searchBar: {
    flex: 1,
    height: 48,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: C.glassOverlay,
    borderWidth: 1,
    borderColor: C.glassInputBorder,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '500', color: C.white, marginLeft: 8, padding: 0 },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.glassOverlay,
    borderWidth: 1,
    borderColor: C.glassInputBorder,
  },

  // ─── Filter Chips ────────────────────────────────
  chipsOverlay: {
    position: 'absolute',
    left: 0,
    right: 60,
    zIndex: 25,
    paddingLeft: 16,
  },
  chipsScroll: { paddingVertical: 4, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: C.glassOverlayLight,
    borderWidth: 1,
    borderColor: C.glassInputBorder,
  },
  chipText: { fontSize: 12, fontWeight: '500', color: C.white },
  chipActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: 'rgba(19,200,236,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(19,200,236,0.5)',
  },
  chipActiveText: { fontSize: 12, fontWeight: '700', color: C.primary },
  availDotWrap: { width: 8, height: 8, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
  availDotPing: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },
  availDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },

  // ─── Bottom Sheet ────────────────────────────────
  sheet: {
    flex: 1,
    backgroundColor: C.bg,
    marginTop: -24,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    borderTopWidth: 1,
    borderTopColor: C.white5,
    overflow: 'hidden',
    zIndex: 10,
  },
  handleWrap: { width: '100%', alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  handle: { width: 48, height: 5, borderRadius: 3, backgroundColor: C.white10 },
  sheetScroll: { flex: 1 },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: C.white },
  viewAll: { fontSize: 12, fontWeight: '500', color: C.primary },

  // ─── Salon Card ──────────────────────────────────
  salonCard: {
    marginBottom: 14,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: C.cardBg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 12,
  },
  salonCardClosed: { opacity: 0.55 },
  salonCardTop: { flexDirection: 'row', gap: 12 },
  salonImgWrap: { width: 96, height: 96, borderRadius: 16, overflow: 'hidden', backgroundColor: C.imgPlaceholder },
  salonImg: { width: '100%', height: '100%' },
  imgPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  imgPlaceholderInitial: { fontSize: 32, fontWeight: '700', color: 'rgba(255,255,255,0.4)' },
  salonInfo: { flex: 1, justifyContent: 'space-between', paddingVertical: 2 },
  salonNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  salonName: { fontSize: 15, fontWeight: '700', color: C.white, flex: 1, marginRight: 8, lineHeight: 20 },
  salonMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  salonRatingText: { fontSize: 12, fontWeight: '600', color: C.yellow400 },
  salonMetaDot: { fontSize: 12, color: C.gray400 },
  salonMetaText: { fontSize: 12, color: C.gray400 },
  salonStatusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  statusBadgeDynamic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    borderWidth: 1,
  },
  statusDotDynamic: { width: 6, height: 6, borderRadius: 3 },
  statusTextDynamic: { fontSize: 10, fontWeight: '500' },
  salonPrice: { fontSize: 12, fontWeight: '500', color: C.gray400 },

  // ─── Action Buttons ──────────────────────────────
  salonActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btnOutline: {
    flex: 1,
    height: 36,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.white10,
    backgroundColor: C.white5,
  },
  btnOutlineText: { fontSize: 12, fontWeight: '500', color: C.white },
  btnPrimary: {
    flex: 1,
    height: 36,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primary,
  },
  btnPrimaryText: { fontSize: 12, fontWeight: '700', color: C.bg },

  // ─── Filter Button Active + Badge ──────────────
  filterBtnActive: { backgroundColor: C.primary, borderColor: C.primary },
  filterBadge: {
    position: 'absolute', top: 4, right: 4,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center',
  },
  filterBadgeText: { fontSize: 9, fontWeight: '800', color: '#FFF' },

  // ─── Filter Modal ────────────────────────────────
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: C.modalSheetBg,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingBottom: 32,
    maxHeight: SCREEN_H * 0.72,
    borderTopWidth: 1, borderTopColor: C.white5,
  },
  modalHandle: {
    width: 48, height: 5, borderRadius: 3,
    backgroundColor: C.white10, alignSelf: 'center', marginTop: 12, marginBottom: 8,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: C.white },
  modalCloseBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: C.white5, alignItems: 'center', justifyContent: 'center',
  },
  modalSectionTitle: {
    fontSize: 13, fontWeight: '600', color: C.gray400,
    textTransform: 'uppercase', letterSpacing: 1, marginTop: 20, marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.white5,
  },
  filterRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  filterRowIcon: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  filterRowLabel: { fontSize: 15, fontWeight: '500', color: C.white },
  filterRowDesc: { fontSize: 11, color: C.gray400, marginTop: 2 },
  sortOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 13, paddingHorizontal: 14,
    borderRadius: 12, marginBottom: 6,
    borderWidth: 1, borderColor: 'transparent',
  },
  sortOptionActive: {
    backgroundColor: 'rgba(19,200,236,0.08)',
    borderColor: 'rgba(19,200,236,0.3)',
  },
  sortOptionText: { fontSize: 14, fontWeight: '500', color: C.white },
  sortOptionActiveText: { color: C.primary, fontWeight: '600' },
  modalActions: {
    flexDirection: 'row', gap: 12, marginTop: 24,
  },
  modalClearBtn: {
    flex: 1, height: 48, borderRadius: 9999,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: C.white10, backgroundColor: C.white5,
  },
  modalClearText: { fontSize: 14, fontWeight: '600', color: C.white },
  modalApplyBtn: {
    flex: 1, height: 48, borderRadius: 9999,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.primary,
  },
  modalApplyText: { fontSize: 14, fontWeight: '700', color: C.bg },
});
