/**
 * @format
 * React Native entry point — registered component name must match
 * the "name" field in app.json.
 */
import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import App from './src/App';
import { name as appName } from './app.json';

// Register FCM background handler at entry-point level (required for Android)
setBackgroundMessageHandler(getMessaging(), async (message) => {
  console.log('[Push] Background message received:', message);
  // Notifee auto-displays the notification from the FCM payload
});

AppRegistry.registerComponent(appName, () => App);
