// ════════════════════════════════════════════════════════════
//  Check-in Verification Screen
//  Two modes: QR Scanner (real camera) & Manual OTP entry
//  Matches Stitch check-in_verification_screen_1 & _2 designs
// ════════════════════════════════════════════════════════════

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  Animated,
  Easing,
  Dimensions,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Camera, CameraType } from 'react-native-camera-kit';
import { useTheme } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
import { useTranslation } from '../../i18n';
import { Routes } from '../../navigation/routes';
import { useServiceTimerStore } from '../../stores';
import { useQueueStore } from '../../stores/queue.store';
import { useSalonStore } from '../../stores/salon.store';
import { QueueEntryStatus } from '@quick-cuts/shared';
import { generateCheckInOtp } from '../../utils/checkInOtp';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Icons ────────────────────────────────────────────────

const BackIcon = ({ size = 24, color = 'rgba(255,255,255,0.8)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill={color} />
  </Svg>
);

const CloseIcon = ({ size = 24, color = 'rgba(255,255,255,0.8)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill={color} />
  </Svg>
);

const QrScanIcon = ({ size = 20, color = 'currentColor' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.5 6.5v3h-3v-3h3M11 5H5v6h6V5zm-1.5 9.5v3h-3v-3h3M11 13H5v6h6v-6zm6.5-6.5v3h-3v-3h3M19 5h-6v6h6V5zm-6 8h1.5v1.5H13V13zm1.5 1.5H16V16h-1.5v-1.5zM16 13h1.5v1.5H16V13zm-3 3h1.5v1.5H13V16zm1.5 1.5H16V19h-1.5v-1.5zM16 16h1.5v1.5H16V16zm1.5-1.5H19V16h-1.5v-1.5zm0 3H19V19h-1.5v-1.5zM22 7h-2V4h-3V2h5v5zm-2 15h-3v-2h3v-3h2v5h-2zM2 22h5v-2H4v-3H2v5zM2 2v5h2V4h3V2H2z" fill={color} />
  </Svg>
);

const PinIcon = ({ size = 20, color = 'currentColor' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM12 17c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1s3.1 1.39 3.1 3.1v2z" fill={color} />
  </Svg>
);

const ScissorsIcon = ({ size = 16, color = 'rgba(148,163,184,1)' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3h-3z" fill={color} />
  </Svg>
);

const CheckCircleIcon = ({ size = 24, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill={color} />
  </Svg>
);

const BackspaceIcon = ({ size = 28, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-3 12.59L17.59 17 14 13.41 10.41 17 9 15.59 12.59 12 9 8.41 10.41 7 14 10.59 17.59 7 19 8.41 15.41 12 19 15.59z" fill={color} />
  </Svg>
);

// ─── Types ────────────────────────────────────────────────

type VerificationMode = 'qr' | 'otp';

interface CustomerParam {
  id: string;
  customerName: string;
  service: string;
  duration: string;
  avatarUrl: string;
  phoneLastDigits?: string;
  queueEntryId?: string;
  type?: string;
}

// ─── Component ────────────────────────────────────────────

const CheckInVerificationScreen = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: { customer: CustomerParam } }, 'params'>>();

  const rawCustomer = route.params?.customer;
  const customer: CustomerParam = {
    id: rawCustomer?.id ?? '1',
    customerName: rawCustomer?.customerName ?? 'Customer',
    service: rawCustomer?.service ?? 'Haircut',
    duration: rawCustomer?.duration ?? '30 min',
    avatarUrl: rawCustomer?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(rawCustomer?.customerName || 'Customer')}&background=1a3a3f&color=3cbcb0&size=150`,
    phoneLastDigits: rawCustomer?.phoneLastDigits ?? '',
    queueEntryId: rawCustomer?.queueEntryId,
    type: rawCustomer?.type,
  };

  const [mode, setMode] = useState<VerificationMode>('qr');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [qrScanned, setQrScanned] = useState(false);

  const styles = useMemo(() => createStyles(colors), [colors]);
  const qrStyles = useMemo(() => createQrStyles(colors), [colors]);
  const otpStyles = useMemo(() => createOtpStyles(colors), [colors]);

  // Scan-line animation
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ─── Camera Permission ────────────────────────────────

  useEffect(() => {
    const requestCameraPermission = async () => {
      if (Platform.OS === 'android') {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.CAMERA,
            {
              title: 'Camera Permission',
              message: 'Quick Cuts needs camera access to scan QR codes for customer check-in.',
              buttonPositive: 'Allow',
              buttonNegative: 'Deny',
            },
          );
          setHasCameraPermission(granted === PermissionsAndroid.RESULTS.GRANTED);
        } catch (err) {
          console.warn('Camera permission error:', err);
          setHasCameraPermission(false);
        }
      } else {
        // iOS — CameraKit handles permission internally
        setHasCameraPermission(true);
      }
    };
    requestCameraPermission();
  }, []);

  // ─── Animations ───────────────────────────────────────

  useEffect(() => {
    if (mode === 'qr') {
      const scanLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(scanLineAnim, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(scanLineAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      );
      scanLoop.start();

      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      );
      pulseLoop.start();

      return () => {
        scanLoop.stop();
        pulseLoop.stop();
      };
    }
  }, [mode, scanLineAnim, pulseAnim]);

  // ─── Navigate to Timer ────────────────────────────────

  const navigateToTimer = useCallback(() => {
    const entryId = customer.queueEntryId || customer.id;
    // Derive barberId from the queue entry in store
    const queueEntry = useQueueStore.getState().entries.find(e => e.id === entryId);
    const barberId = queueEntry?.barberId || 'unknown';

    // Block if this barber already has someone IN_CHAIR
    const barberBusy = useQueueStore.getState().entries.some(
      e => e.barberId === barberId && e.status === QueueEntryStatus.IN_CHAIR && e.id !== entryId,
    );
    if (barberBusy) {
      dialog.alert({
        title: 'Barber Busy',
        message: 'This barber is currently serving another customer. Please wait until the current service is completed before starting a new one.',
        variant: 'warning',
      });
      return;
    }

    // Mark queue entry as IN_CHAIR (optimistic + API)
    const salonId = useSalonStore.getState().salon?.id;
    if (salonId) {
      useQueueStore.getState().apiStartService(salonId, entryId);
    } else {
      useQueueStore.getState().updateEntryStatus(entryId, QueueEntryStatus.IN_CHAIR);
    }

    // Start per-entry timer BEFORE navigating so it persists across screens
    useServiceTimerStore.getState().startTimer(entryId, barberId, {
      id: customer.id,
      customerName: customer.customerName,
      service: customer.service,
      duration: customer.duration,
      avatarUrl: customer.avatarUrl,
      queueEntryId: entryId,
      type: customer.type as any,
    });

    (navigation as any).replace(Routes.BARBER.SERVICE_TIMER, {
      entryId,
      customer: {
        id: customer.id,
        customerName: customer.customerName,
        service: customer.service,
        duration: customer.duration,
        avatarUrl: customer.avatarUrl,
      },
    });
  }, [navigation, customer, dialog]);

  // ─── OTP Handlers ─────────────────────────────────────

  const activeIndex = otpDigits.findIndex(d => d === '');
  const isOtpComplete = otpDigits.every(d => d !== '');

  const handleKeyPress = useCallback((key: string) => {
    if (key === 'backspace') {
      setOtpDigits(prev => {
        const copy = [...prev];
        let lastFilled = -1;
        for (let i = 3; i >= 0; i--) {
          if (copy[i] !== '') { lastFilled = i; break; }
        }
        if (lastFilled >= 0) copy[lastFilled] = '';
        return copy;
      });
    } else {
      setOtpDigits(prev => {
        const copy = [...prev];
        const idx = copy.findIndex(d => d === '');
        if (idx >= 0) copy[idx] = key;
        return copy;
      });
    }
  }, []);

  // ─── QR Code Scanned ─────────────────────────────────

  const handleQrRead = useCallback((event: any) => {
    if (qrScanned || isVerifying) return;
    const value = event?.nativeEvent?.codeStringValue || event?.codeStringValue || '';
    if (value) {
      setQrScanned(true);
      setIsVerifying(true);

      // Extract OTP from the QR code URL: quickcuts://checkin?otp=XXXX&...
      const expectedOtp = generateCheckInOtp(customer.queueEntryId || customer.id);
      let scannedOtp = '';
      try {
        const otpMatch = value.match(/[?&]otp=(\d+)/);
        if (otpMatch) {
          scannedOtp = otpMatch[1];
        }
      } catch { /* ignore parse errors */ }

      setTimeout(async () => {
        setIsVerifying(false);
        if (scannedOtp === expectedOtp) {
          navigateToTimer();
        } else {
          setQrScanned(false); // allow re-scan
          await dialog.alert({
            title: 'Invalid QR Code',
            message: 'This QR code does not match the customer\'s check-in code. Please ask the customer to show their QR code from the app.',
            variant: 'error',
          });
        }
      }, 800);
    }
  }, [qrScanned, isVerifying, navigateToTimer, customer, dialog]);

  // ─── Verify OTP ───────────────────────────────────────

  const handleVerifyOtp = useCallback(() => {
    if (!isOtpComplete) {
      dialog.alert({ title: 'Incomplete OTP', message: 'Please enter all 4 digits.', variant: 'warning' });
      return;
    }

    const enteredOtp = otpDigits.join('');
    const expectedOtp = generateCheckInOtp(customer.queueEntryId || customer.id);
    setIsVerifying(true);

    setTimeout(async () => {
      if (enteredOtp === expectedOtp) {
        setIsVerifying(false);
        navigateToTimer();
      } else {
        setIsVerifying(false);
        await dialog.alert({
          title: t('checkIn.invalid'),
          message: 'The code you entered is incorrect. Please try again.',
          variant: 'error',
        });
        setOtpDigits(['', '', '', '']);
      }
    }, 1000);
  }, [isOtpComplete, otpDigits, navigateToTimer, dialog, t]);

  // ─── Confirm QR Check-in (manual button) ──────────────

  const handleConfirmQr = useCallback(() => {
    if (isVerifying) return;
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      navigateToTimer();
    }, 1000);
  }, [isVerifying, navigateToTimer]);

  // ─── Render QR Scanner Tab ────────────────────────────

  const renderQrScanner = () => {
    const scanBoxSize = SCREEN_WIDTH * 0.6;
    const translateY = scanLineAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, scanBoxSize - 4],
    });

    return (
      <View style={qrStyles.container}>
        {/* Camera viewport */}
        <View style={qrStyles.cameraView}>
          {hasCameraPermission ? (
            <Camera
              style={StyleSheet.absoluteFill}
              cameraType={CameraType.Back}
              scanBarcode={true}
              onReadCode={handleQrRead}
              showFrame={false}
              laserColor="transparent"
              frameColor="transparent"
            />
          ) : (
            <View style={qrStyles.noCameraView}>
              <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
                <Path d="M12 15.2q1.3 0 2.2-.9t.9-2.2q0-1.3-.9-2.2t-2.2-.9q-1.3 0-2.2.9t-.9 2.2q0 1.3.9 2.2t2.2.9Zm-9 4.8q-.825 0-1.413-.587Q1 18.825 1 18V7q0-.825.587-1.412Q2.175 5 3 5h3.15L8 3h8l1.85 2H21q.825 0 1.413.588Q23 6.175 23 7v11q0 .825-.587 1.413Q21.825 20 21 20Z" fill={colors.textTertiary} />
              </Svg>
              <Text style={qrStyles.noCameraText}>Camera permission required</Text>
              <Text style={qrStyles.noCameraHint}>Enable camera in app settings</Text>
            </View>
          )}

          {/* Overlay with scan frame */}
          <View style={qrStyles.cameraOverlay} pointerEvents="none">
            {/* Scan box with corner brackets */}
            <Animated.View style={[qrStyles.scanBox, { width: scanBoxSize, height: scanBoxSize, transform: [{ scale: pulseAnim }] }]}>
              <View style={qrStyles.scanInner} />
              <View style={[qrStyles.corner, qrStyles.cornerTL]} />
              <View style={[qrStyles.corner, qrStyles.cornerTR]} />
              <View style={[qrStyles.corner, qrStyles.cornerBL]} />
              <View style={[qrStyles.corner, qrStyles.cornerBR]} />

              {/* Scan line */}
              <Animated.View style={[qrStyles.scanLine, { transform: [{ translateY }] }]}>
                <LinearGradient
                  colors={['transparent', 'rgba(6,208,249,0.6)', 'transparent']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={qrStyles.scanLineGradient}
                />
              </Animated.View>
            </Animated.View>

            {/* Instruction pill */}
            <View style={qrStyles.instructionPill}>
              <Text style={qrStyles.instructionText}>
                {qrScanned ? t('checkIn.verified') : t('checkIn.scanInstruction')}
              </Text>
            </View>
          </View>
        </View>

        {/* Confirm button */}
        <TouchableOpacity
          style={qrStyles.confirmButton}
          activeOpacity={0.85}
          onPress={handleConfirmQr}
          disabled={isVerifying}
        >
          <LinearGradient
            colors={['#06d0f9', '#04a0bf']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={qrStyles.confirmGradient}
          >
            <Text style={qrStyles.confirmText}>
              {isVerifying ? 'Verifying...' : t('checkIn.verifyBtn')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  };

  // ─── Render OTP Tab ───────────────────────────────────

  const renderOtpEntry = () => (
    <View style={otpStyles.container}>
      <Text style={otpStyles.title}>{t('checkIn.enterPin')}</Text>

      {/* OTP boxes */}
      <View style={otpStyles.boxRow}>
        {otpDigits.map((digit, i) => {
          const isActive = i === activeIndex;
          return (
            <View
              key={i}
              style={[otpStyles.box, isActive && otpStyles.boxActive]}
            >
              {digit ? (
                <Text style={otpStyles.boxDigit}>{digit}</Text>
              ) : isActive ? (
                <Animated.View style={otpStyles.cursor} />
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Hint */}
      <Text style={otpStyles.hint}>
        {t('checkIn.pinInstruction')}
        {customer.phoneLastDigits ? ` ending in **${customer.phoneLastDigits}` : ''}
      </Text>
      {/* Number keypad */}
      <View style={otpStyles.keypad}>
        {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', 'backspace']].map((row, ri) => (
          <View key={ri} style={otpStyles.keypadRow}>
            {row.map((k, ki) =>
              k === '' ? (
                <View key={ki} style={otpStyles.keyBtn} />
              ) : k === 'backspace' ? (
                <TouchableOpacity key={ki} style={otpStyles.keyBtn} onPress={() => handleKeyPress('backspace')} activeOpacity={0.6}>
                  <BackspaceIcon size={28} color={colors.textPrimary} />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity key={ki} style={otpStyles.keyBtn} onPress={() => handleKeyPress(k)} activeOpacity={0.6}>
                  <Text style={otpStyles.keyText}>{k}</Text>
                </TouchableOpacity>
              ),
            )}
          </View>
        ))}
      </View>

      {/* Verify button */}
      <TouchableOpacity
        style={[otpStyles.verifyButton, !isOtpComplete && otpStyles.verifyButtonDisabled]}
        activeOpacity={0.85}
        onPress={handleVerifyOtp}
        disabled={isVerifying || !isOtpComplete}
      >
        <LinearGradient
          colors={isOtpComplete ? ['#06d0f9', '#04a0bf'] : ['rgba(6,208,249,0.3)', 'rgba(4,160,191,0.3)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={otpStyles.verifyGradient}
        >
          <Text style={[otpStyles.verifyText, !isOtpComplete && { color: 'rgba(0,0,0,0.4)' }]}>
            {isVerifying ? 'Verifying...' : t('checkIn.verifyBtn')}
          </Text>
          {!isVerifying && isOtpComplete && <CheckCircleIcon size={22} color="#000" />}
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  // ─── Main Render ──────────────────────────────────────

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDarkAlt} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          {mode === 'qr' ? <BackIcon color={colors.textPrimary} /> : <CloseIcon color={colors.textPrimary} />}
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('checkIn.title')}</Text>
        <View style={styles.headerBtn} />
      </View>

      {/* Customer Info Card */}
      <View style={styles.customerCard}>
        <View style={styles.avatarWrap}>
          <Image source={{ uri: customer.avatarUrl || undefined }} style={styles.avatar} />
          <View style={styles.onlineDot} />
        </View>
        <View style={styles.customerInfo}>
          <Text style={styles.customerName}>{customer.customerName}</Text>
          <View style={styles.serviceRow}>
            <ScissorsIcon size={14} color={colors.textMuted as string} />
            <Text style={styles.serviceText}>{customer.service} • {customer.duration}</Text>
          </View>
        </View>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabSwitcher}>
        <View style={[styles.tabIndicator, mode === 'otp' && styles.tabIndicatorRight]} />
        <TouchableOpacity style={styles.tab} onPress={() => { setMode('qr'); setQrScanned(false); }} activeOpacity={0.8}>
          <QrScanIcon size={20} color={mode === 'qr' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, mode === 'qr' && styles.tabTextActive]}>
            {t('checkIn.scanQR')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => setMode('otp')} activeOpacity={0.8}>
          <PinIcon size={20} color={mode === 'otp' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, mode === 'otp' && styles.tabTextActive]}>
            {t('checkIn.enterPin')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {mode === 'qr' ? renderQrScanner() : renderOtpEntry()}
    </View>
  );
};

export default CheckInVerificationScreen;

// ═══════════════════════════════════════════════════════════
//  Styles
// ═══════════════════════════════════════════════════════════

const createStyles = (colors: ReturnType<typeof import('../../hooks/useTheme').useTheme>['colors']) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgDarkAlt,
  },
  // ─── Header ──────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: 0.3,
  },
  // ─── Customer Card ───────
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    backgroundColor: colors.subtleBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.subtleBorder,
    gap: 16,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: colors.subtleFill,
  },
  onlineDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22c55e',
    borderWidth: 3,
    borderColor: colors.subtleBorder,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  serviceText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  // ─── Tab Switcher ────────
  tabSwitcher: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 20,
    backgroundColor: colors.subtleBg,
    borderRadius: 9999,
    padding: 6,
    position: 'relative',
  },
  tabIndicator: {
    position: 'absolute',
    left: 6,
    top: 6,
    bottom: 6,
    width: '48.5%',
    backgroundColor: colors.subtleFill,
    borderRadius: 9999,
  },
  tabIndicatorRight: {
    left: undefined as any,
    right: 6,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    zIndex: 10,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});

// ─── QR Scanner Styles ────────────────────────────────────

const createQrStyles = (colors: ReturnType<typeof import('../../hooks/useTheme').useTheme>['colors']) => StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    gap: 20,
    paddingBottom: 32,
  },
  cameraView: {
    flex: 1,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.subtleFill,
    backgroundColor: colors.bgDarkAlt,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  noCameraView: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bgDarkAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noCameraText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 12,
  },
  noCameraHint: {
    color: colors.textTertiary,
    fontSize: 12,
    marginTop: 4,
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBox: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanInner: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.subtleBg,
    borderRadius: 16,
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#06d0f9',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 12,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 12,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 12,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 12,
  },
  scanLine: {
    position: 'absolute',
    top: 0,
    left: 8,
    right: 8,
    height: 3,
  },
  scanLineGradient: {
    flex: 1,
    borderRadius: 2,
  },
  instructionPill: {
    position: 'absolute',
    bottom: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 9999,
  },
  instructionText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  confirmButton: {
    height: 56,
    borderRadius: 9999,
    overflow: 'hidden',
    shadowColor: 'rgba(6,208,249,0.25)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 8,
  },
  confirmGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
});

// ─── OTP Styles ───────────────────────────────────────────

const createOtpStyles = (colors: ReturnType<typeof import('../../hooks/useTheme').useTheme>['colors']) => StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 20,
    marginTop: 4,
  },
  boxRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 16,
  },
  box: {
    flex: 1,
    maxWidth: 64,
    aspectRatio: 1,
    backgroundColor: colors.inputBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    borderWidth: 2,
    borderColor: 'rgba(6,208,249,0.5)',
    shadowColor: 'rgba(6,208,249,0.15)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 5,
  },
  boxDigit: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.primary,
  },
  cursor: {
    width: 2,
    height: 32,
    backgroundColor: colors.primary,
    borderRadius: 1,
    opacity: 0.8,
  },
  hint: {
    marginTop: 16,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  // ─── Keypad ──────────────
  keypad: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 16,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 24,
  },
  keyBtn: {
    flex: 1,
    height: 56,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 26,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  // ─── Verify Button ──────
  verifyButton: {
    height: 56,
    borderRadius: 9999,
    overflow: 'hidden',
    shadowColor: 'rgba(6,208,249,0.25)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 8,
  },
  verifyButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  verifyGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  verifyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
});
