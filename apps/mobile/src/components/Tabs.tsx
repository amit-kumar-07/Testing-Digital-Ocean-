// ════════════════════════════════════════════════════════════
//  Tabs — Horizontal pill tabs with active state
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ViewStyle,
} from 'react-native';
import { borderRadius, spacing, typography, shadow } from '../theme/tokens';
import { useTheme } from '../hooks/useTheme';

interface Tab {
  key: string;
  label: string;
  badge?: number;
}

interface TabsProps {
  tabs: Tab[];
  activeKey: string;
  onTabChange: (key: string) => void;
  variant?: 'pill' | 'underline' | 'filled';
  scrollable?: boolean;
  style?: ViewStyle;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeKey,
  onTabChange,
  variant = 'pill',
  scrollable = true,
  style,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const renderTab = (tab: Tab) => {
    const isActive = tab.key === activeKey;

    const tabStyles = {
      pill: {
        active: styles.pillActive,
        inactive: styles.pillInactive,
        textActive: styles.pillTextActive,
        textInactive: styles.pillTextInactive,
      },
      underline: {
        active: styles.underlineActive,
        inactive: styles.underlineInactive,
        textActive: styles.underlineTextActive,
        textInactive: styles.underlineTextInactive,
      },
      filled: {
        active: styles.filledActive,
        inactive: styles.filledInactive,
        textActive: styles.filledTextActive,
        textInactive: styles.filledTextInactive,
      },
    };

    const currentStyles = tabStyles[variant];

    return (
      <Pressable
        key={tab.key}
        onPress={() => onTabChange(tab.key)}
        style={[
          styles.tab,
          isActive ? currentStyles.active : currentStyles.inactive,
        ]}
      >
        <Text
          style={[
            styles.tabText,
            isActive ? currentStyles.textActive : currentStyles.textInactive,
          ]}
        >
          {tab.label}
        </Text>
        {tab.badge !== undefined && tab.badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{tab.badge}</Text>
          </View>
        )}
      </Pressable>
    );
  };

  const Container = scrollable ? ScrollView : View;
  const containerProps = scrollable
    ? {
        horizontal: true,
        showsHorizontalScrollIndicator: false,
        contentContainerStyle: styles.scrollContent,
      }
    : { style: styles.staticContent };

  return (
    <View style={[styles.container, style]}>
      <Container {...containerProps}>
        {tabs.map(renderTab)}
      </Container>
    </View>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flexDirection: 'row',
  },
  scrollContent: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  staticContent: {
    flexDirection: 'row',
    gap: spacing.sm,
    flex: 1,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.pill,
    gap: spacing.xs,
  },
  tabText: {
    ...typography.captionBold,
    letterSpacing: 0.3,
  },

  // Pill variant
  pillActive: {
    backgroundColor: colors.primary,
    ...shadow.glow,
  },
  pillInactive: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillTextActive: {
    color: colors.bgDark,
  },
  pillTextInactive: {
    color: colors.textMuted,
  },

  // Underline variant
  underlineActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    borderRadius: 0,
    paddingHorizontal: spacing.md,
  },
  underlineInactive: {
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    borderRadius: 0,
    paddingHorizontal: spacing.md,
  },
  underlineTextActive: {
    color: colors.primary,
  },
  underlineTextInactive: {
    color: colors.textMuted,
  },

  // Filled variant
  filledActive: {
    backgroundColor: colors.bgSurfaceHighlight,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  filledInactive: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
  },
  filledTextActive: {
    color: colors.primary,
  },
  filledTextInactive: {
    color: colors.textMuted,
  },

  // Badge
  badge: {
    backgroundColor: colors.error,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
    minWidth: 18,
    alignItems: 'center',
  },
  badgeText: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
});

export default Tabs;
