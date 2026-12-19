import { registerRootComponent } from 'expo';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

import App from './App';

// Runs when an FCM message arrives while the app is in the background or killed.
// It must be registered here, outside any component, before the app is registered.
// Notification messages (title + body) are shown by the system automatically.
setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  console.log('Background message:', remoteMessage);
});

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
