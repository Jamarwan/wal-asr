import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  AndroidStyle,
  AlarmType,
  AndroidNotificationSetting,
  AuthorizationStatus,
  TriggerType,
  TimestampTrigger,
  Notification,
  Event,
  EventType,
} from '@notifee/react-native';
import { Alert, Platform, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPrayerTimesForLocation, PrayerItem, PrayerSummary } from '../lib/prayerService';
import { AppSettings, NotificationPrayerKey } from '../lib/settingsService';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { HijriDateInfo, formatHijriUmmAlQura } from '../lib/hijri';
import { toggleAudioPreview, stopAudioPreview } from '../lib/audioService';
import { AdhanPlayer, BUNDLED_RAW_SOUNDS, soundKeyToRaw } from '../lib/adhanPlayer';
import {
  addLocationCalendarDays,
  getLocationDateParts,
  utcOffsetSecondsAt,
  wallTimeToInstant,
} from '../lib/timeZoneUtils';

/*
 * ARCHITECTURE (Android)
 * ──────────────────────
 *  - Visual notification : notifee trigger (SET_ALARM_CLOCK), on a SILENT channel.
 *  - Adhan audio         : native AlarmManager.setAlarmClock -> AdhanAlarmReceiver ->
 *                          AdhanPlayerService (STREAM_ALARM). No JS involved, so it
 *                          works with the app killed and is never played twice.
 *  - Legacy APK (no native scheduler): sound channels + DELIVERED handler, as before.
 *  - Rolling horizon     : 7 days planned. Every delivered prayer notification tops the
 *                          horizon up from the persisted context (headless JS) WITHOUT
 *                          cancelling the alarms that already exist (mode 'topup').
 *                          A foreground call rebuilds everything ('full'), which also
 *                          repairs alarms lost to a force-stop.
 *  - iOS                 : local notifications only (default sound), capped at 60 pending
 *                          requests (iOS keeps 64). No background re-plan: the plan is
 *                          refreshed when the app is opened.
 */

const CHANNEL_DEFAULT = 'wal_asr_prayer_default';
const CHANNEL_REMINDER = 'wal_asr_prayer_reminder_v2';
const LEGACY_CHANNEL_REMINDER = 'wal_asr_prayer_reminder';
export const CHANNEL_ADHAN_VISUAL = 'wal_asr_adhan_visual_v2';
export const CHANNEL_ONGOING = 'wal_asr_ongoing_prayer';
export const CHANNEL_TEST = 'wal_asr_adhan_test_preview';
export const ONGOING_NOTIFICATION_ID = 'wal_asr_ongoing_prayer';

const ID_PRAYER = 'wal_asr_prayer_';
const ID_REMIND = 'wal_asr_remind_';
const ID_SNOOZE = 'wal_asr_snooze_';
const ID_TEST = 'wal_asr_test_adhan';

const PLAN_DAYS = 7;
const SNOOZE_MINUTES = 10;
const CONTEXT_KEY = 'wal_asr_notif_context_v1';
const PLAN_SIG_KEY = 'wal_asr_notif_plan_sig_v1';
const EXACT_PROMPT_KEY = 'wal_asr_exact_alarm_prompt_at';
const BATTERY_PROMPT_KEY = 'wal_asr_battery_prompt_v1';

/** iOS keeps at most 64 pending local notifications: stay below it (snoozes, test…). */
const IOS_MAX_PENDING = 60;

/** Sound keys that use the system notification tone instead of a full adhan. */
const SYSTEM_TONE_KEYS = new Set(['beep', 'system_default']);

type Lang = SupportedLanguage;
const tr = (language: Lang, fr: string, en: string, ar: string) =>
  language === 'ar' ? ar : language === 'en' ? en : fr;

/** Prayer name in the notification language (nameEn falls back to the French name on old items). */
const prayerLabel = (p: PrayerItem, language: Lang): string =>
  language === 'ar' ? p.nameAr : language === 'en' ? p.nameEn ?? p.name : p.name;

/**
 * Formate la date d'en-tête (subText) des notifications non permanentes selon la configuration langue :
 * - Arabe ('ar') => Date Hégirienne officielle (ex: ١٦ ربيع الآخر ١٤٤٨ هـ)
 * - Français ('fr') => Date Grégorienne (ex: Dim. 27 sept.)
 * - Anglais ('en') => Date Grégorienne (ex: Sun, Sep 27)
 */
export function formatNotificationDate(
  date: Date,
  language: SupportedLanguage = 'fr',
  hijriAdjustment: number = 0,
  timeZone?: string,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): string {
  if (language === 'ar') {
    const hijri = formatHijriUmmAlQura(date, 'ar', hijriAdjustment, timeZone, fallbackOffsetSeconds);
    return toArabicDigits(hijri.formatted);
  }
  const displayDate = timeZone
    ? date
    : new Date(date.getTime() + fallbackOffsetSeconds * 1000);
  const displayTimeZone = timeZone ?? 'UTC';
  if (language === 'en') {
    return displayDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: displayTimeZone,
    });
  }
  // Français (défaut)
  const str = displayDate.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: displayTimeZone,
  });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/** Kept for backward compatibility — delegates to the single sound table in adhanPlayer.ts. */
export function getRawSoundNameForConfig(soundKey: string): string {
  return soundKeyToRaw(soundKey);
}

export function getChannelIdForSound(soundKey: string): string {
  if (SYSTEM_TONE_KEYS.has(soundKey)) {
    return CHANNEL_DEFAULT;
  }
  return `wal_asr_adhan_${soundKeyToRaw(soundKey)}`;
}

