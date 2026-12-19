import * as Notifications from 'expo-notifications';
import { getMessaging, getToken, onMessage } from '@react-native-firebase/messaging';
import { Platform } from 'react-native';

// Show notifications as a banner even when the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export type PermissionResult = {
  granted: boolean;
  canAskAgain: boolean;
};

/**
 * Asks the user for notification permission.
 * On Android 13+ a notification channel must exist before the prompt can show.
 */
export async function requestNotificationPermission(): Promise<PermissionResult> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) {
    return { granted: current.granted, canAskAgain: current.canAskAgain };
  }

  const result = await Notifications.requestPermissionsAsync();
  return { granted: result.granted, canAskAgain: result.canAskAgain };
}

/**
 * Returns this device's FCM token. Paste it into the Firebase console
 * ("Send test message") to send a notification to this device.
 * Call it after notification permission is granted.
 */
export async function getFcmToken(): Promise<string> {
  const token = await getToken(getMessaging());
  console.log('FCM token:', token);
  return token;
}

/**
 * FCM doesn't show a notification while the app is open,
 * so show it ourselves as a local notification.
 * Returns a function that stops listening.
 */
export function listenForForegroundMessages(): () => void {
  return onMessage(getMessaging(), async remoteMessage => {
    console.log('Foreground message:', remoteMessage);

    // Android doesn't show FCM messages while the app is open, so show it ourselves.
    // iOS already shows it through setNotificationHandler.
    if (Platform.OS === 'android') {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: remoteMessage.notification?.title,
          body: remoteMessage.notification?.body,
          data: remoteMessage.data,
        },
        trigger: null,
      });
    }
  });
}
