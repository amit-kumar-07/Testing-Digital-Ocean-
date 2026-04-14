// ════════════════════════════════════════════════════════════
//  Account Deletion & Logout — c_25 Stitch Design
//  Warning visualization, delete/logout/go-back actions
// ════════════════════════════════════════════════════════════

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { ArrowBackIcon, LogoutIcon } from '../../components/Icons';
import { useAuthStore } from '../../stores/auth.store';
import { BookingStore } from '../../store/BookingStore';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

export default function AccountDeletionScreen({ navigation }: any) {
  const { t } = useTranslation();
  const dialog = useDialog();
  const { colors, isDark } = useTheme();
  const { logout, refreshToken } = useAuthStore();
  const [deleting, setDeleting] = useState(false);
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleLogout = async () => {
    try { await apiClient.post(API_ROUTES.LOGOUT, { refreshToken }); } catch {}
    BookingStore.clear();
    logout();
  };

  const handleDelete = () => {
    dialog.confirm({
      title: 'Delete Account',
      message: 'This will PERMANENTLY delete your account and all your data (bookings, reviews, rewards, messages). This action CANNOT be undone. Are you absolutely sure?',
      confirmText: 'Delete Forever',
      variant: 'destructive',
    }).then(async (ok) => {
      if (!ok) return;
      setDeleting(true);
      try {
        await apiClient.delete(API_ROUTES.DELETE_ACCOUNT);
        dialog.alert({
          title: 'Account Deleted',
          message: 'Your account and all associated data have been permanently removed.',
          variant: 'success',
        }).then(() => { BookingStore.clear(); logout(); });
      } catch (e: any) {
        setDeleting(false);
        dialog.alert({ title: 'Error', message: 'Failed to delete account. Please try again later.', variant: 'error' });
      }
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={handleGoBack} android_ripple={null}>
          <ArrowBackIcon size={24} color="#FFF" />
        </Pressable>
        <Text style={styles.headerTitle}>{t('deletion.title')}</Text>
        <View style={{ width: 48 }} />
      </View>

      {/* Centered Content */}
      <View style={styles.content}>
        {/* Warning Icon */}
        <View style={styles.warningGlow}>
          <View style={styles.warningCircle}>
            <Text style={styles.warningIcon}>⚠</Text>
          </View>
        </View>

        {/* Heading */}
        <Text style={styles.heading}>{t('deletion.warning')}</Text>
        <Text style={styles.description}>
          {t('deletion.description')}
        </Text>

        {/* Or divider */}
        <View style={styles.orDivider}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>Or</Text>
          <View style={styles.orLine} />
        </View>

        {/* Logout Instead */}
        <Text style={styles.breakText}>Just need a break?</Text>
        <Pressable style={styles.logoutBtn} onPress={handleLogout} android_ripple={null}>
          <LogoutIcon size={20} color="#EF4444" />
          <Text style={styles.logoutText}>Log Out Instead</Text>
        </Pressable>

        {/* Action Buttons */}
        <View style={styles.actions}>
          {/* Go Back (safe) */}
          <Pressable style={styles.goBackBtn} onPress={handleGoBack} android_ripple={null}>
            <Text style={styles.goBackText}>{t('common.back')}</Text>
          </Pressable>

          {/* Permanently Delete */}
          <Pressable
            style={[styles.deleteBtn, deleting && { opacity: 0.6 }]}
            onPress={handleDelete}
            disabled={deleting}
            android_ripple={null}
          >
            <Text style={styles.deleteText}>
              {deleting ? t('deletion.processing') : t('deletion.confirmBtn')}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 52, paddingBottom: 8, paddingHorizontal: 16,
    backgroundColor: colors.headerBg,
  },
  backBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', flex: 1 },

  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 24, paddingBottom: 60,
  },

  warningGlow: {
    marginBottom: 24,
    width: 128, height: 128, borderRadius: 64,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  warningCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  warningIcon: { fontSize: 48 },

  heading: { fontSize: 28, fontWeight: '800', color: colors.textPrimary, marginBottom: 12 },
  description: {
    fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22,
    maxWidth: 300, marginBottom: 24,
  },
  dangerHighlight: { color: '#EF4444', fontWeight: '600' },

  orDivider: {
    flexDirection: 'row', alignItems: 'center', width: '100%',
    marginBottom: 16,
  },
  orLine: { flex: 1, height: 1, backgroundColor: colors.subtleFill },
  orText: {
    marginHorizontal: 16, fontSize: 12,
    color: colors.textMuted, textTransform: 'uppercase',
    fontWeight: '600', letterSpacing: 1.5,
  },

  breakText: { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 12, paddingHorizontal: 24, marginBottom: 28,
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: '#EF4444' },

  actions: { width: '100%', gap: 12 },
  goBackBtn: {
    height: 56, borderRadius: 28,
    borderWidth: 1, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  goBackText: { fontSize: 17, fontWeight: '700', color: colors.primary },

  deleteBtn: {
    height: 56, borderRadius: 28,
    backgroundColor: '#DC2626',
    alignItems: 'center', justifyContent: 'center',
  },
  deleteText: { fontSize: 17, fontWeight: '700', color: '#FFF' },
});
