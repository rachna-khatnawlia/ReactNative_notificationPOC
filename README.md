# NotificationPOC

An Expo (SDK 58) proof of concept for notifications.

## Push notification setup

### 1. Create a Firebase project

1. Open the [Firebase console](https://console.firebase.google.com).
2. Click **Create a project**, enter a project name, and continue through the setup.

### 2. Add an Android app

1. In the Firebase project, add an app and choose **Android**.
2. Enter the Android package name, for example `com.notificationPOC`.
3. Click **Register app**.

### 3. Download `google-services.json`

1. Download `google-services.json` from Firebase and put it in the root of this project folder.
2. In Firebase, click **Next**, then click **Continue to console**.

### 4. Update `app.json`

Add these lines to the `android` section of `app.json`:

```json
"android": {
  "package": "com.notificationPOC",
  "googleServicesFile": "./google-services.json"
}
```

The `package` value must match the package name you registered in Firebase.

### 5. Run Expo prebuild

Run this command to generate the native Android project:

```bash
npx expo prebuild --platform android
```

The native changes are added automatically. Prebuild copies `google-services.json` to `android/app/` and adds the Google Services Gradle plugin, so you don't need to edit the `android/` folder by hand.

### 6. Add an iOS app

1. In the Firebase project, add an app and choose **iOS**.
2. Enter the bundle ID: `com.notificationPOC`.
3. Click **Register app**.

### 7. Download `GoogleService-Info.plist`

1. Download `GoogleService-Info.plist` from Firebase and put it in the root of this project folder.
2. In Firebase, click **Next** through the remaining steps, then click **Continue to console**.

### 8. Update `app.json` for iOS

Add these lines to the `ios` section of `app.json`:

```json
"ios": {
  "supportsTablet": true,
  "bundleIdentifier": "com.notificationPOC",
  "googleServicesFile": "./GoogleService-Info.plist"
}
```

The `bundleIdentifier` value must match the bundle ID you registered in Firebase.

### 9. Run Expo prebuild for iOS

Run this command to generate the native iOS project:

```bash
npx expo prebuild --platform ios
```

The native changes are added automatically. Prebuild copies `GoogleService-Info.plist` into the `ios/` project, so you don't need to edit the `ios/` folder by hand.

### 10. Install the packages

```bash
npx expo install expo-notifications @react-native-firebase/app @react-native-firebase/messaging expo-build-properties
```

- `expo-notifications`: asks for notification permission.
- `@react-native-firebase/app` and `@react-native-firebase/messaging`: Firebase Cloud Messaging (FCM).
- `expo-build-properties`: sets the iOS build option that React Native Firebase needs.

### 11. Add the plugins and iOS settings to `app.json`

Add the push settings to the `ios` section:

```json
"ios": {
  "infoPlist": {
    "UIBackgroundModes": ["remote-notification"]
  },
  "entitlements": {
    "aps-environment": "production"
  }
}
```

Add the plugins:

```json
"plugins": [
  "expo-notifications",
  "@react-native-firebase/app",
  [
    "@react-native-firebase/messaging",
    {
      "android": {
        "notificationColor": "#4CAF50"
      }
    }
  ],
  [
    "expo-build-properties",
    {
      "ios": {
        "useFrameworks": "dynamic"
      }
    }
  ]
]
```

React Native Firebase v27 needs `"useFrameworks": "dynamic"` on iOS. With `"static"`, pod install fails.

### 12. Prebuild and run the app

```bash
npx expo prebuild --clean
```

```bash
npx expo run:android
```

```bash
npx expo run:ios
```

If pod install fails with `Unicode Normalization not appropriate for ASCII-8BIT`, add `export LANG=en_US.UTF-8` to `~/.zshrc`, open a new terminal, and run the command again.

React Native Firebase doesn't work in Expo Go. After the first build, start Metro with `npx expo start` and open the installed **NotificationPOC** app. Don't press `i` or `a`, which open Expo Go. Press `j` to open the debugger.

### 13. Notification permission code

All the notification code is in [src/notifications/notificationHelper.ts](src/notifications/notificationHelper.ts).

`requestNotificationPermission()` asks for notification permission:

- On Android it creates a `default` notification channel first. Android 13+ needs one before it shows the permission prompt.
- It returns `{ granted, canAskAgain }`.

`App.tsx` calls it when the app starts and shows **Granted** or **Not granted**. If permission is denied, it shows **Ask again** or **Open settings**.

### 14. FCM token code

`getFcmToken()`, in the same file, calls `getToken(getMessaging())` and logs the token.

`App.tsx` calls it after permission is granted and shows the token on screen. You can select and copy it there, or copy it from the Metro terminal (`FCM token: ...`).

### 15. Send a test notification

1. In the Firebase console, open **Messaging** and create a new notification campaign.
2. Enter a title and text, then click **Send test message**.
3. Paste the FCM token, add it, and click **Test**.

If the app is in the background or closed, Android shows the notification itself.

If the app is open, FCM doesn't show anything. `listenForForegroundMessages()` in `notificationHelper.ts` uses `onMessage` to catch the message and show it as a local notification with `expo-notifications`. `App.tsx` starts this listener when the app opens.

### 16. How notifications show while the app is open

Two pieces of code in `notificationHelper.ts` work together:

- **`Notifications.setNotificationHandler(...)`** decides how a notification is shown while the app is open, for example as a banner with sound. It doesn't create a notification. It only applies to notifications that go through `expo-notifications`.
- **`onMessage` with `scheduleNotificationAsync`** creates the notification. On Android, a message that arrives while the app is open goes only to `onMessage`. Android doesn't show it, and `expo-notifications` never sees it, so the app creates a local notification from it. The handler then lets that local notification appear.

| Platform, app open | `setNotificationHandler` | `scheduleNotificationAsync` in `onMessage` |
|---|---|---|
| Android | Needed, so the local notification can show | Needed, to create the notification |
| iOS | Needed. It shows the FCM notification | Not needed. It would likely show a second copy |

On iOS, `expo-notifications` already handles incoming notifications, so the handler alone shows them. To avoid a duplicate on iOS, create the local notification only on Android:

```ts
if (Platform.OS === 'android') {
  await Notifications.scheduleNotificationAsync({ ... });
}
```

When the app is in the background or closed, neither piece runs. Android and iOS show the notification themselves.

**Note for iOS:** the iOS simulator can't get an FCM token. It reports `messaging/unregistered`. To test on iOS you need:

- a physical iPhone
- a paid Apple Developer account
- an APNs key (`.p8`), uploaded in Firebase under **Project settings → Cloud Messaging**

## Notes

### Why not Notifee?

Notifee (`@notifee/react-native`) adds detailed Android notifications: progress bars, chat styles, call screens and persistent notifications. Its GitHub repo (`invertase/notifee`) is archived, and its last release (v9.1.8) was in December 2024. It isn't confirmed to work with React Native 0.88 or the New Architecture, so this project uses `expo-notifications`.

### Alternative: Expo push service only

Instead of React Native Firebase, you can use only `expo-notifications`:

1. Install `expo-notifications` and `expo-constants`, and add the `expo-notifications` plugin.
2. Run `npx eas-cli@latest init` to get an EAS `projectId`.
3. Get a token with `Notifications.getExpoPushTokenAsync({ projectId })`. It looks like `ExponentPushToken[...]`.
4. Upload the FCM V1 key (Android) and let EAS set up the APNs key (iOS) with `eas credentials`.
5. Send a test from https://expo.dev/notifications.

This gives one token format for both platforms, but you send through Expo's service instead of the Firebase console.
