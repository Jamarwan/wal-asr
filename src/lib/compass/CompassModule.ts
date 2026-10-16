import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import * as Location from 'expo-location';

type NativeCompass = {
  startUpdates(latitude?: number, longitude?: number): void;
  stopUpdates(): void;
  hasSystemCompass?: () => Promise<boolean>;
  openSystemCompass?: () => Promise<boolean>;
};

const Native = (NativeModules.CompassModule as NativeCompass | null) ?? null;

export const hasNativeModule = Boolean(Native);

export interface CompassHeadingEvent {
  heading: number; // degrees from True North (0-360)
  accuracy: number; // degrees accuracy (<0 means unreliable/calibration needed)
  pitch?: number; // pitch tilt in degrees (-180 to 180)
  roll?: number; // roll tilt in degrees (-90 to 90)
}

type HeadingListener = (event: CompassHeadingEvent) => void;

class UniversalCompassService {
  private nativeEmitter: NativeEventEmitter | null = Native
    ? new NativeEventEmitter(NativeModules.CompassModule)
    : null;
  private nativeSub: any = null;
  private locationSub: Location.LocationSubscription | null = null;
  private listeners = new Set<HeadingListener>();
  private isStreaming = false;

  addListener(listener: HeadingListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async startUpdates(latitude: number, longitude: number): Promise<void> {
    if (this.isStreaming) return;
    this.isStreaming = true;

    // 1. Android / iOS Native Module path (Best accuracy, 50Hz sensor fusion)
    if (Native && this.nativeEmitter) {
      this.nativeSub = this.nativeEmitter.addListener('CompassHeading', (data: CompassHeadingEvent) => {
        this.emitHeading(data);
      });
      if (Platform.OS === 'android') {
        Native.startUpdates(latitude, longitude);
      } else {
        Native.startUpdates();
      }
      return;
    }

    // 2. iOS CoreLocation fallback (uses Apple CLLocationManager via expo-location)
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'granted') {
        this.locationSub = await Location.watchHeadingAsync((headingData) => {
          // On iOS, trueHeading is true geographic north (>=0).
          // If negative, fallback to magHeading.
          const trueHeading =
            headingData.trueHeading >= 0 ? headingData.trueHeading : headingData.magHeading;
          this.emitHeading({
            heading: (trueHeading + 360) % 360,
            accuracy: headingData.accuracy ?? 15,
          });
        });
        return;
      }
    } catch (e) {
      console.warn('[CompassService] Location heading fallback error:', e);
    }
  }

  stopUpdates(): void {
    if (!this.isStreaming) return;
    this.isStreaming = false;

    if (Native) {
      try {
        Native.stopUpdates();
      } catch (_) {}
    }
    if (this.nativeSub) {
      this.nativeSub.remove();
      this.nativeSub = null;
    }
    if (this.locationSub) {
      this.locationSub.remove();
      this.locationSub = null;
    }
  }

  private emitHeading(event: CompassHeadingEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (_) {}
    }
  }
}

export const CompassService = new UniversalCompassService();
