// ════════════════════════════════════════════════════════════
//  Salon Setup Screen — b_11 / b_12 Stitch Design
//  Matches HTML references exactly: header, salon details,
//  coordinates, gallery, amenities, capacity, services modal,
//  barbers, queue toggle, orange CTA
// ════════════════════════════════════════════════════════════

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  Animated,
  Modal,
  Keyboard,
  Easing,
  Dimensions,
  ActivityIndicator,
  Switch,
  Image,
  PermissionsAndroid,
  Platform,
  Linking,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Geolocation from '@react-native-community/geolocation';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { spacing, typography } from '../../theme/tokens';
import { useTheme } from '../../hooks/useTheme';
import { Routes } from '../../navigation/routes';
import {
  StorefrontIcon,
  LocationIcon,
  AddIcon,
  RemoveIcon,
  CloseIcon,
  CameraIcon,
  ArrowForwardIcon,
  WifiIcon,
  LocalParkingIcon,
  AcUnitIcon,
  ContentCutIcon,
  PersonAddIcon,
  CheckIcon,
  ChevronRightIcon,
  NearMeIcon,
  TimerIcon,
  AddPhotoIcon,
  StarIcon,
  ScheduleIcon,
  EditIcon,
} from '../../components/Icons';
import { useSalonStore } from '../../stores/salon.store';
import { apiClient } from '../../services/api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';
import { isImageTooLarge, MAX_IMAGE_SIZE_LABEL } from '../../utils/imageSize';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const AMENITIES = [
  { key: 'wifi', label: 'WiFi', Icon: WifiIcon },
  { key: 'parking', label: 'Parking', Icon: LocalParkingIcon },
  { key: 'ac', label: 'AC', Icon: AcUnitIcon },
  { key: 'tv', label: 'TV', Icon: StarIcon },
  { key: 'beverages', label: 'Beverages', Icon: StarIcon },
  { key: 'ramp', label: 'Ramp', Icon: StarIcon },
];

interface ServiceItem {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: string;
  availableOnline: boolean;
}

interface BarberItem {
  id: string;
  name: string;
  phone: string;
  specialties: string[];
  bio?: string;
  yearsOfExperience?: number;
  workingDays?: string[];
  startTime?: string;
  endTime?: string;
  email?: string;
  avatarUrl?: string;
}

