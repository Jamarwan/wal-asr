import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  AndroidStyle,
  AlarmType,
  AndroidNotificationSetting,
  AuthorizationStatus,
  TriggerType,
  Event,
  EventType,
} from '@notifee/react-native';
import { Platform } from 'react-native';
import { getPrayerTimesForLocation, PrayerItem, PrayerSummary } from '../lib/prayerService';
import { AppSettings } from '../lib/settingsService';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { HijriDateInfo, formatHijriUmmAlQura } from '../lib/hijri';
import { toggleAudioPreview, stopAudioPreview } from '../lib/audioService';
import { AdhanPlayer } from '../lib/adhanPlayer';

const CHANNEL_DEFAULT = 'wal_asr_prayer_default';
const CHANNEL_REMINDER = 'wal_asr_prayer_reminder';
export const CHANNEL_ONGOING = 'wal_asr_ongoing_prayer';
export const CHANNEL_TEST = 'wal_asr_adhan_test_preview';
export const ONGOING_NOTIFICATION_ID = 'wal_asr_ongoing_prayer';

/**
 * Formate la date d'en-tête (subText) des notifications non permanentes selon la configuration langue :
 * - Arabe ('ar') => Date Hégirienne officielle (ex: ١٦ ربيع الآخر ١٤٤٨ هـ)
 * - Français ('fr') => Date Grégorienne (ex: Dim. 27 sept.)
 * - Anglais ('en') => Date Grégorienne (ex: Sun, Sep 27)
 */
