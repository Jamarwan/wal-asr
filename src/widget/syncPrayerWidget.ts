import { getPrayerWidgetModule } from '../native/PrayerWidget';
import { PrayerSummary } from '../lib/prayerService';
import { HijriDateInfo } from '../lib/hijri';
import { SupportedLanguage } from '../lib/i18n/translations';

export async function syncPrayerWidget(params: {
  prayer: PrayerSummary;
  cityName: string;
  hijri: HijriDateInfo;
  language?: SupportedLanguage;
}): Promise<void> {
  const mod = getPrayerWidgetModule();
  if (!mod) return;

  const { prayer, cityName, hijri, language = 'fr' } = params;

  const nextPrayerKey = prayer.nextPrayer || 'dhuhr';
  const nextPrayerName = prayer.nextPrayerName;
  const countdown = prayer.timeRemainingStr;
  const prefix = language === 'ar' ? 'خلال' : language === 'en' ? 'in' : 'dans';

  const now = new Date();
  const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
  const gregorianStr = now.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const payload = {
    cityName,
    hijriDate: hijri.formatted,
    hijriDay: String(hijri.day),
    hijriMonthYear: `${hijri.monthName} ${hijri.year}`,
    gregorianDate: gregorianStr,
    nextPrayerKey,
    nextPrayerName,
    nextPrayerCountdown: countdown ? `${prefix} ${countdown}` : '',
    times: {
      fajr: prayer.fajr,
      sunrise: prayer.sunrise,
      dhuhr: prayer.dhuhr,
      asr: prayer.asr,
      maghrib: prayer.maghrib,
      isha: prayer.isha,
    },
  };

  try {
    await mod.setData(JSON.stringify(payload));
  } catch (e) {
    console.warn('[syncPrayerWidget] Error pushing data to native widget:', e);
  }
}
