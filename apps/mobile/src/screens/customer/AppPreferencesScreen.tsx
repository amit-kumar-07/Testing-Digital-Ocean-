// ════════════════════════════════════════════════════════════
//  Customer App Preferences
//  Theme, language, general settings, about
// ════════════════════════════════════════════════════════════

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  Switch,
  Share,
  Linking,
  Platform,
  Vibration,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path, Circle as SvgCircle } from 'react-native-svg';
import { useTheme, type ThemeColors } from '../../hooks/useTheme';
import { useDialog } from '../../contexts/DialogContext';
import { useThemeStore, LANGUAGES, type AppLanguage } from '../../stores/theme.store';
import { useTranslation } from '../../i18n';
import { ArrowBackIcon, ChevronRightIcon } from '../../components/Icons';
import { colors as defaultColors } from '../../theme';

// ─── Storage Keys ──────────────────────────────────────────
const PREF_KEYS = {
  NOTIF_SOUND: '@pref_notification_sound',
  HAPTIC: '@pref_haptic_feedback',
};

// ─── Links ─────────────────────────────────────────────────
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.quickcuts.app';
const APP_STORE_URL = 'itms-apps://apps.apple.com/app/id000000000';
const TERMS_URL = 'https://www.quickcuts.shop/#terms-and-conditions';
const PRIVACY_URL = 'https://www.quickcuts.shop/#PrivacyPolicy';
const APP_VERSION = '2.4.0';
const BUILD_NUMBER = '392';

// ─── SVG Icons (Material Symbols 400 24dp) ─────────────────

const SunIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 7C9.24 7 7 9.24 7 12C7 14.76 9.24 17 12 17C14.76 17 17 14.76 17 12C17 9.24 14.76 7 12 7ZM2 13H4C4.55 13 5 12.55 5 12C5 11.45 4.55 11 4 11H2C1.45 11 1 11.45 1 12C1 12.55 1.45 13 2 13ZM20 13H22C22.55 13 23 12.55 23 12C23 11.45 22.55 11 22 11H20C19.45 11 19 11.45 19 12C19 12.55 19.45 13 20 13ZM11 2V4C11 4.55 11.45 5 12 5C12.55 5 13 4.55 13 4V2C13 1.45 12.55 1 12 1C11.45 1 11 1.45 11 2ZM11 20V22C11 22.55 11.45 23 12 23C12.55 23 13 22.55 13 22V20C13 19.45 12.55 19 12 19C11.45 19 11 19.45 11 20ZM5.99 4.58C5.6 4.19 4.96 4.19 4.58 4.58C4.19 4.97 4.19 5.61 4.58 5.99L5.64 7.05C6.03 7.44 6.67 7.44 7.05 7.05C7.43 6.66 7.44 6.02 7.05 5.64L5.99 4.58ZM18.36 16.95C17.97 16.56 17.33 16.56 16.95 16.95C16.56 17.34 16.56 17.98 16.95 18.36L18.01 19.42C18.4 19.81 19.04 19.81 19.42 19.42C19.81 19.03 19.81 18.39 19.42 18.01L18.36 16.95ZM19.42 5.99C19.81 5.6 19.81 4.96 19.42 4.58C19.03 4.19 18.39 4.19 18.01 4.58L16.95 5.64C16.56 6.03 16.56 6.67 16.95 7.05C17.34 7.43 17.98 7.44 18.36 7.05L19.42 5.99ZM7.05 18.36C7.44 17.97 7.44 17.33 7.05 16.95C6.66 16.56 6.02 16.56 5.64 16.95L4.58 18.01C4.19 18.4 4.19 19.04 4.58 19.42C4.97 19.81 5.61 19.81 5.99 19.42L7.05 18.36Z" fill={color} />
  </Svg>
);

const MoonIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3C7.03 3 3 7.03 3 12C3 16.97 7.03 21 12 21C16.97 21 21 16.97 21 12C21 11.54 20.96 11.08 20.9 10.64C19.92 12.01 18.32 12.9 16.5 12.9C13.52 12.9 11.1 10.48 11.1 7.5C11.1 5.68 11.99 4.08 13.36 3.1C12.92 3.04 12.46 3 12 3Z" fill={color} />
  </Svg>
);

const LanguageIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11.99 2C6.47 2 2 6.48 2 12C2 17.52 6.47 22 11.99 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 11.99 2ZM18.92 8H15.97C15.65 6.75 15.19 5.55 14.59 4.44C16.43 5.07 17.96 6.35 18.92 8ZM12 4.04C12.83 5.24 13.48 6.57 13.91 8H10.09C10.52 6.57 11.17 5.24 12 4.04ZM4.26 14C4.1 13.36 4 12.69 4 12C4 11.31 4.1 10.64 4.26 10H7.64C7.56 10.66 7.5 11.32 7.5 12C7.5 12.68 7.56 13.34 7.64 14H4.26ZM5.08 16H8.03C8.35 17.25 8.81 18.45 9.41 19.56C7.57 18.93 6.04 17.66 5.08 16ZM8.03 8H5.08C6.04 6.34 7.57 5.07 9.41 4.44C8.81 5.55 8.35 6.75 8.03 8ZM12 19.96C11.17 18.76 10.52 17.43 10.09 16H13.91C13.48 17.43 12.83 18.76 12 19.96ZM14.34 14H9.66C9.57 13.34 9.5 12.68 9.5 12C9.5 11.32 9.57 10.65 9.66 10H14.34C14.43 10.65 14.5 11.32 14.5 12C14.5 12.68 14.43 13.34 14.34 14ZM14.59 19.56C15.19 18.45 15.65 17.25 15.97 16H18.92C17.96 17.65 16.43 18.93 14.59 19.56ZM16.36 14C16.44 13.34 16.5 12.68 16.5 12C16.5 11.32 16.44 10.66 16.36 10H19.74C19.9 10.64 20 11.31 20 12C20 12.69 19.9 13.36 19.74 14H16.36Z" fill={color} />
  </Svg>
);

const BellRingIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C10.9 2 10 2.9 10 4C10 4.08 10.01 4.15 10.02 4.23C7.69 4.99 6 7.23 6 9.88V15L4 17V18H20V17L18 15V9.88C18 7.23 16.31 4.99 13.98 4.23C13.99 4.15 14 4.08 14 4C14 2.9 13.1 2 12 2ZM12 22C13.1 22 14 21.1 14 20H10C10 21.1 10.9 22 12 22Z" fill={color} />
  </Svg>
);

const VibrationIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M0 15H2V9H0V15ZM3 17H5V7H3V17ZM22 9V15H24V9H22ZM19 17H21V7H19V17ZM16.5 3H7.5C6.67 3 6 3.67 6 4.5V19.5C6 20.33 6.67 21 7.5 21H16.5C17.33 21 18 20.33 18 19.5V4.5C18 3.67 17.33 3 16.5 3ZM16 19H8V5H16V19Z" fill={color} />
  </Svg>
);

const StarOutlineIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.63L12 2L9.19 8.63L2 9.24L7.46 13.97L5.82 21L12 17.27Z" fill={color} />
  </Svg>
);

const ShareSvgIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 16.08C17.24 16.08 16.56 16.38 16.04 16.85L8.91 12.7C8.96 12.47 9 12.24 9 12C9 11.76 8.96 11.53 8.91 11.3L15.96 7.19C16.5 7.69 17.21 8 18 8C19.66 8 21 6.66 21 5C21 3.34 19.66 2 18 2C16.34 2 15 3.34 15 5C15 5.24 15.04 5.47 15.09 5.7L8.04 9.81C7.5 9.31 6.79 9 6 9C4.34 9 3 10.34 3 12C3 13.66 4.34 15 6 15C6.79 15 7.5 14.69 8.04 14.19L15.16 18.35C15.11 18.56 15.08 18.78 15.08 19C15.08 20.61 16.39 21.92 18 21.92C19.61 21.92 20.92 20.61 20.92 19C20.92 17.39 19.61 16.08 18 16.08Z" fill={color} />
  </Svg>
);

const DocumentIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M14 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V8L14 2ZM16 18H8V16H16V18ZM16 14H8V12H16V14ZM13 9V3.5L18.5 9H13Z" fill={color} />
  </Svg>
);

const ShieldIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1ZM10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9L10 17Z" fill={color} />
  </Svg>
);

const InfoIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM13 17H11V11H13V17ZM13 9H11V7H13V9Z" fill={color} />
  </Svg>
);

