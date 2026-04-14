// ════════════════════════════════════════════════════════════
//  GradientButton — Primary action button with gradient
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { borderRadius, spacing, typography, shadow } from '../theme/tokens';
import { useTheme } from '../hooks/useTheme';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'success' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const GradientButton: React.FC<GradientButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  icon,
  iconPosition = 'left',
  style,
  textStyle,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const sizeStyles = {
    sm: { height: 40, paddingHorizontal: 16, fontSize: 13 },
    md: { height: 52, paddingHorizontal: 24, fontSize: 15 },
    lg: { height: 56, paddingHorizontal: 32, fontSize: 16 },
  };

  const gradientColors: Record<string, [string, string]> = {
    primary: colors.gradientPrimary as [string, string],
    accent: colors.gradientAccent as [string, string],
    success: ['#22C55E', '#16A34A'],
    outline: ['transparent', 'transparent'],
    ghost: ['transparent', 'transparent'],
  };

  const isOutlineOrGhost = variant === 'outline' || variant === 'ghost';

  const buttonContent = (
    <>
      {loading ? (
        <ActivityIndicator 
          color={isOutlineOrGhost ? colors.primary : colors.bgDark} 
          size="small" 
        />
      ) : (
        <>
          {icon && iconPosition === 'left' && icon}
          <Text
            style={[
              styles.text,
              {
                fontSize: sizeStyles[size].fontSize,
                color: isOutlineOrGhost ? colors.primary : colors.bgDark,
                marginLeft: icon && iconPosition === 'left' ? 8 : 0,
                marginRight: icon && iconPosition === 'right' ? 8 : 0,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {icon && iconPosition === 'right' && icon}
        </>
      )}
    </>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.container,
        { width: fullWidth ? '100%' : undefined },
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      <LinearGradient
        colors={gradientColors[variant]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.gradient,
          {
            height: sizeStyles[size].height,
            paddingHorizontal: sizeStyles[size].paddingHorizontal,
          },
          isOutlineOrGhost && styles.outline,
          variant === 'ghost' && styles.ghost,
          !isOutlineOrGhost && shadow.md,
        ]}
      >
        {buttonContent}
      </LinearGradient>
    </Pressable>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  gradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.xl,
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  outline: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  ghost: {
    borderWidth: 0,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.5,
  },
});

export default GradientButton;
