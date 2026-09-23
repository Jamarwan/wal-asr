import Coordinates from './adhan/Coordinates';
import CalculationMethod from './adhan/CalculationMethod';
import PrayerTimes from './adhan/PrayerTimes';
import SunnahTimes from './adhan/SunnahTimes';
import Qibla from './adhan/Qibla';
import Prayer from './adhan/Prayer';

export type PrayerItem = {
  id: string;
  name: string;
  nameAr: string;
  time: string;
  date: Date;
  isNext: boolean;
  isCurrent: boolean;
  passed: boolean;
};

export type PrayerSummary = {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  currentPrayer: string | null;
  nextPrayer: string | null;
  nextPrayerName: string;
  nextPrayerNameAr: string;
  timeRemainingMs: number;
  timeRemainingStr: string;
  progressPercent: number; // 0..100
  middleOfTheNight: string;
  lastThirdOfTheNight: string;
  qiblaAngleDeg: number;
  prayers: PrayerItem[];
};

const PRAYER_NAMES_FR: Record<string, string> = {
  none: 'Aucune',
  fajr: 'Fajr',
  sunrise: 'Chourouq',
  dhuhr: 'Dhouhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Icha',
};

const PRAYER_NAMES_AR: Record<string, string> = {
  none: '—',
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

function formatHhMm(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getPrayerTimesForLocation(
  lat: number = 14.6937,
  lon: number = -17.4441,
  date: Date = new Date(),
): PrayerSummary {
  const coordinates = new Coordinates(lat, lon);
  // Méthode de la Ligue Islamique Mondiale (adaptée à l'Afrique de l'Ouest / Sénégal)
  const params = CalculationMethod.MuslimWorldLeague();
  
  const pt = new PrayerTimes(coordinates, date, params);
  const sunnah = new SunnahTimes(pt);
  const qiblaDeg = Math.round(Qibla(coordinates));

  const currentKey = pt.currentPrayer();
  const nextKey = pt.nextPrayer();
  const nextDate = pt.timeForPrayer(nextKey) || pt.fajr;

  const nowMs = date.getTime();
  let timeRemainingMs = Math.max(0, nextDate.getTime() - nowMs);
  if (timeRemainingMs === 0 && nextKey === 'none') {
    // Prochaine prière = Fajr de demain
    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const ptTomorrow = new PrayerTimes(coordinates, tomorrow, params);
    timeRemainingMs = Math.max(0, ptTomorrow.fajr.getTime() - nowMs);
  }

  const hoursRem = Math.floor(timeRemainingMs / 3600000);
  const minsRem = Math.floor((timeRemainingMs % 3600000) / 60000);
  let timeRemainingStr = '';
  if (hoursRem > 0) {
    timeRemainingStr = `dans ${hoursRem}h ${String(minsRem).padStart(2, '0')}m`;
  } else {
    timeRemainingStr = `dans ${minsRem} min`;
  }

  const list: { key: string; name: string; nameAr: string; date: Date }[] = [
    { key: 'fajr', name: 'Fajr', nameAr: 'الفجر', date: pt.fajr },
    { key: 'sunrise', name: 'Chourouq', nameAr: 'الشروق', date: pt.sunrise },
    { key: 'dhuhr', name: 'Dhouhr', nameAr: 'الظهر', date: pt.dhuhr },
    { key: 'asr', name: 'Asr', nameAr: 'العصر', date: pt.asr },
    { key: 'maghrib', name: 'Maghrib', nameAr: 'المغرب', date: pt.maghrib },
    { key: 'isha', name: 'Icha', nameAr: 'العشاء', date: pt.isha },
  ];

  // Calcul du pourcentage écoulé entre la prière actuelle et la suivante
  let progressPercent = 50;
  const curDate = pt.timeForPrayer(currentKey);
  if (curDate && nextDate && nextDate.getTime() > curDate.getTime()) {
    const totalSpan = nextDate.getTime() - curDate.getTime();
    const elapsed = nowMs - curDate.getTime();
    progressPercent = Math.min(100, Math.max(0, Math.round((elapsed / totalSpan) * 100)));
  }

  const prayers: PrayerItem[] = list.map(item => ({
    id: item.key,
    name: item.name,
    nameAr: item.nameAr,
    time: formatHhMm(item.date),
    date: item.date,
    isNext: item.key === nextKey,
    isCurrent: item.key === currentKey,
    passed: nowMs > item.date.getTime(),
  }));

  return {
    fajr: formatHhMm(pt.fajr),
    sunrise: formatHhMm(pt.sunrise),
    dhuhr: formatHhMm(pt.dhuhr),
    asr: formatHhMm(pt.asr),
    maghrib: formatHhMm(pt.maghrib),
    isha: formatHhMm(pt.isha),
    currentPrayer: currentKey,
    nextPrayer: nextKey,
    nextPrayerName: PRAYER_NAMES_FR[nextKey] || 'Fajr',
    nextPrayerNameAr: PRAYER_NAMES_AR[nextKey] || 'الفجر',
    timeRemainingMs,
    timeRemainingStr,
    progressPercent,
    middleOfTheNight: formatHhMm(sunnah.middleOfTheNight),
    lastThirdOfTheNight: formatHhMm(sunnah.lastThirdOfTheNight),
    qiblaAngleDeg: qiblaDeg,
    prayers,
  };
}
