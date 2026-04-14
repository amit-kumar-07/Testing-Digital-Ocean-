// ════════════════════════════════════════════════════════════
//  Root Navigator — Auth | Onboarding | Customer | Barber
// ════════════════════════════════════════════════════════════

import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../stores/auth.store';
import { useTheme } from '../hooks/useTheme';
import { UserRole } from '@quick-cuts/shared';
import { Routes } from './routes';

// Direct imports (React.lazy doesn't work with native-stack screens)
import AuthNavigator from './AuthNavigator';
import CustomerNavigator from './CustomerNavigator';
import BarberNavigator from './BarberNavigator';

// Onboarding screens
import CustomerProfileSetupScreen from '../screens/customer/ProfileSetupScreen';
import BarberProfileSetupScreen from '../screens/barber/ProfileSetupScreen';

const RootStack = createNativeStackNavigator();

export default function RootNavigator() {
  const { isAuthenticated, role, isOnboarded } = useAuthStore();
  const { colors, isDark } = useTheme();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bgDark,
      card: colors.bgDark,
      border: 'transparent',
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        ) : !isOnboarded ? (
          // First-time profile setup
          role === UserRole.CUSTOMER ? (
            <RootStack.Screen name={Routes.CUSTOMER.ONBOARDING} component={CustomerProfileSetupScreen} />
          ) : (
            <RootStack.Screen name={Routes.BARBER.ONBOARDING} component={BarberProfileSetupScreen} />
          )
        ) : role === UserRole.CUSTOMER ? (
          <RootStack.Screen name="Customer" component={CustomerNavigator} />
        ) : (
          <RootStack.Screen name="Barber" component={BarberNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
