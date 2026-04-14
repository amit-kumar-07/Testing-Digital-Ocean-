// ════════════════════════════════════════════════════════════
//  Customer Privacy & Security Settings
//  Functional controls + account deletion
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../hooks/useTheme';
import { ArrowBackIcon } from '../../components/Icons';
import { Routes } from '../../navigation/routes';
import { useTranslation } from '../../i18n';

// ─── Icons ───────────────────────────────────────────────
const ShieldIcon = ({ size = 24, color = '#34d399' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" fill={color} />
  </Svg>
);

const LockIcon = ({ size = 24, color = '#22d3ee' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" fill={color} />
  </Svg>
);

const BellIcon = ({ size = 24, color = '#c084fc' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" fill={color} />
  </Svg>
);

const ChevronRightIcon = ({ size = 20, color = '#6b7280' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill={color} />
  </Svg>
);

const TrashIcon = ({ size = 24, color = '#f87171' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill={color} />
  </Svg>
);

export default function PrivacySettingsScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Ambient glow */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} android_ripple={null}>
          <ArrowBackIcon size={24} color="#FFF" />
        </Pressable>
        <Text style={styles.headerTitle}>{t('privacy.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Security Info Card */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('privacy.security')}</Text>
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(16,185,129,0.10)' }]}>
                <ShieldIcon size={22} color="#34d399" />
              </View>
              <View style={styles.textWrap}>
                <Text style={styles.itemLabel}>{t('privacy.phoneAuth')}</Text>
                <Text style={styles.itemDesc}>{t('privacy.phoneAuthSub')}</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(6,182,212,0.10)' }]}>
                <LockIcon size={22} color="#22d3ee" />
              </View>
              <View style={styles.textWrap}>
                <Text style={styles.itemLabel}>{t('privacy.encryption')}</Text>
                <Text style={styles.itemDesc}>{t('privacy.encryptionSub')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('privacy.settings')}</Text>
          <View style={styles.card}>
            <Pressable
              style={styles.actionRow}
              onPress={() => navigation.navigate(Routes.CUSTOMER.NOTIFICATION_SETTINGS)}
              android_ripple={null}
            >
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(168,85,247,0.10)' }]}>
                <BellIcon size={22} color="#c084fc" />
              </View>
              <View style={styles.textWrap}>
                <Text style={styles.itemLabel}>{t('privacy.notifPrefs')}</Text>
                <Text style={styles.itemDesc}>{t('privacy.notifPrefsSub')}</Text>
              </View>
              <ChevronRightIcon size={20} color={colors.textMuted as string} />
            </Pressable>
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.dangerSection}>
          <View style={styles.dangerCard}>
            <View style={styles.dangerHeader}>
              <Text style={styles.dangerIcon}>⚠</Text>
              <Text style={styles.dangerTitle}>{t('privacy.dangerZone')}</Text>
            </View>
            <Pressable
              style={styles.deleteBtn}
              onPress={() => navigation.navigate(Routes.CUSTOMER.ACCOUNT_DELETION)}
              android_ripple={null}
            >
              <TrashIcon size={18} color="#EF4444" />
              <Text style={styles.deleteBtnText}>{t('privacy.deleteAccount')}</Text>
            </Pressable>
            <Text style={styles.dangerWarning}>
              {t('privacy.deleteAccountSub')}
            </Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  glowTop: {
    position: 'absolute', top: '-10%', left: '-10%',
    width: '50%', height: '40%',
    backgroundColor: 'rgba(19, 200, 236, 0.08)',
    borderRadius: 200, opacity: 0.6,
  },
  glowBottom: {
    position: 'absolute', bottom: '10%', right: '-5%',
    width: '40%', height: '30%',
    backgroundColor: 'rgba(59, 130, 246, 0.06)',
    borderRadius: 200, opacity: 0.5,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 52, paddingBottom: 12, paddingHorizontal: 16,
    backgroundColor: colors.headerBg,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', flex: 1 },

  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, gap: 24 },

  section: { gap: 10 },
  sectionTitle: {
    fontSize: 12, fontWeight: '700', color: colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1.2, marginLeft: 8,
  },
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: 20, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.subtleBorder,
  },
  divider: { height: 1, backgroundColor: colors.subtleBg },
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: 18, gap: 14,
  },
  actionRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: 18, gap: 14,
  },
  iconCircle: {
    width: 42, height: 42, borderRadius: 21,
    alignItems: 'center', justifyContent: 'center',
  },
  textWrap: { flex: 1, gap: 3 },
  itemLabel: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  itemDesc: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },

  dangerSection: { marginTop: 8 },
  dangerCard: {
    backgroundColor: colors.cardBg,
    borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  dangerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  dangerIcon: { fontSize: 16 },
  dangerTitle: {
    fontSize: 12, fontWeight: '800', color: '#F87171',
    textTransform: 'uppercase', letterSpacing: 1,
  },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 30,
    borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.6)',
  },
  deleteBtnText: { fontSize: 15, fontWeight: '600', color: '#EF4444' },
  dangerWarning: {
    marginTop: 12, textAlign: 'center',
    fontSize: 12, color: colors.textMuted, lineHeight: 18,
  },
});
