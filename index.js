import { registerRootComponent } from 'expo';
import notifee from '@notifee/react-native';
import App from './App';
import { handleNotifeeBackgroundEvent } from './src/notifications/prayerNotifications';

notifee.onBackgroundEvent(handleNotifeeBackgroundEvent);
notifee.onForegroundEvent(handleNotifeeBackgroundEvent);

registerRootComponent(App);