export function formatNotificationDate(
  date: Date,
  language: SupportedLanguage = 'fr',
  hijriAdjustment: number = 0
): string {
  if (language === 'ar') {
    const hijri = formatHijriUmmAlQura(date, 'ar', hijriAdjustment);
    return toArabicDigits(hijri.formatted);
  }
  if (language === 'en') {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
  // Français (défaut)
  const str = date.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function getRawSoundNameForConfig(soundKey: string): string {
  switch (soundKey) {
    case 'fajr_makkah':
    case 'makkah':
      return 'adhan_makkah';
    case 'fajr_madinah':
    case 'madinah':
      return 'adhan_madina';
    case 'fajr_abdul_basit':
    case 'abdul_basit':
      return 'adhan_abdul_basit';
    case 'fajr_aqsa':
    case 'quds':
      return 'adhan_aqsa';
    case 'minshawi':
      return 'adhan_minshawi';
    case 'egypt':
      return 'adhan_egypt';
    case 'yusuf_islam':
      return 'adhan_yusuf_islam';
    case 'short_takbeer':
      return 'adhan_hafiz_murad';
    case 'abdul_ghaffar':
      return 'adhan_abdul_ghaffar';
    case 'abdul_hakam':
      return 'adhan_abdul_hakam';
    case 'al_hussaini':
      return 'adhan_al_hussaini';
    case 'bakir_bash':
      return 'adhan_bakir_bash';
    case 'hafez':
      return 'adhan_hafez';
    case 'halab':
      return 'adhan_halab';
    case 'naghshbandi':
      return 'adhan_naghshbandi';
    case 'saber':
      return 'adhan_saber';
    case 'sharif_doman':
      return 'adhan_sharif_doman';
    default:
      return 'adhan_makkah';
  }
}

export function getChannelIdForSound(soundKey: string): string {
  if (soundKey === 'beep' || soundKey === 'system_default') {
    return CHANNEL_DEFAULT;
  }
  const raw = getRawSoundNameForConfig(soundKey);
  return `wal_asr_adhan_${raw}`;
}

/**
 * Initializes and registers high-priority Android notification channels with audio
 */
export async function ensurePrayerNotificationChannels(language: SupportedLanguage = 'fr'): Promise<void> {
  if (Platform.OS === 'ios') {
    try {
      await notifee.setNotificationCategories([
        {
          id: 'prayer_category',
          actions: [
            {
              id: 'stop_adhan',
              title: language === 'ar' ? 'إيقاف' : language === 'en' ? 'Stop' : 'Arrêter',
            },
            {
              id: 'default',
              title: language === 'ar' ? 'فتح' : language === 'en' ? 'Open' : 'Ouvrir',
              foreground: true,
            },
          ],
        },
        {
          id: 'reminder_category',
          actions: [
            {
              id: 'default',
              title: language === 'ar' ? 'فتح' : language === 'en' ? 'Open' : 'Ouvrir',
              foreground: true,
            },
          ],
        },
      ]);
    } catch (e) {
      console.warn('[notif] Error setting iOS notification categories:', e);
    }
    return;
  }
  if (Platform.OS !== 'android') return;

  // 1. Default standard channel (used for Sunrise and system tone notifications)
  await notifee.createChannel({
    id: CHANNEL_DEFAULT,
    name:
      language === 'ar'
        ? 'وَالْعَصْرِ · مواقيت الصلاة والشروق'
        : language === 'en'
        ? 'Wal-Asr · Prayer Times & Sunrise'
        : 'Wal-Asr · Horaires de prière & Lever du soleil',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
    sound: 'default',
  });

  // 2. Pre-prayer reminder channel
  await notifee.createChannel({
    id: CHANNEL_REMINDER,
    name:
      language === 'ar'
        ? 'وَالْعَصْرِ · التذكير قبل الصلاة (١٠-١٥ دقيقة)'
        : language === 'en'
        ? 'Wal-Asr · Pre-prayer Reminder (10-15 min)'
        : 'Wal-Asr · Rappel avant l’heure (10-15 min)',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
  });

  // 3. Adhan audio channels for bundled raw reciters
  const adhanList = [
    { id: 'wal_asr_adhan_adhan_makkah', name: 'Wal-Asr · Adhan La Mecque', sound: 'adhan_makkah' },
    { id: 'wal_asr_adhan_adhan_madina', name: 'Wal-Asr · Adhan Médine', sound: 'adhan_madina' },
    { id: 'wal_asr_adhan_adhan_abdul_basit', name: 'Wal-Asr · Adhan Abdul Basit', sound: 'adhan_abdul_basit' },
    { id: 'wal_asr_adhan_adhan_aqsa', name: 'Wal-Asr · Adhan Al-Aqsa', sound: 'adhan_aqsa' },
    { id: 'wal_asr_adhan_adhan_minshawi', name: 'Wal-Asr · Adhan Al-Minshawi', sound: 'adhan_minshawi' },
    { id: 'wal_asr_adhan_adhan_egypt', name: 'Wal-Asr · Adhan Égypte', sound: 'adhan_egypt' },
    { id: 'wal_asr_adhan_adhan_yusuf_islam', name: 'Wal-Asr · Adhan Yusuf Islam', sound: 'adhan_yusuf_islam' },
    { id: 'wal_asr_adhan_adhan_hafiz_murad', name: 'Wal-Asr · Takbeerat', sound: 'adhan_hafiz_murad' },
    { id: 'wal_asr_adhan_adhan_abdul_ghaffar', name: 'Wal-Asr · Adhan Abdul Ghaffar', sound: 'adhan_abdul_ghaffar' },
    { id: 'wal_asr_adhan_adhan_abdul_hakam', name: 'Wal-Asr · Adhan Abdul Hakam', sound: 'adhan_abdul_hakam' },
    { id: 'wal_asr_adhan_adhan_al_hussaini', name: 'Wal-Asr · Adhan Al-Hussaini', sound: 'adhan_al_hussaini' },
    { id: 'wal_asr_adhan_adhan_bakir_bash', name: 'Wal-Asr · Adhan Bakir Bash', sound: 'adhan_bakir_bash' },
    { id: 'wal_asr_adhan_adhan_hafez', name: 'Wal-Asr · Adhan Hafez', sound: 'adhan_hafez' },
    { id: 'wal_asr_adhan_adhan_halab', name: 'Wal-Asr · Adhan Halab (Alep)', sound: 'adhan_halab' },
    { id: 'wal_asr_adhan_adhan_naghshbandi', name: 'Wal-Asr · Adhan Naghshbandi', sound: 'adhan_naghshbandi' },
    { id: 'wal_asr_adhan_adhan_saber', name: 'Wal-Asr · Adhan Saber', sound: 'adhan_saber' },
    { id: 'wal_asr_adhan_adhan_sharif_doman', name: 'Wal-Asr · Adhan Sharif Doman', sound: 'adhan_sharif_doman' },
  ];

  for (const ch of adhanList) {
    await notifee.createChannel({
      id: ch.id,
      name: ch.name,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      vibration: true,
      sound: ch.sound,
    });
  }

  // 4. Ongoing permanent notification channel (Low importance: silent, no heads-up pop)
  await notifee.createChannel({
    id: CHANNEL_ONGOING,
    name: 'Wal-Asr · Notification permanente',
    importance: AndroidImportance.LOW,
    visibility: AndroidVisibility.PUBLIC,
    vibration: false,
  });

  // 5. Test Adhan channel (silent notification banner, audio handled by audioService with background focus)
  await notifee.createChannel({
    id: CHANNEL_TEST,
    name: 'Wal-Asr · Test Appel à la Prière',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
  });
}

/**
 * Checks and requests runtime notification & alarm permissions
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

/**
 * Schedules exact prayer time notifications and reminders for the day and next day
 * Guaranteeing 24-48h coverage so tomorrow's Fajr always rings on time
 */
export async function schedulePrayerNotifications(params: {
  prayers: PrayerItem[];
  cityName: string;
  settings: AppSettings;
  language?: SupportedLanguage;
  latitude?: number;
  longitude?: number;
}): Promise<void> {
  const { prayers, cityName, settings, language = 'fr', latitude, longitude } = params;
  const audioCfg = settings.adhanAudio;

  await ensurePrayerNotificationChannels();

  // Cancel prior scheduled triggers to prevent duplicate notifications
  try {
    const triggerIds = await notifee.getTriggerNotificationIds();
    for (const id of triggerIds) {
      if (
        id.startsWith('wal_asr_prayer_') ||
        id.startsWith('wal_asr_remind_') ||
        id.startsWith('wal_asr_snooze_')
      ) {
        await notifee.cancelTriggerNotification(id).catch(() => {});
      }
    }
  } catch (e) {
    console.warn('[notif] Error canceling prior triggers:', e);
  }

  const exactAlarms = await canUseExactAlarms();
  const nowMs = Date.now();

  // Combine today's prayers and tomorrow's prayers to guarantee 24h-48h coverage
  let allTargetPrayers: PrayerItem[] = [...prayers];

  if (latitude !== undefined && longitude !== undefined) {
    try {
      const tomorrowDate = new Date(nowMs + 24 * 3600 * 1000);
      const tomorrowSummary = getPrayerTimesForLocation(
        latitude,
        longitude,
        tomorrowDate,
        settings.calculationMethod,
        settings.madhab,
        settings.offsets,
        settings.highLatitudeRule,
        settings.polarCircleResolution
      );
      allTargetPrayers = [...allTargetPrayers, ...tomorrowSummary.prayers];
    } catch (err) {
      console.warn('[notif] Could not compute tomorrow prayer times:', err);
    }
  }

  for (const p of allTargetPrayers) {
    const prayerKey = p.id as 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
    const isEnabled = audioCfg[prayerKey];
    if (!isEnabled) continue;

    const prayerMs = p.date.getTime();
    // Only schedule strictly future events
    if (prayerMs <= nowMs) continue;

    // Determine sound & channel
    const isFajr = prayerKey === 'fajr';
    const chosenSound =
      isFajr
        ? (audioCfg.fajrSoundType || 'fajr_makkah')
        : audioCfg.soundType;

    const isSunrise = prayerKey === 'sunrise';
    const rawSound = getRawSoundNameForConfig(chosenSound);
    const channelId = isSunrise ? CHANNEL_DEFAULT : getChannelIdForSound(chosenSound);

    // Date d'en-tête (subText) conditionnée à la configuration langue de l'application
    const notifDate = formatNotificationDate(p.date, language, settings.hijriAdjustment);

    // Find next prayer event for "Ensuite : [Prière] à [Heure]"
    const nextP = allTargetPrayers.find((item) => item.date.getTime() > prayerMs);
    const nextAt = nextP?.date.getTime();
    const timeoutAfterMs = nextAt
      ? Math.max(60_000, Math.min(nextAt - prayerMs, 12 * 3600 * 1000))
      : 12 * 3600 * 1000;

    // Direct prayer name as title (Mihrab pattern: Lever du soleil for Sunrise)
    const title = isSunrise
      ? (language === 'ar' ? 'شروق الشمس' : language === 'en' ? 'Sunrise' : 'Lever du soleil')
      : (language === 'ar' ? p.nameAr : p.name);
    const subtitle = language === 'ar' ? toArabicDigits(p.time) : p.time;

    // Body: "C'est l'heure de Fajr" or "Ensuite : Dhuhr à 13:02" for Sunrise
    const body = isSunrise
      ? (nextP
          ? (language === 'ar'
              ? `التالي: ${nextP.nameAr} الساعة ${toArabicDigits(nextP.time)}`
              : language === 'en'
              ? `Next: ${nextP.name} at ${nextP.time}`
              : `Ensuite : ${nextP.name} à ${nextP.time}`)
          : (language === 'ar' ? 'شروق الشمس' : language === 'en' ? 'Sunrise' : 'Lever du soleil'))
      : (language === 'ar'
          ? `حان وقت صلاة ${p.nameAr}`
          : language === 'en'
          ? `It is time for ${p.name}`
          : `C'est l'heure de ${p.name}`);

    // Expanded BigText: body + "Ensuite : Dhuhr à 12:45"
    let nextLine = '';
    if (nextP && !isSunrise) {
      if (language === 'ar') {
        nextLine = `التالي: ${nextP.nameAr} الساعة ${toArabicDigits(nextP.time)}`;
      } else if (language === 'en') {
        nextLine = `Next: ${nextP.name} at ${nextP.time}`;
      } else {
        nextLine = `Ensuite : ${nextP.name} à ${nextP.time}`;
      }
    }
    const expandedText = nextLine ? `${body}\n${nextLine}` : body;

    const stopLabel = language === 'ar' ? 'إيقاف' : language === 'en' ? 'Stop' : 'Arrêter';
    const snoozeLabel = language === 'ar' ? 'إعادة التنبيه' : language === 'en' ? 'Snooze' : 'Rappeler';

    // 1. Schedule Canonical Adhan / Sunrise Notification
    const trigger = {
      type: TriggerType.TIMESTAMP as const,
      timestamp: prayerMs,
      ...(Platform.OS === 'android'
        ? {
            alarmManager: {
              type: exactAlarms
                ? AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE
                : AlarmType.SET_AND_ALLOW_WHILE_IDLE,
            },
          }
        : {}),
    };

    try {
      // Embed soundKey in notification data so the DELIVERED handler can
      // launch AdhanPlayerService with the right audio file.
      const customAudioUri = audioCfg.customAudio?.uri ?? null;
      const notifData: Record<string, string> = {
        soundKey: chosenSound,
        ...(customAudioUri ? { customAudioUri } : {}),
      };

      await notifee.createTriggerNotification(
        {
          id: `wal_asr_prayer_${p.id}_${prayerMs}`,
          title,
          subtitle,
          body,
          data: notifData,
          android: {
            channelId,
            ...(isSunrise ? { sound: 'default' } : {}),
            category: AndroidCategory.ALARM,
            importance: AndroidImportance.HIGH,
            visibility: AndroidVisibility.PUBLIC,
            color: '#46A081',
            smallIcon: 'notification_icon',
            largeIcon: 'ic_launcher',
            showTimestamp: true,
            timestamp: prayerMs,
            timeoutAfter: timeoutAfterMs,
            style: { type: AndroidStyle.BIGTEXT, text: expandedText },
            pressAction: { id: 'default' },
            actions: isSunrise
              ? []
              : [
                  {
                    title: snoozeLabel,
                    pressAction: { id: 'snooze_adhan' },
                  },
                  {
                    title: stopLabel,
                    pressAction: { id: 'stop_adhan' },
                  },
                ],
          },
          ios: {
            sound: 'default',
            categoryId: isSunrise ? 'reminder_category' : 'prayer_category',
          },
        },
        trigger
      );
    } catch (err) {
      console.warn(`[notif] Error scheduling prayer ${p.id}:`, err);
    }

    // 2. Schedule Pre-Prayer Reminder (if configured and not Sunrise)
    const reminderMins = audioCfg.preReminderMinutes || 0;
    if (reminderMins > 0 && !isSunrise) {
      const reminderMs = prayerMs - reminderMins * 60 * 1000;
      if (reminderMs > nowMs) {
        const reminderTitle =
          language === 'ar'
            ? `تذكير بقرب الصلاة · صلاة ${p.nameAr}`
            : language === 'en'
            ? `Prayer Reminder · ${p.name}`
            : `Rappel de prière · ${p.name}`;

        const reminderBody =
          language === 'ar'
            ? `تبدأ صلاة ${p.nameAr} خلال ${toArabicDigits(reminderMins)} دقيقة (${toArabicDigits(p.time)})`
            : language === 'en'
            ? `${p.name} begins in ${reminderMins} minutes (${p.time})`
            : `La prière du ${p.name} commence dans ${reminderMins} minutes (${p.time})`;

        const reminderTrigger = {
          type: TriggerType.TIMESTAMP as const,
          timestamp: reminderMs,
          ...(Platform.OS === 'android'
            ? {
                alarmManager: {
                  type: exactAlarms
                    ? AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE
                    : AlarmType.SET_AND_ALLOW_WHILE_IDLE,
                },
              }
            : {}),
        };

        try {
          await notifee.createTriggerNotification(
            {
              id: `wal_asr_remind_${p.id}_${reminderMs}`,
              title: reminderTitle,
              subtitle: notifDate,
              body: reminderBody,
              android: {
                channelId: CHANNEL_REMINDER,
                category: AndroidCategory.REMINDER,
                importance: AndroidImportance.HIGH,
                color: '#F59E0B',
                smallIcon: 'notification_icon',
                largeIcon: 'ic_launcher',
                pressAction: { id: 'default' },
              },
              ios: {
                sound: 'default',
                categoryId: 'reminder_category',
              },
            },
            reminderTrigger
          );
        } catch (e) {
          console.warn(`[notif] Error scheduling reminder for ${p.id}:`, e);
        }
      }
    }
  }
}

/**
 * Instantly triggers an adhan notification to test sound, channel, and banner display
 */
export async function triggerTestAdhanNotification(
  settings: AppSettings,
  language: SupportedLanguage = 'fr'
): Promise<string> {
  await ensurePrayerNotificationChannels(language);
  const audioCfg = settings.adhanAudio;
  const chosenSound = audioCfg.soundType || 'makkah';
  const customUri = audioCfg.customAudio?.uri;

  // 1. Stop any existing audio preview or test notification to avoid simultaneous audio
  await stopAudioPreview();
  await AdhanPlayer.stop();
  await stopTestAdhanNotification();

  // 2. Play Adhan audio:
  //    Android: AdhanPlayerService (Foreground Service on STREAM_ALARM) — immune to
  //             notification shade expansion and ringer/vibrate mode.
  //    Other:   expo-audio (existing behaviour)
  if (Platform.OS === 'android' && AdhanPlayer.isSupported()) {
    if (chosenSound === 'custom' && customUri) {
      await AdhanPlayer.playUri(customUri, 'Test Adhan');
    } else {
      await AdhanPlayer.play(chosenSound, 'Test Adhan');
    }
  } else {
    await toggleAudioPreview(chosenSound, customUri);
  }

  const notifDate = formatNotificationDate(new Date(), language, settings.hijriAdjustment);

  const title =
    language === 'ar'
      ? 'اختبار الأذان · وَالْعَصْرِ'
      : language === 'en'
      ? 'Adhan Test · Wal-Asr'
      : "Test de l'Appel à la Prière · Wal-Asr";

  const body =
    language === 'ar'
      ? 'تم إطلاق تنبيه الأذان بنجاح مع الأذان بصوت المؤذن'
      : language === 'en'
      ? 'Prayer call notification triggered successfully with Adhan audio'
      : "L'appel à la prière a été déclenché avec succès avec le son de l'Adhan";

  const stopLabel = language === 'ar' ? 'إيقاف' : language === 'en' ? 'Dismiss' : 'Arrêter';
  const testNotifId = `wal_asr_test_adhan_${Date.now()}`;

  await notifee.displayNotification({
    id: testNotifId,
    title,
    subtitle: notifDate,
    body,
    android: {
      channelId: CHANNEL_TEST,
      category: AndroidCategory.ALARM,
      importance: AndroidImportance.HIGH,
      color: '#46A081',
      smallIcon: 'notification_icon',
      largeIcon: 'ic_launcher',
      pressAction: { id: 'default' },
      actions: [
        {
          title: stopLabel,
          pressAction: { id: 'stop_adhan' },
        },
      ],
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
    await stopAudioPreview().catch(() => {});
    if (notifId) {
      await notifee.cancelNotification(notifId).catch(() => {});
    }
    const displayed = await notifee.getDisplayedNotifications().catch(() => []);
    for (const d of displayed) {
      if (d.notification?.id && d.notification.id.startsWith('wal_asr_test_adhan')) {
        await notifee.cancelNotification(d.notification.id).catch(() => {});
      }
    }
  } catch (e) {
    console.warn('Error stopping test adhan notification:', e);
  }
}

/**
 * Global background/foreground event handler (dismiss / stop action)
 */
export async function handleNotifeeBackgroundEvent({ type, detail }: Event): Promise<void> {
  if (type === EventType.ACTION_PRESS) {
    if (detail.pressAction?.id === 'stop_adhan') {
      // Stop both expo-audio (test/preview) and the AdhanPlayerService (real adhan)
      await stopAudioPreview().catch(() => {});
      await AdhanPlayer.stop().catch(() => {});
      if (detail.notification?.id) {
        await notifee.cancelNotification(detail.notification.id).catch(() => {});
      }
    } else if (detail.pressAction?.id === 'snooze_adhan') {
      await stopAudioPreview().catch(() => {});
      await AdhanPlayer.stop().catch(() => {});
      if (detail.notification?.id) {
        await notifee.cancelNotification(detail.notification.id).catch(() => {});
        // Snooze for 10 minutes
        const snoozeMs = Date.now() + 10 * 60 * 1000;
        const exactAlarms = await canUseExactAlarms();
        await notifee
          .createTriggerNotification(
            {
              ...detail.notification,
              id: `wal_asr_snooze_${snoozeMs}`,
              title: detail.notification.title,
              subtitle: detail.notification.subtitle,
              body: detail.notification.body,
            },
            {
              type: TriggerType.TIMESTAMP,
              timestamp: snoozeMs,
              ...(Platform.OS === 'android'
                ? {
                    alarmManager: {
                      type: exactAlarms
                        ? AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE
                        : AlarmType.SET_AND_ALLOW_WHILE_IDLE,
                    },
                  }
                : {}),
            }
          )
          .catch(() => {});
      }
    }
  } else if (type === EventType.DISMISSED) {
    // Dismissed from the shade — stop audio too
    await stopAudioPreview().catch(() => {});
    await AdhanPlayer.stop().catch(() => {});
  } else if (type === EventType.DELIVERED && Platform.OS === 'android') {
    // A prayer notification just fired — start the AdhanPlayerService so the
    // adhan plays on STREAM_ALARM, independent of the notification shade.
    const notifId = detail.notification?.id ?? '';
    const data = detail.notification?.data ?? {};
    if (
      (notifId.startsWith('wal_asr_prayer_') || notifId.startsWith('wal_asr_snooze_')) &&
      AdhanPlayer.isSupported() &&
      data.soundKey
    ) {
      const soundKey = String(data.soundKey);
      const prayerName = String(detail.notification?.title ?? '');
      if (data.customAudioUri) {
        await AdhanPlayer.playUri(String(data.customAudioUri), prayerName).catch(() => {});
      } else {
        await AdhanPlayer.play(soundKey, prayerName).catch(() => {});
      }
    }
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
export async function syncOngoingPrayerNotification(params: {
  prayer: PrayerSummary;
  cityName: string;
  hijri: HijriDateInfo;
  settings: AppSettings;
  language?: SupportedLanguage;
}): Promise<void> {
  await cancelOngoingPrayerNotification();
}
