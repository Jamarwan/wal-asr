import { NativeModules, Platform } from 'react-native';

/**
 * WalAsrAdhanPlayer — JS bridge to AdhanPlayerService + AdhanAlarmScheduler (Android only).
 *
 * The native module launches/stops a Foreground Service that plays adhan audio
 * on STREAM_ALARM. This makes the adhan:
 *   - Audible in Silent / Vibrate mode
 *   - Immune to notification shade expansion (MIUI, HyperOS, Samsung)
 *   - Not interruptible by other notification sounds
 *
 * Scheduled adhans are armed natively (AlarmManager.setAlarmClock) so they fire
 * without waking the JS runtime — the only reliable path on Android 12+.
 *
 * On iOS, all methods are no-ops — iOS uses the notification channel sound
 * (capped at 30s) or AVAudioPlayer opened in the foreground.
 */

type NativeAlarm = {
  id: string;
  at: number;
  sound?: string | null;
  uri?: string | null;
  prayer: string;
  body?: string | null;
};

type AdhanPlayerNative = {
  play(soundName: string, prayerName: string): Promise<boolean>;
  playWithBody?(soundName: string, prayerName: string, body: string): Promise<boolean>;
  playUri(uri: string, prayerName: string): Promise<boolean>;
  playUriWithBody?(uri: string, prayerName: string, body: string): Promise<boolean>;
  stop(): Promise<boolean>;
  isPlaying?(): Promise<boolean>;
  setSchedule?(items: NativeAlarm[]): Promise<number>;
  addAlarm?(item: NativeAlarm): Promise<boolean>;
  cancelAll?(): Promise<boolean>;
  scheduledCount?(): Promise<number>;
  canScheduleExactAlarms?(): Promise<boolean>;
  persistCustomAudio?(uri: string): Promise<string>;
  persistCustomAudioWithKey?(uri: string, key?: string): Promise<string>;
};

const native: AdhanPlayerNative | undefined =
  Platform.OS === 'android'
    ? (NativeModules.WalAsrAdhanPlayer as AdhanPlayerNative | undefined)
    : undefined;

/**
 * SINGLE source of truth: sound key (AppSettings.adhanAudio.soundType / fajrSoundType)
 * -> res/raw filename (without extension). Used by notification channels AND playback.
 */
const SOUND_KEY_TO_RAW: Record<string, string> = {
  // Regular / standard adhans
  makkah: 'adhan_makkah',
  madinah: 'adhan_madina',
  quds: 'adhan_aqsa',
  abdul_basit: 'adhan_abdul_basit',
  minshawi: 'adhan_minshawi',
  egypt: 'adhan_egypt',
  yusuf_islam: 'adhan_yusuf_islam',
  short_takbeer: 'adhan_hafiz_murad',
  abdul_ghaffar: 'adhan_abdul_ghaffar',
  abdul_hakam: 'adhan_abdul_hakam',
  al_hussaini: 'adhan_al_hussaini',
  bakir_bash: 'adhan_bakir_bash',
  hafez: 'adhan_hafez',
  halab: 'adhan_halab',
  naghshbandi: 'adhan_naghshbandi',
  saber: 'adhan_saber',
  sharif_doman: 'adhan_sharif_doman',
  islam_sobhi: 'adhan_islam_sobhi',
  alafasy_tvquran: 'adhan_alafasy_tvquran',
  nasser_qatami: 'adhan_nasser_qatami',
  alafasy_duaa: 'adhan_alafasy_duaa',
  majid_hamthany: 'adhan_majid_hamthany',
  ghazi_asaadoun: 'adhan_ghazi_asaadoun',
  ibrahim_arkani: 'adhan_ibrahim_arkani',
  takbeer_ali_mulla: 'adhan_takbeer_ali_mulla',
  hamad_daghriry: 'adhan_hamad_daghriry',

  // Fajr dedicated adhans (avec « As-Salatu Khayrun Minan-Nawm »)
  fajr_makkah: 'adhan_fajr_makkah',
  fajr_madinah: 'adhan_fajr_madina',
  fajr_madina: 'adhan_fajr_madina',
  fajr_kuwait_0: 'adhan_fajr_kuwait_0',
  fajr_kuwait_1: 'adhan_fajr_kuwait_1',
  fajr_egypt: 'adhan_fajr_egypt',
  fajr_algerie: 'adhan_fajr_algerie',
  fajr_umm_al_quwain: 'adhan_fajr_umm_al_quwain',
  fajr_mansoor_zahrani: 'adhan_fajr_mansoor_zahrani',
  fajr_malek_hamd: 'adhan_fajr_malek_hamd',
  fajr_alafasy_duaa: 'adhan_fajr_alafasy_duaa',
  fajr_ahmed_darar: 'adhan_fajr_ahmed_darar',

  // Anciens alias rétrocompatibles
  fajr_aqsa: 'adhan_aqsa',
  fajr_abdul_basit: 'adhan_abdul_basit',
};

