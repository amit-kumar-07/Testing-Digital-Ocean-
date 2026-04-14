// ════════════════════════════════════════════════════════════
//  Customer Loyalty Dashboard — c_18 Stitch Design
//  Points, tier progress, active rewards, referral
// ════════════════════════════════════════════════════════════

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  ScrollView,
  Dimensions,
  Image,
  Share,
  Clipboard,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../hooks/useTheme';
import {
  ArrowBackIcon,
  NotificationIcon,
} from '../../components/Icons';
import { fetchLoyaltySummary } from '../../services/customer.api';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const REWARD_CARD_WIDTH = SCREEN_WIDTH * 0.66;

interface Reward {
  id: string;
  title: string;
  validUntil: string | null;
  category: string;
  categoryColor: string;
  locked: boolean;
  image?: string | null;
  description?: string | null;
  pointsCost?: number;
  minTier?: string;
}

export default function LoyaltyDashboardScreen({ navigation }: any) {
  const { t } = useTranslation();
  const dialog = useDialog();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalPoints, setTotalPoints] = useState(0);
  const [tier, setTier] = useState('Bronze');
  const [nextTier, setNextTier] = useState<string | null>('Silver');
  const [pointsToGo, setPointsToGo] = useState(500);
  const [progressPercent, setProgressPercent] = useState(0);
  const referralCode = 'QUICK2024';
  const [rewards, setRewards] = useState<Reward[]>([]);

  const loadData = useCallback(() => {
    return fetchLoyaltySummary()
      .then((res) => {
        const d = res.data;
        if (d) {
          setTotalPoints(d.totalPoints ?? 0);
          setTier(d.tier ?? 'Bronze');
          setNextTier(d.nextTier ?? 'Silver');
          setPointsToGo(d.pointsToNext ?? 500);
          setProgressPercent(d.progressPercent ?? 0);
          if (d.rewards) setRewards(d.rewards);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData().finally(() => setRefreshing(false));
  }, [loadData]);

  // ── Tier badge helper ──
  const tierEmoji =
    tier === 'Platinum' ? '💎' : tier === 'Gold' ? '🥇' : tier === 'Silver' ? '🥈' : '🥉';

  const handleRedeem = (reward: Reward) => {
    if (reward.locked) {
      dialog.alert({ title: 'Locked', message: `Reach ${reward.minTier ?? 'a higher'} tier to unlock this reward.`, variant: 'warning' });
      return;
    }
    dialog.alert({ title: 'Redeem Reward', message: `Redeeming "${reward.title}"...`, variant: 'info' });
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Use my Quick Cut referral code ${referralCode} and get 20% off your first haircut!`,
      });
    } catch {
      Clipboard.setString(referralCode);
      dialog.alert({ title: 'Copied!', message: 'Referral code copied to clipboard.', variant: 'success' });
    }
  };

  // ─── Loading state ──────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // ─── Render ──────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <ArrowBackIcon size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('loyalty.title')}</Text>
        <Pressable style={styles.iconBtn} onPress={() => navigation.navigate('Customer/Notifications')}>
          <NotificationIcon size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* ═══ Hero Points Card ═══ */}
        <View style={styles.heroOuter}>
          <View style={styles.heroGlow} />
          <View style={styles.heroCard}>
            <View style={styles.heroTop}>
              <View>
                <Text style={styles.heroLabel}>{t('loyalty.points')}</Text>
                <Text style={styles.heroPoints}>{totalPoints.toLocaleString()}</Text>
              </View>
              <View style={styles.tierBadge}>
                <Text style={styles.tierEmoji}>{tierEmoji}</Text>
                <Text style={styles.tierText}>{tier} {t('loyalty.level')}</Text>
              </View>
            </View>

            <View style={styles.progressWrap}>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabel}>
                  {nextTier ? `Progress to ${nextTier.toUpperCase()}` : 'Max Tier Reached!'}
                </Text>
                {nextTier ? (
                  <Text style={styles.progressValue}>{pointsToGo} pts to go</Text>
                ) : null}
              </View>
              <View style={styles.progressBarBg}>
                <LinearGradient
                  colors={['#3CBCB0', '#5CD6CA']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.progressBarFill, { width: `${Math.min(progressPercent, 100)}%` }]}
                />
              </View>
              <Text style={styles.progressHint}>Earn 10 pts for every ₹100 spent</Text>
            </View>
          </View>
        </View>

        {/* ═══ Active Rewards ═══ */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Rewards</Text>
          <Pressable>
            <Text style={styles.seeAll}>{t('common.seeAll')}</Text>
          </Pressable>
        </View>

        {rewards.length === 0 ? (
          <View style={styles.emptyRewards}>
            <Text style={styles.emptyText}>No rewards yet — keep visiting to unlock!</Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rewardsScroll}
          >
            {rewards.map((reward) => (
              <View key={reward.id} style={[styles.rewardCard, reward.locked && styles.rewardCardLocked]}>
                {/* Image / Locked box */}
                <View style={styles.rewardImageWrap}>
                  {reward.locked ? (
                    <View style={styles.lockedBox}>
                      <Text style={styles.lockIcon}>🔒</Text>
                      {reward.minTier ? (
                        <Text style={styles.lockedLabel}>{reward.minTier}+</Text>
                      ) : null}
                    </View>
                  ) : reward.image ? (
                    <>
                      <Image source={{ uri: reward.image }} style={styles.rewardImg} resizeMode="cover" />
                      <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.75)']}
                        style={StyleSheet.absoluteFillObject}
                      />
                    </>
                  ) : (
                    <View style={styles.rewardImgFallback}>
                      <Text style={{ fontSize: 32 }}>🎁</Text>
                    </View>
                  )}

                  {!reward.locked && (
                    <View style={[styles.categoryTag, { backgroundColor: reward.categoryColor }]}>
                      <Text style={styles.categoryText}>{reward.category}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.rewardInfo}>
                  <Text style={styles.rewardTitle}>{reward.title}</Text>
                  <Text style={styles.rewardExpiry}>
                    {reward.locked
                      ? `Unlock at ${reward.minTier ?? 'higher'} tier`
                      : reward.validUntil
                      ? `Valid until ${reward.validUntil}`
                      : 'No expiry'}
                  </Text>
                  {reward.pointsCost && reward.pointsCost > 0 ? (
                    <Text style={styles.rewardCost}>{reward.pointsCost} pts</Text>
                  ) : null}
                </View>

                <Pressable
                  style={[styles.redeemBtn, reward.locked && styles.redeemBtnLocked]}
                  onPress={() => handleRedeem(reward)}
                >
                  <Text style={[styles.redeemText, reward.locked && { color: '#4B5563' }]}>
                    {reward.locked ? 'Locked' : t('loyalty.redeem')}
                  </Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        )}

        {/* ═══ Referral Card ═══ */}
        <View style={styles.referralCard}>
          <View style={styles.referralGlow} />
          <View style={styles.referralTop}>
            <View style={styles.referralIconWrap}>
              <Text style={{ fontSize: 22 }}>👥</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.referralTitle}>Refer a Friend, Get ₹50</Text>
              <Text style={styles.referralDesc}>Give them 20% off their first cut.</Text>
            </View>
          </View>
          <View style={styles.referralActions}>
            <View style={styles.codeBox}>
              <Text style={styles.codeText}>{referralCode}</Text>
            </View>
            <Pressable style={styles.shareBtn} onPress={handleShare}>
              <Text style={styles.shareBtnText}>Share</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>
    </View>
  );
}

// ════════════════════════════════════════════════════════════
//  Styles
// ════════════════════════════════════════════════════════════
const createStyles = (colors: any, isDark: boolean) => {
const GLASS = {
  backgroundColor: isDark ? 'rgba(28, 37, 39, 0.7)' : 'rgba(0,0,0,0.04)',
  borderWidth: 1,
  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
};
return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: isDark ? 'rgba(13, 27, 30, 0.85)' : colors.headerBg,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },

  scrollContent: { paddingHorizontal: 20, paddingTop: 16, gap: 28 },

  // ── Hero Card ──
  heroOuter: { position: 'relative' },
  heroGlow: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 28,
    backgroundColor: 'rgba(60, 188, 176, 0.12)',
  },
  heroCard: {
    ...GLASS,
    borderRadius: 24,
    padding: 24,
    gap: 20,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroLabel: { fontSize: 13, fontWeight: '500', color: '#94A3B8', marginBottom: 4 },
  heroPoints: { fontSize: 38, fontWeight: '800', color: colors.textPrimary },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.subtleFill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  tierEmoji: { fontSize: 14 },
  tierText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },

  progressWrap: { gap: 8 },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  progressLabel: { fontSize: 14, fontWeight: '500', color: colors.textPrimary },
  progressValue: { fontSize: 14, fontWeight: '700', color: colors.primary },
  progressBarBg: {
    height: 12,
    backgroundColor: colors.modalCardBg,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.subtleBg,
  },
  progressBarFill: { height: '100%', borderRadius: 6 },
  progressHint: { fontSize: 11, color: '#64748B', marginTop: 2 },

  // ── Section Header ──
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  seeAll: { fontSize: 12, fontWeight: '600', color: colors.primary },

  // ── Reward Cards ──
  rewardsScroll: { gap: 16, paddingRight: 20 },
  rewardCard: {
    width: REWARD_CARD_WIDTH,
    ...GLASS,
    borderRadius: 24,
    padding: 16,
    gap: 12,
  },
  rewardCardLocked: { opacity: 0.5 },
  rewardImageWrap: {
    height: 130,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(19, 200, 236, 0.06)',
  },
  rewardImg: { width: '100%', height: '100%' },
  rewardImgFallback: { flex: 1, backgroundColor: 'rgba(19,200,236,0.08)', alignItems: 'center', justifyContent: 'center' },
  emptyRewards: {
    ...GLASS,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { fontSize: 14, color: '#94A3B8', textAlign: 'center' },
  lockedBox: {
    flex: 1,
    backgroundColor: isDark ? 'rgba(30, 40, 42, 0.8)' : 'rgba(0,0,0,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockIcon: { fontSize: 30, color: colors.textTertiary },
  lockedLabel: { fontSize: 10, fontWeight: '700', color: colors.textTertiary, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  categoryTag: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#000',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  rewardInfo: { gap: 2 },
  rewardTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  rewardExpiry: { fontSize: 12, color: '#94A3B8' },
  rewardCost: { fontSize: 11, fontWeight: '700', color: colors.primary, marginTop: 2 },
  redeemBtn: {
    marginTop: 'auto',
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtleFill,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redeemBtnLocked: {
    backgroundColor: colors.subtleBg,
    borderColor: colors.subtleBg,
  },
  redeemText: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },

  // ── Referral ──
  referralCard: {
    ...GLASS,
    borderRadius: 24,
    padding: 20,
    gap: 16,
    overflow: 'hidden',
  },
  referralGlow: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(60, 188, 176, 0.15)',
  },
  referralTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  referralIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(60, 188, 176, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(60, 188, 176, 0.2)',
  },
  referralTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary, lineHeight: 22 },
  referralDesc: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  referralActions: { flexDirection: 'row', gap: 8 },
  codeBox: {
    flex: 1,
    backgroundColor: isDark ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.04)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.subtleFill,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 2,
  },
  shareBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtnText: { fontSize: 15, fontWeight: '700', color: '#0D1B1E' },
});
};
