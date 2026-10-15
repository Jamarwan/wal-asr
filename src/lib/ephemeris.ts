import * as Astronomy from 'astronomy-engine';
import {
  DEFAULT_ATMOSPHERE,
  calculateMoonLimbOrientation,
  calculateOpticalAirmass,
  getAtmosphericRefraction,
  parallacticAngleDeg,
} from './astronomyPhysics';

export type MoonPhaseCode =
  | 'NEW_MOON'
  | 'WAXING_CRESCENT'
  | 'FIRST_QUARTER'
  | 'WAXING_GIBBOUS'
  | 'FULL_MOON'
  | 'WANING_GIBBOUS'
  | 'LAST_QUARTER'
  | 'WANING_CRESCENT';

/** Langue des textes générés ici (pour l'instant : formattedDate des phases majeures). */
export type EphemerisLanguage = 'fr' | 'en' | 'ar';

export type NextMajorPhase = {
  code: MoonPhaseCode;
  label: string;
  dateIso: string;
  /** Date + heure locale du lieu, dans la langue demandée (« Dim. 11 oct. à 15:47 »). */
  formattedDate: string;
  /**
   * Jours CALENDAIRES (heure locale du lieu) entre aujourd'hui et la phase :
   * 0 = aujourd'hui, 1 = demain… Une phase dans 10 h, mais demain, vaut donc 1 (et non plus 0).
   */
  daysRemaining: number;
  /** Heures exactes restantes (1 décimale) — à utiliser pour « dans 10 h ». */
  hoursRemaining: number;
};

export type EphemerisData = {
  sunriseTime: string | null;
  sunsetTime: string | null;
  solarNoonTime: string | null;
  dayLength: string | null;
  dayLengthMinutes: number | null;
  astronomicalDawn: string | null;
  nauticalDawn: string | null;
  civilDawn: string | null;
  civilDusk: string | null;
  nauticalDusk: string | null;
  astronomicalDusk: string | null;
  moonriseTime: string | null;
  moonsetTime: string | null;
  /** 0 = le lever de lune tombe le jour demandé, 1 = le lendemain (heure locale du lieu). null si aucun. */
  moonriseDayOffset: number | null;
  moonsetDayOffset: number | null;
  moonPhase: string;
  moonPhaseCode: MoonPhaseCode;
  phaseAngle: number;
  moonFraction: number;
  nextMajorPhase: NextMajorPhase | null;
  followingMajorPhase?: NextMajorPhase | null;
  /**
   * Âge approximatif de la Lune (jours) = phaseAngle / 360 × 29.5305882.
   * Approximation linéaire : l'âge réel varie de ± ~7 h autour de cette valeur.
   */
  moonAgeDays: number;
  /**
   * Angle parallactique η de la Lune (0..360°) pour l'observateur.
   * Pour l'orientation du croissant, utiliser calculateMoonLimbOrientation (astronomyPhysics).
   */
  parallacticAngle: number;
  /** Angle du limbe zénithal χ = q - η (0..360°) */
  zenithLimbAngle?: number;
  /** Angle de position du limbe éclairé q par rapport au Nord céleste (0..360°) */
  brightLimbAngle?: number;
  /** Rotation exacte sur l'écran en sens horaire (360 - χ) % 360 (0° = 12h, 90° = 3h, 180° = 6h, 270° = 9h) */
  moonRotationDeg?: number;
  /** Réfraction à l'horizon apparent, corrigée de la météo (minutes d'arc, ~34' en conditions standard) */
  horizonRefractionArcmin: number;
  /** Masse d'air de la Lune (1.0 au zénith, ~37.9 à l'horizon ; 37.9 aussi si la Lune est sous l'horizon) */
  moonAirmass: number;
  /** Conditions d'observation du ciel (indicatif) */
  skyConditions: SkyObservationConditions;
};

export interface WeatherAtmosphericContext {
  pressureHpa?: number;
  tempC?: number;
  cloudCoverPct?: number;
  humidityPct?: number;
  visibilityM?: number;
  aerosolOpticalDepth?: number;
  dustUgM3?: number;
}

