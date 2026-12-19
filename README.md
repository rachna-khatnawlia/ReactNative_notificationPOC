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

### 14. FCM token

`getFcmToken()` in `notificationHelper.ts` gets the device's FCM token. `App.tsx` shows it on screen after permission is granted. Long-press the token to copy it.

The iOS simulator can't get a token. Use a physical iPhone, with an APNs key uploaded in Firebase under **Project settings → Cloud Messaging**.

### 15. Send a test notification

1. In the Firebase console, open **Messaging** and create a new campaign.
2. Enter a title and text, then click **Send test message**.
3. Paste the FCM token and click **Test**.

### 16. Receiving notifications

| App state | What happens | Code |
|---|---|---|
| Open | FCM shows nothing, so the app shows a local banner (Android only, because iOS shows it already) | `listenForForegroundMessages()` with `setNotificationHandler` |
| Background or killed | The system shows the notification | `setBackgroundMessageHandler` in `index.ts` receives the data |

`setBackgroundMessageHandler` must be in `index.ts`, before `registerRootComponent`.

### 17. Notification taps

`listenForNotificationTaps()` logs every tap. Filter the Metro logs by `[Notification tap]` to see them.

| App state when tapped | Event |
|---|---|
| Killed | `getInitialNotification` |
| Background | `onNotificationOpenedApp` |
| Open | `addNotificationResponseReceivedListener` |

On Android, a force-stopped app gets no notifications until it's opened again. Swiping the app away is fine.

## Notes

- **Notifee** isn't used because its repo is archived. Its last release was in December 2024.
- **Expo push service** is an alternative to Firebase messaging. It uses `getExpoPushTokenAsync()`, and you send tests from https://expo.dev/notifications.
