// ════════════════════════════════════════════════════════════
//  GlassPillBottomNav — Custom glass pill tab bar
//  Matches Stitch design with floating pill + active glow
// ════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { borderRadius, spacing, typography, shadow } from '../theme/tokens';
import { useTheme } from '../hooks/useTheme';
import { Badge } from './Badge';
import { useQueueStore } from '../stores/queue.store';
import {
  HomeIcon,
  ExploreIcon,
  CalendarIcon,
  ChatIcon,
  PersonIcon,
  DashboardIcon,
  QueueIcon,
  AnalyticsIcon,
  GroupsIcon,
} from './Icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Icon Props type matching Icons.tsx ────────────────────
type IconProps = { size?: number; color?: string; filled?: boolean };

// ─── Icon mapping ──────────────────────────────────────────

const getIconComponent = (routeName: string) => {
  const iconMap: Record<string, React.FC<IconProps>> = {
    // Customer tabs
    'Customer/Home': HomeIcon,
    'Customer/Explore': ExploreIcon,
    'Customer/Bookings': CalendarIcon,
    'Customer/Messages': ChatIcon,
    'Customer/Profile': PersonIcon,
    // Barber tabs
    'Barber/Dashboard': DashboardIcon,
    'Barber/Queue': CalendarIcon,
    'Barber/Analytics': AnalyticsIcon,
    'Barber/Messages': ChatIcon,
    'Barber/Profile': PersonIcon,
  };
  return iconMap[routeName] || HomeIcon;
};

// ─── Hook for real-time badge counts ───────────────────────
const useTabBadgeCount = (routeName: string): number | undefined => {
  const totalWaiting = useQueueStore(s => s.totalWaiting);
  if (routeName === 'Barber/Queue') {
    return totalWaiting > 0 ? totalWaiting : undefined;
  }
  return undefined;
};

// ─── Tab Item Component ────────────────────────────────────

interface TabItemProps {
  route: { key: string; name: string };
  label: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  isCustomer?: boolean;
}

const TabItem: React.FC<TabItemProps> = ({
  route,
  label,
  isFocused,
  onPress,
  onLongPress,
  isCustomer = true,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const IconComponent = getIconComponent(route.name);
  const badgeCount = useTabBadgeCount(route.name);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabItemContainer}
    >
      <View style={styles.tabItem}>
        <View style={[
          styles.iconContainer,
          isFocused && styles.iconContainerActive,
        ]}>
          <IconComponent
            size={22}
            color={isFocused ? colors.primary : colors.textMuted}
            filled={isFocused}
          />
          {badgeCount !== undefined && badgeCount > 0 && (
            <View style={styles.badgeContainer}>
              <Badge count={badgeCount} size="sm" variant="error" />
            </View>
          )}
        </View>
        <Text style={[
          styles.tabLabel,
          isFocused && styles.tabLabelActive,
        ]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
};

// ─── Main Tab Bar Component ────────────────────────────────

interface GlassPillBottomNavProps extends BottomTabBarProps {
  isCustomer?: boolean;
}

export const GlassPillBottomNav: React.FC<GlassPillBottomNavProps> = ({
  state,
  descriptors,
  navigation,
  isCustomer = true,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();

  return (
    <View style={[
      styles.container,
      { paddingBottom: Math.max(insets.bottom, spacing.lg) }
    ]}>
      <View style={styles.pill}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel !== undefined
            ? String(options.tabBarLabel)
            : options.title !== undefined
            ? options.title
            : route.name.split('/').pop() || route.name;

          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItem
              key={route.key}
              route={route}
              label={label}
              isFocused={isFocused}
              onPress={onPress}
              onLongPress={onLongPress}
              isCustomer={isCustomer}
            />
          );
        })}
      </View>
    </View>
  );
};

// ─── Factory functions for navigators ──────────────────────

export const createCustomerTabBar = (props: BottomTabBarProps) => (
  <GlassPillBottomNav {...props} isCustomer={true} />
);

export const createBarberTabBar = (props: BottomTabBarProps) => (
  <GlassPillBottomNav {...props} isCustomer={false} />
);

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: 'transparent',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgGlassDark,
    borderRadius: borderRadius.xxl,
    borderWidth: 1,
    borderColor: colors.bgGlassBorderLight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    minHeight: 72,
    ...shadow.lg,
  },
  tabItemContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    gap: spacing.xxs,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.subtleBg,
    position: 'relative',
  },
  iconContainerActive: {
    backgroundColor: colors.subtleFill,
  },
  badgeContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  tabLabel: {
    ...typography.tiny,
    color: colors.textMuted,
    marginTop: 2,
  },
  tabLabelActive: {
    color: colors.primary,
  },


});

export default GlassPillBottomNav;
