import Coordinates from './adhan/Coordinates';
import CalculationMethod from './adhan/CalculationMethod';
import CalculationParameters from './adhan/CalculationParameters';
import { Madhab } from './adhan/Madhab';
import HighLatitudeRule from './adhan/HighLatitudeRule';
import { PolarCircleResolution } from './adhan/PolarCircleResolution';
import PrayerTimes from './adhan/PrayerTimes';
import SunnahTimes from './adhan/SunnahTimes';
import Qibla from './adhan/Qibla';
import type {
  CalculationMethodKey,
  MadhabKey,
  HighLatitudeRuleKey,
  PolarCircleResolutionKey,
  PrayerOffsets,
} from './settingsService';
import { toArabicDigits } from './i18n/translations';
import { DEFAULT_LOCATION } from './defaultLocation';
import { getLocationDateAnchor, getLocationDateParts, utcOffsetSecondsAt } from './timeZoneUtils';

export { DEFAULT_LOCATION } from './defaultLocation';

export type PrayerLanguage = 'fr' | 'en' | 'ar';

export type PrayerItem = {
  id: string;
  /** Nom français (« Joumou'a » à la place de « Dhouhr » le vendredi, voir options.jumuahOnFriday) */
  name: string;
  nameAr: string;
  nameEn: string;
  /** Nom dans la langue demandée (options.language) */
  nameLocalized: string;
  time: string;
  date: Date;
  isNext: boolean;
  isCurrent: boolean;
  passed: boolean;
  /** false pour Chourouq (le lever du soleil n'est pas une prière) */
  isObligatory: boolean;
  /** true pour Dhuhr un vendredi */
  isJumuah: boolean;
};

/** Prochaine prière OBLIGATOIRE : Chourouq est sauté (utile aux notifications). */
export type NextObligatoryPrayer = {
  id: string;
  name: string;
  nameAr: string;
  nameEn: string;
  nameLocalized: string;
  time: string;
  date: Date;
  timeRemainingMs: number;
  /** true si c'est le Fajr de demain */
  isTomorrow: boolean;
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
  nextPrayerNameEn: string;
  nextPrayerNameLocalized: string;
  nextPrayerTime: string;
  /** true si la « prochaine prière » est le Fajr de demain (la ligne Fajr d'aujourd'hui est alors passée) */
  nextIsTomorrow: boolean;
  nextObligatory: NextObligatoryPrayer;
  timeRemainingMs: number;
  timeRemainingStr: string;
  progressPercent: number; // 0..100
  middleOfTheNight: string;
  middleOfTheNightDate?: Date;
  lastThirdOfTheNight: string;
  lastThirdOfTheNightDate?: Date;
  /** Gisement de la qibla, arrondi au degré (par rapport au Nord VRAI) */
  qiblaAngleDeg: number;
  /** Même valeur sans arrondi (pour la boussole) */
  qiblaAngleExactDeg: number;
  /** Le jour calculé est un vendredi (dans le fuseau du lieu si utcOffsetMinutes est fourni) */
  isFriday: boolean;
  prayers: PrayerItem[];
};