export interface SkyObservationConditions {
  rating: 'excellent' | 'good' | 'fair' | 'poor';
  score: number; // 0..100
  label: string;
  summary: string;
  transparency: string;
  /** Estimation INDICATIVE dérivée du score (ce n'est pas une mesure de seeing). */
  seeingArcsec: number;
}

// Compatibilité : anciens noms exportés, désormais branchés sur le moteur physique unique.
/** Réfraction en minutes d'arc pour une hauteur APPARENTE. */
export const atmosphericRefractionArcmin = getAtmosphericRefraction;
export const opticalAirmass = calculateOpticalAirmass;

/**
 * Indice de qualité d'observation à partir des nuages, de l'humidité, des aérosols,
 * de la visibilité et de la Lune.
 */
export function computeSkyObservationConditions(
  context?: WeatherAtmosphericContext,
  moonFraction: number = 0,
  isMoonUp: boolean = false
): SkyObservationConditions {
  const cloud = context?.cloudCoverPct ?? DEFAULT_ATMOSPHERE.cloudCoverPct;
  const humidity = context?.humidityPct ?? DEFAULT_ATMOSPHERE.humidityPct;
  const aod = context?.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
  const vis = context?.visibilityM ?? DEFAULT_ATMOSPHERE.visibilityM;
  const dust = context?.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3;

  let score = 100;
  score -= cloud * 0.75;
  if (humidity > 70) score -= (humidity - 70) * 0.5;
  if (aod > 0.25) score -= Math.min(25, (aod - 0.25) * 40);
  if (dust > 40) score -= Math.min(20, (dust - 40) / 5);
  if (vis < 15000) score -= Math.min(20, (15000 - vis) / 600);
  if (isMoonUp && moonFraction > 50) {
    score -= (moonFraction - 50) * 0.25;
  }
  score = Math.max(0, Math.min(100, Math.round(score)));

  let rating: 'excellent' | 'good' | 'fair' | 'poor' = 'poor';
  let label = 'Défavorable';
  let summary = 'Ciel très couvert';

  if (score >= 80) {
    rating = 'excellent';
    label = 'Excellente';
    summary = 'Ciel limpide & transparent';
  } else if (score >= 60) {
    rating = 'good';
    label = 'Bonne';
    summary = 'Ciel clair à peu voilé';
  } else if (score >= 40) {
    rating = 'fair';
    label = 'Moyenne';
    summary = aod > 0.45 || dust > 50 ? 'Brume de poussière en suspension' : 'Voile nuageux ou brume';
  }

  // Continu : 0.8" (score 100) -> 3.8" (score 0)
  const seeingArcsec = Number((0.8 + (100 - score) * 0.03).toFixed(1));

  const transparency =
    cloud < 15 && humidity < 60 && aod < 0.25 && dust < 40
      ? 'Très haute'
      : cloud < 35 && aod < 0.4
        ? 'Bonne'
        : cloud < 70 && aod < 0.6
          ? 'Atténuée'
          : 'Bouchée / Brume de sable';

  return { rating, score, label, summary, transparency, seeingArcsec };
}

export function getSkyConditionRatingLabel(
  rating: 'excellent' | 'good' | 'fair' | 'poor',
  language: string = 'fr'
): string {
  switch (rating) {
    case 'excellent':
      return language === 'ar' ? 'ممتازة' : language === 'en' ? 'Excellent' : 'Excellente';
    case 'good':
      return language === 'ar' ? 'جيدة' : language === 'en' ? 'Good' : 'Bonne';
    case 'fair':
      return language === 'ar' ? 'متوسطة' : language === 'en' ? 'Fair' : 'Moyenne';
    case 'poor':
      return language === 'ar' ? 'غير مواتية' : language === 'en' ? 'Poor' : 'Défavorable';
  }
}