/** Every bundled res/raw adhan (one notification channel each). */
export const BUNDLED_RAW_SOUNDS: string[] = Array.from(new Set(Object.values(SOUND_KEY_TO_RAW)));

/** Convert a sound key (or an already-raw name) to the matching res/raw name. */
export function soundKeyToRaw(key: string): string {
  if (SOUND_KEY_TO_RAW[key]) return SOUND_KEY_TO_RAW[key];
  if (BUNDLED_RAW_SOUNDS.includes(key)) return key;
  return 'adhan_makkah';
}

export const AdhanPlayer = {
  /**
   * Start adhan playback via foreground service (Android only).
   * @param soundKey  A key from SOUND_CATALOG (e.g. 'makkah') or a direct res/raw name
   * @param prayerName  Display name shown in the foreground notification
   * @param body  Optional body text for the notification (e.g. "C'est l'heure de...")
   */
  async play(soundKey: string, prayerName = '', body = ''): Promise<boolean> {
    if (!native) return false;
    const raw = soundKeyToRaw(soundKey);
    const call = native.playWithBody
      ? native.playWithBody(raw, prayerName, body)
      : native.play(raw, prayerName);
    return call.catch((e) => {
      console.warn('[adhan] play failed:', e?.code ?? e);
      return false;
    });
  },

  /**
   * Start playback from a custom URI (content:// or file://) — Android only.
   */
  async playUri(uri: string, prayerName = '', body = ''): Promise<boolean> {
    if (!native) return false;
    const call = native.playUriWithBody
      ? native.playUriWithBody(uri, prayerName, body)
      : native.playUri(uri, prayerName);
    return call.catch((e) => {
      console.warn('[adhan] playUri failed:', e?.code ?? e);
      return false;
    });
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

  /** True when adhans can be armed natively (APK includes AdhanAlarmScheduler). */
  hasNativeScheduling(): boolean {
    return typeof native?.setSchedule === 'function';
  },

  /** True while the foreground service is playing an adhan. */
  async isPlaying(): Promise<boolean> {
    if (!native?.isPlaying) return false;
    return native.isPlaying().catch(() => false);
  },

  /** Replace the full native adhan schedule (pending snoozes are preserved). */
  async setSchedule(items: NativeAlarm[]): Promise<boolean> {
    if (!native?.setSchedule) return false;
    try {
      await native.setSchedule(items);
      return true;
    } catch (e) {
      console.warn('[adhan] setSchedule failed:', e);
      return false;
    }
  },

  /** Add a single native alarm (snooze). */
  async addAlarm(item: NativeAlarm): Promise<boolean> {
    if (!native?.addAlarm) return false;
    return native.addAlarm(item).catch(() => false);
  },

  async cancelAll(): Promise<void> {
    await native?.cancelAll?.().catch(() => {});
  },

  async canScheduleExactAlarms(): Promise<boolean | null> {
    if (!native?.canScheduleExactAlarms) return null;
    return native.canScheduleExactAlarms().catch(() => null);
  },

  /** Copy a picked file into private storage; returns the original URI on failure. */
  async persistCustomAudio(uri: string, key?: string): Promise<string> {
    if (!native?.persistCustomAudio) return uri;
    if (native.persistCustomAudioWithKey && key) {
      return native.persistCustomAudioWithKey(uri, key).catch((e) => {
        console.warn('[adhan] persistCustomAudioWithKey failed:', e);
        return uri;
      });
    }
    return native.persistCustomAudio(uri).catch((e) => {
      console.warn('[adhan] persistCustomAudio failed:', e);
      return uri;
    });
  },
};
