// ════════════════════════════════════════════════════════════
//  Customer Notification Settings — Fully Functional
//  Grouped toggle switches saved to backend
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
  ActivityIndicator,
} from 'react-native';
import { spacing } from '../../theme';
import { useTheme } from '../../hooks/useTheme';
import { ArrowBackIcon } from '../../components/Icons';
import { apiClient } from '../../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { useTranslation, type TranslationKey } from '../../i18n';

interface NotifSetting {
  key: string;
  label: string;
  description: string;
}

interface SettingsGroup {
  title: string;
  items: NotifSetting[];
}

const GROUPS: SettingsGroup[] = [
  {
    title: 'Queue & Appointments',
    items: [
      { key: 'queueUpdates', label: 'notifSettings.queueUpdates', description: 'notifSettings.queueUpdatesSub' },
      { key: 'bookingUpdates', label: 'notifSettings.bookingUpdates', description: 'notifSettings.bookingUpdatesSub' },
    ],
  },
  {
    title: 'Rewards & Feedback',
    items: [
      { key: 'loyaltyRewards', label: 'notifSettings.loyaltyRewards', description: 'notifSettings.loyaltyRewardsSub' },
      { key: 'reviewReplies', label: 'notifSettings.reviewReplies', description: 'notifSettings.reviewRepliesSub' },
    ],
  },
];

const DEFAULT_PREFS: Record<string, boolean> = {
  queueUpdates: true,
  bookingUpdates: true,
  loyaltyRewards: true,
  reviewReplies: true,
};

export default function NotificationSettingsScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [settings, setSettings] = useState<Record<string, boolean>>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  // Load preferences from server
  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get(API_ROUTES.NOTIFICATION_PREFERENCES);
        setSettings({ ...DEFAULT_PREFS, ...(res.data ?? {}) });
      } catch (e) {
        console.warn('[NotifSettings] load failed', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggle = useCallback(async (key: string) => {
    const newValue = !settings[key];
    const updated = { ...settings, [key]: newValue };
    setSettings(updated);
    setSaving(key);
    try {
      await apiClient.put(API_ROUTES.NOTIFICATION_PREFERENCES, updated);
    } catch (e) {
      // Revert on failure
      console.warn('[NotifSettings] save failed', e);
      setSettings(prev => ({ ...prev, [key]: !newValue }));
    } finally {
      setSaving(null);
    }
  }, [settings]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} android_ripple={null}>
          <ArrowBackIcon size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('notifSettings.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {GROUPS.map((group) => (
            <View key={group.title} style={styles.section}>
              <Text style={styles.sectionTitle}>{group.title}</Text>
              <View style={styles.card}>
                {group.items.map((item, i) => (
                  <React.Fragment key={item.key}>
                    {i > 0 && <View style={styles.divider} />}
                    <View style={styles.row}>
                      <View style={styles.textWrap}>
                        <Text style={styles.itemLabel}>{t(item.label as TranslationKey)}</Text>
                        <Text style={styles.itemDesc}>{t(item.description as TranslationKey)}</Text>
                      </View>
                      <View style={styles.switchWrap}>
                        {saving === item.key && (
                          <ActivityIndicator
                            color={colors.primary}
                            size="small"
                            style={styles.savingSpinner}
                          />
                        )}
                        <Switch
                          value={settings[item.key]}
                          onValueChange={() => toggle(item.key)}
                          trackColor={{ false: isDark ? '#283639' : '#D1D5DB', true: colors.primary }}
                          thumbColor="#FFF"
                          disabled={saving !== null}
                        />
                      </View>
                    </View>
                  </React.Fragment>
                ))}
              </View>
            </View>
          ))}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDark },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 52, paddingBottom: 12, paddingHorizontal: 16,
    backgroundColor: colors.headerBg,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20, gap: 28 },

  section: { gap: 10 },
  sectionTitle: {
    fontSize: 12, fontWeight: '700', color: colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1.2, marginLeft: 8,
  },
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: 24, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.subtleBorder,
  },
  divider: { height: 1, backgroundColor: colors.subtleBg },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 20, gap: 12,
  },
  textWrap: { flex: 1, gap: 4 },
  itemLabel: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  itemDesc: { fontSize: 13, fontWeight: '500', color: colors.textMuted, lineHeight: 18 },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  savingSpinner: { marginRight: 4 },
  loadingWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
});
