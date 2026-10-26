import { registerRootComponent } from 'expo';
import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './App';
import {
  handleNotifeeBackgroundEvent,
  replanFromStoredContext,
} from './src/notifications/prayerNotifications';
import { refreshPrayerWidgetsAfterUnlock } from './src/widget/refreshPrayerWidgetsTask';

notifee.onBackgroundEvent(handleNotifeeBackgroundEvent);
notifee.onForegroundEvent(handleNotifeeBackgroundEvent);

AppRegistry.registerHeadlessTask('WalAsrReplanTask', () => async () => {
  try {
    await replanFromStoredContext('topup');
  } catch (e) {
    console.warn('[replan] Headless task replan failed:', e);
  }
});

AppRegistry.registerHeadlessTask('WalAsrWidgetRefreshTask', () => async () => {
  try {
    await refreshPrayerWidgetsAfterUnlock();
  } catch (e) {
    console.warn('[widgets] Background refresh after screen unlock failed:', e);
  }
});

registerRootComponent(App);