const ADHAN_CHANNEL_LABELS: Record<string, string> = {
  adhan_makkah: 'Adhan La Mecque',
  adhan_abdul_basit: 'Adhan Abdul Basit',
  adhan_hafiz_murad: 'Takbeerat',
  adhan_abdul_ghaffar: 'Adhan Abdul Ghaffar',
  adhan_abdul_hakam: 'Adhan Abdul Hakam',
  adhan_al_hussaini: 'Adhan Al-Hussaini',
  adhan_bakir_bash: 'Adhan Bakir Bash',
  adhan_hafez: 'Adhan Hafez',
  adhan_naghshbandi: 'Adhan Naghshbandi',
  adhan_saber: 'Adhan Saber',
  adhan_islam_sobhi: 'Adhan Islam Sobhi',
  adhan_nasser_qatami: 'Adhan Nasser Al-Qatami',
  adhan_alafasy_duaa: 'Adhan Alafasy (avec Duaa)',
  adhan_majid_hamthany: 'Adhan Majid Al-Hamthany',
  adhan_ghazi_asaadoun: 'Adhan Ghazi Asaadoun',
  adhan_takbeer_ali_mulla: 'Takbeerat Al-Eid (Ali Mulla)',
  adhan_algerie: 'Adhan Algérie',
  adhan_kuwait_0: 'Adhan Koweït (1)',
  adhan_umm_al_quwain: 'Adhan Umm Al-Quwain',
  adhan_fajr_makkah: 'Adhan Fajr La Mecque',
  adhan_fajr_madina: 'Adhan Fajr Médine',
  adhan_fajr_mansoor_zahrani: 'Adhan Fajr Mansoor Az-Zahrani',
  adhan_fajr_malek_hamd: 'Adhan Fajr Malek Chibat Al-Hamd',
  adhan_fajr_ahmed_darar: 'Adhan Fajr Ahmed Darar',
};

function usesNativeScheduling(): boolean {
  return Platform.OS === 'android' && AdhanPlayer.hasNativeScheduling();
}

let channelsReadyFor: string | null = null;

/**
 * Initializes and registers Android notification channels (idempotent, cached per language).
 */
export async function ensurePrayerNotificationChannels(language: SupportedLanguage = 'fr'): Promise<void> {
  const nativeAdhan = usesNativeScheduling();
  const cacheKey = `${language}|${nativeAdhan}`;
  if (channelsReadyFor === cacheKey) return;

  if (Platform.OS === 'ios') {
    try {
      await notifee.setNotificationCategories([
        {
          id: 'prayer_category',
          actions: [
            { id: 'stop_adhan', title: tr(language, 'Arrêter', 'Stop', 'إيقاف') },
            { id: 'default', title: tr(language, 'Ouvrir', 'Open', 'فتح'), foreground: true },
          ],
        },
        {
          id: 'reminder_category',
          actions: [{ id: 'default', title: tr(language, 'Ouvrir', 'Open', 'فتح'), foreground: true }],
        },
      ]);
      channelsReadyFor = cacheKey;
    } catch (e) {
      console.warn('[notif] Error setting iOS notification categories:', e);
    }
    return;
  }
  if (Platform.OS !== 'android') return;

  // 1. Default standard channel (Sunrise and system-tone notifications)
  await notifee.createChannel({
    id: CHANNEL_DEFAULT,
    name: tr(
      language,
      'Wal-Asr · Horaires de prière & Lever du soleil',
      'Wal-Asr · Prayer Times & Sunrise',
      'وَالْعَصْرِ · مواقيت الصلاة والشروق'
    ),
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
    sound: 'default',
  });

  // 2. Pre-prayer reminder channel (v2: audible — the v1 channel had no sound)
  await notifee.createChannel({
    id: CHANNEL_REMINDER,
    name: tr(
      language,
      'Wal-Asr · Rappel avant l’heure',
      'Wal-Asr · Pre-prayer Reminder',
      'وَالْعَصْرِ · التذكير قبل الصلاة'
    ),
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
    sound: 'default',
  });
  await notifee.deleteChannel(LEGACY_CHANNEL_REMINDER).catch(() => { });

  if (nativeAdhan) {
    // 3a. Silent visual channel: the adhan is played by AdhanPlayerService (no double audio).
    await notifee.createChannel({
      id: CHANNEL_ADHAN_VISUAL,
      name: tr(language, 'Wal-Asr · Heure de la prière', 'Wal-Asr · Prayer time', 'وَالْعَصْرِ · وقت الصلاة'),
      description: tr(
        language,
        "L'adhan est joué par l'application, même en mode silencieux.",
        'The adhan is played by the app, even in silent mode.',
        'يُرفع الأذان من التطبيق حتى في الوضع الصامت.'
      ),
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      vibration: true,
    });
    // Per-reciter sound channels are no longer used (the native receiver re-creates one
    // on demand if it ever needs its sound-notification fallback).
    for (const raw of BUNDLED_RAW_SOUNDS) {
      await notifee.deleteChannel(`wal_asr_adhan_${raw}`).catch(() => { });
    }
  } else {
    // 3b. Legacy APK: adhan carried by the channel sound.
    for (const raw of BUNDLED_RAW_SOUNDS) {
      await notifee.createChannel({
        id: `wal_asr_adhan_${raw}`,
        name: `Wal-Asr · ${ADHAN_CHANNEL_LABELS[raw] ?? raw}`,
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        vibration: true,
        sound: raw,
      });
    }
  }

  // 4. Ongoing permanent notification channel (Low importance: silent, no heads-up pop)
  await notifee.createChannel({
    id: CHANNEL_ONGOING,
    name: tr(language, 'Wal-Asr · Notification permanente', 'Wal-Asr · Persistent notification', 'وَالْعَصْرِ · الإشعار الدائم'),
    importance: AndroidImportance.LOW,
    visibility: AndroidVisibility.PUBLIC,
    vibration: false,
  });

  // 5. Test Adhan channel (silent banner, audio handled by AdhanPlayer / audioService)
  await notifee.createChannel({
    id: CHANNEL_TEST,
    name: tr(language, 'Wal-Asr · Test Appel à la Prière', 'Wal-Asr · Adhan test', 'وَالْعَصْرِ · اختبار الأذان'),
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
  });

  channelsReadyFor = cacheKey;
}