export function getSkyConditionSummary(score: number, language: string = 'fr'): string {
  if (score >= 80) {
    return language === 'ar' ? 'سماء صافية وشفافة' : language === 'en' ? 'Crystal clear sky' : 'Ciel limpide & transparent';
  } else if (score >= 60) {
    return language === 'ar' ? 'سماء صافية مع غيوم خفيفة' : language === 'en' ? 'Mostly clear sky' : 'Ciel clair à peu voilé';
  } else if (score >= 40) {
    return language === 'ar' ? 'غيوم متفرقة أو ضباب' : language === 'en' ? 'Scattered clouds or haze' : 'Voile nuageux ou brume';
  } else {
    return language === 'ar' ? 'سماء ملبدة بالغيوم' : language === 'en' ? 'Overcast sky' : 'Ciel très couvert';
  }
}

/** Libellés français (la traduction des noms de phase se fait côté interface avec getMoonPhaseName). */
export const MOON_PHASE_FR: Record<MoonPhaseCode, { label: string }> = {
  NEW_MOON: { label: 'Nouvelle lune' },
  WAXING_CRESCENT: { label: 'Premier croissant' },
  FIRST_QUARTER: { label: 'Premier quartier' },
  WAXING_GIBBOUS: { label: 'Lune gibbeuse croissante' },
  FULL_MOON: { label: 'Pleine lune' },
  WANING_GIBBOUS: { label: 'Lune gibbeuse décroissante' },
  LAST_QUARTER: { label: 'Dernier quartier' },
  WANING_CRESCENT: { label: 'Dernier croissant' },
};

const QUARTER_TO_CODE: Record<number, MoonPhaseCode> = {
  0: 'NEW_MOON',
  1: 'FIRST_QUARTER',
  2: 'FULL_MOON',
  3: 'LAST_QUARTER',
};

export function getPhaseTargetFraction(code?: string | null): number {
  switch (code) {
    case 'FULL_MOON':
      return 100;
    case 'NEW_MOON':
      return 0;
    case 'FIRST_QUARTER':
    case 'LAST_QUARTER':
      return 50;
    case 'WAXING_GIBBOUS':
    case 'WANING_GIBBOUS':
      return 75;
    case 'WAXING_CRESCENT':
    case 'WANING_CRESCENT':
      return 25;
    default:
      return 100;
  }
}

export function getMoonPhaseCode(phaseAngle: number): MoonPhaseCode {
  const angle = ((phaseAngle % 360) + 360) % 360;
  if (angle >= 357 || angle < 3) return 'NEW_MOON';
  if (angle < 87) return 'WAXING_CRESCENT';
  if (angle <= 93) return 'FIRST_QUARTER';
  if (angle < 177) return 'WAXING_GIBBOUS';
  if (angle <= 183) return 'FULL_MOON';
  if (angle < 267) return 'WANING_GIBBOUS';
  if (angle <= 273) return 'LAST_QUARTER';
  return 'WANING_CRESCENT';
}

// ───────────────────────── Fuseau horaire du lieu ─────────────────────────
// Un "Date décalé" dont les getters UTC donnent l'heure murale du lieu.
function shiftToLocal(d: Date, utcOffsetMinutes: number): Date {
  return new Date(d.getTime() + utcOffsetMinutes * 60000);
}

function formatTime(d: Date | null | undefined, utcOffsetMinutes: number): string | null {
  if (!d) return null;
  const l = shiftToLocal(d, utcOffsetMinutes);
  const hh = String(l.getUTCHours()).padStart(2, '0');
  const mm = String(l.getUTCMinutes()).padStart(2, '0');
  return hh + ':' + mm;
}

// ───────────────────────── Dates localisées ─────────────────────────
const WEEKDAYS_FR = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const MONTHS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function toArabicIndic(value: string | number): string {
  return String(value).replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[Number(d)]);
}

/**
 * Date + heure locale du lieu d'un instant donné, dans la langue demandée.
 *   fr : « Dim. 11 oct. à 15:47 »   en : « Sun, Oct 11 at 15:47 »   ar : « الأحد ١١ أكتوبر الساعة ١٥:٤٧ »
 */
