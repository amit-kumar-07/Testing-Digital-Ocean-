// ════════════════════════════════════════════════════════════
//  Avatar — User profile image with status indicator
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import { View, Image, Text, StyleSheet, ViewStyle } from 'react-native';
import { borderRadius, spacing } from '../theme/tokens';
import { useTheme } from '../hooks/useTheme';
import { resolveImageUrl } from '../utils/resolveImageUrl';

interface AvatarProps {
  source?: string | null;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'offline' | 'busy' | 'away' | null;
  showBorder?: boolean;
  borderColor?: string;
  style?: ViewStyle;
}

export const Avatar: React.FC<AvatarProps> = ({
  source,
  name,
  size = 'md',
  status = null,
  showBorder = false,
  borderColor: borderColorProp,
  style,
}) => {
  const { colors } = useTheme();
  const borderColor = borderColorProp ?? colors.subtleFill;
  const styles = useMemo(() => createStyles(colors), [colors]);

  const sizeMap = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 48,
    xl: 64,
  };

  const statusSizeMap = {
    xs: 8,
    sm: 10,
    md: 12,
    lg: 14,
    xl: 16,
  };

  const fontSizeMap = {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 18,
    xl: 24,
  };

  const imageSize = sizeMap[size];
  const statusSize = statusSizeMap[size];
  const fontSize = fontSizeMap[size];

  const statusColors: Record<string, string> = {
    online: colors.success,
    offline: colors.textMuted,
    busy: colors.error,
    away: colors.warning,
  };

  const getInitials = (fullName?: string) => {
    if (!fullName) return '?';
    const parts = fullName.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return fullName[0].toUpperCase();
  };

  return (
    <View
      style={[
        styles.container,
        {
          width: imageSize,
          height: imageSize,
          borderRadius: imageSize / 2,
        },
        showBorder && {
          borderWidth: 2,
          borderColor,
        },
        style,
      ]}
    >
      {source ? (
        <Image
          source={{ uri: resolveImageUrl(source) || source }}
          style={[
            styles.image,
            {
              width: showBorder ? imageSize - 4 : imageSize,
              height: showBorder ? imageSize - 4 : imageSize,
              borderRadius: imageSize / 2,
            },
          ]}
          resizeMode="cover"
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            {
              width: showBorder ? imageSize - 4 : imageSize,
              height: showBorder ? imageSize - 4 : imageSize,
              borderRadius: imageSize / 2,
            },
          ]}
        >
          <Text style={[styles.initials, { fontSize }]}>
            {getInitials(name)}
          </Text>
        </View>
      )}

      {status && (
        <View
          style={[
            styles.status,
            {
              width: statusSize,
              height: statusSize,
              borderRadius: statusSize / 2,
              backgroundColor: statusColors[status],
              borderWidth: statusSize > 10 ? 2 : 1.5,
            },
          ]}
        />
      )}
    </View>
  );
};

// ─── Avatar Group ──────────────────────────────────────────

interface AvatarGroupProps {
  avatars: Array<{ source?: string; name?: string }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  style?: ViewStyle;
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  avatars,
  max = 4,
  size = 'sm',
  style,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const sizeMap = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 48,
    xl: 64,
  };

  const imageSize = sizeMap[size];
  const displayAvatars = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <View style={[styles.group, style]}>
      {displayAvatars.map((avatar, index) => (
        <View
          key={index}
          style={[
            styles.groupItem,
            { marginLeft: index > 0 ? -imageSize / 3 : 0, zIndex: max - index },
          ]}
        >
          <Avatar
            source={avatar.source}
            name={avatar.name}
            size={size}
            showBorder
            borderColor={colors.bgDark}
          />
        </View>
      ))}
      {remaining > 0 && (
        <View
          style={[
            styles.groupItem,
            styles.remainingBadge,
            {
              width: imageSize,
              height: imageSize,
              borderRadius: imageSize / 2,
              marginLeft: -imageSize / 3,
            },
          ]}
        >
          <Text style={styles.remainingText}>+{remaining}</Text>
        </View>
      )}
    </View>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'visible',
  },
  image: {
    backgroundColor: colors.bgSurfaceHighlight,
  },
  placeholder: {
    backgroundColor: colors.bgSurfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  status: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderColor: colors.bgDark,
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  groupItem: {
    // Each item in group
  },
  remainingBadge: {
    backgroundColor: colors.bgSurfaceHighlight,
    borderWidth: 2,
    borderColor: colors.bgDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remainingText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
});

export default Avatar;
