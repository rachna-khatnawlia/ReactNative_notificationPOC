import * as Notifications from 'expo-notifications';
import {
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';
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

/** Returns this device's FCM token, used to send test messages from the Firebase console. */
export async function getFcmToken(): Promise<string> {
  const token = await getToken(getMessaging());
  return token;
}

/** Handles FCM messages that arrive while the app is open. Returns a function that stops listening. */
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

/** FCM notifications also reach expo-notifications as type "push", without their title and body. */
function isFcmNotification(response: Notifications.NotificationResponse) {
  const trigger = response.notification.request.trigger;
  return !!trigger && 'type' in trigger && trigger.type === 'push';
}

/**
 * Listens for notification taps in all three app states.
 * Every tap is logged once as "[Notification tap] <MODE>" with its title, body and data.
 * Returns a function that stops listening.
 */
export function listenForNotificationTaps(): () => void {
  const messaging = getMessaging();

  // 1. KILLED: an FCM notification launched the app.
  getInitialNotification(messaging).then(message => {
    if (message) {
      console.log('[Notification tap] KILLED', message.notification, message.data);
    }
  });

  // 2. BACKGROUND: an FCM notification brought the app back.
  const stopBackground = onNotificationOpenedApp(messaging, message => {
    console.log('[Notification tap] BACKGROUND', message);
  });

  // 3. FOREGROUND: the local notification shown while the app is open was tapped.
  const foregroundSubscription = Notifications.addNotificationResponseReceivedListener(response => {
    if (isFcmNotification(response)) return; // already handled by 1 or 2
    console.log('[Notification tap] FOREGROUND', response.notification.request.content);
  });

  return () => {
    stopBackground();
    foregroundSubscription.remove();
  };
}
