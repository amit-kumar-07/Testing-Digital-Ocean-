// ════════════════════════════════════════════════════════════
//  Customer Tab Navigator
//  Bottom nav: Home | Explore | Bookings | Messages | Profile
//  Uses floating glass pill style with Material icons
// ════════════════════════════════════════════════════════════

import React, { useEffect, useRef } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Routes } from './routes';
import { createCustomerTabBar } from '../components';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../i18n';
import { BookingStore } from '../store/BookingStore';

import PlaceholderScreen from '../screens/PlaceholderScreen';

// Customer Screens
import CustomerHomeScreen from '../screens/customer/HomeScreen';
import CustomerExploreScreen from '../screens/customer/ExploreScreen';
import CustomerLiveQueueScreen from '../screens/customer/LiveQueueScreen';
import CustomerProfileScreen from '../screens/customer/ProfileScreen';
import SalonDetailScreen from '../screens/customer/SalonDetailScreen';
import SelectBarberScreen from '../screens/customer/SelectBarberScreen';
import ConfirmBookingScreen from '../screens/customer/ConfirmBookingScreen';
import BookingConfirmedScreen from '../screens/customer/BookingConfirmedScreen';
import LiveQueueTicketScreen from '../screens/customer/LiveQueueTicketScreen';
import CheckInScreen from '../screens/customer/CheckInScreen';
import NearbySalonsScreen from '../screens/customer/NearbySalonsScreen';
import AllBarbersScreen from '../screens/customer/AllBarbersScreen';
import BarberProfileScreen from '../screens/customer/BarberProfileScreen';
import NotificationsScreen from '../screens/customer/NotificationsScreen';
import MyBookingsScreen from '../screens/customer/MyBookingsScreen';
import FavoriteSalonsScreen from '../screens/customer/FavoriteSalonsScreen';
import NotificationSettingsScreen from '../screens/customer/NotificationSettingsScreen';
import PrivacySettingsScreen from '../screens/customer/PrivacySettingsScreen';
import AppPreferencesScreen from '../screens/customer/AppPreferencesScreen';
import AccountDeletionScreen from '../screens/customer/AccountDeletionScreen';
import LoyaltyDashboardScreen from '../screens/customer/LoyaltyDashboardScreen';
import RateReviewScreen from '../screens/customer/RateReviewScreen';
import MyReviewsScreen from '../screens/customer/MyReviewsScreen';
import CustomerMessagesListScreen from '../screens/customer/CustomerMessagesListScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function CustomerTabs() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      tabBar={createCustomerTabBar}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
      }}
      sceneContainerStyle={{
        backgroundColor: colors.bgDark,
      }}
    >
      <Tab.Screen 
        name={Routes.CUSTOMER.HOME} 
        component={CustomerHomeScreen} 
        options={{ title: t('tab.home') }} 
      />
      <Tab.Screen 
        name={Routes.CUSTOMER.EXPLORE} 
        component={CustomerExploreScreen} 
        options={{ title: t('tab.explore') }} 
      />
      <Tab.Screen 
        name={Routes.CUSTOMER.BOOKINGS} 
        component={MyBookingsScreen} 
        options={{ title: t('tab.bookings') }} 
      />
      <Tab.Screen 
        name={Routes.CUSTOMER.MESSAGES} 
        component={CustomerMessagesListScreen} 
        options={{ title: t('tab.messages') }} 
      />
      <Tab.Screen 
        name={Routes.CUSTOMER.PROFILE} 
        component={CustomerProfileScreen} 
        options={{ title: t('tab.profile') }} 
      />
    </Tab.Navigator>
  );
}

