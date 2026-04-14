// ════════════════════════════════════════════════════════════
//  Push Notification Service
//  Handles Firebase Cloud Messaging + Notifee for local display
//  Uses modular Firebase API (v22+)
// ════════════════════════════════════════════════════════════

import {
  getMessaging,
  getToken,
  onMessage,
  onTokenRefresh,
  requestPermission,
  setBackgroundMessageHandler,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import type { RemoteMessage } from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { Platform, PermissionsAndroid } from 'react-native';
import { useNotificationStore } from '../stores/notification.store';
import { apiClient } from './api';
import { API_ROUTES } from '@quick-cuts/shared';

const CHANNEL_ID = 'quickcuts_default';

// ─── Create notification channel (Android) ───────────────
async function ensureChannel() {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'QuickCuts Notifications',
    importance: AndroidImportance.HIGH,
    vibration: true,
    sound: 'default',
  });
}

// ─── Request permission ──────────────────────────────────
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) return false;
    }

    const msg = getMessaging();
    const authStatus = await requestPermission(msg);
    const enabled =
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL;

    return enabled;
  } catch (e) {
    console.warn('[Push] Permission request failed', e);
    return false;
  }
}

// ─── Register FCM token with backend ─────────────────────
export async function registerPushToken(): Promise<void> {
  try {
    const msg = getMessaging();
    const token = await getToken(msg);
    console.log('[Push] FCM token:', token);
    await apiClient.post(API_ROUTES.NOTIFICATION_REGISTER_TOKEN, {
      token,
      platform: Platform.OS,
    });
    console.log('[Push] Token registered with backend');
  } catch (e) {
    console.warn('[Push] Failed to register token', e);
  }
}

// ─── Display a local notification via Notifee ────────────
export async function displayNotification(
  title: string,
  body: string,
  data?: Record<string, any>,
) {
  await ensureChannel();
  await notifee.displayNotification({
    title,
    body,
    data,
    android: {
      channelId: CHANNEL_ID,
      smallIcon: 'ic_launcher',
      pressAction: { id: 'default' },
      importance: AndroidImportance.HIGH,
    },
  });
}

// ─── Handle incoming FCM message (foreground) ────────────
function onMessageReceived(message: RemoteMessage) {
  console.log('[Push] Foreground message:', message);
  const { notification, data } = message;

  // Display local notification
  if (notification?.title) {
    displayNotification(
      notification.title,
      notification.body ?? '',
      data as Record<string, any>,
    );
  }

  // Also add to Zustand store for in-app list
  if (data?.id) {
    useNotificationStore.getState().addRealTimeNotification({
      id: data.id as string,
      type: (data.type as string) ?? 'SYSTEM',
      title: notification?.title ?? 'Notification',
      body: notification?.body ?? '',
      data: data as Record<string, any>,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
}

// ─── Initialize push notifications ───────────────────────
export async function initPushNotifications(): Promise<void> {
  try {
    const permitted = await requestNotificationPermission();
    if (!permitted) {
      console.log('[Push] Permission denied, skipping');
      return;
    }

    await ensureChannel();
    await registerPushToken();

    const msg = getMessaging();

    // Listen for foreground messages
    onMessage(msg, onMessageReceived);

    // Handle token refresh
    onTokenRefresh(msg, async (newToken) => {
      console.log('[Push] Token refreshed:', newToken);
      try {
        await apiClient.post(API_ROUTES.NOTIFICATION_REGISTER_TOKEN, {
          token: newToken,
          platform: Platform.OS,
        });
      } catch (e) {
        console.warn('[Push] Failed to re-register refreshed token', e);
      }
    });

    // Handle background message (must be set in index.js too)
    setBackgroundMessageHandler(msg, async (message) => {
      console.log('[Push] Background message:', message);
      // Notifee will auto-display the notification from FCM
    });

    console.log('[Push] Initialized successfully');
  } catch (e) {
    console.warn('[Push] Init failed', e);
  }
}
