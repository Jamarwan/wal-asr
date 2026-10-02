import * as Astronomy from 'astronomy-engine';

export type MoonPhaseCode =
  | 'NEW_MOON'
  | 'WAXING_CRESCENT'
  | 'FIRST_QUARTER'
  | 'WAXING_GIBBOUS'
  | 'FULL_MOON'
  | 'WANING_GIBBOUS'
  | 'LAST_QUARTER'
  | 'WANING_CRESCENT';

export type NextMajorPhase = {
  code: MoonPhaseCode;
  label: string;
  dateIso: string;
  formattedDate: string;
  daysRemaining: number;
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
  moonPhase: string;
  moonPhaseCode: MoonPhaseCode;
  phaseAngle: number;
  moonFraction: number;
  nextMajorPhase: NextMajorPhase | null;
  followingMajorPhase?: NextMajorPhase | null;
  /**
   * Âge de la Lune en jours depuis la dernière Nouvelle Lune (0..29.53).
   * Calculé depuis phaseAngle : ageDays = phaseAngle / 360 × 29.5305882
   * Utilisé pour sélectionner le frame NASA dans MoonNasaImage.
   */
  moonAgeDays: number;
  /**
   * Angle parallactique q de la Lune (0..360°) pour l'observateur.
   * Détermine l'orientation du croissant dans le ciel local :
   * la Lune tourne de q degrés par rapport au Nord céleste.
   * Source : astronomy-engine Equator + SiderealTime, même algo que moon-phases-main.
   */
  parallacticAngle: number;
  /** Réfraction atmosphérique standard et dynamique à l'horizon corrigée de la météo (en minutes d'arc) */
  horizonRefractionArcmin: number;
  /** Masse d'air optique de la Lune actuellement (1.0 au zénith, ~38 à l'horizon) */
  moonAirmass: number;
  /** Évaluation des conditions d'observation astronomique du ciel (seeing / transparence) */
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
  seeingArcsec: number;
}

/**
 * Réfraction atmosphérique standard et dynamique (modèle Saemundsson / Bennett tel qu'implémenté dans XEphem libastro/refract.c).
 * Retourne la réfraction atmosphérique en minutes d'arc.
 */
export function atmosphericRefractionArcmin(
  apparentAltDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15
): number {
  const p = Math.max(800, Math.min(1100, pressureHpa));
  const t = Math.max(-40, Math.min(60, tempC));
  const altClamped = Math.max(-0.5, apparentAltDeg);
  const r0 = 1.02 / Math.tan(((altClamped + 10.3 / (altClamped + 5.11)) * Math.PI) / 180);
  const factor = (p / 1010.0) * (283.15 / (273.15 + t));
  return Math.max(0, r0 * factor);
}

/**
 * Masse d'air optique X (R.H. Hardie 1962, Photoelectric Reductions, implémenté dans XEphem libastro/airmass.c).
 * 1.0 au zénith, ~38-40 à l'horizon.
 */
export function opticalAirmass(apparentAltDeg: number): number {
  if (apparentAltDeg < 2.0) return 38.0;
  const altRad = (apparentAltDeg * Math.PI) / 180.0;
  const sm1 = 1.0 / Math.sin(altRad) - 1.0;
  const x = 1.0 + sm1 * (0.9981833 - sm1 * (0.002875 + 0.0008083 * sm1));
  return Math.max(1.0, Math.min(38.0, x));
}

/**
 * Calcule l'indice de qualité d'observation astronomique du ciel à partir de la couverture nuageuse,
 * de l'humidité et de l'interférence lunaire (similaire au seeing/transparency d'XEphem).
 */
