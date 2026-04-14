// ════════════════════════════════════════════════════════════
//  Barber Tab Navigator
//  Bottom nav: Dashboard | Queue | Analytics | Messages | Profile
//  Uses floating glass pill style with Material icons
// ════════════════════════════════════════════════════════════

import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Routes } from './routes';
import { createBarberTabBar, FloatingTimerBanner } from '../components';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../i18n';

import PlaceholderScreen from '../screens/PlaceholderScreen';

// Barber Screens
import BarberDashboardScreen from '../screens/barber/DashboardScreen';
import BarberQueueScreen from '../screens/barber/QueueScreen';
import LiveQueueScreen from '../screens/barber/LiveQueueScreen';
import CheckInVerificationScreen from '../screens/barber/CheckInVerificationScreen';
import BarberProfileScreen from '../screens/barber/ProfileScreen';
import SalonSetupScreen from '../screens/barber/SalonSetupScreen';
import AddBarberScreen from '../screens/barber/AddBarberScreen';
import SalonSuccessScreen from '../screens/barber/SalonSuccessScreen';
import ServiceTimerScreen from '../screens/barber/ServiceTimerScreen';
import NextCustomerScreen from '../screens/barber/NextCustomerScreen';
import SkipCustomerScreen from '../screens/barber/SkipCustomerScreen';
import NoShowScreen from '../screens/barber/NoShowScreen';
import ConfirmSkipScreen from '../screens/barber/ConfirmSkipScreen';
import ConfirmNoShowScreen from '../screens/barber/ConfirmNoShowScreen';
import StaffManagementScreen from '../screens/barber/StaffManagementScreen';
import StaffDetailScreen from '../screens/barber/StaffDetailScreen';
import LeaveCalendarScreen from '../screens/barber/LeaveCalendarScreen';
import RequestLeaveScreen from '../screens/barber/RequestLeaveScreen';
import LeaveRequestsScreen from '../screens/barber/LeaveRequestsScreen';
import BarberReviewsScreen from '../screens/barber/ReviewsScreen';
import AllBookingsScreen from '../screens/barber/AllBookingsScreen';
import BarberNotificationsScreen from '../screens/barber/BarberNotificationsScreen';
import AppPreferencesScreen from '../screens/customer/AppPreferencesScreen';
import PrivacySettingsScreen from '../screens/customer/PrivacySettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function BarberTabs() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      tabBar={createBarberTabBar}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
      }}
      sceneContainerStyle={{
        backgroundColor: colors.bgDarkAlt,
      }}
    >
      <Tab.Screen 
        name={Routes.BARBER.DASHBOARD} 
        component={BarberDashboardScreen} 
        options={{ title: t('tab.dashboard') }} 
      />
      <Tab.Screen 
        name={Routes.BARBER.QUEUE} 
        component={BarberQueueScreen} 
        options={{ title: t('tab.queue') }} 
      />
      <Tab.Screen 
        name={Routes.BARBER.ANALYTICS} 
        component={PlaceholderScreen} 
        options={{ title: t('tab.analytics') }} 
      />
      <Tab.Screen 
        name={Routes.BARBER.MESSAGES} 
        component={PlaceholderScreen} 
        options={{ title: t('tab.messages') }} 
      />
      <Tab.Screen 
        name={Routes.BARBER.PROFILE} 
        component={BarberProfileScreen} 
        options={{ title: t('tab.profile') }} 
      />
    </Tab.Navigator>
  );
}

export default function BarberNavigator() {
  return (
    <View style={{ flex: 1 }}>
    <FloatingTimerBanner />
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name={Routes.BARBER.TABS} component={BarberTabs} />
      {/* Push screens go here */}
      <Stack.Screen name={Routes.BARBER.LIVE_QUEUE} component={LiveQueueScreen} />
      <Stack.Screen name={Routes.BARBER.ADD_WALK_IN} component={PlaceholderScreen} />
      <Stack.Screen name={Routes.BARBER.CALL_NEXT} component={PlaceholderScreen} />
      <Stack.Screen name={Routes.BARBER.CHECK_IN} component={CheckInVerificationScreen} />
      <Stack.Screen name={Routes.BARBER.SERVICE_TIMER} component={ServiceTimerScreen} />
      <Stack.Screen name={Routes.BARBER.NEXT_CUSTOMER} component={NextCustomerScreen} />
      <Stack.Screen name={Routes.BARBER.SKIP_CUSTOMER} component={SkipCustomerScreen} />
      <Stack.Screen name={Routes.BARBER.NO_SHOW} component={NoShowScreen} />
      <Stack.Screen name={Routes.BARBER.CONFIRM_SKIP} component={ConfirmSkipScreen} />
      <Stack.Screen name={Routes.BARBER.CONFIRM_NO_SHOW} component={ConfirmNoShowScreen} />
      <Stack.Screen name={Routes.BARBER.STAFF_MANAGEMENT} component={StaffManagementScreen} />
      <Stack.Screen name={Routes.BARBER.STAFF_DETAIL} component={StaffDetailScreen} />
      <Stack.Screen name={Routes.BARBER.LEAVE_CALENDAR} component={LeaveCalendarScreen} />
      <Stack.Screen name={Routes.BARBER.REQUEST_LEAVE} component={RequestLeaveScreen} />
      <Stack.Screen name={Routes.BARBER.LEAVE_REQUESTS} component={LeaveRequestsScreen} />
      <Stack.Screen name={Routes.BARBER.BROADCAST} component={PlaceholderScreen} />
      <Stack.Screen name={Routes.BARBER.CHAT} component={PlaceholderScreen} />
      <Stack.Screen name={Routes.BARBER.REVIEWS} component={BarberReviewsScreen} />
      <Stack.Screen name={Routes.BARBER.NOTIFICATIONS} component={BarberNotificationsScreen} />
      <Stack.Screen name={Routes.BARBER.APP_PREFERENCES} component={AppPreferencesScreen} />
      <Stack.Screen name={Routes.BARBER.PRIVACY_SETTINGS} component={PrivacySettingsScreen} />
      <Stack.Screen name={Routes.BARBER.SALON_SETUP} component={SalonSetupScreen} />
      <Stack.Screen name={Routes.BARBER.ADD_BARBER} component={AddBarberScreen} />
      <Stack.Screen name="Barber/SalonSuccess" component={SalonSuccessScreen} />
      <Stack.Screen name={Routes.BARBER.ALL_BOOKINGS} component={AllBookingsScreen} />
    </Stack.Navigator>
    </View>
  );
}