export function formatNextPhaseDate(
  d: Date,
  utcOffsetMinutes: number,
  language: EphemerisLanguage = 'fr'
): string {
  const l = shiftToLocal(d, utcOffsetMinutes);
  const hh = String(l.getUTCHours()).padStart(2, '0');
  const mm = String(l.getUTCMinutes()).padStart(2, '0');
  const wd = l.getUTCDay();
  const mo = l.getUTCMonth();
  const day = l.getUTCDate();

  if (language === 'en') {
    return WEEKDAYS_EN[wd] + ', ' + MONTHS_EN[mo] + ' ' + day + ' at ' + hh + ':' + mm;
  }
  if (language === 'ar') {
    return WEEKDAYS_AR[wd] + ' ' + toArabicIndic(day) + ' ' + MONTHS_AR[mo] + ' الساعة ' + toArabicIndic(hh + ':' + mm);
  }
  return WEEKDAYS_FR[wd] + ' ' + day + ' ' + MONTHS_FR[mo] + ' à ' + hh + ':' + mm;
}

/** Nombre de jours calendaires (heure locale du lieu) entre le début de journée et l'événement. */
function dayOffset(event: Date | null | undefined, startOfDay: Date, utcOffsetMinutes: number): number | null {
  if (!event) return null;
  const a = shiftToLocal(startOfDay, utcOffsetMinutes);
  const b = shiftToLocal(event, utcOffsetMinutes);
  const da = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const db = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.round((db - da) / 86400000);
}

/** Construit une « phase majeure » à partir d'un quartier d'astronomy-engine. */
function buildMajorPhase(
  quarter: number,
  fallbackCode: MoonPhaseCode,
  eventDate: Date,
  now: Date,
  startOfDay: Date,
  utcOffsetMinutes: number,
  language: EphemerisLanguage
): NextMajorPhase {
  const code = QUARTER_TO_CODE[quarter] ?? fallbackCode;
  const hours = Math.max(0, (eventDate.getTime() - now.getTime()) / 3600000);
  return {
    code,
    label: MOON_PHASE_FR[code].label,
    dateIso: eventDate.toISOString(),
    formattedDate: formatNextPhaseDate(eventDate, utcOffsetMinutes, language),
    daysRemaining: Math.max(0, dayOffset(eventDate, startOfDay, utcOffsetMinutes) ?? 0),
    hoursRemaining: Number(hours.toFixed(1)),
  };
}

const MOON_EQUATORIAL_RADIUS_KM = 1737.4;
const ASTRONOMICAL_UNIT_KM = 149597870.7;
/** Hauteur géométrique du centre du Soleil au lever / coucher (réfraction 34' + demi-diamètre 16'). */
const SUN_RISE_SET_ALTITUDE_DEG = -0.833;

/**
 * @param utcOffsetMinutes décalage UTC du LIEU en minutes (ex. Dakar = 0, Paris été = 120).
 *   Par défaut : fuseau de l'appareil.
 * @param language langue des textes générés ici (formattedDate des phases majeures). Défaut : 'fr'.
 */
