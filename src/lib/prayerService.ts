import Coordinates from './adhan/Coordinates';
import CalculationMethod from './adhan/CalculationMethod';
import CalculationParameters from './adhan/CalculationParameters';
import { Madhab } from './adhan/Madhab';
import HighLatitudeRule from './adhan/HighLatitudeRule';
import { PolarCircleResolution } from './adhan/PolarCircleResolution';
import PrayerTimes from './adhan/PrayerTimes';
import SunnahTimes from './adhan/SunnahTimes';
import Qibla from './adhan/Qibla';
import {
  CalculationMethodKey,
  MadhabKey,
  HighLatitudeRuleKey,
  PolarCircleResolutionKey,
  PrayerOffsets,
} from './settingsService';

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
  previousPrayerName?: string;
  previousPrayerNameAr?: string;
  previousPrayerTime?: string;
  nextPrayer: string | null;
  nextPrayerName: string;
  nextPrayerNameAr: string;
  nextPrayerTime: string;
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

export function getCalculationParameters(
  methodKey: CalculationMethodKey = 'MuslimWorldLeague',
  madhabKey: MadhabKey = 'shafi',
  offsets?: PrayerOffsets,
  highLatKey: HighLatitudeRuleKey = 'middleofthenight',
  polarKey: PolarCircleResolutionKey = 'AqrabBalad'
): CalculationParameters {
  let params: CalculationParameters;
  const methodFn = (CalculationMethod as any)[methodKey];
  if (typeof methodFn === 'function') {
    params = methodFn();
  } else {
    params = CalculationMethod.MuslimWorldLeague();
  }

  // Madhab jurisprudence
  params.madhab = madhabKey === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  // High latitude rule
  if (highLatKey === 'seventhofthenight') {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else if (highLatKey === 'twilightangle') {
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  // Polar circle resolution
  if (polarKey === 'AqrabYaum') {
    params.polarCircleResolution = PolarCircleResolution.AqrabYaum;
  } else if (polarKey === 'Unresolved') {
    params.polarCircleResolution = PolarCircleResolution.Unresolved;
  } else {
    params.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  }

  // Custom user minute adjustments
  if (offsets) {
    params.adjustments.fajr = offsets.fajr || 0;
    params.adjustments.sunrise = offsets.sunrise || 0;
    params.adjustments.dhuhr = offsets.dhuhr || 0;
    params.adjustments.asr = offsets.asr || 0;
    params.adjustments.maghrib = offsets.maghrib || 0;
    params.adjustments.isha = offsets.isha || 0;
  }

  return params;
}

export function getPrayerTimesForLocation(
  lat: number = 48.8566,
  lon: number = 2.3522,
  date: Date = new Date(),
  methodKey: CalculationMethodKey = 'MuslimWorldLeague',
  madhabKey: MadhabKey = 'shafi',
  offsets?: PrayerOffsets,
  highLatKey: HighLatitudeRuleKey = 'middleofthenight',
  polarKey: PolarCircleResolutionKey = 'AqrabBalad'
): PrayerSummary {
  const coordinates = new Coordinates(lat, lon);
  const params = getCalculationParameters(methodKey, madhabKey, offsets, highLatKey, polarKey);
  
  const pt = new PrayerTimes(coordinates, date, params);
  const sunnah = new SunnahTimes(pt);
  const qiblaDeg = Math.round(Qibla(coordinates));

  const currentKey = pt.currentPrayer();
  let nextKey = pt.nextPrayer();
  let nextDate = pt.timeForPrayer(nextKey);

  const nowMs = date.getTime();
  let nextPrayerName = PRAYER_NAMES_FR[nextKey] || 'Fajr';
  let nextPrayerNameAr = PRAYER_NAMES_AR[nextKey] || 'الفجر';

  let timeRemainingMs = 0;
  if (!nextDate || nextKey === 'none') {
    // Prochaine prière = Fajr de demain
    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const ptTomorrow = new PrayerTimes(coordinates, tomorrow, params);
    nextDate = ptTomorrow.fajr;
    timeRemainingMs = Math.max(0, nextDate.getTime() - nowMs);
    nextKey = 'fajr';
    nextPrayerName = 'Fajr (demain)';
    nextPrayerNameAr = 'الفجر';
  } else {
    timeRemainingMs = Math.max(0, nextDate.getTime() - nowMs);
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

  // Détermination de la prière précédente réelle (y compris Icha d'hier avant Fajr)
  let prevDate = pt.timeForPrayer(currentKey);
  let previousPrayerName = PRAYER_NAMES_FR[currentKey] || '';
  let previousPrayerNameAr = PRAYER_NAMES_AR[currentKey] || '';

  if (!prevDate || currentKey === 'none') {
    const yesterday = new Date(date);
    yesterday.setDate(yesterday.getDate() - 1);
    const ptYesterday = new PrayerTimes(coordinates, yesterday, params);
    prevDate = ptYesterday.isha;
    previousPrayerName = 'Icha';
    previousPrayerNameAr = 'العشاء';
  }

  // Calcul dynamique et exact du pourcentage écoulé entre la prière précédente et la suivante
  let progressPercent = 0;
  if (prevDate && nextDate && nextDate.getTime() > prevDate.getTime()) {
    const totalSpan = nextDate.getTime() - prevDate.getTime();
    const elapsed = nowMs - prevDate.getTime();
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
    previousPrayerName,
    previousPrayerNameAr,
    previousPrayerTime: prevDate ? formatHhMm(prevDate) : '',
    nextPrayer: nextKey,
    nextPrayerName,
    nextPrayerNameAr,
    nextPrayerTime: formatHhMm(nextDate),
    timeRemainingMs,
    timeRemainingStr,
    progressPercent,
    middleOfTheNight: formatHhMm(sunnah.middleOfTheNight),
    lastThirdOfTheNight: formatHhMm(sunnah.lastThirdOfTheNight),
    qiblaAngleDeg: qiblaDeg,
    prayers,
  };
}
