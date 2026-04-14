// ════════════════════════════════════════════════════════════
//  Placeholder Screen — Used during development
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../hooks/useTheme';
import { GlassCard } from '../components';

interface Props {
  route?: { name?: string };
}

export default function PlaceholderScreen({ route }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const screenName = route?.name?.split('/').pop() ?? 'Screen';

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.xxxl }]}>
      <GlassCard style={styles.card}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>🚧</Text>
        </View>
        <Text style={styles.label}>{screenName}</Text>
        <Text style={styles.sub}>Coming Soon</Text>
        <View style={styles.progressBar}>
          <View style={styles.progressFill} />
        </View>
        <Text style={styles.hint}>This screen is under construction</Text>
      </GlassCard>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    alignItems: 'center',
    padding: spacing.xxxl,
    width: '100%',
    maxWidth: 320,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  icon: {
    fontSize: 40,
  },
  label: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  sub: {
    ...typography.bodyBold,
    color: colors.primary,
    marginBottom: spacing.xl,
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: colors.bgSurfaceHighlight,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  progressFill: {
    width: '30%',
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
