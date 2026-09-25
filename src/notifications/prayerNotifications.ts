import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  AlarmType,
  AndroidNotificationSetting,
  AuthorizationStatus,
  TriggerType,
  Event,
  EventType,
} from '@notifee/react-native';
import { Platform } from 'react-native';
import { getPrayerTimesForLocation, PrayerItem } from '../lib/prayerService';
import { AppSettings } from '../lib/settingsService';
import { SupportedLanguage } from '../lib/i18n/translations';

const CHANNEL_DEFAULT = 'wal_asr_prayer_default';
const CHANNEL_REMINDER = 'wal_asr_prayer_reminder';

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
export async function ensurePrayerNotificationChannels(): Promise<void> {
  if (Platform.OS === 'ios') {
    try {
      await notifee.setNotificationCategories([
        {
          id: 'prayer_category',
          actions: [
            {
              id: 'stop_adhan',
              title: 'Arrêter l’Adhan',
            },
            {
              id: 'default',
              title: 'Ouvrir',
              foreground: true,
            },
          ],
        },
        {
          id: 'reminder_category',
          actions: [
            {
              id: 'default',
              title: 'Ouvrir',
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

  // 1. Default standard channel
  await notifee.createChannel({
    id: CHANNEL_DEFAULT,
    name: 'Wal-Asr · Horaires de prière',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
  });

  // 2. Pre-prayer reminder channel
  await notifee.createChannel({
    id: CHANNEL_REMINDER,
    name: 'Wal-Asr · Rappel avant l’heure (10-15 min)',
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
      if (id.startsWith('wal_asr_prayer_') || id.startsWith('wal_asr_remind_')) {
        await notifee.cancelNotification(id);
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
      isFajr && audioCfg.useSpecificFajrSound
        ? audioCfg.fajrSoundType
        : audioCfg.soundType;

    const isSunrise = prayerKey === 'sunrise';
    const rawSound = getRawSoundNameForConfig(chosenSound);
    const channelId = isSunrise ? CHANNEL_DEFAULT : getChannelIdForSound(chosenSound);

    // Localized strings
    const title =
      language === 'ar'
        ? `حان وقت صلاة ${p.nameAr}`
        : language === 'en'
        ? `Call to Prayer · ${p.name}`
        : `Appel à la prière · ${p.name}`;

    const body =
      language === 'ar'
        ? `وَالْعَصْرِ · الساعة ${p.time} في ${cityName}`
        : language === 'en'
        ? `Wal-Asr · ${p.time} in ${cityName}`
        : `Wal-Asr · ${p.time} à ${cityName}`;

    const stopLabel = language === 'ar' ? 'إيقاف' : language === 'en' ? 'Dismiss' : 'Arrêter';
    const openLabel = language === 'ar' ? 'فتح' : language === 'en' ? 'Open' : 'Ouvrir';

    // 1. Schedule Canonical Adhan Notification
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
      await notifee.createTriggerNotification(
        {
          id: `wal_asr_prayer_${p.id}_${prayerMs}`,
          title,
          body,
          android: {
            channelId,
            ...(isSunrise || !rawSound ? {} : { sound: rawSound }),
            category: AndroidCategory.ALARM,
            importance: AndroidImportance.HIGH,
            color: '#46A081',
            smallIcon: 'notification_icon',
            pressAction: { id: 'default' },
            actions: [
              {
                title: stopLabel,
                pressAction: { id: 'stop_adhan' },
              },
              {
                title: openLabel,
                pressAction: { id: 'default' },
              },
            ],
          },
          ios: {
            ...(isSunrise ? {} : { sound: 'default' }),
            categoryId: 'prayer_category',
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
            ? `تبدأ صلاة ${p.nameAr} خلال ${reminderMins} دقيقة (${p.time})`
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
              body: reminderBody,
              android: {
                channelId: CHANNEL_REMINDER,
                category: AndroidCategory.REMINDER,
                importance: AndroidImportance.HIGH,
                color: '#F59E0B',
                smallIcon: 'notification_icon',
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
): Promise<void> {
  await ensurePrayerNotificationChannels();
  const audioCfg = settings.adhanAudio;
  const chosenSound = audioCfg.soundType || 'makkah';
  const channelId = getChannelIdForSound(chosenSound);
  const rawSound = getRawSoundNameForConfig(chosenSound);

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

  await notifee.displayNotification({
    id: `wal_asr_test_adhan_${Date.now()}`,
    title,
    body,
    android: {
      channelId,
      sound: rawSound,
      category: AndroidCategory.ALARM,
      importance: AndroidImportance.HIGH,
      color: '#46A081',
      smallIcon: 'notification_icon',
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
}

/**
 * Global background event handler (dismiss / stop action)
 */
export async function handleNotifeeBackgroundEvent({ type, detail }: Event): Promise<void> {
  if (type === EventType.ACTION_PRESS && detail.pressAction?.id === 'stop_adhan') {
    if (detail.notification?.id) {
      await notifee.cancelNotification(detail.notification.id);
    }
  }
}
