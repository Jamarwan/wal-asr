import { NativeModules, Platform } from 'react-native';

export interface PrayerWidgetInterface {
  setData(json: string): Promise<boolean>;
  markTimeZoneUnavailable(language: string): Promise<boolean>;
}

export function getPrayerWidgetModule(): PrayerWidgetInterface | null {
  if (Platform.OS !== 'android') return null;
  return NativeModules.PrayerWidget || null;
}