const CheckCircleIcon = ({ size = 22, color = '#FFF' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z" fill={color} />
  </Svg>
);

export default function AppPreferencesScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const dialog = useDialog();
  const { setDark, setLanguage } = useThemeStore();

  const [notifSound, setNotifSound] = useState(true);
  const [haptic, setHaptic] = useState(true);
  const [loading, setLoading] = useState(true);
  const [langModalVisible, setLangModalVisible] = useState(false);

  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  // Current language display
  const currentLangObj = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  // ─── Load persisted prefs ────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const [sound, hap] = await Promise.all([
          AsyncStorage.getItem(PREF_KEYS.NOTIF_SOUND),
          AsyncStorage.getItem(PREF_KEYS.HAPTIC),
        ]);
        if (sound !== null) setNotifSound(sound === 'true');
        if (hap !== null) setHaptic(hap === 'true');
      } catch (_) {}
      setLoading(false);
    })();
  }, []);

  // ─── Toggle helpers ──────────────────────────────────────
  const toggleNotifSound = useCallback(async (val: boolean) => {
    setNotifSound(val);
    await AsyncStorage.setItem(PREF_KEYS.NOTIF_SOUND, String(val));
  }, []);

  const toggleHaptic = useCallback(async (val: boolean) => {
    setHaptic(val);
    if (val) Vibration.vibrate(50);
    await AsyncStorage.setItem(PREF_KEYS.HAPTIC, String(val));
  }, []);

  const selectLanguage = useCallback((code: AppLanguage) => {
    setLanguage(code);
    setLangModalVisible(false);
  }, [setLanguage]);

  // ─── Actions ─────────────────────────────────────────────
  const handleRate = useCallback(() => {
    const url = Platform.OS === 'ios' ? APP_STORE_URL : PLAY_STORE_URL;
    Linking.openURL(url).catch(() => dialog.alert({ title: 'Oops', message: 'Could not open the store.', variant: 'error' }));
  }, []);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({
        message: 'Check out Quick Cuts — book your barber in seconds! Download now: ' + PLAY_STORE_URL,
      });
    } catch (_) {}
  }, []);

  const handleTerms = useCallback(() => {
    Linking.openURL(TERMS_URL).catch(() => dialog.alert({ title: 'Oops', message: 'Could not open the link.', variant: 'error' }));
  }, []);

  const handlePrivacy = useCallback(() => {
    Linking.openURL(PRIVACY_URL).catch(() => dialog.alert({ title: 'Oops', message: 'Could not open the link.', variant: 'error' }));
  }, []);

  // ─── Render ──────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={defaultColors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} android_ripple={null}>
          <ArrowBackIcon size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('prefs.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Appearance ─────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('prefs.appearance')}</Text>
          <View style={styles.card}>
            {/* Theme Toggle */}
            <View style={styles.themeToggleContainer}>
              <Pressable
                style={[styles.themeOption, isDark && styles.themeOptionActive]}
                onPress={() => setDark(true)}
              >
                <View style={[styles.themeIconWrap, { backgroundColor: isDark ? 'rgba(60,188,176,0.2)' : 'rgba(0,0,0,0.05)' }]}>
                  <MoonIcon size={20} color={isDark ? defaultColors.primary : colors.textMuted} />
                </View>
                <Text style={[styles.themeLabel, isDark && styles.themeLabelActive]}>{t('prefs.darkMode')}</Text>
                <Text style={styles.themeSub}>{t('prefs.darkModeSub')}</Text>
              </Pressable>

              <Pressable
                style={[styles.themeOption, !isDark && styles.themeOptionActive]}
                onPress={() => setDark(false)}
              >
                <View style={[styles.themeIconWrap, { backgroundColor: !isDark ? 'rgba(255,183,77,0.2)' : colors.subtleBg }]}>
                  <SunIcon size={20} color={!isDark ? '#FFA726' : colors.textMuted} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[styles.themeLabel, !isDark && styles.themeLabelActive]}>{t('prefs.lightMode')}</Text>
                  <View style={styles.betaBadge}>
                    <Text style={styles.betaText}>BETA</Text>
                  </View>
                </View>
                <Text style={styles.themeSub}>{t('prefs.lightModeSub')}</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* ── Language ───────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('prefs.language')}</Text>
          <View style={styles.card}>
            <Pressable style={styles.row} onPress={() => setLangModalVisible(true)}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
                <LanguageIcon size={18} color={defaultColors.info} />
              </View>
              <View style={styles.rowContent}>
                <Text style={styles.rowLabel}>{currentLangObj.native}</Text>
                <Text style={styles.rowSub}>{currentLangObj.label}</Text>
              </View>
              <ChevronRightIcon size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* ── General ────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('prefs.general')}</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(60,188,176,0.15)' }]}>
                <BellRingIcon size={18} color={defaultColors.primary} />
              </View>
              <View style={styles.rowContent}>
                <Text style={styles.rowLabel}>{t('prefs.notifSound')}</Text>
                <Text style={styles.rowSub}>{t('prefs.notifSoundSub')}</Text>
              </View>
              <Switch value={notifSound} onValueChange={toggleNotifSound} trackColor={{ false: isDark ? '#283639' : '#D1D5DB', true: defaultColors.primary }} thumbColor="#FFF" />
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(139,92,246,0.15)' }]}>
                <VibrationIcon size={18} color={defaultColors.purple} />
              </View>
              <View style={styles.rowContent}>
                <Text style={styles.rowLabel}>{t('prefs.haptic')}</Text>
                <Text style={styles.rowSub}>{t('prefs.hapticSub')}</Text>
              </View>
              <Switch value={haptic} onValueChange={toggleHaptic} trackColor={{ false: isDark ? '#283639' : '#D1D5DB', true: defaultColors.primary }} thumbColor="#FFF" />
            </View>
          </View>
        </View>

        {/* ── Support Us ─────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('prefs.supportUs')}</Text>
          <View style={styles.card}>
            <Pressable style={styles.row} onPress={handleRate}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,215,0,0.15)' }]}>
                <StarOutlineIcon size={18} color={defaultColors.gold} />
              </View>
              <View style={styles.rowContent}>
                <Text style={styles.rowLabel}>{t('prefs.rate')}</Text>
                <Text style={styles.rowSub}>{t('prefs.rateSub')}</Text>
              </View>
              <ChevronRightIcon size={18} color={colors.textMuted} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.row} onPress={handleShare}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(0,212,255,0.15)' }]}>
                <ShareSvgIcon size={18} color={defaultColors.accent} />
              </View>
              <View style={styles.rowContent}>
                <Text style={styles.rowLabel}>{t('prefs.share')}</Text>
                <Text style={styles.rowSub}>{t('prefs.shareSub')}</Text>
              </View>
              <ChevronRightIcon size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* ── Legal ──────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('prefs.legal')}</Text>
          <View style={styles.card}>
            <Pressable style={styles.row} onPress={handleTerms}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
                <DocumentIcon size={18} color={defaultColors.info} />
              </View>
              <Text style={[styles.rowLabel, { flex: 1 }]}>{t('prefs.terms')}</Text>
              <ChevronRightIcon size={18} color={colors.textMuted} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable style={styles.row} onPress={handlePrivacy}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                <ShieldIcon size={18} color={defaultColors.success} />
              </View>
              <Text style={[styles.rowLabel, { flex: 1 }]}>{t('prefs.privacyPolicy')}</Text>
              <ChevronRightIcon size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* ── App Info ────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('prefs.appInfo')}</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.1)' }]}>
                <InfoIcon size={18} color={colors.textMuted} />
              </View>
              <View style={styles.rowContent}>
                <Text style={styles.rowLabel}>{t('prefs.version')}</Text>
                <Text style={styles.rowSub}>v{APP_VERSION} (Build {BUILD_NUMBER})</Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.footerText}>Made with care for barbers & customers</Text>
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── Language Selection Modal ─────────────────────── */}
      <Modal visible={langModalVisible} transparent animationType="slide" onRequestClose={() => setLangModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('prefs.selectLanguage')}</Text>
              <Pressable onPress={() => setLangModalVisible(false)} hitSlop={12}>
                <Text style={styles.modalClose}>✕</Text>
              </Pressable>
            </View>
            <FlatList
              data={LANGUAGES}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isActive = item.code === language;
                const isSupported = item.code === 'en' || item.code === 'hi';
                return (
                  <Pressable
                    style={[styles.langRow, isActive && styles.langRowActive]}
                    onPress={() => {
                      if (isSupported) {
                        selectLanguage(item.code);
                      } else {
                        dialog.alert({ title: item.label, message: `${item.native} support coming soon!`, variant: 'info' });
                      }
                    }}
                  >
                    <View style={styles.langInfo}>
                      <Text style={[styles.langNative, isActive && { color: defaultColors.primary }]}>{item.native}</Text>
                      <Text style={styles.langEnglish}>{item.label}</Text>
                    </View>
                    {isActive && <CheckCircleIcon size={22} color={defaultColors.primary} />}
                    {!isSupported && !isActive && <Text style={styles.langComingSoon}>Coming Soon</Text>}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Dynamic Styles ────────────────────────────────────────
const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgDark },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingTop: 52, paddingBottom: 14, paddingHorizontal: 16,
      backgroundColor: isDark ? colors.headerBg : 'rgba(255,255,255,0.97)',
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', flex: 1 },

    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 20, gap: 28 },

    section: { gap: 10 },
    sectionTitle: {
      fontSize: 11, fontWeight: '700', color: colors.textMuted,
      textTransform: 'uppercase', letterSpacing: 1.4, marginLeft: 4,
    },
    card: {
      backgroundColor: isDark ? 'rgba(26, 38, 41, 0.6)' : '#FFFFFF',
      borderRadius: 16, overflow: 'hidden',
      borderWidth: 1,
      borderColor: isDark ? colors.subtleBg : 'rgba(0,0,0,0.06)',
    },
    divider: {
      height: 1,
      backgroundColor: isDark ? colors.subtleBg : 'rgba(0,0,0,0.06)',
      marginLeft: 56,
    },

    // ── Theme toggle ──────────
    themeToggleContainer: {
      flexDirection: 'row', padding: 12, gap: 10,
    },
    themeOption: {
      flex: 1, padding: 14, borderRadius: 14, alignItems: 'center', gap: 8,
      backgroundColor: isDark ? colors.subtleBg : 'rgba(0,0,0,0.03)',
      borderWidth: 1.5,
      borderColor: 'transparent',
    },
    themeOptionActive: {
      borderColor: defaultColors.primary,
      backgroundColor: isDark ? 'rgba(60,188,176,0.08)' : 'rgba(60,188,176,0.06)',
    },
    themeIconWrap: {
      width: 44, height: 44, borderRadius: 22,
      alignItems: 'center', justifyContent: 'center',
    },
    themeLabel: {
      fontSize: 14, fontWeight: '600', color: colors.textMuted,
    },
    themeLabelActive: {
      color: colors.textPrimary,
    },
    themeSub: {
      fontSize: 11, color: colors.textMuted, textAlign: 'center',
    },
    betaBadge: {
      backgroundColor: 'rgba(60,188,176,0.15)',
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: 4,
    },
    betaText: {
      fontSize: 8,
      fontWeight: '700',
      color: defaultColors.primary,
      letterSpacing: 0.6,
    },

    // ── Rows ──────────────────
    row: {
      flexDirection: 'row', alignItems: 'center',
      paddingVertical: 14, paddingHorizontal: 16, gap: 12,
    },
    rowContent: { flex: 1 },
    iconCircle: {
      width: 36, height: 36, borderRadius: 10,
      alignItems: 'center', justifyContent: 'center',
    },
    rowLabel: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    rowSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },

    footerText: {
      textAlign: 'center', fontSize: 12,
      color: isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100,116,139,0.4)', marginTop: 4,
    },

    // ── Language Modal ────────
    modalOverlay: {
      flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'flex-end',
    },
    modalContainer: {
      backgroundColor: isDark ? '#1A2629' : '#FFFFFF',
      borderTopLeftRadius: 24, borderTopRightRadius: 24,
      maxHeight: '70%', paddingBottom: 34,
    },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    modalClose: { fontSize: 20, color: colors.textMuted, padding: 4 },

    langRow: {
      flexDirection: 'row', alignItems: 'center',
      paddingVertical: 14, paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? colors.subtleBg : 'rgba(0,0,0,0.04)',
    },
    langRowActive: {
      backgroundColor: isDark ? 'rgba(60,188,176,0.08)' : 'rgba(60,188,176,0.06)',
    },
    langInfo: { flex: 1 },
    langNative: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
    langEnglish: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    langComingSoon: { fontSize: 11, color: colors.textMuted, fontStyle: 'italic' },
  });
