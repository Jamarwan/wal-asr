import { getPrayerWidgetModule } from '../native/PrayerWidget';
import { PrayerSummary } from '../lib/prayerService';
import { HijriDateInfo } from '../lib/hijri';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { AppSettings } from '../lib/settingsService';

export async function syncPrayerWidget(params: {
  prayer: PrayerSummary;
  cityName: string;
  hijri: HijriDateInfo;
  language?: SupportedLanguage;
  widgetSettings?: AppSettings['widgetSettings'];
  ongoingNotification?: boolean;
}): Promise<void> {
  const mod = getPrayerWidgetModule();
  if (!mod) return;

  const { prayer, cityName, hijri, language = 'fr', widgetSettings, ongoingNotification = true } = params;

  const nextPrayerKey = prayer.nextPrayer || 'dhuhr';
  const nextPrayerName = language === 'ar' ? prayer.nextPrayerNameAr : prayer.nextPrayerName;
  const rawCountdown = prayer.timeRemainingStr || '';
  const prefix = language === 'ar' ? 'خلال' : language === 'en' ? 'in' : 'dans';
  const cleanCountdown = rawCountdown.replace(/^(dans|in|خلال)\s+/i, '').trim();
  const nextPrayerCountdown = cleanCountdown
    ? language === 'ar'
      ? `خلال ${toArabicDigits(cleanCountdown)}`
      : `${prefix} ${cleanCountdown}`
    : '';

  const now = new Date();
  const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
  const gregorianStr = now.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const hijriBadge =
    language === 'ar'
      ? 'تقويم أم القرى · KACST'
      : language === 'en'
      ? 'Umm Al-Qura · KACST'
      : 'Oumm al-Qura · KACST';

  const isSunrise = nextPrayerKey === 'sunrise';
  const nextPrayerHeader = isSunrise
    ? (language === 'ar' ? 'شروق الشمس' : language === 'en' ? 'SUNRISE' : 'LEVER DU SOLEIL')
    : (language === 'ar' ? 'الصلاة القادمة' : language === 'en' ? 'NEXT PRAYER' : 'PROCHAINE PRIÈRE');

  const prayerLabels = {
    fajr: language === 'ar' ? 'الفجر' : language === 'en' ? 'Fajr' : 'Fajr',
    sunrise: language === 'ar' ? 'الشروق' : language === 'en' ? 'Sunrise' : 'Chourouq',
    dhuhr: language === 'ar' ? 'الظهر' : language === 'en' ? 'Dhuhr' : 'Dhouhr',
    asr: language === 'ar' ? 'العصر' : language === 'en' ? 'Asr' : 'Asr',
    maghrib: language === 'ar' ? 'المغرب' : language === 'en' ? 'Maghrib' : 'Maghrib',
    isha: language === 'ar' ? 'العشاء' : language === 'en' ? 'Isha' : 'Icha',
  };

  const payload = {
    language,
    cityName,
    hijriBadge,
    nextPrayerHeader,
    prayerLabels,
    hijriDate: hijri.formatted,
    hijriDay: language === 'ar' ? toArabicDigits(hijri.day) : String(hijri.day),
    hijriMonthYear:
      language === 'ar'
        ? `${hijri.monthNameAr} ${toArabicDigits(hijri.year)}`
        : `${hijri.monthName} ${hijri.year}`,
    gregorianDate: gregorianStr,
    nextPrayerKey,
    nextPrayerName,
    nextPrayerCountdown,
    ongoingNotification,
    times: {
      fajr: prayer.fajr,
      sunrise: prayer.sunrise,
      dhuhr: prayer.dhuhr,
      asr: prayer.asr,
      maghrib: prayer.maghrib,
      isha: prayer.isha,
    },
    widgetSettings: widgetSettings || {
      prayerWidget: { theme: 'auto', opacity: 100 },
      prayerWidgetSmall: { theme: 'auto', opacity: 100 },
      prayerWidgetHijriSquare: { theme: 'auto', opacity: 100 },
      prayerWidgetHijri: { theme: 'auto', opacity: 100 },
    },
  };

  try {
    await mod.setData(JSON.stringify(payload));
  } catch (e) {
    console.warn('[syncPrayerWidget] Error pushing data to native widget:', e);
  }
}