/**
 * Checks and requests runtime notification permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const settings = await notifee.requestPermission();
    return (
      settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
      settings.authorizationStatus === AuthorizationStatus.PROVISIONAL
    );
  } catch (e) {
    console.warn('[notif] Error requesting permission:', e);
    return false;
  }
}

export async function canUseExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const settings = await notifee.getNotificationSettings();
    return settings.android.alarm === AndroidNotificationSetting.ENABLED;
  } catch {
    return false;
  }
}

// ─── Reliability checks & prompts ─────────────────────────────────────────────

export type NotificationHealth = {
  notificationsAllowed: boolean;
  exactAlarms: boolean;
  batteryOptimized: boolean;
  hasPowerManager: boolean;
};

export async function getNotificationHealth(): Promise<NotificationHealth> {
  const health: NotificationHealth = {
    notificationsAllowed: true,
    exactAlarms: true,
    batteryOptimized: false,
    hasPowerManager: false,
  };
  try {
    const s = await notifee.getNotificationSettings();
    health.notificationsAllowed =
      s.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
      s.authorizationStatus === AuthorizationStatus.PROVISIONAL;
    if (Platform.OS === 'android') {
      health.exactAlarms = s.android.alarm === AndroidNotificationSetting.ENABLED;
      health.batteryOptimized = await notifee.isBatteryOptimizationEnabled();
      const pm = await notifee.getPowerManagerInfo();
      health.hasPowerManager = !!pm?.activity;
    }
  } catch (e) {
    console.warn('[notif] Health check failed:', e);
  }
  return health;
}

function ask(title: string, message: string, ok: string, cancel: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancel, style: 'cancel', onPress: () => resolve(false) },
        { text: ok, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

/**
 * Guides the user through the system settings that silently kill prayer alarms:
 * notification permission, exact alarms (re-asked at most once a day) and battery
 * optimisation / OEM power manager (asked once).
 */
export async function promptNotificationReliability(language: SupportedLanguage = 'fr'): Promise<void> {
  if (Platform.OS !== 'android') return;
  const health = await getNotificationHealth();
  const later = tr(language, 'Plus tard', 'Later', 'لاحقاً');
  const open = tr(language, 'Ouvrir les réglages', 'Open settings', 'فتح الإعدادات');

  if (!health.notificationsAllowed) {
    const go = await ask(
      tr(language, 'Notifications désactivées', 'Notifications disabled', 'الإشعارات معطلة'),
      tr(
        language,
        "Sans notifications, Wal-Asr ne peut pas vous prévenir de l'heure de la prière.",
        'Without notifications, Wal-Asr cannot alert you at prayer time.',
        'بدون الإشعارات لا يمكن لتطبيق وَالْعَصْرِ تنبيهك بوقت الصلاة.'
      ),
      open,
      later
    );
    if (go) await notifee.openNotificationSettings().catch(() => { });
    return;
  }

  if (!health.exactAlarms) {
    const last = Number((await AsyncStorage.getItem(EXACT_PROMPT_KEY).catch(() => null)) ?? 0);
    if (Date.now() - last > 24 * 3600 * 1000) {
      await AsyncStorage.setItem(EXACT_PROMPT_KEY, String(Date.now())).catch(() => { });
      const go = await ask(
        tr(language, "Alarmes à l'heure exacte", 'Exact alarms', 'المنبهات الدقيقة'),
        tr(
          language,
          "Autorisez « Alarmes et rappels » pour que l'adhan retentisse à la minute près, même téléphone en veille.",
          'Allow “Alarms & reminders” so the adhan plays on the exact minute, even when the phone is asleep.',
          'فعّل «المنبهات والتذكيرات» ليُرفع الأذان في وقته بالدقيقة حتى أثناء سكون الهاتف.'
        ),
        open,
        later
      );
      if (go) await notifee.openAlarmPermissionSettings().catch(() => { });
      return;
    }
  }

  if (health.batteryOptimized) {
    const done = await AsyncStorage.getItem(BATTERY_PROMPT_KEY).catch(() => null);
    if (!done) {
      await AsyncStorage.setItem(BATTERY_PROMPT_KEY, '1').catch(() => { });
      const go = await ask(
        tr(language, 'Optimisation de la batterie', 'Battery optimisation', 'تحسين البطارية'),
        tr(
          language,
          "Certains téléphones (Xiaomi, Samsung, Huawei…) bloquent les alarmes des applications optimisées. Choisissez « Aucune restriction » pour Wal-Asr.",
          'Some phones (Xiaomi, Samsung, Huawei…) block alarms of optimised apps. Choose “Unrestricted” for Wal-Asr.',
          'بعض الهواتف (شاومي، سامسونج، هواوي…) تحجب منبهات التطبيقات المُحسَّنة. اختر «بلا قيود» لتطبيق وَالْعَصْرِ.'
        ),
        open,
        later
      );
      if (go) {
        await notifee.openBatteryOptimizationSettings().catch(() => { });
        if (health.hasPowerManager) {
          const goPm = await ask(
            tr(language, 'Démarrage automatique', 'Auto-start', 'التشغيل التلقائي'),
            tr(
              language,
              'Autorisez aussi le démarrage automatique / l’exécution en arrière-plan de Wal-Asr dans le gestionnaire du fabricant.',
              'Also allow auto-start / background activity for Wal-Asr in the manufacturer manager.',
              'اسمح أيضاً بالتشغيل التلقائي / العمل في الخلفية لتطبيق وَالْعَصْرِ في مدير الشركة المصنّعة.'
            ),
            open,
            later
          );
          if (goPm) await notifee.openPowerManagerSettings().catch(() => { });
        }
      }
    }
  }
}

export async function openNotificationSettings(): Promise<void> {
  try {
    await notifee.openNotificationSettings();
  } catch {
    if (Platform.OS === 'android') {
      Linking.openSettings().catch(() => { });
    }
  }
}

export async function openAlarmPermissionSettings(): Promise<void> {
  try {
    await notifee.openAlarmPermissionSettings();
  } catch {
    Linking.openSettings().catch(() => { });
  }
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  try {
    await notifee.openBatteryOptimizationSettings();
  } catch {
    Linking.openSettings().catch(() => { });
  }
}