export function calculateEphemeris(
  lat: number = 14.6937,
  lon: number = -17.4441,
  date: Date = new Date(),
  weatherContext?: WeatherAtmosphericContext,
  utcOffsetMinutes: number = -date.getTimezoneOffset(),
  language: EphemerisLanguage = 'fr',
): EphemerisData {
  const obs = new Astronomy.Observer(lat, lon, 10);

  // Minuit local du lieu
  const localNow = shiftToLocal(date, utcOffsetMinutes);
  const startOfDay = new Date(
    Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate()) - utcOffsetMinutes * 60000
  );

  // Soleil
  const sunriseEvent = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, startOfDay, 1.2);
  const sunsetEvent = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, startOfDay, 1.2);
  const solarNoonEvent = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, startOfDay);

  const sunriseDate = sunriseEvent?.date ?? null;
  const sunsetDate = sunsetEvent?.date ?? null;
  const solarNoonDate = solarNoonEvent?.time?.date ?? null;

  // Durée du jour = du lever au PREMIER coucher qui le SUIT.
  // (Aux hautes latitudes, le coucher « du jour » peut tomber juste après minuit, AVANT le lever :
  //  la soustraction directe donnait alors 0 h 00.)
  let dayLength: string | null = null;
  let dayLengthMinutes: number | null = null;
  let sunsetAfterSunrise: Date | null = sunsetDate;
  if (sunriseDate && (!sunsetDate || sunsetDate.getTime() <= sunriseDate.getTime())) {
    sunsetAfterSunrise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, sunriseDate, 1.2)?.date ?? null;
  }
  if (sunriseDate && sunsetAfterSunrise) {
    const diffMs = Math.max(0, sunsetAfterSunrise.getTime() - sunriseDate.getTime());
    dayLengthMinutes = Math.round(diffMs / 60000);
    const h = Math.floor(diffMs / 3600000);
    const m = Math.floor((diffMs % 3600000) / 60000);
    dayLength = h + 'h ' + String(m).padStart(2, '0') + 'm';
  } else if (!sunriseDate && !sunsetDate && solarNoonDate) {
    // Ni lever ni coucher : jour polaire (Soleil toujours levé) ou nuit polaire (jamais levé).
    const noonEqu = Astronomy.Equator(Astronomy.Body.Sun, solarNoonDate, obs, true, true);
    const noonHor = Astronomy.Horizon(solarNoonDate, obs, noonEqu.ra, noonEqu.dec, undefined);
    const polarDay = noonHor.altitude > SUN_RISE_SET_ALTITUDE_DEG;
    dayLengthMinutes = polarDay ? 1440 : 0;
    dayLength = polarDay ? '24h 00m' : '0h 00m';
  }

  // Crépuscules (hauteur géométrique du centre du Soleil)
  const civilDawn = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, +1, startOfDay, 1.2, -6.0);
  const civilDusk = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, -1, startOfDay, 1.2, -6.0);
  const nautDawn = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, +1, startOfDay, 1.2, -12.0);
  const nautDusk = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, -1, startOfDay, 1.2, -12.0);
  const astroDawn = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, +1, startOfDay, 1.2, -18.0);
  const astroDusk = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, -1, startOfDay, 1.2, -18.0);

  // Lune
  const moonriseEvent = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, +1, startOfDay, 1.2);
  const moonsetEvent = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, -1, startOfDay, 1.2);
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
  const rawPct = Math.max(0, Math.min(1, illum.phase_fraction)) * 100;
  const moonFraction = rawPct >= 99.95 ? 100 : rawPct > 0 && rawPct < 0.05 ? 0 : Number(rawPct.toFixed(1));
  const phaseAngle = Astronomy.MoonPhase(date);
  const phaseCode = getMoonPhaseCode(phaseAngle);

  // Prochaine phase majeure et suivante
  let nextMajorPhase: NextMajorPhase | null = null;
  let followingMajorPhase: NextMajorPhase | null = null;
  try {
    const mq = Astronomy.SearchMoonQuarter(date);
    if (mq && mq.time?.date) {
      nextMajorPhase = buildMajorPhase(mq.quarter, 'FULL_MOON', mq.time.date, date, startOfDay, utcOffsetMinutes, language);

      const mq2 = Astronomy.NextMoonQuarter(mq);
      if (mq2 && mq2.time?.date) {
        followingMajorPhase = buildMajorPhase(mq2.quarter, 'NEW_MOON', mq2.time.date, date, startOfDay, utcOffsetMinutes, language);
      }
    }
  } catch (e) {
    // fallback
  }

  const MEAN_SYNODIC_MONTH = 29.5305882;
  const moonAgeDays = (phaseAngle / 360) * MEAN_SYNODIC_MONTH;

  // Lune : coordonnées de la date (topocentriques) et orientation astrophysique exacte du limbe (Meeus Ch. 48)
  let parallacticAngle = 0;
  let zenithLimbAngle = 0;
  let brightLimbAngle = 0;
  let moonRotationDeg = 0;
  let moonAirmass = calculateOpticalAirmass(0);
  let isMoonUpNow = false;
  try {
    const moonOrient = calculateMoonLimbOrientation(date, lat, lon);
    parallacticAngle = moonOrient.parallacticAngleDeg;
    zenithLimbAngle = moonOrient.zenithLimbAngleDeg;
    brightLimbAngle = moonOrient.brightLimbAngleDeg;
    moonRotationDeg = moonOrient.rotationDeg;

    const moonEqu = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
    // "normal" : hauteur APPARENTE (réfractée), ce qu'attend la masse d'air
    const moonHor = Astronomy.Horizon(date, obs, moonEqu.ra, moonEqu.dec, 'normal');
    moonAirmass = Number(calculateOpticalAirmass(Math.max(0, moonHor.altitude)).toFixed(1));

    // « Lune levée » avec le MÊME critère que SearchRiseSet (moonriseTime / moonsetTime) :
    // bord supérieur du disque au-dessus de l'horizon apparent = hauteur apparente du centre + demi-diamètre.
    const moonSemiDiameterDeg =
      (Math.asin(Math.min(1, MOON_EQUATORIAL_RADIUS_KM / (moonEqu.dist * ASTRONOMICAL_UNIT_KM))) * 180) / Math.PI;
    isMoonUpNow = moonHor.altitude + moonSemiDiameterDeg > 0;
  } catch { }

  // Réfraction à l'horizon apparent (h = 0°), corrigée pression / température
  const pressure = weatherContext?.pressureHpa ?? DEFAULT_ATMOSPHERE.pressureHpa;
  const temp = weatherContext?.tempC ?? DEFAULT_ATMOSPHERE.tempC;
  const horizonRefractionArcmin = Number(getAtmosphericRefraction(0, pressure, temp).toFixed(1));

  const skyConditions = computeSkyObservationConditions(weatherContext, moonFraction, isMoonUpNow);

  return {
    sunriseTime: formatTime(sunriseDate, utcOffsetMinutes),
    sunsetTime: formatTime(sunsetDate, utcOffsetMinutes),
    solarNoonTime: formatTime(solarNoonDate, utcOffsetMinutes),
    dayLength,
    dayLengthMinutes,
    astronomicalDawn: formatTime(astroDawn?.date, utcOffsetMinutes),
    nauticalDawn: formatTime(nautDawn?.date, utcOffsetMinutes),
    civilDawn: formatTime(civilDawn?.date, utcOffsetMinutes),
    civilDusk: formatTime(civilDusk?.date, utcOffsetMinutes),
    nauticalDusk: formatTime(nautDusk?.date, utcOffsetMinutes),
    astronomicalDusk: formatTime(astroDusk?.date, utcOffsetMinutes),
    moonriseTime: formatTime(moonriseEvent?.date, utcOffsetMinutes),
    moonsetTime: formatTime(moonsetEvent?.date, utcOffsetMinutes),
    moonriseDayOffset: dayOffset(moonriseEvent?.date, startOfDay, utcOffsetMinutes),
    moonsetDayOffset: dayOffset(moonsetEvent?.date, startOfDay, utcOffsetMinutes),
    moonPhase: MOON_PHASE_FR[phaseCode].label,
    moonPhaseCode: phaseCode,
    phaseAngle,
    moonFraction,
    nextMajorPhase,
    followingMajorPhase,
    moonAgeDays,
    parallacticAngle,
    zenithLimbAngle,
    brightLimbAngle,
    moonRotationDeg,
    horizonRefractionArcmin,
    moonAirmass,
    skyConditions,
  };
}

/**
 * Le Soleil est-il levé ? Cohérent avec sunriseTime / sunsetTime :
 * SearchRiseSet utilise la hauteur GÉOMÉTRIQUE du centre à -0.833° (réfraction 34' + demi-diamètre 16').
 */
export function isSunUp(
  lat: number = 14.6937,
  lon: number = -17.4441,
  date: Date = new Date(),
): boolean {
  try {
    const obs = new Astronomy.Observer(lat, lon, 10);
    const equ = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
    const hor = Astronomy.Horizon(date, obs, equ.ra, equ.dec, undefined); // sans réfraction
    return hor.altitude > SUN_RISE_SET_ALTITUDE_DEG;
  } catch {
    const h = date.getHours() + date.getMinutes() / 60;
    return h >= 6.5 && h < 19.1;
  }
}