export default function CustomerNavigator() {
  const navigation = useNavigation<any>();
  const wasInProgress = useRef(false);
  const wasCalled = useRef(false);

  // Auto-navigate to CheckInScreen when service starts or customer is called
  useEffect(() => {
    const handleChange = () => {
      const q = BookingStore.getQueue();

      // Auto-navigate when service starts (IN_CHAIR)
      if (q.serviceInProgress && !wasInProgress.current) {
        wasInProgress.current = true;
        console.log('[CustomerNavigator] Service started → navigating to CheckIn');
        navigation.navigate(Routes.CUSTOMER.CHECK_IN, {
          barber: q.barber ?? { name: '', avatar: null },
          salon: q.salon ?? '',
          salonId: q.salonId ?? '',
        });
      } else if (!q.serviceInProgress) {
        wasInProgress.current = false;
      }

      // Auto-navigate when customer is called (CALLED)
      if (q.customerCalled && !wasCalled.current && !q.serviceInProgress) {
        wasCalled.current = true;
        console.log('[CustomerNavigator] Customer called → navigating to CheckIn');
        navigation.navigate(Routes.CUSTOMER.CHECK_IN, {
          barber: q.barber ?? { name: '', avatar: null },
          salon: q.salon ?? '',
          salonId: q.salonId ?? '',
        });
      } else if (!q.customerCalled) {
        wasCalled.current = false;
      }
    };

    BookingStore.subscribe(handleChange);
    return () => BookingStore.unsubscribe(handleChange);
  }, [navigation]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name={Routes.CUSTOMER.TABS} component={CustomerTabs} />
      {/* Push screens go here */}
      <Stack.Screen name={Routes.CUSTOMER.SALON_DETAIL} component={SalonDetailScreen} />
      <Stack.Screen name={Routes.CUSTOMER.SELECT_BARBER} component={SelectBarberScreen} />
      <Stack.Screen name={Routes.CUSTOMER.CONFIRM_BOOKING} component={ConfirmBookingScreen} />
      <Stack.Screen name={Routes.CUSTOMER.BOOKING_CONFIRMED} component={BookingConfirmedScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name={Routes.CUSTOMER.BOOKING_DETAIL} component={PlaceholderScreen} />
      <Stack.Screen name={Routes.CUSTOMER.LIVE_QUEUE} component={CustomerLiveQueueScreen} />
      <Stack.Screen name={Routes.CUSTOMER.LIVE_QUEUE_TICKET} component={LiveQueueTicketScreen} />
      <Stack.Screen name={Routes.CUSTOMER.CHECK_IN} component={CheckInScreen} />
      <Stack.Screen name={Routes.CUSTOMER.NEARBY_SALONS} component={NearbySalonsScreen} />
      <Stack.Screen name={Routes.CUSTOMER.ALL_BARBERS} component={AllBarbersScreen} />
      <Stack.Screen name={Routes.CUSTOMER.BARBER_PROFILE} component={BarberProfileScreen} />
      <Stack.Screen name={Routes.CUSTOMER.CHAT} component={PlaceholderScreen} />
      <Stack.Screen name={Routes.CUSTOMER.RATE_REVIEW} component={RateReviewScreen} />
      <Stack.Screen name={Routes.CUSTOMER.MY_REVIEWS} component={MyReviewsScreen} />
      <Stack.Screen name={Routes.CUSTOMER.NOTIFICATIONS} component={NotificationsScreen} />
      <Stack.Screen name={Routes.CUSTOMER.LOYALTY} component={LoyaltyDashboardScreen} />
      <Stack.Screen name={Routes.CUSTOMER.FAVORITE_SALONS} component={FavoriteSalonsScreen} />
      <Stack.Screen name={Routes.CUSTOMER.NOTIFICATION_SETTINGS} component={NotificationSettingsScreen} />
      <Stack.Screen name={Routes.CUSTOMER.PRIVACY_SETTINGS} component={PrivacySettingsScreen} />
      <Stack.Screen name={Routes.CUSTOMER.APP_PREFERENCES} component={AppPreferencesScreen} />
      <Stack.Screen name={Routes.CUSTOMER.ACCOUNT_DELETION} component={AccountDeletionScreen} />
    </Stack.Navigator>
  );
}
