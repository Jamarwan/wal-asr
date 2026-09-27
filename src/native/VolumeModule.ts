import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

export interface VolumeStatus {
  volume: number; // 0.0 to 1.0
  isMuted: boolean;
}

type NativeVolumeType = {
  getVolume(): Promise<VolumeStatus>;
  setVolume(volume: number, showUI?: boolean): Promise<boolean>;
  setMuted(muted: boolean): Promise<boolean>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
};

const NativeVolume = (NativeModules.VolumeModule as NativeVolumeType | null) ?? null;

export const isNativeVolumeAvailable = Boolean(NativeVolume && Platform.OS === 'android');

class VolumeManagerService {
  private emitter: NativeEventEmitter | null = NativeVolume
    ? new NativeEventEmitter(NativeModules.VolumeModule)
    : null;
  private listeners = new Set<(status: VolumeStatus) => void>();
  private nativeSub: any = null;
  private currentStatus: VolumeStatus = { volume: 1.0, isMuted: false };

  constructor() {
    this.init();
  }

  private init() {
    if (!isNativeVolumeAvailable || !this.emitter) return;

    this.nativeSub = this.emitter.addListener('VolumeChanged', (status: VolumeStatus) => {
      this.currentStatus = status;
      this.notifyListeners(status);
    });

    NativeVolume!.getVolume()
      .then((status) => {
        if (status && typeof status.volume === 'number') {
          this.currentStatus = status;
          this.notifyListeners(status);
        }
      })
      .catch(() => {});
  }

  private notifyListeners(status: VolumeStatus) {
    this.listeners.forEach((listener) => {
      try {
        listener(status);
      } catch (err) {
        console.warn('[VolumeService] Listener error:', err);
      }
    });
  }

  isAvailable(): boolean {
    return isNativeVolumeAvailable;
  }

  getCurrentStatus(): VolumeStatus {
    return this.currentStatus;
  }

  async getVolume(): Promise<VolumeStatus> {
    if (NativeVolume) {
      try {
        const res = await NativeVolume.getVolume();
        if (res && typeof res.volume === 'number') {
          this.currentStatus = res;
          return res;
        }
      } catch (err) {
        console.warn('[VolumeService] getVolume error:', err);
      }
    }
    return this.currentStatus;
  }

  async setVolume(volume: number, showUI: boolean = false): Promise<boolean> {
    const clamped = Math.max(0, Math.min(1, volume));
    this.currentStatus.volume = clamped;
    if (clamped > 0 && this.currentStatus.isMuted) {
      this.currentStatus.isMuted = false;
    }
    if (NativeVolume) {
      try {
        return await NativeVolume.setVolume(clamped, showUI);
      } catch (err) {
        console.warn('[VolumeService] setVolume error:', err);
      }
    }
    return true;
  }

  async setMuted(muted: boolean): Promise<boolean> {
    this.currentStatus.isMuted = muted;
    if (NativeVolume) {
      try {
        return await NativeVolume.setMuted(muted);
      } catch (err) {
        console.warn('[VolumeService] setMuted error:', err);
      }
    }
    return true;
  }

  addListener(listener: (status: VolumeStatus) => void): () => void {
    this.listeners.add(listener);
    // Call immediately with last known status
    try {
      listener(this.currentStatus);
    } catch {}

    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const VolumeService = new VolumeManagerService();