export type PrayerSummaryOptions = {
  /** Langue de timeRemainingStr, nextPrayerNameLocalized et nameLocalized (défaut : 'fr') */
  language?: PrayerLanguage;
  /** Affiche « Joumou'a » à la place de « Dhouhr » le vendredi (défaut : true) */
  jumuahOnFriday?: boolean;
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

const PRAYER_NAMES_EN: Record<string, string> = {
  none: 'None',
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

const JUMUAH_NAMES: Record<PrayerLanguage, string> = {
  fr: "Joumou'a",
  en: "Jumu'ah",
  ar: 'الجمعة',
};

const NAME_TABLES: Record<PrayerLanguage, Record<string, string>> = {
  fr: PRAYER_NAMES_FR,
  en: PRAYER_NAMES_EN,
  ar: PRAYER_NAMES_AR,
};

const OBLIGATORY_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function prayerName(key: string, lang: PrayerLanguage, jumuah: boolean): string {
  if (jumuah && key === 'dhuhr') return JUMUAH_NAMES[lang];
  return NAME_TABLES[lang][key] ?? '';
}

/**
 * Formate HH:MM. Sans `utcOffsetMinutes`, c'est l'heure de l'APPAREIL (comportement d'origine).
 * Avec `utcOffsetMinutes` (décalage UTC du LIEU, ex. Dakar = 0, Paris été = 120), c'est l'heure
 * murale du lieu : indispensable quand l'appareil n'est pas dans le fuseau du lieu affiché.
 */
function formatHhMm(d: Date, utcOffsetMinutes?: number, timeZone?: string): string {
  const fallbackOffsetSeconds = utcOffsetMinutes === undefined
    ? -d.getTimezoneOffset() * 60
    : utcOffsetMinutes * 60;
  const offsetSeconds = utcOffsetSecondsAt(timeZone, d.getTime(), fallbackOffsetSeconds);
  const l = new Date(d.getTime() + offsetSeconds * 1000);
  const hh = String(l.getUTCHours()).padStart(2, '0');
  const mm = String(l.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Jour de la semaine (0 = dimanche) dans le fuseau du lieu, ou de l'appareil sans décalage. */
function weekdayAtLocation(d: Date, utcOffsetMinutes?: number, timeZone?: string): number {
  const fallbackOffsetSeconds = utcOffsetMinutes === undefined
    ? -d.getTimezoneOffset() * 60
    : utcOffsetMinutes * 60;
  const parts = getLocationDateParts(d, timeZone, fallbackOffsetSeconds);
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
}

/**
 * Compte à rebours. Arrondi au-dessus : la dernière minute affiche « dans 1 min »
 * (et non plus « dans 0 min »), puis la prière suivante prend le relais.
 */
export function formatTimeRemaining(ms: number, lang: PrayerLanguage = 'fr'): string {
  if (ms <= 0) return lang === 'en' ? 'now' : lang === 'ar' ? 'الآن' : 'maintenant';

  // Moins de 60 secondes : décompte précis en secondes
  if (ms < 60000) {
    const s = Math.ceil(ms / 1000);
    if (s <= 0) return lang === 'en' ? 'now' : lang === 'ar' ? 'الآن' : 'maintenant';
    if (lang === 'ar') return `خلال ${toArabicDigits(s)} ث`;
    if (lang === 'en') return `in ${s}s`;
    return `dans ${s} s`;
  }

  const totalMin = Math.ceil(Math.max(0, ms) / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  const mm = String(m).padStart(2, '0');

  if (lang === 'en') return h > 0 ? `in ${h}h ${mm}m` : `in ${m} min`;
  if (lang === 'ar') return h > 0 ? `خلال ${toArabicDigits(h)} س و ${toArabicDigits(m)} د` : `خلال ${toArabicDigits(m)} د`;
  return h > 0 ? `dans ${h}h ${mm}mn` : `dans ${m} mn`;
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
  lat: number = DEFAULT_LOCATION.lat,
  lon: number = DEFAULT_LOCATION.lon,
  date: Date = new Date(),
  methodKey: CalculationMethodKey = 'MuslimWorldLeague',
  madhabKey: MadhabKey = 'shafi',
  offsets?: PrayerOffsets,
  highLatKey: HighLatitudeRuleKey = 'middleofthenight',
  polarKey: PolarCircleResolutionKey = 'AqrabBalad',
  utcOffsetMinutes?: number,
  options: PrayerSummaryOptions = {},
  timeZone?: string
): PrayerSummary {
  const lang: PrayerLanguage = options.language ?? 'fr';
  const jumuahOnFriday = options.jumuahOnFriday ?? true;
  const fallbackOffsetSeconds = utcOffsetMinutes === undefined
    ? -date.getTimezoneOffset() * 60
    : utcOffsetMinutes * 60;
  const calculationDate = getLocationDateAnchor(date, timeZone, fallbackOffsetSeconds);
  const fmt = (d: Date) => formatHhMm(d, utcOffsetMinutes, timeZone);

  const isFriday = weekdayAtLocation(date, utcOffsetMinutes, timeZone) === 5;
  const jumuah = isFriday && jumuahOnFriday;

  const coordinates = new Coordinates(lat, lon);
  const params = getCalculationParameters(methodKey, madhabKey, offsets, highLatKey, polarKey);

  const pt = new PrayerTimes(coordinates, calculationDate, params);
  const sunnah = new SunnahTimes(pt);
  const qiblaExact = Qibla(coordinates);
  const qiblaDeg = Math.round(qiblaExact);

  // On passe `date` : sans argument, adhan utilise l'heure SYSTÈME (prévisualisation, jour suivant, tests…).
  const currentKey = pt.currentPrayer(date);
  let nextKey = pt.nextPrayer(date);
  let nextDate = pt.timeForPrayer(nextKey);

  const nowMs = date.getTime();

  // Fajr de demain : calculé une seule fois, seulement si nécessaire
  let tomorrowFajr: Date | null = null;
  const getTomorrowFajr = (): Date => {
    if (!tomorrowFajr) {
      const tomorrow = new Date(calculationDate);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrowFajr = new PrayerTimes(coordinates, tomorrow, params).fajr;
    }
    return tomorrowFajr;
  };

  let nextIsTomorrow = false;
  let timeRemainingMs = 0;
  if (!nextDate || nextKey === 'none') {
    // Prochaine prière = Fajr de demain
    nextDate = getTomorrowFajr();
    nextKey = 'fajr';
    nextIsTomorrow = true;
  }
  timeRemainingMs = Math.max(0, nextDate.getTime() - nowMs);

  // Le Fajr de demain n'est jamais un vendredi/Joumou'a : seul Dhuhr d'AUJOURD'HUI est concerné
  const nextName = (lng: PrayerLanguage) => prayerName(nextKey as string, lng, jumuah && !nextIsTomorrow);
  const nextPrayerName = nextName('fr') || 'Fajr';
  const nextPrayerNameAr = nextName('ar') || 'الفجر';
  const nextPrayerNameEn = nextName('en') || 'Fajr';
  const nextPrayerNameLocalized = nextName(lang) || nextPrayerName;

  const timeRemainingStr = formatTimeRemaining(timeRemainingMs, lang);

  const list: { key: string; date: Date }[] = [
    { key: 'fajr', date: pt.fajr },
    { key: 'sunrise', date: pt.sunrise },
    { key: 'dhuhr', date: pt.dhuhr },
    { key: 'asr', date: pt.asr },
    { key: 'maghrib', date: pt.maghrib },
    { key: 'isha', date: pt.isha },
  ];

  // Prochaine prière OBLIGATOIRE (Chourouq sauté)
  const upcomingObligatory = list.find((i) => OBLIGATORY_KEYS.includes(i.key) && i.date.getTime() > nowMs);
  const obligDate = upcomingObligatory ? upcomingObligatory.date : getTomorrowFajr();
  const obligKey = upcomingObligatory ? upcomingObligatory.key : 'fajr';
  const obligJumuah = jumuah && upcomingObligatory !== undefined;
  const nextObligatory: NextObligatoryPrayer = {
    id: obligKey,
    name: prayerName(obligKey, 'fr', obligJumuah),
    nameAr: prayerName(obligKey, 'ar', obligJumuah),
    nameEn: prayerName(obligKey, 'en', obligJumuah),
    nameLocalized: prayerName(obligKey, lang, obligJumuah),
    time: fmt(obligDate),
    date: obligDate,
    timeRemainingMs: Math.max(0, obligDate.getTime() - nowMs),
    isTomorrow: !upcomingObligatory,
  };

  // Détermination de la prière précédente réelle (y compris Icha d'hier avant Fajr)
  let prevDate = pt.timeForPrayer(currentKey);
  let previousPrayerName = PRAYER_NAMES_FR[currentKey] || '';
  let previousPrayerNameAr = PRAYER_NAMES_AR[currentKey] || '';
  if (jumuah && currentKey === 'dhuhr') {
    previousPrayerName = JUMUAH_NAMES.fr;
    previousPrayerNameAr = JUMUAH_NAMES.ar;
  }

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

  const prayers: PrayerItem[] = list.map((item) => {
    const itemJumuah = jumuah && item.key === 'dhuhr';
    return {
      id: item.key,
      name: prayerName(item.key, 'fr', itemJumuah),
      nameAr: prayerName(item.key, 'ar', itemJumuah),
      nameEn: prayerName(item.key, 'en', itemJumuah),
      nameLocalized: prayerName(item.key, lang, itemJumuah),
      time: fmt(item.date),
      date: item.date,
      isNext: item.key === nextKey, // inchangé : après Icha, la ligne Fajr est marquée (voir nextIsTomorrow)
      isCurrent: item.key === currentKey,
      passed: nowMs > item.date.getTime(),
      isObligatory: OBLIGATORY_KEYS.includes(item.key),
      isJumuah: itemJumuah,
    };
  });

  return {
    fajr: fmt(pt.fajr),
    sunrise: fmt(pt.sunrise),
    dhuhr: fmt(pt.dhuhr),
    asr: fmt(pt.asr),
    maghrib: fmt(pt.maghrib),
    isha: fmt(pt.isha),
    currentPrayer: currentKey,
    previousPrayerName,
    previousPrayerNameAr,
    previousPrayerTime: prevDate ? fmt(prevDate) : '',
    nextPrayer: nextKey,
    nextPrayerName,
    nextPrayerNameAr,
    nextPrayerNameEn,
    nextPrayerNameLocalized,
    nextPrayerTime: fmt(nextDate),
    nextIsTomorrow,
    nextObligatory,
    timeRemainingMs,
    timeRemainingStr,
    progressPercent,
    middleOfTheNight: fmt(sunnah.middleOfTheNight),
    middleOfTheNightDate: sunnah.middleOfTheNight,
    lastThirdOfTheNight: fmt(sunnah.lastThirdOfTheNight),
    lastThirdOfTheNightDate: sunnah.lastThirdOfTheNight,
    qiblaAngleDeg: qiblaDeg,
    qiblaAngleExactDeg: qiblaExact,
    isFriday,
    prayers,
  };
}