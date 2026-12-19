import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Button, Linking, StyleSheet, Text, View } from "react-native";
import {
  PermissionResult,
  getFcmToken,
  listenForForegroundMessages,
  listenForNotificationTaps,
  requestNotificationPermission,
} from "./src/notifications/notificationHelper";

export default function App() {
  const [permission, setPermission] = useState<PermissionResult | null>(null);
  const [fcmToken, setFcmToken] = useState<string | null>(null);

  const askPermission = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);

    if (result.granted) {
      getFcmToken()
        .then(setFcmToken)
        .catch((error) => console.log("FCM token error:", error));
    }
  };

  useEffect(() => {
    askPermission();
    const stopForeground = listenForForegroundMessages();
    const stopTaps = listenForNotificationTaps();
    return () => {
      stopForeground();
      stopTaps();
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notification permission</Text>
      <Text>
        {permission === null
          ? "Checking…"
          : permission.granted
          ? "Granted ✅"
          : "Not granted ❌"}
      </Text>

      {permission &&
        !permission.granted &&
        (permission.canAskAgain ? (
          <Button title="Ask again" onPress={askPermission} />
        ) : (
          <Button
            title="Open settings"
            onPress={() => Linking.openSettings()}
          />
        ))}

      {fcmToken && (
        <>
          <Text style={styles.title}>FCM token</Text>
          <Text selectable style={styles.token}>
            {fcmToken}
          </Text>
        </>
      )}

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  token: {
    fontSize: 12,
    textAlign: "center",
  },
});
