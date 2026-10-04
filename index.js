import { registerRootComponent } from 'expo';
import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './App';
import {
  handleNotifeeBackgroundEvent,
  replanFromStoredContext,
} from './src/notifications/prayerNotifications';

notifee.onBackgroundEvent(handleNotifeeBackgroundEvent);
notifee.onForegroundEvent(handleNotifeeBackgroundEvent);

AppRegistry.registerHeadlessTask('WalAsrReplanTask', () => async () => {
  try {
    await replanFromStoredContext('topup');
  } catch (e) {
    console.warn('[replan] Headless task replan failed:', e);
  }
});

registerRootComponent(App);

