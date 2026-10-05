import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

const { WalAsrAod } = NativeModules;

export interface AodInterface {
  isCharging(): Promise<boolean>;
  openScreensaverSettings(): Promise<boolean>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

export function getAodModule(): AodInterface | null {
  return WalAsrAod || null;
}

export const aodEventEmitter = WalAsrAod && Platform.OS === 'android'
  ? new NativeEventEmitter(WalAsrAod)
  : null;
