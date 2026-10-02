import { NativeModules, Platform } from 'react-native';

/**
 * WalAsrAdhanPlayer — JS bridge to AdhanPlayerService (Android only).
 *
 * The native module launches/stops a Foreground Service that plays adhan audio
 * on STREAM_ALARM. This makes the adhan:
 *   - Audible in Silent / Vibrate mode
 *   - Immune to notification shade expansion (MIUI, HyperOS, Samsung)
 *   - Not interruptible by other notification sounds
 *
 * On iOS, all methods are no-ops — iOS uses the notification channel sound
 * (capped at 30s) or AVAudioPlayer opened in the foreground.
 *
 * Sound name mapping (must match res/raw filenames without extension):
 *   makkah          -> adhan_makkah
 *   madinah         -> adhan_madina
 *   fajr_makkah     -> adhan_makkah
 *   fajr_madinah    -> adhan_madina
 *   etc.
 */

type AdhanPlayerNative = {
  play(soundName: string, prayerName: string): Promise<boolean>;
  playUri(uri: string, prayerName: string): Promise<boolean>;
  stop(): Promise<boolean>;
};

const native: AdhanPlayerNative | undefined =
  Platform.OS === 'android'
    ? (NativeModules.WalAsrAdhanPlayer as AdhanPlayerNative | undefined)
    : undefined;

/**
 * Maps the audioService SOUND_CATALOG keys to res/raw filenames.
 * The keys come from AppSettings.adhanAudio.soundType / fajrSoundType.
 */
const SOUND_KEY_TO_RAW: Record<string, string> = {
  // Standard adhans
  makkah: 'adhan_makkah',
  madinah: 'adhan_madina',
  quds: 'adhan_aqsa',
  abdul_basit: 'adhan_abdul_basit',
  minshawi: 'adhan_minshawi',
  egypt: 'adhan_egypt',
  yusuf_islam: 'adhan_yusuf_islam',
  short_takbeer: 'adhan_hafiz_murad',
  // Fajr-specific
  fajr_makkah: 'adhan_makkah',
  fajr_madinah: 'adhan_madina',
  fajr_aqsa: 'adhan_aqsa',
  fajr_abdul_basit: 'adhan_abdul_basit',
  // Extras carried by prayerNotifications channel list
  adhan_makkah: 'adhan_makkah',
  adhan_madina: 'adhan_madina',
  adhan_aqsa: 'adhan_aqsa',
  adhan_abdul_basit: 'adhan_abdul_basit',
  adhan_minshawi: 'adhan_minshawi',
  adhan_egypt: 'adhan_egypt',
  adhan_yusuf_islam: 'adhan_yusuf_islam',
  adhan_hafiz_murad: 'adhan_hafiz_murad',
  adhan_abdul_ghaffar: 'adhan_abdul_ghaffar',
  adhan_abdul_hakam: 'adhan_abdul_hakam',
  adhan_al_hussaini: 'adhan_al_hussaini',
  adhan_bakir_bash: 'adhan_bakir_bash',
  adhan_hafez: 'adhan_hafez',
  adhan_halab: 'adhan_halab',
  adhan_naghshbandi: 'adhan_naghshbandi',
  adhan_saber: 'adhan_saber',
  adhan_sharif_doman: 'adhan_sharif_doman',
};

/** Convert an audioService sound key to the matching res/raw name. */
export function soundKeyToRaw(key: string): string {
  return SOUND_KEY_TO_RAW[key] ?? 'adhan_makkah';
}

export const AdhanPlayer = {
  /**
   * Start adhan playback via foreground service (Android only).
   * @param soundKey  A key from SOUND_CATALOG (e.g. 'makkah') or a direct res/raw name
   * @param prayerName  Display name shown in the foreground notification
   */
  async play(soundKey: string, prayerName = ''): Promise<boolean> {
    if (!native) return false;
    const rawName = soundKeyToRaw(soundKey);
    return native.play(rawName, prayerName).catch(() => false);
  },

  /**
   * Start playback from a custom URI (content:// or file://) — Android only.
   */
  async playUri(uri: string, prayerName = ''): Promise<boolean> {
    if (!native) return false;
    return native.playUri(uri, prayerName).catch(() => false);
  },

  /**
   * Stop the adhan foreground service immediately.
   */
  async stop(): Promise<boolean> {
    if (!native) return false;
    return native.stop().catch(() => false);
  },

  /** True when the native module is available (Android only). */
  isSupported(): boolean {
    return native != null;
  },
};
