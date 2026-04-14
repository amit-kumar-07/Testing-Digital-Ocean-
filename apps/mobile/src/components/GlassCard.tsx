// ════════════════════════════════════════════════════════════
//  GlassCard — Glassmorphism card component
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import { View, ViewStyle, StyleSheet, Pressable } from 'react-native';
import { borderRadius, spacing, shadow, glass } from '../theme/tokens';
import { useTheme } from '../hooks/useTheme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'highlight' | 'surface' | 'glow';
  padding?: keyof typeof spacing | number;
  radius?: keyof typeof borderRadius | number;
  onPress?: () => void;
  disabled?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  variant = 'default',
  padding = 'lg',
  radius = 'lg',
  onPress,
  disabled = false,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const paddingValue = typeof padding === 'number' ? padding : spacing[padding];
  const radiusValue = typeof radius === 'number' ? radius : borderRadius[radius];

  const variantStyles: Record<string, ViewStyle> = {
    default: {
      backgroundColor: colors.bgGlass,
      borderColor: colors.bgGlassBorder,
    },
    highlight: {
      backgroundColor: colors.bgSurfaceHighlight,
      borderColor: colors.subtleBg,
    },
    surface: {
      backgroundColor: colors.bgSurface,
      borderColor: colors.border,
    },
    glow: {
      backgroundColor: colors.bgGlass,
      borderColor: colors.primary,
      ...shadow.glow,
    },
  };

  const cardStyle: ViewStyle = {
    ...styles.base,
    ...variantStyles[variant],
    padding: paddingValue,
    borderRadius: radiusValue,
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          cardStyle,
          pressed && styles.pressed,
          disabled && styles.disabled,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
};

const createStyles = (colors: any) => StyleSheet.create({
  base: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.5,
  },
});

export default GlassCard;