export async function openPowerManagerSettings(): Promise<void> {
  try {
    await notifee.openPowerManagerSettings();
  } catch {
    Linking.openSettings().catch(() => { });
  }
}

// ─── Scheduling ───────────────────────────────────────────────────────────────

/**
 * 'full'  : cancels and rebuilds every prayer / reminder trigger (app launch, settings change).
 *           Also repairs alarms lost to a force-stop.
 * 'topup' : (background, after a delivered prayer) keeps the triggers that already exist and only
 *           adds the missing ones, as long as the notification content settings did not change.
 */
export type PlanMode = 'full' | 'topup';

type ScheduleParams = {
  prayers: PrayerItem[];
  cityName: string;
  settings: AppSettings;
  language?: SupportedLanguage;
  latitude?: number;
  longitude?: number;
  timeZone?: string;
  utcOffsetSeconds?: number;
  mode?: PlanMode;
};

type StoredContext = {
  cityName: string;
  settings: AppSettings;
  language: SupportedLanguage;
  latitude: number;
  longitude: number;
  timeZone?: string;
  utcOffsetSeconds?: number;
};

type PlannedItem = {
  id: string;
  at: number;
  notification: Notification;
  trigger: TimestampTrigger;
};

let planQueue: Promise<void> = Promise.resolve();
let lastSignature: string | null = null;

function alarmTrigger(timestamp: number, exactAlarms: boolean, critical: boolean): TimestampTrigger {
  return {
    type: TriggerType.TIMESTAMP,
    timestamp,
    ...(Platform.OS === 'android'
      ? {
        alarmManager: {
          type: !exactAlarms
            ? AlarmType.SET_AND_ALLOW_WHILE_IDLE
            : critical
              ? AlarmType.SET_ALARM_CLOCK // exact even in Doze, no allow-while-idle quota
              : AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE,
        },
      }
      : {}),
  };
}

/**
 * Schedules prayer notifications (+ native adhan alarms) for the next 7 days.
 *
 * Safe to call as often as wanted: runs are serialized and skipped when nothing
 * relevant changed (times, sounds, language, permissions).
 */
export function schedulePrayerNotifications(params: ScheduleParams): Promise<void> {
  const run = planQueue
    .then(() => doSchedulePrayerNotifications(params))
    .catch((e) => console.warn('[notif] Scheduling failed:', e));
  planQueue = run;
  return run;
}

export function clearPrayerNotificationSchedule(): Promise<void> {
  const run = planQueue.then(async () => {
    try {
      const ids = await notifee.getTriggerNotificationIds();
      await Promise.all(
        ids
          .filter((id) => id.startsWith(ID_PRAYER) || id.startsWith(ID_REMIND))
          .map((id) => notifee.cancelTriggerNotification(id))
      );
    } catch (error) {
      console.warn('[notif] Could not clear scheduled prayer notifications:', error);
    }

    if (usesNativeScheduling()) {
      try {
        const cleared = await AdhanPlayer.setSchedule([]);
        if (!cleared) console.warn('[notif] Native prayer alarms could not be cleared.');
      } catch (error) {
        console.warn('[notif] Native prayer alarms could not be cleared:', error);
      }
    }

    lastSignature = null;
    await Promise.all(
      [CONTEXT_KEY, PLAN_SIG_KEY].map((key) =>
        AsyncStorage.removeItem(key).catch((error) => {
          console.warn(`[notif] Could not clear stored schedule value ${key}:`, error);
        })
      )
    );
  }).catch((error) => {
    console.warn('[notif] Failed to clear prayer notification schedule:', error);
  });
  planQueue = run;
  return run;
}

/**
 * Prayers of today (as given) + the next PLAN_DAYS days. One extra day is computed so that the last
 * scheduled prayer still knows which prayer comes next ("Ensuite : …").
 */
