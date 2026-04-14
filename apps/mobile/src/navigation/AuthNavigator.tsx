// ════════════════════════════════════════════════════════════
//  Auth Navigator — Login → OTP
// ════════════════════════════════════════════════════════════

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Routes } from './routes';

// Placeholder screens — will be built in auth phase
import LoginScreen from '../screens/auth/LoginScreen';
import OtpScreen from '../screens/auth/OtpScreen';

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name={Routes.AUTH.LOGIN} component={LoginScreen} />
      <Stack.Screen name={Routes.AUTH.OTP} component={OtpScreen} />
    </Stack.Navigator>
  );
}
