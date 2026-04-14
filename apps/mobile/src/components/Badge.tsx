// ════════════════════════════════════════════════════════════
//  Badge — Notification count / status indicator
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { borderRadius, typography } from '../theme/tokens';
import { useTheme } from '../hooks/useTheme';

interface BadgeProps {
  count?: number;
  variant?: 'error' | 'success' | 'warning' | 'primary' | 'info';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
  maxCount?: number;
  style?: ViewStyle;
  showZero?: boolean;
  borderColor?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  count,
  variant = 'error',
  size = 'sm',
  dot = false,
  maxCount = 99,
  style,
  showZero = false,
  borderColor: borderColorProp,
}) => {
  const { colors } = useTheme();
  const borderColor = borderColorProp ?? colors.bgSurfaceDark;
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!dot && !showZero && (!count || count <= 0)) {
    return null;
  }

  const variantColors: Record<string, string> = {
    error: colors.error,
    success: colors.success,
    warning: colors.warning,
    primary: colors.primary,
    info: colors.info,
  };

  const sizeStyles = {
    sm: { minWidth: 16, height: 16, fontSize: 9 },
    md: { minWidth: 20, height: 20, fontSize: 10 },
    lg: { minWidth: 24, height: 24, fontSize: 12 },
  };

  const dotSizeStyles = {
    sm: { width: 8, height: 8 },
    md: { width: 10, height: 10 },
    lg: { width: 12, height: 12 },
  };

  const displayCount = count && count > maxCount ? `${maxCount}+` : count;

  if (dot) {
    return (
      <View
        style={[
          styles.dot,
          dotSizeStyles[size],
          { backgroundColor: variantColors[variant], borderColor },
          style,
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.badge,
        sizeStyles[size],
        { backgroundColor: variantColors[variant], borderColor },
        style,
      ]}
    >
      <Text style={[styles.text, { fontSize: sizeStyles[size].fontSize }]}>
        {displayCount}
      </Text>
    </View>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  badge: {
    borderRadius: borderRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
  },
  dot: {
    borderRadius: borderRadius.pill,
    borderWidth: 2,
  },
  text: {
    color: colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
});

export default Badge;