function collectPrayers(params: ScheduleParams): PrayerItem[] {
  const { prayers, settings, latitude, longitude, timeZone } = params;
  const all: PrayerItem[] = [...prayers];
  if (latitude !== undefined && longitude !== undefined) {
    const today = new Date();
    const offsetSeconds = utcOffsetSecondsAt(
      timeZone,
      today.getTime(),
      params.utcOffsetSeconds ?? -today.getTimezoneOffset() * 60
    );
    for (let d = 0; d <= PLAN_DAYS + 1; d++) {
      const day = d === 0 ? today : addLocationCalendarDays(today, d, timeZone, offsetSeconds);
      try {
        const summary = getPrayerTimesForLocation(
          latitude,
          longitude,
          day,
          settings.calculationMethod,
          settings.madhab,
          settings.offsets,
          settings.highLatitudeRule,
          settings.polarCircleResolution,
          offsetSeconds / 60,
          { language: (params.language || 'fr') as any, jumuahOnFriday: true },
          timeZone
        );
        if (d > 0) {
          all.push(...summary.prayers);
        }
        if (summary.middleOfTheNightDate) {
          all.push({
            id: 'middleOfTheNight',
            name: 'Milieu de la nuit',
            nameEn: 'Midnight',
            nameAr: 'منتصف الليل',
            nameLocalized: 'Milieu de la nuit',
            time: summary.middleOfTheNight,
            date: summary.middleOfTheNightDate,
            isNext: false,
            isCurrent: false,
            passed: summary.middleOfTheNightDate.getTime() < Date.now(),
            isObligatory: false,
            isJumuah: false,
          });
        }
        if (summary.lastThirdOfTheNightDate) {
          all.push({
            id: 'lastThirdOfTheNight',
            name: 'Dernier tiers (Tahajjud)',
            nameEn: 'Last Third (Tahajjud)',
            nameAr: 'ثلث الليل الأخير (التهجد)',
            nameLocalized: 'Dernier tiers (Tahajjud)',
            time: summary.lastThirdOfTheNight,
            date: summary.lastThirdOfTheNightDate,
            isNext: false,
            isCurrent: false,
            passed: summary.lastThirdOfTheNightDate.getTime() < Date.now(),
            isObligatory: false,
            isJumuah: false,
          });
        }
      } catch (err) {
        console.warn('[notif] Could not compute prayer times for day +' + d, err);
      }
    }
  }
  const seen = new Set<string>();
  return all
    .filter((p) => {
      const key = `${p.id}@${p.date.getTime()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Everything that changes the CONTENT of a planned notification (not the sliding window of times). */
function contentSignature(
  params: ScheduleParams,
  language: SupportedLanguage,
  exactAlarms: boolean,
  nativeAdhan: boolean
): string {
  const { settings, latitude, longitude } = params;
  return JSON.stringify({
    v: 3,
    l: language,
    a: settings.adhanAudio,
    h: settings.hijriAdjustment,
    m: settings.calculationMethod,
    md: settings.madhab,
    o: settings.offsets,
    hl: settings.highLatitudeRule,
    pc: settings.polarCircleResolution,
    p: latitude !== undefined && longitude !== undefined ? [latitude.toFixed(2), longitude.toFixed(2)] : null,
    x: exactAlarms,
    n: nativeAdhan,
    os: Platform.OS,
  });
}

function getSystemTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

async function doSchedulePrayerNotifications(params: ScheduleParams): Promise<void> {
  const { cityName, settings, language = 'fr', latitude, longitude, mode = 'full' } = params;
  const timeZone = params.timeZone ?? (params.utcOffsetSeconds === undefined ? getSystemTimeZone() : undefined);
  const utcOffsetSeconds = params.utcOffsetSeconds;
  const audioCfg = settings.adhanAudio;
  const nowMs = Date.now();
  const scheduleParams = { ...params, timeZone };

  // Persist context so background events can re-plan without the UI.
  if (latitude !== undefined && longitude !== undefined) {
    const ctx: StoredContext = { cityName, settings, language, latitude, longitude, timeZone, utcOffsetSeconds };
    await AsyncStorage.setItem(CONTEXT_KEY, JSON.stringify(ctx)).catch(() => { });
  }

  const allPrayers = collectPrayers(scheduleParams);
  const horizonOffsetSeconds = utcOffsetSecondsAt(
    timeZone,
    nowMs,
    utcOffsetSeconds ?? -new Date(nowMs).getTimezoneOffset() * 60
  );
  const localToday = getLocationDateParts(new Date(nowMs), timeZone, horizonOffsetSeconds);
  const horizonEnd = wallTimeToInstant(
    localToday.year,
    localToday.month,
    localToday.day + PLAN_DAYS + 1,
    0,
    0,
    timeZone,
    horizonOffsetSeconds
  ).getTime() - 1;
  const future = allPrayers.filter((p) => p.date.getTime() > nowMs && p.date.getTime() <= horizonEnd);
  const exactAlarms = await canUseExactAlarms();
  const nativeAdhan = usesNativeScheduling();

  const signature = JSON.stringify({
    t: future.map((p) => `${p.id}@${p.date.getTime()}`),
    a: audioCfg,
    l: language,
    z: timeZone,
    h: settings.hijriAdjustment,
    x: exactAlarms,
    n: nativeAdhan,
  });
  if (signature === lastSignature) return;

  await ensurePrayerNotificationChannels(language);

  const nativeAlarms: Parameters<typeof AdhanPlayer.setSchedule>[0] = [];
  const items: PlannedItem[] = [];
  const stopLabel = tr(language, 'Arrêter', 'Stop', 'إيقاف');

  for (const p of future) {
    const prayerKey = p.id as NotificationPrayerKey;
    if (!audioCfg[prayerKey]) continue;

    const prayerMs = p.date.getTime();
    const isSunrise = prayerKey === 'sunrise';
    const isMidnight = prayerKey === 'middleOfTheNight';
    const isTahajjud = prayerKey === 'lastThirdOfTheNight';
    const isNightEvent = isMidnight || isTahajjud;

    // Chourouq, milieu de la nuit et Tahajjud : notifications normales, jamais d'adhan
    // (même si un ancien réglage « appliquer à toutes » a stocké une voix d'adhan).
    const chosenSound = isSunrise || isNightEvent
      ? 'system_default'
      : (audioCfg.prayerSounds?.[prayerKey]
        || (prayerKey === 'fajr' ? audioCfg.fajrSoundType : undefined) // anciens réglages sans prayerSounds
        || (isNightEvent ? 'system_default' : (audioCfg.soundType || 'makkah')));
    const isSystemTone = SYSTEM_TONE_KEYS.has(chosenSound);
    const customUri = chosenSound === 'custom'
      ? audioCfg.customAudio?.uri ?? null
      : (audioCfg.replacedVoices?.[chosenSound]?.uri ?? null);
    const rawSound = soundKeyToRaw(chosenSound);
    const playsAdhan = !isSunrise && !isSystemTone;

    const channelId = isSunrise || isSystemTone
      ? CHANNEL_DEFAULT
      : nativeAdhan
        ? CHANNEL_ADHAN_VISUAL
        : getChannelIdForSound(chosenSound);

    // « Ensuite » : prochaine prière ou Chourouq, jamais un évènement de nuit (milieu de la nuit, Tahajjud)
    const nextP = allPrayers.find(
      (item) => item.date.getTime() > prayerMs && item.id !== 'middleOfTheNight' && item.id !== 'lastThirdOfTheNight'
    );
    // Notification configurée pour disparaître automatiquement après 10 minutes
    const timeoutAfterMs = 10 * 60 * 1000;

    const label = prayerLabel(p, language);
    const nextLine = nextP && !isNightEvent
      ? tr(
        language,
        `Ensuite : ${prayerLabel(nextP, 'fr')} à ${nextP.time}`,
        `Next: ${prayerLabel(nextP, 'en')} at ${nextP.time}`,
        `التالي: ${nextP.nameAr} الساعة ${toArabicDigits(nextP.time)}`
      )
      : '';

    let title: string;
    let body: string;
    if (isSunrise) {
      title = tr(language, 'Lever du soleil', 'Sunrise', 'شروق الشمس');
      body = nextLine || title;
    } else if (isMidnight) {
      title = tr(language, 'Milieu de la nuit', 'Midnight', 'منتصف الليل');
      body = tr(language, 'Il est le milieu de la nuit islamique.', 'It is Islamic midnight.', 'حل منتصف الليل الشرعي');
    } else if (isTahajjud) {
      title = tr(language, 'Dernier tiers (Tahajjud)', 'Last Third (Tahajjud)', 'ثلث الليل الأخير (التهجد)');
      body = tr(language, 'Moment propice au recueillement et aux invocations.', 'Blessed time for Tahajjud and Du\'a.', 'وقت مبارك لقيام الليل واستجابة الدعاء');
    } else {
      title = label;
      body = tr(language, `C'est l'heure de ${label}`, `It is time for ${label}`, `حان وقت صلاة ${p.nameAr}`);
    }

    const subtitle = language === 'ar' ? toArabicDigits(p.time) : p.time;
    const expandedText = nextLine && !isSunrise && !isNightEvent ? `${body}\n${nextLine}` : body;

    const data: Record<string, string> = {
      kind: isSunrise ? 'sunrise' : isNightEvent ? 'night_event' : 'adhan',
      prayerId: p.id,
      ...(playsAdhan ? { soundRaw: rawSound } : {}),
      ...(playsAdhan && customUri ? { customAudioUri: customUri } : {}),
    };

    const playsAdhanNatively = playsAdhan && nativeAdhan;

    // Only schedule a Notifee visual alarm if native AdhanPlayerService is NOT handling it.
    // When handled natively, AdhanPlayerService displays the one and only rich notification
    // with stream_alarm playback, avoiding duplicate notifications.
    if (!playsAdhanNatively) {
      items.push({
        id: `${ID_PRAYER}${p.id}_${prayerMs}`,
        at: prayerMs,
        notification: {
          id: `${ID_PRAYER}${p.id}_${prayerMs}`,
          title,
          subtitle,
          body,
          data,
          android: {
            channelId,
            category: AndroidCategory.ALARM,
            importance: AndroidImportance.HIGH,
            visibility: AndroidVisibility.PUBLIC,
            color: '#46A081',
            smallIcon: 'notification_icon',
            largeIcon: 'ic_launcher',
            showTimestamp: false,
            timestamp: prayerMs,
            timeoutAfter: timeoutAfterMs,
            style: { type: AndroidStyle.BIGTEXT, text: expandedText },
            pressAction: { id: 'default' },
            actions: playsAdhan
              ? [
                { title: stopLabel, pressAction: { id: 'stop_adhan' } },
              ]
              : [],
          },
          ios: {
            sound: 'default',
            categoryId: playsAdhan ? 'prayer_category' : 'reminder_category',
          },
        },
        trigger: alarmTrigger(prayerMs, exactAlarms, true),
      });
    }

    if (playsAdhanNatively) {
      nativeAlarms.push({
        id: `prayer_${p.id}_${prayerMs}`,
        at: prayerMs,
        sound: customUri ? null : rawSound,
        uri: customUri,
        prayer: title,
        body: expandedText,
      });
    }

    // Pre-prayer reminder (only for 5 daily prayers)
    const reminderMins = audioCfg.preReminderMinutes || 0;
    if (reminderMins > 0 && !isSunrise && !isNightEvent) {
      const reminderMs = prayerMs - reminderMins * 60 * 1000;
      if (reminderMs > nowMs) {
        items.push({
          id: `${ID_REMIND}${p.id}_${reminderMs}`,
          at: reminderMs,
          notification: {
            id: `${ID_REMIND}${p.id}_${reminderMs}`,
            title: tr(
              language,
              `Rappel de prière · ${prayerLabel(p, 'fr')}`,
              `Prayer Reminder · ${prayerLabel(p, 'en')}`,
              `تذكير بقرب الصلاة · صلاة ${p.nameAr}`
            ),
            subtitle: formatNotificationDate(p.date, language, settings.hijriAdjustment, timeZone, horizonOffsetSeconds),
            body: tr(
              language,
              `La prière du ${prayerLabel(p, 'fr')} commence dans ${reminderMins} minutes (${p.time})`,
              `${prayerLabel(p, 'en')} begins in ${reminderMins} minutes (${p.time})`,
              `تبدأ صلاة ${p.nameAr} خلال ${toArabicDigits(reminderMins)} دقيقة (${toArabicDigits(p.time)})`
            ),
            data: { kind: 'reminder', prayerId: p.id },
            android: {
              channelId: CHANNEL_REMINDER,
              category: AndroidCategory.REMINDER,
              importance: AndroidImportance.HIGH,
              color: '#F59E0B',
              smallIcon: 'notification_icon',
              largeIcon: 'ic_launcher',
              showTimestamp: false,
              timeoutAfter: reminderMins * 60 * 1000,
              pressAction: { id: 'default' },
            },
            ios: { sound: 'default', categoryId: 'reminder_category' },
          },
          trigger: alarmTrigger(reminderMs, exactAlarms, false),
        });
      }
    }
  }

  // iOS keeps 64 pending notifications: keep the soonest ones, with headroom.
  items.sort((a, b) => a.at - b.at);
  const planned = Platform.OS === 'ios' ? items.slice(0, IOS_MAX_PENDING) : items;
  const desiredIds = new Set(planned.map((i) => i.id));

  const isOurs = (id: string) => id.startsWith(ID_PRAYER) || id.startsWith(ID_REMIND);
  let existingIds: string[] = [];
  try {
    existingIds = await notifee.getTriggerNotificationIds();
  } catch (e) {
    console.warn('[notif] Could not list existing triggers:', e);
  }
  const existing = new Set(existingIds);

  const contentSig = contentSignature(params, language, exactAlarms, nativeAdhan);
  const storedSig = mode === 'topup' ? await AsyncStorage.getItem(PLAN_SIG_KEY).catch(() => null) : null;
  const incremental = mode === 'topup' && storedSig === contentSig;

  // Cancel: everything of ours on a full rebuild (pending snoozes are kept); only the stale ones on a top-up.
  try {
    await Promise.all(
      existingIds
        .filter((id) => isOurs(id) && (!incremental || !desiredIds.has(id)))
        .map((id) => notifee.cancelTriggerNotification(id).catch(() => { }))
    );
  } catch (e) {
    console.warn('[notif] Error canceling prior triggers:', e);
  }

  let failures = 0;
  for (const item of planned) {
    if (incremental && existing.has(item.id)) continue;
    try {
      await notifee.createTriggerNotification(item.notification, item.trigger);
    } catch (err) {
      failures++;
      console.warn(`[notif] Error scheduling ${item.id}:`, err);
    }
  }

  // Notifee can drop a trigger without throwing (e.g. exact-alarm permission revoked): verify.
  try {
    const after = new Set(await notifee.getTriggerNotificationIds());
    const missingItems = planned.filter((i) => i.at > Date.now() + 5_000 && !after.has(i.id));
    const missing = missingItems.length;
    if (missing > 0) {
      failures += missing;
      console.warn(
        `[notif] ${missing} trigger(s) missing after scheduling: ${missingItems
          .map((i) => `${i.id} (${new Date(i.at).toISOString()})`)
          .join(', ')}`
      );
    }
  } catch {
    // verification is best-effort
  }

  if (nativeAdhan && !(await AdhanPlayer.setSchedule(nativeAlarms))) failures++;

  if (failures === 0) {
    await AsyncStorage.setItem(PLAN_SIG_KEY, contentSig).catch(() => { });
  }
  // Only memoize a fully successful plan so a failed one is retried next call.
  lastSignature = failures === 0 ? signature : null;
}

/**
 * Re-plans from the context persisted by the last foreground scheduling.
 * Called from background events so the 7-day horizon keeps rolling even if the
 * app is never opened. Default 'full'; the background handler uses 'topup'.
 */
export async function replanFromStoredContext(mode: PlanMode = 'full'): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(CONTEXT_KEY);
    if (!raw) return;
    const ctx: StoredContext = JSON.parse(raw);
    const s = ctx.settings;
    const timeZone = ctx.timeZone ?? (s.locationMode === 'city' ? s.selectedCity.timezone : undefined);
    const offsetSeconds = utcOffsetSecondsAt(timeZone, Date.now(), ctx.utcOffsetSeconds ?? 0);
    const today = getPrayerTimesForLocation(
      ctx.latitude,
      ctx.longitude,
      new Date(),
      s.calculationMethod,
      s.madhab,
      s.offsets,
      s.highLatitudeRule,
      s.polarCircleResolution,
      offsetSeconds / 60,
      { language: (ctx.language || 'fr') as any, jumuahOnFriday: true },
      timeZone
    );
    await schedulePrayerNotifications({
      prayers: today.prayers,
      cityName: ctx.cityName,
      settings: s,
      language: ctx.language,
      latitude: ctx.latitude,
      longitude: ctx.longitude,
      timeZone,
      utcOffsetSeconds: offsetSeconds,
      mode,
    });
  } catch (e) {
    console.warn('[notif] Background re-plan failed:', e);
  }
}

// ─── Test notification ────────────────────────────────────────────────────────

/**
 * Instantly triggers an adhan notification to test sound, channel, and banner display
 */
export async function triggerTestAdhanNotification(
  settings: AppSettings,
  language: SupportedLanguage = 'fr',
  isFajr: boolean = false
): Promise<string> {
  await ensurePrayerNotificationChannels(language);
  const audioCfg = settings.adhanAudio;
  const fajrSound = isFajr ? audioCfg.prayerSounds?.fajr || audioCfg.fajrSoundType : undefined;
  const chosenSound = fajrSound || audioCfg.soundType || 'makkah';
  const customUri = chosenSound === 'custom'
    ? audioCfg.customAudio?.uri
    : audioCfg.replacedVoices?.[chosenSound]?.uri;
  const isSystemTone = SYSTEM_TONE_KEYS.has(chosenSound);

  // 1. Stop any existing audio preview or test notification to avoid simultaneous audio
  await stopAudioPreview();
  await AdhanPlayer.stop();
  await stopTestAdhanNotification();

  const testTitle = isFajr
    ? tr(language, "Test de l'Adhan du Fajr · Wal-Asr", 'Fajr Adhan Test · Wal-Asr', 'اختبار أذان الفجر · وَالْعَصْرِ')
    : tr(language, "Test de l'Appel à la Prière · Wal-Asr", 'Adhan Test · Wal-Asr', 'اختبار الأذان · وَالْعَصْرِ');
  const testBody = isFajr
    ? tr(
      language,
      "Test de l'Adhan du Fajr avec la voix configurée",
      'Fajr Adhan test triggered with configured voice',
      'تم إطلاق اختبار أذان الفجر بالصوت المحدد'
    )
    : tr(
      language,
      "L'appel à la prière a été déclenché avec succès avec le son de l'Adhan",
      'Prayer call notification triggered successfully with Adhan audio',
      'تم إطلاق تنبيه الأذان بنجاح مع الأذان بصوت المؤذن'
    );

  // 2. Play Adhan audio:
  //    Android: AdhanPlayerService (Foreground Service on STREAM_ALARM) — immune to
  //             notification shade expansion and ringer/vibrate mode.
  //             It displays the rich foreground notification with the Stop button.
  //    System tone: the notification channel plays the device sound.
  //    Other:   expo-audio (existing behaviour)
  if (!isSystemTone) {
    if (Platform.OS === 'android' && AdhanPlayer.isSupported()) {
      const ok = customUri
        ? await AdhanPlayer.playUri(customUri, testTitle, testBody)
        : await AdhanPlayer.play(chosenSound, testTitle, testBody);
      if (ok) {
        return `${ID_TEST}_${Date.now()}`;
      }
      await toggleAudioPreview(chosenSound, customUri);
    } else {
      await toggleAudioPreview(chosenSound, customUri);
    }
  }

  const testNotifId = `${ID_TEST}_${Date.now()}`;

  await notifee.displayNotification({
    id: testNotifId,
    title: testTitle,
    subtitle: formatNotificationDate(
      new Date(),
      language,
      settings.hijriAdjustment,
      settings.selectedCity.timezone,
      utcOffsetSecondsAt(settings.selectedCity.timezone)
    ),
    body: testBody,
    data: { kind: 'test' },
    android: {
      channelId: isSystemTone ? CHANNEL_DEFAULT : CHANNEL_TEST,
      category: AndroidCategory.ALARM,
      importance: AndroidImportance.HIGH,
      color: '#46A081',
      smallIcon: 'notification_icon',
      largeIcon: 'ic_launcher',
      pressAction: { id: 'default' },
      actions: [{ title: tr(language, 'Arrêter', 'Dismiss', 'إيقاف'), pressAction: { id: 'stop_adhan' } }],
    },
    ios: {
      sound: 'default',
      categoryId: 'prayer_category',
    },
  });

  return testNotifId;
}

export async function stopTestAdhanNotification(notifId?: string): Promise<void> {
  try {
    await stopAudioPreview().catch(() => { });
    if (notifId) {
      await notifee.cancelNotification(notifId).catch(() => { });
    }
    const displayed = await notifee.getDisplayedNotifications().catch(() => []);
    for (const d of displayed) {
      if (d.notification?.id && d.notification.id.startsWith(ID_TEST)) {
        await notifee.cancelNotification(d.notification.id).catch(() => { });
      }
    }
  } catch (e) {
    console.warn('Error stopping test adhan notification:', e);
  }
}

// ─── Events ───────────────────────────────────────────────────────────────────

async function stopAllAdhanAudio(): Promise<void> {
  await stopAudioPreview().catch(() => { });
  await AdhanPlayer.stop().catch(() => { });
}

async function scheduleSnooze(notification: Notification): Promise<void> {
  const snoozeMs = Date.now() + SNOOZE_MINUTES * 60 * 1000;
  const exactAlarms = await canUseExactAlarms();
  const data = (notification.data ?? {}) as Record<string, string>;

  await notifee
    .createTriggerNotification(
      { ...notification, id: `${ID_SNOOZE}${snoozeMs}` },
      alarmTrigger(snoozeMs, exactAlarms, true)
    )
    .catch((e) => console.warn('[notif] Snooze scheduling failed:', e));

  if (usesNativeScheduling() && (data.soundRaw || data.customAudioUri)) {
    const bodyText =
      (notification.android?.style as any)?.text ?? notification.body ?? '';
    await AdhanPlayer.addAlarm({
      id: `snooze_${snoozeMs}`,
      at: snoozeMs,
      sound: data.customAudioUri ? null : data.soundRaw,
      uri: data.customAudioUri ?? null,
      prayer: String(notification.title ?? ''),
      body: String(bodyText),
    });
  }
}

/**
 * Global background/foreground event handler (stop / snooze / tap / dismiss / delivered)
 */
export async function handleNotifeeBackgroundEvent({ type, detail }: Event): Promise<void> {
  const notification = detail.notification;
  const id = notification?.id ?? '';
  const isAdhan = id.startsWith(ID_PRAYER) || id.startsWith(ID_SNOOZE);
  const isTest = id.startsWith(ID_TEST);
  const data = (notification?.data ?? {}) as Record<string, string>;

  switch (type) {
    case EventType.ACTION_PRESS: {
      const action = detail.pressAction?.id;
      if (action === 'stop_adhan' || action === 'snooze_adhan') {
        await stopAllAdhanAudio();
        if (id) await notifee.cancelNotification(id).catch(() => { });
        if (action === 'snooze_adhan' && notification) await scheduleSnooze(notification);
      }
      break;
    }

    case EventType.PRESS:
    case EventType.DISMISSED:
      // Tapping or swiping away the adhan / test notification silences it.
      if (isAdhan || isTest) await stopAllAdhanAudio();
      break;

    case EventType.DELIVERED:
      if (isAdhan && data.kind !== 'sunrise' && Platform.OS === 'android') {
        // Legacy APK only: the native scheduler already started the adhan otherwise.
        if (!AdhanPlayer.hasNativeScheduling() && AdhanPlayer.isSupported()) {
          const sound = data.soundRaw ?? data.soundKey;
          const bodyText =
            (notification?.android?.style as any)?.text ?? notification?.body ?? '';
          if (data.customAudioUri) {
            await AdhanPlayer.playUri(
              data.customAudioUri,
              String(notification?.title ?? ''),
              String(bodyText)
            );
          } else if (sound) {
            await AdhanPlayer.play(
              sound,
              String(notification?.title ?? ''),
              String(bodyText)
            );
          }
        }
      }
      // Keep the 7-day horizon rolling even if the app is never opened — WITHOUT cancelling
      // the alarms that already exist (a failure half-way no longer loses the next prayers).
      if (id.startsWith(ID_PRAYER) || id.startsWith(ID_REMIND)) await replanFromStoredContext('topup');
      break;
  }
}

export async function cancelOngoingPrayerNotification(): Promise<void> {
  try {
    await notifee.cancelNotification(ONGOING_NOTIFICATION_ID);
  } catch (e) {
    console.warn('[notif] Error canceling ongoing notification:', e);
  }
}

/**
 * Ensures Notifee text-based ongoing notification is cleared in favor of native RemoteViews layout.
 */
export async function syncOngoingPrayerNotification(_params: {
  prayer: PrayerSummary;
  cityName: string;
  hijri: HijriDateInfo;
  settings: AppSettings;
  language?: SupportedLanguage;
}): Promise<void> {
  await cancelOngoingPrayerNotification();
}