export default function SalonSetupScreen({ navigation, route }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { salon, updateSalon: updateSalonApi, fetchMySalon } = useSalonStore();
  // Store isEditMode in state so it doesn't flip when salon store updates
  const [isEditMode] = useState(() => route.params?.editMode === true && useSalonStore.getState().salon != null);

  const [salonName, setSalonName] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [capacity, setCapacity] = useState(3);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [barbers, setBarbers] = useState<BarberItem[]>([]);
  const [staffPayloads, setStaffPayloads] = useState<any[]>([]);
  const [queueEnabled, setQueueEnabled] = useState(true);
  const [ownerActsAsBarber, setOwnerActsAsBarber] = useState(false);
  const [showAddService, setShowAddService] = useState(false);
  const [kbHeight, setKbHeight] = useState(0);
  const [saving, setSaving] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [fetchingLocation, setFetchingLocation] = useState(false);

  // Track IDs of removed existing services/barbers for edit mode
  const [removedServiceIds, setRemovedServiceIds] = useState<string[]>([]);
  const [removedBarberIds, setRemovedBarberIds] = useState<string[]>([]);
  // Track modified existing barbers (id -> updated fields including avatarUri)
  const [modifiedBarbers, setModifiedBarbers] = useState<Record<string, any>>({});
  // Track which services are from the backend (have real IDs)
  const [originalServiceIds] = useState<Set<string>>(() => {
    if (route.params?.editMode && useSalonStore.getState().salon?.services) {
      return new Set(useSalonStore.getState().salon!.services.map((s: any) => s.id));
    }
    return new Set<string>();
  });
  // Editing service state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);

  // Re-fetch salon data in edit mode to get latest (with user.phone etc.)
  const [editDataReady, setEditDataReady] = useState(false);
  useEffect(() => {
    if (isEditMode) {
      fetchMySalon().then(() => setEditDataReady(true));
    }
  }, []);

  // Pre-fill form in edit mode — runs after fresh fetch completes
  useEffect(() => {
    if (isEditMode && salon && editDataReady) {
      setSalonName(salon.name || '');
      setAddress(salon.address || '');
      setLatitude(salon.latitude?.toString() || '');
      setLongitude(salon.longitude?.toString() || '');
      setCapacity(salon.capacity || 3);
      setAmenities(salon.amenities || []);
      setQueueEnabled(salon.queueEnabled ?? true);
      // Filter out broken file:// URIs from DB, resolve server paths
      const validGallery = (salon.galleryImages || []).map((img: string) => resolveImageUrl(img)).filter(Boolean) as string[];
      setGalleryImages(validGallery);
      if (salon.services?.length) {
        setServices(salon.services.map((s: any) => ({
          id: s.id,
          name: s.name,
          description: s.description || '',
          duration: s.durationMinutes?.toString() || '30',
          price: s.price?.toString() || '',
          availableOnline: true,
        })));
      }
      if (salon.barbers?.length) {
        // Pre-fill ownerActsAsBarber from the owner's barber profile
        const ownerBarber = salon.barbers.find((b: any) => b.isOwner);
        if (ownerBarber) {
          setOwnerActsAsBarber(ownerBarber.actsAsBarber === true);
        }
        setBarbers(salon.barbers
          .filter((b: any) => !b.isOwner)
          .map((b: any) => ({
            id: b.id,
            name: `${b.firstName}${b.lastName ? ' ' + b.lastName : ''}`,
            phone: b.user?.phone || b.phone || '',
            specialties: b.specialties || [],
            bio: b.bio || '',
            yearsOfExperience: b.yearsOfExperience || 0,
            workingDays: b.workingDays || [],
            startTime: b.startTime || '09:00',
            endTime: b.endTime || '19:00',
            email: b.email || '',
            avatarUrl: b.avatarUrl || '',
          })));
      }
    }
  }, [isEditMode, editDataReady]);

  // Add service modal state
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceDesc, setNewServiceDesc] = useState('');
  const [newServiceDuration, setNewServiceDuration] = useState('30');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceOnline, setNewServiceOnline] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const modalSlideAnim = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  // Listen for barber data returned from AddBarberScreen
  useEffect(() => {
    if (route.params?.newBarber) {
      const b = route.params.newBarber;
      setBarbers(prev => [...prev, {
        id: Date.now().toString(),
        name: `${b.firstName}${b.lastName ? ' ' + b.lastName : ''}`,
        phone: b.phone || '',
        specialties: b.specialties || [],
        avatarUrl: b.avatarUrl || '',
      }]);
      setStaffPayloads(prev => [...prev, b]);
      navigation.setParams({ newBarber: undefined });
    }
  }, [route.params?.newBarber]);

  // Listen for updated barber data returned from AddBarberScreen (edit mode)
  useEffect(() => {
    if (route.params?.updatedBarber) {
      const b = route.params.updatedBarber;
      const editId = b.editId;
      setBarbers(prev => prev.map(x =>
        x.id === editId
          ? {
              ...x,
              name: `${b.firstName}${b.lastName ? ' ' + b.lastName : ''}`,
              phone: b.phone || '',
              specialties: b.specialties || [],
              avatarUrl: b.avatarUrl || x.avatarUrl,
            }
          : x,
      ));
      // Check if this is an existing backend barber or a newly added one
      const isNewBarber = staffPayloads.some(sp => {
        const spName = `${sp.firstName}${sp.lastName ? ' ' + sp.lastName : ''}`;
        const bName = barbers.find(x => x.id === editId)?.name;
        return spName === bName;
      });
      if (isNewBarber) {
        // Update the staffPayload for new barbers
        setStaffPayloads(prev => {
          const idx = barbers.findIndex(x => x.id === editId);
          if (idx >= 0 && prev[idx]) {
            const updated = [...prev];
            const { editId: _eid, id: _id, ...bClean } = b;
            updated[idx] = { ...updated[idx], ...bClean };
            return updated;
          }
          return prev;
        });
      } else {
        // Track modification for existing barbers (will be updated via PATCH)
        setModifiedBarbers(prev => ({ ...prev, [editId]: b }));
      }
      navigation.setParams({ updatedBarber: undefined });
    }
  }, [route.params?.updatedBarber]);

  // Auto-fetch GPS location on mount
  useEffect(() => {
    fetchCurrentLocation();
  }, []);

  const requestLocationPermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'Quick Cuts needs access to your location to auto-fill salon coordinates.',
            buttonPositive: 'OK',
            buttonNegative: 'Cancel',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch {
        return false;
      }
    }
    return true;
  };

  const fetchCurrentLocation = async () => {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      dialog.alert({ title: 'Permission Denied', message: 'Location permission is required to auto-fill coordinates.', variant: 'warning' });
      return;
    }
    setFetchingLocation(true);

    const onSuccess = (position: any) => {
      setLatitude(position.coords.latitude.toFixed(4));
      setLongitude(position.coords.longitude.toFixed(4));
      setFetchingLocation(false);
    };

    // Try network-based first (fast), fallback to GPS if it fails
    Geolocation.getCurrentPosition(
      onSuccess,
      (_networkError) => {
        console.log('Network location failed, trying GPS...');
        Geolocation.getCurrentPosition(
          onSuccess,
          (gpsError) => {
            console.log('GPS error:', gpsError.message);
            setFetchingLocation(false);
            dialog.alert({ title: 'Location Error', message: 'Could not fetch your location. Please make sure GPS is enabled and try again, or enter coordinates manually.', variant: 'error' });
          },
          { enableHighAccuracy: true, timeout: 30000, maximumAge: 60000 },
        );
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
    );
  };

  // ─── Gallery Image Picker ──────────────────────────────────
  const MAX_GALLERY_IMAGES = 4;

  const handlePickGalleryImage = (index?: number) => {
    if (galleryImages.length >= MAX_GALLERY_IMAGES && index === undefined) return;
    const onPhotoPicked = (uri: string) => {
      if (index !== undefined) {
        setGalleryImages(prev => prev.map((img, i) => (i === index ? uri : img)));
      } else {
        setGalleryImages(prev => [...prev, uri]);
      }
    };
    dialog.actionSheet({
      title: 'Upload Photo',
      message: 'Choose a source',
      variant: 'info',
      buttons: [
        {
          text: 'Camera',
          icon: <CameraIcon size={20} color={colors.textPrimary} />,
          onPress: async () => {
            if (Platform.OS === 'android') {
              const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
              if (status !== PermissionsAndroid.RESULTS.GRANTED) {
                dialog.alert({ title: 'Camera Permission Required', message: 'Please allow camera access in your device Settings.', variant: 'warning' });
                return;
              }
            }
            launchCamera(
              { mediaType: 'photo', maxWidth: 800, maxHeight: 800, quality: 0.6, includeBase64: true },
              (res) => {
                const a = res.assets?.[0];
                if (!a?.uri) return;
                if (isImageTooLarge(a.fileSize)) { dialog.alert({ title: 'Image Too Large', message: `Please select an image smaller than ${MAX_IMAGE_SIZE_LABEL}.`, variant: 'warning' }); return; }
                onPhotoPicked(a.uri);
              },
            );
          },
        },
        {
          text: 'Gallery',
          icon: <AddPhotoIcon size={20} color={colors.textPrimary} />,
          onPress: () =>
            launchImageLibrary(
              { mediaType: 'photo', maxWidth: 800, maxHeight: 800, quality: 0.6, includeBase64: true },
              (res) => {
                const a = res.assets?.[0];
                if (!a?.uri) return;
                if (isImageTooLarge(a.fileSize)) { dialog.alert({ title: 'Image Too Large', message: `Please select an image smaller than ${MAX_IMAGE_SIZE_LABEL}.`, variant: 'warning' }); return; }
                onPhotoPicked(a.uri);
              },
            ),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  };

  const removeGalleryImage = (index: number) => {
    setGalleryImages(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (showAddService) {
      Animated.spring(modalSlideAnim, {
        toValue: 0,
        damping: 20,
        stiffness: 200,
        useNativeDriver: true,
      }).start();
    } else {
      modalSlideAnim.setValue(400);
    }
  }, [showAddService]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => setKbHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const toggleAmenity = (key: string) =>
    setAmenities(prev =>
      prev.includes(key) ? prev.filter(a => a !== key) : [...prev, key],
    );

  const addService = () => {
    if (!newServiceName.trim()) return;
    setServices(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        name: newServiceName.trim(),
        description: newServiceDesc.trim(),
        duration: newServiceDuration || '30',
        price: newServicePrice || '0',
        availableOnline: newServiceOnline,
      },
    ]);
    setNewServiceName('');
    setNewServiceDesc('');
    setNewServiceDuration('30');
    setNewServicePrice('');
    setNewServiceOnline(true);
    setShowAddService(false);
  };

  const removeService = (id: string) => {
    // Track if this is an existing backend service
    if (originalServiceIds.has(id)) {
      setRemovedServiceIds(prev => [...prev, id]);
    }
    setServices(prev => prev.filter(s => s.id !== id));
  };

  const startEditService = (svc: ServiceItem) => {
    setEditingServiceId(svc.id);
    setNewServiceName(svc.name);
    setNewServiceDesc(svc.description);
    setNewServiceDuration(svc.duration);
    setNewServicePrice(svc.price);
    setNewServiceOnline(svc.availableOnline);
    setShowAddService(true);
  };

  const saveEditedService = () => {
    if (!newServiceName.trim() || !editingServiceId) return;
    setServices(prev =>
      prev.map(s =>
        s.id === editingServiceId
          ? {
              ...s,
              name: newServiceName.trim(),
              description: newServiceDesc.trim(),
              duration: newServiceDuration || '30',
              price: newServicePrice || '0',
              availableOnline: newServiceOnline,
            }
          : s,
      ),
    );
    setEditingServiceId(null);
    setNewServiceName('');
    setNewServiceDesc('');
    setNewServiceDuration('30');
    setNewServicePrice('');
    setNewServiceOnline(true);
    setShowAddService(false);
  };

  const handleSave = async () => {
    if (!salonName.trim()) {
      dialog.alert({ title: 'Required', message: 'Please enter your salon name', variant: 'warning' });
      return;
    }
    if (barbers.length === 0 && staffPayloads.length === 0) {
      dialog.alert({ title: 'Required', message: 'Please add at least one barber. Each barber = one seat.', variant: 'warning' });
      return;
    }
    setSaving(true);
    try {
      // Upload gallery images that are still local file:// URIs
      const uploadedGallery: string[] = [];
      for (const img of galleryImages) {
        if (img.startsWith('file://') || img.startsWith('content://')) {
          try {
            const formData = new FormData();
            formData.append('file', {
              uri: img,
              type: 'image/jpeg',
              name: `gallery_${Date.now()}.jpg`,
            } as any);
            const uploadRes = await apiClient.post('/upload/avatar', formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
            });
            if (uploadRes.data?.url) {
              uploadedGallery.push(uploadRes.data.url);
            }
          } catch {
            // Skip failed uploads
          }
        } else {
          // Already a server path (e.g. /upload/xxx.jpg)
          uploadedGallery.push(img);
        }
      }
      // Use first uploaded image as cover
      const coverImageUrl = uploadedGallery[0] || undefined;
      if (isEditMode) {
        const store = useSalonStore.getState();
        // 1. Update salon details
        await updateSalonApi({
          name: salonName.trim(),
          address: address.trim() || 'Not specified',
          latitude: parseFloat(latitude) || undefined,
          longitude: parseFloat(longitude) || undefined,
          amenities,
          capacity: barbers.length + staffPayloads.length + (ownerActsAsBarber ? 1 : 0),
          queueEnabled,
          ownerActsAsBarber,
          galleryImages: uploadedGallery,
          coverImageUrl,
        });

        // 2. Remove deleted services
        for (const svcId of removedServiceIds) {
          try { await store.removeService(svcId); } catch { /* already removed */ }
        }

        // 3. Remove deleted barbers
        for (const barberId of removedBarberIds) {
          try { await store.removeStaffBarber(barberId); } catch { /* already removed */ }
        }

        // 4. Add newly added services (local IDs are timestamps, not in originalServiceIds)
        for (const svc of services) {
          if (!originalServiceIds.has(svc.id)) {
            await store.addService({
              name: svc.name,
              description: svc.description || undefined,
              durationMinutes: parseInt(svc.duration, 10) || 30,
              price: parseFloat(svc.price) || 0,
              currency: 'INR',
            });
          } else {
            // Update existing service that may have been edited
            await store.updateService(svc.id, {
              name: svc.name,
              description: svc.description || undefined,
              durationMinutes: parseInt(svc.duration, 10) || 30,
              price: parseFloat(svc.price) || 0,
              currency: 'INR',
            });
          }
        }

        // 5. Add newly added barbers (avatars already uploaded in AddBarberScreen)
        for (const staffPayload of staffPayloads) {
          const { editId: _eid, id: _id, ...cleanPayload } = staffPayload;
          await store.addStaffBarber(cleanPayload);
        }

        // 5b. Update modified existing barbers via PATCH
        for (const [barberId, bData] of Object.entries(modifiedBarbers)) {
          await store.updateStaffBarber(barberId, {
            firstName: bData.firstName,
            lastName: bData.lastName || undefined,
            phone: bData.phone || undefined,
            bio: bData.bio || undefined,
            yearsOfExperience: bData.yearsOfExperience || 0,
            specialties: bData.specialties || [],
            workingDays: bData.workingDays || [],
            startTime: bData.startTime,
            endTime: bData.endTime,
            avatarUrl: bData.avatarUrl || undefined,
          });
        }

        // 6. Re-fetch to sync
        await store.fetchMySalon();

        setSaving(false);
        dialog.alert({ title: 'Success', message: 'Salon updated successfully!', variant: 'success' }).then(() => {
          navigation.goBack();
        });
      } else {
        // Create new salon — avatars already uploaded in AddBarberScreen
        await useSalonStore.getState().createSalon({
          name: salonName.trim(),
          address: address.trim() || 'Not specified',
          latitude: parseFloat(latitude) || undefined,
          longitude: parseFloat(longitude) || undefined,
          amenities,
          capacity: staffPayloads.length + (ownerActsAsBarber ? 1 : 0),
          queueEnabled,
          ownerActsAsBarber,
          galleryImages: uploadedGallery,
          coverImageUrl,
          services: services.map(s => ({
            name: s.name,
            description: s.description || undefined,
            durationMinutes: parseInt(s.duration, 10) || 30,
            price: parseFloat(s.price) || 0,
            currency: 'INR',
          })),
          barbers: staffPayloads.map(({ editId, id, ...rest }) => rest),
        });
        setSaving(false);
        navigation.replace('Barber/SalonSuccess');
      }
    } catch (err: any) {
      setSaving(false);
      const apiMsg = err.response?.data?.message;
      const msg = Array.isArray(apiMsg) ? apiMsg.join('\n') : (apiMsg ?? err.message ?? `Failed to ${isEditMode ? 'update' : 'create'} salon`);
      dialog.alert({ title: 'Error', message: msg, variant: 'error' });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          {/* Close button */}
          <Pressable style={styles.closeBtn} onPress={() => navigation.goBack()} android_ripple={null}>
            <CloseIcon size={22} color={colors.textSecondary} />
          </Pressable>

          {/* Hero Header — inside scroll so it scrolls away */}
          <View style={styles.heroHeader}>
            <View style={styles.heroIcon}>
              <ContentCutIcon size={36} color="#FFF" />
            </View>
            <Text style={styles.heroTitle}>{isEditMode ? 'Edit Your Salon' : t('salonSetup.title')}</Text>
            <Text style={styles.heroSubtitle}>
              Let's customize your profile to attract customers and manage bookings efficiently.
            </Text>
          </View>

          {/* ── Salon Details Card ── */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.iconCircleOrange}>
                <StorefrontIcon size={20} color="#F97316" />
              </View>
              <Text style={styles.cardTitle}>{t('salonSetup.basicInfo')}</Text>
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{t('salonSetup.salonName')}</Text>
              <View style={styles.inputRow}>
                <StorefrontIcon size={18} color={colors.textTertiary} />
                <TextInput style={styles.textInput} placeholder="e.g. Luxe Cuts Studio"
                  placeholderTextColor={colors.textTertiary} value={salonName} onChangeText={setSalonName} />
              </View>
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{t('salonSetup.address')}</Text>
              <View style={styles.inputRow}>
                <LocationIcon size={18} color={colors.textTertiary} />
                <TextInput style={styles.textInput} placeholder="Street, City, Zip Code"
                  placeholderTextColor={colors.textTertiary} value={address} onChangeText={setAddress} />
                <Pressable onPress={fetchCurrentLocation} android_ripple={null}>
                  <NearMeIcon size={18} color="#F97316" />
                </Pressable>
              </View>
            </View>

            {/* Coordinates */}
            <View style={{ gap: 8 }}>
              <View style={styles.coordHeader}>
                <Text style={styles.fieldLabel}>COORDINATES</Text>
                <Pressable onPress={fetchCurrentLocation} android_ripple={null}>
                  {fetchingLocation ? (
                    <ActivityIndicator size="small" color="#F97316" />
                  ) : (
                    <LocationIcon size={14} color="#F97316" />
                  )}
                </Pressable>
              </View>
              <View style={styles.coordRow}>
                <View style={styles.coordBox}>
                  <Text style={styles.coordLabel}>Latitude</Text>
                  <TextInput style={styles.coordInput} placeholder="12.9716"
                    placeholderTextColor={colors.textTertiary} value={latitude}
                    onChangeText={setLatitude} keyboardType="numeric" />
                </View>
                <View style={styles.coordBox}>
                  <Text style={styles.coordLabel}>Longitude</Text>
                  <TextInput style={styles.coordInput} placeholder="77.5946"
                    placeholderTextColor={colors.textTertiary} value={longitude}
                    onChangeText={setLongitude} keyboardType="numeric" />
                </View>
              </View>
            </View>
          </View>

          {/* ── Gallery Card ── */}
          <View style={styles.card}>
            <View style={[styles.cardHeaderRow, { justifyContent: 'space-between' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={styles.iconCirclePurple}>
                  <CameraIcon size={20} color="#A855F7" />
                </View>
                <Text style={styles.cardTitle}>{t('salonSetup.gallery')}</Text>
              </View>
              {galleryImages.length < MAX_GALLERY_IMAGES && (
                <Pressable style={styles.uploadBtn} onPress={() => handlePickGalleryImage()} android_ripple={null}>
                  <AddPhotoIcon size={14} color="#F97316" />
                  <Text style={styles.uploadBtnText}>Upload</Text>
                </Pressable>
              )}
            </View>
            <Text style={styles.galleryHint}>Tap to upload photos of your shop interior.</Text>
            {/* 2×2 Gallery Grid */}
            {[0, 1].map(row => (
              <View key={row} style={styles.galleryRow}>
                {[0, 1].map(col => {
                  const idx = row * 2 + col;
                  const imageUri = galleryImages[idx];
                  if (imageUri) {
                    return (
                      <Pressable key={idx} style={styles.gallerySlot} onPress={() => handlePickGalleryImage(idx)} android_ripple={null}>
                        <Image source={{ uri: imageUri }} style={styles.galleryImage} />
                        <Pressable
                          style={styles.galleryDeleteBtn}
                          onPress={() => removeGalleryImage(idx)}
                          android_ripple={null}
                        >
                          <CloseIcon size={12} color="#FFF" />
                        </Pressable>
                      </Pressable>
                    );
                  }
                  // First cell = big "Add Photos", rest = small "Add Photo"
                  if (idx === 0 && galleryImages.length === 0) {
                    return (
                      <Pressable key={idx} style={styles.galleryAdd} onPress={() => handlePickGalleryImage()} android_ripple={null}>
                        <AddPhotoIcon size={28} color={colors.textTertiary} />
                        <Text style={styles.galleryAddText}>{t('salonSetup.addPhotos')}</Text>
                      </Pressable>
                    );
                  }
                  return (
                    <Pressable key={idx} style={styles.galleryEmpty} onPress={() => handlePickGalleryImage()} android_ripple={null}>
                      <View style={styles.galleryEmptyCircle}>
                        <AddIcon size={16} color={colors.textTertiary} />
                      </View>
                      <Text style={styles.galleryEmptyText}>Add Photo</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          {/* ── Amenities Card ── */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.iconCirclePurple}>
                <StarIcon size={20} color="#A855F7" />
              </View>
              <Text style={styles.cardTitle}>{t('salonSetup.amenities')}</Text>
            </View>
            <View style={styles.chipWrap}>
              {AMENITIES.map(a => {
                const active = amenities.includes(a.key);
                return (
                  <Pressable key={a.key} style={[styles.amenityChip, active && styles.amenityChipActive]}
                    onPress={() => toggleAmenity(a.key)} android_ripple={null}>
                    {active && <CheckIcon size={14} color="#4ADE80" />}
                    <Text style={[styles.amenityText, active && styles.amenityTextActive]}>
                      {a.label.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* ── Capacity Card ── */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.iconCirclePurple}>
                <StarIcon size={20} color="#A855F7" />
              </View>
              <Text style={styles.cardTitle}>Capacity</Text>
            </View>
            <View style={styles.capacityBar}>
              <Text style={[styles.capacityLabel, { fontSize: 13, lineHeight: 18, flex: 1, marginRight: 12 }]}>
                Seats = Number of barbers you add below.{"\n"}
                Each barber gets one chair automatically.
              </Text>
              <View style={{ alignItems: 'center', flexShrink: 0 }}>
                <Text style={styles.stepperNum}>{String(barbers.length).padStart(2, '0')}</Text>
                <Text style={{ color: colors.textTertiary, fontSize: 11, marginTop: 2 }}>seats</Text>
              </View>
            </View>
          </View>

          {/* ── Services Card ── */}
          <View style={styles.card}>
            <View style={[styles.cardHeaderRow, { justifyContent: 'space-between' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={styles.iconCirclePurple}>
                  <ContentCutIcon size={20} color="#A855F7" />
                </View>
                <Text style={styles.cardTitle}>{t('salonSetup.services')}</Text>
              </View>
            </View>
            {services.map(svc => (
              <View key={svc.id} style={styles.serviceRow}>
                <View style={styles.serviceCheck}>
                  <CheckIcon size={14} color="#22C55E" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceName}>{svc.name}</Text>
                  <Text style={styles.serviceDetail}>{svc.duration} mins · ₹{svc.price}</Text>
                </View>
                <Pressable onPress={() => startEditService(svc)} android_ripple={null}
                  style={styles.serviceEditBtn}>
                  <EditIcon size={14} color="#22D3EE" />
                </Pressable>
                <Pressable onPress={() => removeService(svc.id)} android_ripple={null}
                  style={styles.serviceDeleteBtn}>
                  <CloseIcon size={16} color={colors.textTertiary} />
                </Pressable>
              </View>
            ))}
            <Pressable style={styles.addServiceBtn}
              onPress={() => { setEditingServiceId(null); setNewServiceName(''); setNewServiceDesc(''); setNewServiceDuration('30'); setNewServicePrice(''); setNewServiceOnline(true); setShowAddService(true); }} android_ripple={null}>
              <AddIcon size={18} color="#22D3EE" />
              <Text style={styles.addServiceBtnText}>{t('salonSetup.addService')}</Text>
            </Pressable>
          </View>

          {/* ── Barbers Card ── */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.iconCirclePurple}>
                <PersonAddIcon size={20} color="#A855F7" />
              </View>
              <Text style={styles.cardTitle}>Barbers Working</Text>
            </View>
            {barbers.length > 0 ? (
              <View style={{ gap: 12 }}>
                {barbers.map(b => (
                  <View key={b.id} style={styles.serviceRow}>
                    <View style={[styles.serviceCheck, { backgroundColor: 'rgba(34,211,238,0.2)' }]}>
                      <PersonAddIcon size={14} color="#22D3EE" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.serviceName}>{b.name}</Text>
                      <Text style={styles.serviceDetail}>
                        {b.specialties.slice(0, 2).join(', ')}{b.phone ? ` · ${b.phone}` : ''}
                      </Text>
                    </View>
                    <Pressable onPress={() => {
                      navigation.navigate(Routes.BARBER.ADD_BARBER, {
                        fromSetup: true,
                        editBarber: b,
                      });
                    }} android_ripple={null} style={styles.serviceEditBtn}>
                      <EditIcon size={14} color="#22D3EE" />
                    </Pressable>
                    <Pressable onPress={() => {
                      // Track removal for edit mode
                      if (isEditMode && originalServiceIds.size > 0) {
                        // Check if it's an existing backend barber (not from staffPayloads)
                        const isExisting = !staffPayloads.some(sp => {
                          const spName = `${sp.firstName}${sp.lastName ? ' ' + sp.lastName : ''}`;
                          return spName === b.name;
                        });
                        if (isExisting) {
                          setRemovedBarberIds(prev => [...prev, b.id]);
                        }
                      }
                      setBarbers(prev => prev.filter(x => x.id !== b.id));
                      setStaffPayloads(prev => {
                        const idx = barbers.findIndex(x => x.id === b.id);
                        return prev.filter((_, i) => i !== idx);
                      });
                    }} android_ripple={null} style={styles.serviceDeleteBtn}>
                      <CloseIcon size={16} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                ))}
                <Pressable style={styles.addServiceBtn}
                  onPress={() => navigation.navigate(Routes.BARBER.ADD_BARBER, { fromSetup: true })} android_ripple={null}>
                  <PersonAddIcon size={16} color="#22D3EE" />
                  <Text style={styles.addServiceBtnText}>Add Another Barber</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <PersonAddIcon size={36} color={colors.inactiveStars} />
                <Text style={styles.emptyTitle}>No barbers added yet</Text>
                <Pressable style={styles.addBarberBtn}
                  onPress={() => navigation.navigate(Routes.BARBER.ADD_BARBER, { fromSetup: true })} android_ripple={null}>
                  <PersonAddIcon size={14} color="#22D3EE" />
                  <Text style={styles.addBarberBtnText}>Add Barber</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* ── Queue Management Card ── */}
          <View style={[styles.card, styles.queueCard]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={styles.iconCircleOrange}>
                <ScheduleIcon size={20} color="#F97316" />
              </View>
              <View>
                <Text style={styles.queueTitle}>Queue Management</Text>
                <Text style={styles.queueDesc}>Optimize waiting times</Text>
              </View>
            </View>
            <Pressable
              style={[styles.toggleTrack, queueEnabled && styles.toggleTrackOn]}
              onPress={() => setQueueEnabled(!queueEnabled)} android_ripple={null}>
              <Animated.View style={[styles.toggleThumb, queueEnabled && styles.toggleThumbOn]} />
            </Pressable>
          </View>

          {/* ── Owner Acts As Barber Card ── */}
          {(
            <View style={[styles.card, styles.queueCard]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <View style={styles.iconCirclePurple}>
                  <ContentCutIcon size={20} color="#A855F7" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.queueTitle}>I Also Cut Hair</Text>
                  <Text style={styles.queueDesc}>Enable if you serve customers yourself</Text>
                </View>
              </View>
              <Pressable
                style={[styles.toggleTrack, ownerActsAsBarber && styles.toggleTrackOn]}
                onPress={() => setOwnerActsAsBarber(!ownerActsAsBarber)} android_ripple={null}>
                <Animated.View style={[styles.toggleThumb, ownerActsAsBarber && styles.toggleThumbOn]} />
              </Pressable>
            </View>
          )}

          <View style={{ height: 110 }} />
        </Animated.View>
      </ScrollView>

      {/* ── Bottom CTA ── */}
      <View style={styles.bottomCta}>
        <Pressable onPress={handleSave} disabled={saving} android_ripple={null}>
          <LinearGradient colors={['#F97316', '#FB923C']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveCta}>
            {saving ? <ActivityIndicator color="#FFF" /> : (
              <>
                <ContentCutIcon size={20} color="#FFF" />
                <Text style={styles.saveCtaText}>{isEditMode ? 'Update Salon' : t('salonSetup.save')}</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </View>

      {/* ════ Add Service Modal ════ */}
      <Modal visible={showAddService} transparent animationType="none" statusBarTranslucent
        onRequestClose={() => setShowAddService(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setShowAddService(false)} />
          <Animated.View style={[
            styles.modalSheet,
            {
              transform: [{ translateY: modalSlideAnim }],
              height: Math.min(SCREEN_HEIGHT - kbHeight - 80, 580),
              marginBottom: kbHeight,
            },
          ]}>
            {/* Close button */}
            <Pressable style={styles.modalClose} onPress={() => setShowAddService(false)} android_ripple={null}>
              <CloseIcon size={18} color={colors.textTertiary} />
            </Pressable>

            <Text style={styles.modalTitle}>{editingServiceId ? 'Edit Service' : 'Add New Service'}</Text>

            <ScrollView
              style={{ flex: 1 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
              contentContainerStyle={{ gap: 20, paddingBottom: 8 }}
            >
              {/* Service Name */}
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>SERVICE NAME</Text>
                <View style={styles.modalInputRow}>
                  <ContentCutIcon size={18} color={colors.textTertiary} />
                  <TextInput style={styles.modalInput} placeholder="e.g. Kids Haircut"
                    placeholderTextColor={colors.textTertiary} value={newServiceName}
                    onChangeText={setNewServiceName} />
                </View>
              </View>

              {/* Description */}
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>
                  DESCRIPTION <Text style={styles.modalOptional}>(Optional)</Text>
                </Text>
                <TextInput style={styles.modalTextarea} placeholder="Styling for children aged 12 and under."
                  placeholderTextColor={colors.textTertiary} value={newServiceDesc}
                  onChangeText={setNewServiceDesc} multiline numberOfLines={2} />
              </View>

              {/* Duration + Price row */}
              <View style={styles.modalRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalLabel}>DURATION</Text>
                  <View style={styles.modalInputRow}>
                    <ScheduleIcon size={18} color={colors.textTertiary} />
                    <TextInput style={styles.modalInput} placeholder="30 mins"
                      placeholderTextColor={colors.textTertiary} value={newServiceDuration}
                      onChangeText={setNewServiceDuration} keyboardType="numeric" />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalLabel}>PRICE</Text>
                  <View style={styles.modalInputRow}>
                    <Text style={styles.rupeeSign}>₹</Text>
                    <TextInput style={styles.modalInput} placeholder="200"
                      placeholderTextColor={colors.textTertiary} value={newServicePrice}
                      onChangeText={setNewServicePrice} keyboardType="numeric" />
                  </View>
                </View>
              </View>

              {/* Available Online toggle */}
              <View style={styles.onlineRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View style={styles.onlineIcon}>
                    <NearMeIcon size={18} color="#22D3EE" />
                  </View>
                  <View>
                    <Text style={styles.onlineTitle}>{t('salonSetup.onlineBooking')}</Text>
                    <Text style={styles.onlineDesc}>Show on booking page</Text>
                  </View>
                </View>
                <Pressable style={[styles.miniToggle, newServiceOnline && styles.miniToggleOn]}
                  onPress={() => setNewServiceOnline(!newServiceOnline)} android_ripple={null}>
                  <Animated.View style={[styles.miniThumb, newServiceOnline && styles.miniThumbOn]} />
                </Pressable>
              </View>

              {/* Save & Cancel */}
              <View style={{ gap: 8, marginBottom: 8 }}>
                <Pressable onPress={editingServiceId ? saveEditedService : addService} android_ripple={null}>
                  <LinearGradient colors={['#06B6D4', '#3B82F6']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.modalCta}>
                    <Text style={styles.modalCtaText}>{editingServiceId ? 'Update Service' : 'Save Service'}</Text>
                  </LinearGradient>
                </Pressable>
                <Pressable onPress={() => { setShowAddService(false); setEditingServiceId(null); }} android_ripple={null}>
                  <Text style={styles.modalCancel}>{t('common.cancel')}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  closeBtn: {
    position: 'absolute', top: 12, left: 0, zIndex: 10,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.subtleBg,
    alignItems: 'center', justifyContent: 'center',
  },
  heroHeader: {
    alignItems: 'center', paddingTop: 24, paddingBottom: 24, paddingHorizontal: 24,
  },
  heroIcon: {
    width: 64, height: 64, borderRadius: 16, backgroundColor: '#F97316',
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
    shadowColor: '#F97316', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 20, elevation: 8,
  },
  heroTitle: {
    fontSize: 28, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5, marginBottom: 10,
  },
  heroSubtitle: {
    fontSize: 13, fontWeight: '400', color: colors.textTertiary,
    textAlign: 'center', lineHeight: 20, maxWidth: 300,
  },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 48 },

  // ── Cards ──
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: 24, padding: 20, gap: 16,
    borderWidth: 1, borderColor: colors.subtleBg, marginBottom: 16,
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  iconCircleOrange: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(249, 115, 22, 0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  iconCirclePurple: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(168, 85, 247, 0.2)',
    alignItems: 'center', justifyContent: 'center',
  },

  // ── Fields ──
  fieldGroup: { gap: 6 },
  fieldLabel: {
    fontSize: 10, fontWeight: '800', color: colors.textTertiary,
    letterSpacing: 1.2, paddingLeft: 4,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.inputBg, borderRadius: 16,
    height: 52, paddingHorizontal: 16, gap: 12,
  },
  textInput: { flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '500' },

  // ── Coordinates ──
  coordHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  coordRow: { flexDirection: 'row', gap: 12 },
  coordBox: {
    flex: 1, backgroundColor: colors.inputBg, borderRadius: 16,
    padding: 12, gap: 4,
  },
  coordLabel: {
    fontSize: 10, fontWeight: '800', color: colors.textTertiary,
    letterSpacing: 0.5,
  },
  coordInput: { color: colors.textPrimary, fontSize: 14, fontWeight: '600', fontFamily: 'monospace', padding: 0 },

  // ── Gallery ──
  galleryHint: { fontSize: 12, color: colors.textTertiary, paddingLeft: 4, marginTop: -8 },
  uploadBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  uploadBtnText: { fontSize: 12, fontWeight: '600', color: '#F97316' },
  galleryRow: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12,
  },
  gallerySlot: {
    width: '48%', aspectRatio: 1,
    borderRadius: 16, overflow: 'hidden', backgroundColor: colors.inputBg,
  },
  galleryImage: { width: '100%', height: '100%', borderRadius: 16 },
  galleryDeleteBtn: {
    position: 'absolute', top: 6, right: 6,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.8)',
    alignItems: 'center', justifyContent: 'center',
  },
  galleryAdd: {
    width: '48%', aspectRatio: 1,
    borderRadius: 16, backgroundColor: colors.subtleBg,
    borderWidth: 2, borderStyle: 'dashed', borderColor: colors.subtleFill,
    alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  galleryAddText: { fontSize: 10, fontWeight: '600', color: colors.textTertiary },
  galleryEmpty: {
    width: '48%', aspectRatio: 1,
    borderRadius: 16, borderWidth: 2, borderStyle: 'dashed',
    borderColor: colors.subtleBorder, backgroundColor: colors.subtleBg,
    alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  galleryEmptyCircle: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.subtleBg,
    alignItems: 'center', justifyContent: 'center',
  },
  galleryEmptyText: { fontSize: 10, fontWeight: '500', color: colors.textTertiary },

  // ── Amenities ──
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  amenityChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 9999, backgroundColor: colors.inputBg,
    borderWidth: 1, borderColor: colors.subtleBorder,
    opacity: 0.6,
  },
  amenityChipActive: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
    borderColor: 'rgba(74, 222, 128, 0.3)', opacity: 1,
  },
  amenityText: { fontSize: 12, fontWeight: '600', color: colors.textTertiary },
  amenityTextActive: { color: '#4ADE80', fontWeight: '700' },

  // ── Capacity ──
  capacityBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.inputBg, borderRadius: 16, padding: 16,
  },
  capacityLabel: { fontSize: 14, fontWeight: '500', color: colors.textTertiary },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepperBtnGray: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: colors.subtleBorder,
    alignItems: 'center', justifyContent: 'center',
  },
  stepperBtnOrange: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#F97316',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#F97316', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  stepperNum: {
    fontSize: 20, fontWeight: '800', color: colors.textPrimary,
    fontFamily: 'monospace', minWidth: 32, textAlign: 'center',
  },

  // ── Services ──
  serviceRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.inputBg, borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: colors.subtleBg,
  },
  serviceCheck: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  serviceName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  serviceDetail: { fontSize: 10, fontWeight: '500', color: colors.textTertiary, marginTop: 2 },
  serviceDeleteBtn: { padding: 8, borderRadius: 16 },
  serviceEditBtn: { padding: 8, borderRadius: 16 },
  addServiceBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 16,
    borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(34, 211, 238, 0.3)',
  },
  addServiceBtnText: { fontSize: 14, fontWeight: '600', color: '#22D3EE' },

  // ── Barbers ──
  emptyState: {
    alignItems: 'center', justifyContent: 'center', paddingVertical: 24, gap: 8,
    borderRadius: 16, backgroundColor: colors.subtleBg,
    borderWidth: 1, borderStyle: 'dashed', borderColor: colors.subtleBorder,
  },
  emptyTitle: { fontSize: 14, fontWeight: '500', color: colors.textTertiary },
  addBarberBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 20, paddingVertical: 8,
    borderRadius: 9999, backgroundColor: 'rgba(34, 211, 238, 0.1)', marginTop: 8,
  },
  addBarberBtnText: { fontSize: 13, fontWeight: '600', color: '#22D3EE' },

  // ── Queue ──
  queueCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  queueTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  queueDesc: { fontSize: 10, fontWeight: '500', color: colors.textTertiary, marginTop: 2 },
  toggleTrack: {
    width: 48, height: 28, borderRadius: 14,
    backgroundColor: colors.subtleFill, padding: 3, justifyContent: 'center',
  },
  toggleTrackOn: { backgroundColor: '#F97316' },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
  toggleThumbOn: { backgroundColor: '#FFF', alignSelf: 'flex-end' as const },

  // ── Bottom CTA ──
  bottomCta: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 16, paddingBottom: 32, paddingTop: 24,
    backgroundColor: colors.modalCardBg,
  },
  saveCta: {
    height: 56, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: '#F97316', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
  },
  saveCtaText: { fontSize: 17, fontWeight: '800', color: '#FFF' },

  // ════ Modal Styles ════
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.modalCardBg,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    padding: 24,
    borderWidth: 1, borderColor: colors.subtleFill,
  },
  modalClose: {
    position: 'absolute', top: 20, right: 20, zIndex: 10,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.subtleBg,
    alignItems: 'center', justifyContent: 'center',
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, textAlign: 'center' },
  modalField: { gap: 6 },
  modalLabel: {
    fontSize: 10, fontWeight: '800', color: colors.textTertiary,
    letterSpacing: 1.2, paddingLeft: 4,
  },
  modalOptional: { fontWeight: '400', color: colors.divider },
  modalInputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.inputBg, borderRadius: 16,
    height: 48, paddingHorizontal: 16,
  },
  modalInput: { flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '500' },
  modalTextarea: {
    backgroundColor: colors.inputBg, borderRadius: 16,
    padding: 16, color: colors.textPrimary, fontSize: 14, fontWeight: '500',
    minHeight: 64, textAlignVertical: 'top',
  },
  modalRow: { flexDirection: 'row', gap: 12 },
  rupeeSign: { fontSize: 18, fontWeight: '500', color: colors.textTertiary },
  onlineRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.inputBg, borderRadius: 16, padding: 14,
  },
  onlineIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(34, 211, 238, 0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  onlineTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  onlineDesc: { fontSize: 10, fontWeight: '500', color: colors.textTertiary },
  miniToggle: {
    width: 44, height: 24, borderRadius: 12,
    backgroundColor: colors.subtleFill, padding: 2, justifyContent: 'center',
  },
  miniToggleOn: { backgroundColor: '#06B6D4' },
  miniThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  miniThumbOn: { backgroundColor: '#FFF', alignSelf: 'flex-end' as const },
  modalCta: {
    height: 56, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: '#06B6D4', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
  },
  modalCtaText: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  modalCancel: {
    fontSize: 14, fontWeight: '600', color: colors.textTertiary,
    textAlign: 'center', paddingVertical: 8,
  },
});