export function computeSkyObservationConditions(
  context?: WeatherAtmosphericContext,
  moonFraction: number = 0,
  isMoonUp: boolean = false
): SkyObservationConditions {
  const cloud = context?.cloudCoverPct ?? 20;
  const humidity = context?.humidityPct ?? 65;
  const aod = context?.aerosolOpticalDepth ?? 0.15;
  const vis = context?.visibilityM ?? 25000;
  const dust = context?.dustUgM3 ?? 0;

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
  let seeingArcsec = 2.5;

  if (score >= 80) {
    rating = 'excellent';
    label = 'Excellente';
    summary = 'Ciel limpide & transparent';
    seeingArcsec = 0.8;
  } else if (score >= 60) {
    rating = 'good';
    label = 'Bonne';
    summary = 'Ciel clair à peu voilé';
    seeingArcsec = 1.2;
  } else if (score >= 40) {
    rating = 'fair';
    label = 'Moyenne';
    summary = aod > 0.45 || dust > 50 ? 'Brume de poussière en suspension' : 'Voile nuageux ou brume';
    seeingArcsec = 1.8;
  }

  const transparency =
    cloud < 15 && humidity < 60 && aod < 0.25 && dust < 40
      ? 'Très haute'
      : cloud < 35 && aod < 0.4
      ? 'Bonne'
      : cloud < 70 && aod < 0.6
      ? 'Atténuée'
      : 'Bouchée / Brume de sable';

  return {
    rating,
    score,
    label,
    summary,
    transparency,
    seeingArcsec,
  };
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

export function getSkyConditionSummary(
  score: number,
  language: string = 'fr'
): string {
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

function formatTime(d?: Date | null): string | null {
  if (!d) return null;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return hh + ':' + mm;
}

function formatNextPhaseDate(d: Date): string {
  try {
    const weekday = d.toLocaleDateString('fr-FR', { weekday: 'short' });
    const day = d.getDate();
    const month = d.toLocaleDateString('fr-FR', { month: 'short' });
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    return capitalizedWeekday + ' ' + day + ' ' + month + ' à ' + hours + ':' + minutes;
  } catch {
    return d.toLocaleDateString();
  }
}

export function calculateEphemeris(
  lat: number = 14.6937,
  lon: number = -17.4441,
  date: Date = new Date(),
  weatherContext?: WeatherAtmosphericContext,
): EphemerisData {
  const obs = new Astronomy.Observer(lat, lon, 10);
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);

  // Soleil
  const sunriseEvent = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, startOfDay, 1.2);
  const sunsetEvent = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, startOfDay, 1.2);
  const solarNoonEvent = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, startOfDay);

  const sunriseDate = sunriseEvent?.date ?? null;
  const sunsetDate = sunsetEvent?.date ?? null;
  const solarNoonDate = solarNoonEvent?.time?.date ?? null;

  let dayLength: string | null = null;
  let dayLengthMinutes: number | null = null;
  if (sunriseDate && sunsetDate) {
    const diffMs = Math.max(0, sunsetDate.getTime() - sunriseDate.getTime());
    dayLengthMinutes = Math.round(diffMs / 60000);
    const h = Math.floor(diffMs / 3600000);
    const m = Math.floor((diffMs % 3600000) / 60000);
    dayLength = h + 'h ' + String(m).padStart(2, '0') + 'm';
  }

  // Crépuscules solaires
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

  // Prochaine phase majeure et phase suivante
  let nextMajorPhase: NextMajorPhase | null = null;
  let followingMajorPhase: NextMajorPhase | null = null;
  try {
    const mq = Astronomy.SearchMoonQuarter(date);
    if (mq && mq.time?.date) {
      const qCode = QUARTER_TO_CODE[mq.quarter] ?? 'FULL_MOON';
      const qMeta = MOON_PHASE_FR[qCode];
      const qDate = mq.time.date;
      const msDiff = qDate.getTime() - date.getTime();
      const daysRemaining = Math.max(0, Math.round(msDiff / 86400000));
      nextMajorPhase = {
        code: qCode,
        label: qMeta.label,
        dateIso: qDate.toISOString(),
        formattedDate: formatNextPhaseDate(qDate),
        daysRemaining,
      };

      const mq2 = Astronomy.NextMoonQuarter(mq);
      if (mq2 && mq2.time?.date) {
        const q2Code = QUARTER_TO_CODE[mq2.quarter] ?? 'NEW_MOON';
        const q2Meta = MOON_PHASE_FR[q2Code];
        const q2Date = mq2.time.date;
        const msDiff2 = q2Date.getTime() - date.getTime();
        const daysRemaining2 = Math.max(0, Math.round(msDiff2 / 86400000));
        followingMajorPhase = {
          code: q2Code,
          label: q2Meta.label,
          dateIso: q2Date.toISOString(),
          formattedDate: formatNextPhaseDate(q2Date),
          daysRemaining: daysRemaining2,
        };
      }
    }
  } catch (e) {
    // fallback
  }

  // Âge lunaire synodique et angle parallactique (orientation du croissant)
  const MEAN_SYNODIC_MONTH = 29.5305882; // jours
  const moonAgeDays = (phaseAngle / 360) * MEAN_SYNODIC_MONTH;

  // Angle parallactique q — même algorithme que moon-phases-main/moonOrientation.ts
  let parallacticAngle = 0;
  try {
    const moonEqu = Astronomy.Equator(Astronomy.Body.Moon, date, obs, false, true);
    const raDeg = moonEqu.ra * 15; // heures → degrés
    const decDeg = moonEqu.dec;
    // GMST en heures → degrés, puis LST
    const gmstH = Astronomy.SiderealTime(date);
    let lstDeg = ((gmstH + lon / 15) * 15 + 3600) % 360;
    let ha = lstDeg - raDeg;
    if (ha > 180) ha -= 360;
    if (ha < -180) ha += 360;
    const latR = (lat * Math.PI) / 180;
    const decR = (decDeg * Math.PI) / 180;
    const haR  = (ha * Math.PI) / 180;
    const q = Math.atan2(
      Math.sin(haR),
      Math.tan(latR) * Math.cos(decR) - Math.sin(decR) * Math.cos(haR)
    );
    let qDeg = (q * 180) / Math.PI;
    parallacticAngle = ((qDeg % 360) + 360) % 360;
  } catch (_) {
    // Fallback : 0° (aucune rotation)
  }

    // Météo dynamique & réfraction (modèle XEphem libastro)
    const pressure = weatherContext?.pressureHpa ?? 1013.25;
    const temp = weatherContext?.tempC ?? 15;
    const horizonRefractionArcmin = Number(atmosphericRefractionArcmin(0, pressure, temp).toFixed(1));

    let moonAirmass = 1.0;
    let isMoonUpNow = false;
    try {
      const moonEqu = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
      const moonHor = Astronomy.Horizon(date, obs, moonEqu.ra, moonEqu.dec, 'normal');
      isMoonUpNow = moonHor.altitude > 0;
      moonAirmass = Number(opticalAirmass(Math.max(0, moonHor.altitude)).toFixed(1));
    } catch { }

    const skyConditions = computeSkyObservationConditions(
      weatherContext,
      moonFraction,
      isMoonUpNow
    );

    return {
      sunriseTime: formatTime(sunriseDate),
      sunsetTime: formatTime(sunsetDate),
      solarNoonTime: formatTime(solarNoonDate),
      dayLength,
      dayLengthMinutes,
      astronomicalDawn: formatTime(astroDawn?.date),
      nauticalDawn: formatTime(nautDawn?.date),
      civilDawn: formatTime(civilDawn?.date),
      civilDusk: formatTime(civilDusk?.date),
      nauticalDusk: formatTime(nautDusk?.date),
      astronomicalDusk: formatTime(astroDusk?.date),
      moonriseTime: formatTime(moonriseEvent?.date),
      moonsetTime: formatTime(moonsetEvent?.date),
      moonPhase: MOON_PHASE_FR[phaseCode].label,
      moonPhaseCode: phaseCode,
      phaseAngle,
      moonFraction,
      nextMajorPhase,
      followingMajorPhase,
      moonAgeDays,
      parallacticAngle,
      horizonRefractionArcmin,
      moonAirmass,
      skyConditions,
    };
  }

export function isSunUp(
  lat: number = 14.6937,
  lon: number = -17.4441,
  date: Date = new Date(),
): boolean {
  try {
    const obs = new Astronomy.Observer(lat, lon, 10);
    const equ = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
    const hor = Astronomy.Horizon(date, obs, equ.ra, equ.dec, 'normal');
    return hor.altitude > -0.833;
  } catch {
    const h = date.getHours() + date.getMinutes() / 60;
    return h >= 6.5 && h < 19.1;
  }
}
