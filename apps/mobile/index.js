/**
 * @format
 */

// Must stay first: provides crypto.getRandomValues (OS secure random) for login encryption.
import 'react-native-get-random-values';
import 'react-native-gesture-handler';
import { getApps } from '@react-native-firebase/app';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Pushes that arrive in the background are shown by the system; the inbox refreshes when
// the app opens. The handler must still be set before the app registers. Builds without
// a Firebase config file have no default app, and push is off.
if (getApps().length > 0) {
  setBackgroundMessageHandler(getMessaging(), async () => {});
}

AppRegistry.registerComponent(appName, () => App);
