import * as Astronomy from 'astronomy-engine';
import { SupportedLanguage, toArabicDigits } from './i18n/translations';
import { BRIGHT_STARS } from './celestialService';
import { STAR_SPECTRA } from './starSpectra';
import { KAABA_COORDINATES } from './compass/qiblaMath';
import { getMoonView } from './moonDisplay';
import { getLocationDateParts, wallTimeToInstant } from './timeZoneUtils';

/** Demi-diamètre apparent moyen de la Lune (°) : bord supérieur visible au lever/coucher */
const MOON_SEMIDIAMETER_DEG = 0.26;
/** Hauteur géométrique standard du lever/coucher solaire (34' réfraction + 16' demi-diamètre) */
const SUN_RISESET_ALT_DEG = -0.833;

/**
 * Coordonnées horizontales d'un astre :
 *  - `geomAlt` : hauteur géométrique (sans réfraction) → utilisée pour TOUS les seuils
 *    (lever/coucher, crépuscules), cohérente avec SearchRiseSet / SearchAltitude.
 *  - `altitude` : hauteur apparente affichée. Sous l'horizon la réfraction n'a pas de sens physique
 *    (astronomy-engine ajoute sinon ≈0,5°) : elle est donc introduite progressivement entre −2° et −0,5°
 *    (géométriques), ce qui garde la continuité de la hauteur (pas de saut ni de coude dans les
 *    trajectoires) tout en conservant la visibilité des astres dont le bord affleure l'horizon.
 *    Source unique : le ciel méridien et la Sphère céleste doivent l'utiliser tous les deux.
 */
export function horizonOf(date: Date, obs: Astronomy.Observer, raHours: number, dec: number) {
  const geom = Astronomy.Horizon(date, obs, raHours, dec, undefined);
  if (geom.altitude <= -2) {
    return { altitude: geom.altitude, geomAlt: geom.altitude, azimuth: geom.azimuth };
  }
  const app = Astronomy.Horizon(date, obs, raHours, dec, 'normal');
  const weight = Math.min(1, Math.max(0, (geom.altitude + 2) / 1.5));
  const altitude = geom.altitude + (app.altitude - geom.altitude) * weight;
  return { altitude, geomAlt: geom.altitude, azimuth: app.azimuth };
}

/** Date civile (année, mois 1-12, jour) au fuseau du lieu observé (ou du téléphone si absent) */
export function getCivilDateParts(
  date: Date,
  timeZone?: string,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): { year: number; month: number; day: number } {
  const { year, month, day } = getLocationDateParts(date, timeZone, fallbackOffsetSeconds);
  return { year, month, day };
}

/**
 * Instant « midi UTC » du jour civil affiché : sert de clé pour le calcul hégirien
 * (getAstronomicalHijriDate lit la date UTC). Garantit que les jours grégorien et
 * hégirien basculent ensemble à minuit du fuseau affiché.
 */
export function civilNoonUtc(
  date: Date,
  timeZone?: string,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): Date {
  const { year, month, day } = getCivilDateParts(date, timeZone, fallbackOffsetSeconds);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

/** Vrai si les coordonnées correspondent à la Sainte Kaaba (source unique : qiblaMath.ts) */
export function isKaabaLocation(lat: number, lon: number): boolean {
  return (
    Math.abs(lat - KAABA_COORDINATES.latitude) < 0.001 &&
    Math.abs(lon - KAABA_COORDINATES.longitude) < 0.001
  );
}

/** Minuit civil du lieu observé, exprimé en instant absolu */
function startOfObserverDay(
  date: Date,
  timeZone?: string,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): Date {
  const { year, month, day } = getCivilDateParts(date, timeZone, fallbackOffsetSeconds);
  return wallTimeToInstant(year, month, day, 0, 0, timeZone, fallbackOffsetSeconds);
}

export interface CelestialCoordDMS {
  deg: number;
  min: number;
  sec: number;
  sign: string;
  formatted: string;
  decimal: number;
}

export interface CelestialBodyLive {
  key: string;
  name: string;
  altitude: number;
  altitudeDMS: CelestialCoordDMS;
  azimuth: number;
  azimuthDMS: CelestialCoordDMS;
  isVisible: boolean; // au-dessus de l'horizon (altitude > 0)
  color: string;
  mag?: number;
  illumPct?: number;
  phaseFraction?: number;
  phaseAngle?: number;
  brightLimbAngleDeg?: number;
  zenithLimbAngleDeg?: number;
  parallacticAngleDeg?: number;
  frameNumber?: number;
  rotationDeg?: number;
}

export interface TrajectoryPoint {
  alt: number;
  az: number;
  x: number;
  y: number;
  z: number;
}

export interface CelestialSphereSettings {
  showEquator: boolean;
  showEcliptic: boolean;
  showRays: boolean;
  redArrowPointsSouth: boolean;
  showPaths: boolean;
  showPlanets: boolean;
  showStars: boolean;
  showGrid: boolean;
  showConstellations: boolean;
}

export const DEFAULT_CELESTIAL_SETTINGS: CelestialSphereSettings = {
  showEquator: false,
  showEcliptic: false,
  showRays: true,
  redArrowPointsSouth: false,
  showPaths: true,
  showPlanets: false,
  showStars: false,
  showGrid: false,
  showConstellations: false,
};

export interface CelestialStarLive {
  key: string;
  name: string;
  constellation: string;
  altitude: number;
  altitudeDMS: CelestialCoordDMS;
  azimuth: number;
  azimuthDMS: CelestialCoordDMS;
  isVisible: boolean;
  x: number;
  y: number;
  z: number;
  mag: number;
  color: string;
  glowColor: string;
  isSuperBright: boolean;
}

export interface CelestialSpherePayload {
  date: Date;
  dateStr: string;
  timeStr: string;
  observerLat: number;
  observerLon: number;
  lstHours: number;
  sun: CelestialBodyLive;
  moon: CelestialBodyLive;
  planets: CelestialBodyLive[];
  stars: CelestialStarLive[];
  sunTrajectory: TrajectoryPoint[];
  moonTrajectory: TrajectoryPoint[];
  equatorTrajectory: TrajectoryPoint[];
  eclipticTrajectory: TrajectoryPoint[];
  nextEventLabel: string;
  nextEventTimeRange: string;
}

/** Formate un angle décimal en Degrés, Minutes, Secondes d'arc (DMS) */
export function formatDMS(val: number, isAltitude: boolean = false, language: SupportedLanguage = 'fr'): CelestialCoordDMS {
  const isNegative = val < 0;
  // Arrondi à la seconde d'arc AVANT découpage : pas de « 60" » ni de « -00°00'00" » parasite.
  const totalArcsec = Math.round(Math.abs(val) * 3600);
  const finalDeg = Math.floor(totalArcsec / 3600);
  const finalMin = Math.floor((totalArcsec % 3600) / 60);
  const finalSec = totalArcsec % 60;

  const sign = isAltitude ? (isNegative && totalArcsec > 0 ? '-' : '+') : '';
  const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const pad3 = (n: number) => (n < 10 ? `00${n}` : n < 100 ? `0${n}` : `${n}`);

  const degStr = isAltitude ? `${sign}${pad2(finalDeg)}` : `${pad3(finalDeg)}`;
  const str = `${degStr}°${pad2(finalMin)}'${pad2(finalSec)}"`;

  const isRTL = language === 'ar';
  const formatted = isRTL ? toArabicDigits(str) : str;

  return {
    deg: finalDeg,
    min: finalMin,
    sec: finalSec,
    sign,
    formatted,
    decimal: val,
  };
}

/** Convertit Altitude et Azimut en coordonnées sphériques 3D locales (Rayon R) */
export function horizontalToCartesian(altDeg: number, azDeg: number, radius: number = 9): { x: number; y: number; z: number } {
  const phi = (altDeg * Math.PI) / 180;
  const theta = (azDeg * Math.PI) / 180;
  // Repère horizontal topocentrique :
  // +Y = Zénith (+90°)
  // -Y = Nadir (-90°)
  // -Z = Nord (Az = 0°)
  // +X = Est (Az = 90°)
  // +Z = Sud (Az = 180°)
  // -X = Ouest (Az = 270°)
  const x = radius * Math.cos(phi) * Math.sin(theta);
  const y = radius * Math.sin(phi);
  const z = -radius * Math.cos(phi) * Math.cos(theta);
  return {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    z: Number(z.toFixed(4)),
  };
}

const PLANET_DEFS: { key: string; body: Astronomy.Body; color: string; fr: string; ar: string; en: string }[] = [
  { key: 'mercury', body: Astronomy.Body.Mercury, color: '#94A3B8', fr: 'Mercure', ar: 'عطارد', en: 'Mercury' },
  { key: 'venus', body: Astronomy.Body.Venus, color: '#FCD34D', fr: 'Vénus', ar: 'الزهرة', en: 'Venus' },
  { key: 'mars', body: Astronomy.Body.Mars, color: '#EF4444', fr: 'Mars', ar: 'المريخ', en: 'Mars' },
  { key: 'jupiter', body: Astronomy.Body.Jupiter, color: '#FB923C', fr: 'Jupiter', ar: 'المشتري', en: 'Jupiter' },
  { key: 'saturn', body: Astronomy.Body.Saturn, color: '#FDE047', fr: 'Saturne', ar: 'زحل', en: 'Saturn' },
  { key: 'uranus', body: Astronomy.Body.Uranus, color: '#67E8F9', fr: 'Uranus', ar: 'أورانوس', en: 'Uranus' },
  { key: 'neptune', body: Astronomy.Body.Neptune, color: '#38BDF8', fr: 'Neptune', ar: 'نبتون', en: 'Neptune' },
  { key: 'pluto', body: Astronomy.Body.Pluto, color: '#CBD5E1', fr: 'Pluton', ar: 'بلوتو', en: 'Pluto' },
];

function computeTwilightTimeRange(
  obs: Astronomy.Observer,
  date: Date,
  alt: number,
  timeZone?: string,
  language: SupportedLanguage = 'fr',
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): string {
  const fmt = (d: Date | null | undefined): string => {
    if (!d || isNaN(d.getTime())) return '--:--';
    try {
      const opts: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
        // hourCycle h23 : évite « 24:05 » après minuit sur certains moteurs avec hour12:false seul.
        hourCycle: 'h23',
      };
      opts.timeZone = timeZone ?? 'UTC';
      const displayDate = timeZone ? d : new Date(d.getTime() + fallbackOffsetSeconds * 1000);
      const res = new Intl.DateTimeFormat('fr-FR', opts).format(displayDate);
      return language === 'ar' ? toArabicDigits(res) : res;
    } catch {
      const localDate = new Date(d.getTime() + fallbackOffsetSeconds * 1000);
      const hh = String(localDate.getUTCHours()).padStart(2, '0');
      const mm = String(localDate.getUTCMinutes()).padStart(2, '0');
      const res = `${hh}:${mm}`;
      return language === 'ar' ? toArabicDigits(res) : res;
    }
  };

  const safeSearchRiseSet = (dir: number, fromDate: Date, limitDays: number) => {
    try {
      const res = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, dir, fromDate, limitDays);
      return res ? res.date : null;
    } catch {
      return null;
    }
  };

  const safeSearchAlt = (
    dir: number,
    fromDate: Date,
    limitDays: number,
    targetAlt: number
  ) => {
    try {
      const res = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, dir, fromDate, limitDays, targetAlt);
      return res ? res.date : null;
    } catch {
      return null;
    }
  };

  // Minuit du LIEU OBSERVÉ (et non du téléphone) : évite de prendre les événements du mauvais jour
  const startOfDay = startOfObserverDay(date, timeZone, fallbackOffsetSeconds);

  const sunrise = safeSearchRiseSet(+1, startOfDay, 1.2);
  const sunset = safeSearchRiseSet(-1, startOfDay, 1.2);
  const civilDawn = safeSearchAlt(+1, startOfDay, 1.2, -6);
  const civilDusk = safeSearchAlt(-1, startOfDay, 1.2, -6);
  const nautDawn = safeSearchAlt(+1, startOfDay, 1.2, -12);
  const nautDusk = safeSearchAlt(-1, startOfDay, 1.2, -12);
  const astroDawn = safeSearchAlt(+1, startOfDay, 1.2, -18);
  const astroDusk = safeSearchAlt(-1, startOfDay, 1.2, -18);

  // Le 5e argument de SearchHourAngle est la DIRECTION (+1/-1), pas une durée en jours.
  let noon: Date;
  try {
    noon = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, startOfDay, 1).time.date;
  } catch {
    noon = new Date(startOfDay.getTime() + 12 * 3600000);
  }
  const isMorning = date.getTime() < noon.getTime();

  const sep = ' — ';
  const range = (a: Date | null, b: Date | null): string =>
    // Latitudes polaires : pas d'événement, on n'affiche pas « --:-- — --:-- ».
    !a && !b ? '' : `${fmt(a)}${sep}${fmt(b)}`;

  if (alt < -18) {
    if (isMorning) {
      const prevAstroDusk = safeSearchAlt(-1, new Date(startOfDay.getTime() - 24 * 3600000), 1.2, -18) || astroDusk;
      return range(prevAstroDusk, astroDawn);
    } else {
      const nextAstroDawn = safeSearchAlt(+1, new Date(startOfDay.getTime() + 20 * 3600000), 1.2, -18) || astroDawn;
      return range(astroDusk, nextAstroDawn);
    }
  } else if (alt < -12) {
    return isMorning ? range(astroDawn, nautDawn) : range(nautDusk, astroDusk);
  } else if (alt < -6) {
    return isMorning ? range(nautDawn, civilDawn) : range(civilDusk, nautDusk);
  } else if (alt < SUN_RISESET_ALT_DEG) {
    return isMorning ? range(civilDawn, sunrise) : range(sunset, civilDusk);
  } else {
    return range(sunrise, sunset);
  }
}

/** Calcule le statut crépusculaire / solaire et la plage horaire correspondante */
export function computeTwilightEvent(
  lat: number,
  lon: number,
  date: Date = new Date(),
  language: SupportedLanguage = 'fr',
  timeZone?: string,
  providedObs?: Astronomy.Observer,
  providedHorSun?: { geomAlt: number },
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): { nextEventLabel: string; nextEventTimeRange: string } {
  const isKaaba = isKaabaLocation(lat, lon);
  const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  const effectiveTz = timeZone || (isKaaba ? 'Asia/Riyadh' : deviceTimeZone);
  const effectiveFallbackOffsetSeconds = effectiveTz === 'Asia/Riyadh'
    ? 3 * 3600
    : fallbackOffsetSeconds;
  const obs = providedObs || new Astronomy.Observer(
    lat,
    lon,
    isKaaba ? KAABA_COORDINATES.elevation : 0
  );

  let sunGeomAlt: number;
  if (providedHorSun) {
    sunGeomAlt = providedHorSun.geomAlt;
  } else {
    const eqSun = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
    const horSun = horizonOf(date, obs, eqSun.ra, eqSun.dec);
    sunGeomAlt = horSun.geomAlt;
  }

  let nextEventLabel = '';
  try {
    const nextSunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, date, 1);
    const diffSunsetH = nextSunset ? (nextSunset.date.getTime() - date.getTime()) / 3600000 : 99;

    if (sunGeomAlt < -18) {
      nextEventLabel =
        language === 'ar'
          ? 'الليل الفلكي التام'
          : language === 'en'
          ? 'Deep Astronomical Night'
          : 'Nuit astronomique complète';
    } else if (sunGeomAlt < -12) {
      nextEventLabel =
        language === 'ar'
          ? 'الشفق الفلكي'
          : language === 'en'
          ? 'Astronomical Twilight'
          : 'Crépuscule astronomique';
    } else if (sunGeomAlt < -6) {
      nextEventLabel =
        language === 'ar'
          ? 'الشفق الملاحي'
          : language === 'en'
          ? 'Nautical Twilight'
          : 'Crépuscule nautique';
    } else if (sunGeomAlt < SUN_RISESET_ALT_DEG) {
      nextEventLabel =
        language === 'ar'
          ? 'الشفق المدني'
          : language === 'en'
          ? 'Civil Twilight'
          : 'Crépuscule civil';
    } else {
      if (diffSunsetH > 0 && diffSunsetH < 24) {
        // Arrondi au-dessus : jamais « 0 min » avant le coucher.
        const totalMinutes = Math.ceil(diffSunsetH * 60);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        let countdownStr = '';
        if (hours > 0 && minutes > 0) {
          countdownStr =
            language === 'ar'
              ? `${toArabicDigits(hours)} س و ${toArabicDigits(minutes)} د`
              : language === 'en'
              ? `${hours}h ${minutes}m`
              : `${hours} h ${minutes} min`;
        } else if (hours > 0) {
          countdownStr =
            language === 'ar'
              ? `${toArabicDigits(hours)} س`
              : language === 'en'
              ? `${hours}h`
              : `${hours} h`;
        } else {
          countdownStr =
            language === 'ar'
              ? `${toArabicDigits(minutes)} د`
              : language === 'en'
              ? `${minutes} min`
              : `${minutes} min`;
        }
        nextEventLabel =
          language === 'ar'
            ? `غروب الشمس خلال ${countdownStr}`
            : language === 'en'
            ? `Sunset in ${countdownStr}`
            : `Coucher du soleil dans ${countdownStr}`;
      } else {
        nextEventLabel =
          language === 'ar' ? 'النهار مشمس' : language === 'en' ? 'Daylight' : 'Plein jour';
      }
    }
  } catch {
    nextEventLabel = language === 'ar' ? 'السماء الصافية' : language === 'en' ? 'Clear sky' : 'Ciel dégagé';
  }

  let nextEventTimeRange = '';
  try {
    nextEventTimeRange = computeTwilightTimeRange(
      obs,
      date,
      sunGeomAlt,
      effectiveTz,
      language,
      effectiveFallbackOffsetSeconds
    );
  } catch {
    nextEventTimeRange = '';
  }

  return { nextEventLabel, nextEventTimeRange };
}

/** Calcule l'état astronomique complet de la Sphère Céleste Locale */
export function computeCelestialSphere(
  lat: number,
  lon: number,
  date: Date = new Date(),
  language: SupportedLanguage = 'fr',
  timeZone?: string,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): CelestialSpherePayload {
  const isKaaba = isKaabaLocation(lat, lon);
  const effectiveTz = timeZone || (isKaaba ? 'Asia/Riyadh' : undefined);
  const effectiveFallbackOffsetSeconds = effectiveTz === 'Asia/Riyadh'
    ? 3 * 3600
    : fallbackOffsetSeconds;
  const obs = new Astronomy.Observer(lat, lon, isKaaba ? KAABA_COORDINATES.elevation : 0);

  // 1. Soleil
  const eqSun = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
  const horSun = horizonOf(date, obs, eqSun.ra, eqSun.dec);
  const sunName = language === 'ar' ? 'الشمس' : language === 'en' ? 'Sun' : 'Soleil';

  const sunLive: CelestialBodyLive = {
    key: 'sun',
    name: sunName,
    altitude: horSun.altitude,
    altitudeDMS: formatDMS(horSun.altitude, true, language),
    azimuth: horSun.azimuth,
    azimuthDMS: formatDMS(horSun.azimuth, false, language),
    // Seuil −0,833° défini sur la hauteur GÉOMÉTRIQUE (réfraction 34' + demi-diamètre 16' inclus)
    isVisible: horSun.geomAlt > SUN_RISESET_ALT_DEG,
    color: '#FBBF24',
  };

  // 2. Lune
  const eqMoon = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
  const horMoon = horizonOf(date, obs, eqMoon.ra, eqMoon.dec);
  const moonView = getMoonView(date, lat, lon);

  const moonName = language === 'ar' ? 'القمر' : language === 'en' ? 'Moon' : 'Lune';
  const moonLive: CelestialBodyLive = {
    key: 'moon',
    name: moonName,
    altitude: horMoon.altitude,
    altitudeDMS: formatDMS(horMoon.altitude, true, language),
    azimuth: horMoon.azimuth,
    azimuthDMS: formatDMS(horMoon.azimuth, false, language),
    // Bord supérieur visible : hauteur apparente du centre > −demi-diamètre
    isVisible: horMoon.altitude > -MOON_SEMIDIAMETER_DEG,
    color: '#38BDF8',
    illumPct: Math.round(moonView.fraction * 100),
    phaseFraction: moonView.fraction,
    phaseAngle: moonView.moonPhaseDeg,
    brightLimbAngleDeg: moonView.brightLimbAngleDeg,
    zenithLimbAngleDeg: moonView.zenithLimbAngleDeg,
    parallacticAngleDeg: moonView.parallacticAngleDeg,
    frameNumber: moonView.frameNumber,
    rotationDeg: moonView.rotationDeg,
  };

  // 3. Planètes
  const planetsLive: CelestialBodyLive[] = [];
  for (const p of PLANET_DEFS) {
    try {
      const eq = Astronomy.Equator(p.body, date, obs, true, true);
      const hor = horizonOf(date, obs, eq.ra, eq.dec);
      let mag = 0;
      try {
        const ill = Astronomy.Illumination(p.body, date);
        mag = Math.round(ill.mag * 10) / 10;
      } catch {}

      const pName = p[language] || p.fr;
      planetsLive.push({
        key: p.key,
        name: pName,
        altitude: hor.altitude,
        altitudeDMS: formatDMS(hor.altitude, true, language),
        azimuth: hor.azimuth,
        azimuthDMS: formatDMS(hor.azimuth, false, language),
        isVisible: hor.altitude > 0,
        color: p.color,
        mag,
      });
    } catch {}
  }

  // 3b. Étoiles authentiques (BRIGHT_STARS avec spectres optiques réels)
  const starsLive: CelestialStarLive[] = [];
  const radius = 9;
  // Catalogue en J2000 → précession vers l'équateur vrai de la date (≈0,3° en 2026)
  let rotJ2000ToDate: Astronomy.RotationMatrix | null = null;
  const astroTime = Astronomy.MakeTime(date);
  try {
    rotJ2000ToDate = Astronomy.Rotation_EQJ_EQD(astroTime);
  } catch {}
  for (const s of BRIGHT_STARS) {
    try {
      let ra = s.ra;
      let dec = s.dec;
      if (rotJ2000ToDate) {
        const vJ2000 = Astronomy.VectorFromSphere(new Astronomy.Spherical(s.dec, s.ra * 15, 1), astroTime);
        const eqDate = Astronomy.EquatorFromVector(Astronomy.RotateVector(rotJ2000ToDate, vJ2000));
        ra = eqDate.ra;
        dec = eqDate.dec;
      }
      const hor = horizonOf(date, obs, ra, dec);
      const pos = horizontalToCartesian(hor.altitude, hor.azimuth, radius);
      const sName = s.name[language] || s.name.fr;
      const sConst = s.constellation[language] || s.constellation.fr;
      const spec = STAR_SPECTRA[s.key] || { core: '#FFFFFF', glow: '#E2E8F0', isSuperBright: false };
      starsLive.push({
        key: s.key,
        name: sName,
        constellation: sConst,
        altitude: hor.altitude,
        altitudeDMS: formatDMS(hor.altitude, true, language),
        azimuth: hor.azimuth,
        azimuthDMS: formatDMS(hor.azimuth, false, language),
        isVisible: hor.altitude > 0,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        mag: s.mag,
        color: spec.core,
        glowColor: spec.glow,
        isSuperBright: !!spec.isSuperBright,
      });
    } catch {}
  }

  // 4. Trajectoires diurnes 24h (Cercles de déclinaison astronomiques parfaits)
  const sunTrajectory: TrajectoryPoint[] = [];
  const moonTrajectory: TrajectoryPoint[] = [];

  // Cercle diurne du Soleil (balayage complet de l'angle horaire à la déclinaison solaire du jour)
  for (let i = 0; i <= 72; i++) {
    const raHours = (i / 72) * 24;
    try {
      const sHor = horizonOf(date, obs, raHours, eqSun.dec);
      const pos = horizontalToCartesian(sHor.altitude, sHor.azimuth, radius);
      sunTrajectory.push({
        alt: sHor.altitude,
        az: sHor.azimuth,
        x: pos.x,
        y: pos.y,
        z: pos.z,
      });
    } catch {}
  }

  // Cercle diurne de la Lune (balayage complet de l'angle horaire à la déclinaison lunaire du jour)
  for (let i = 0; i <= 72; i++) {
    const raHours = (i / 72) * 24;
    try {
      const mHor = horizonOf(date, obs, raHours, eqMoon.dec);
      const pos = horizontalToCartesian(mHor.altitude, mHor.azimuth, radius);
      moonTrajectory.push({
        alt: mHor.altitude,
        az: mHor.azimuth,
        x: pos.x,
        y: pos.y,
        z: pos.z,
      });
    } catch {}
  }

  // Équateur céleste (Dec = 0°, RA = 0..24h)
  const equatorTrajectory: TrajectoryPoint[] = [];
  for (let i = 0; i <= 64; i++) {
    const raHours = (i / 64) * 24;
    try {
      const hor = horizonOf(date, obs, raHours, 0);
      const pos = horizontalToCartesian(hor.altitude, hor.azimuth, radius);
      equatorTrajectory.push({
        alt: hor.altitude,
        az: hor.azimuth,
        x: pos.x,
        y: pos.y,
        z: pos.z,
      });
    } catch {}
  }

  // Écliptique (Ecliptic Lat = 0°, Long = 0..360°, Obliquité eps = 23.43928°)
  const eclipticTrajectory: TrajectoryPoint[] = [];
  const rad = Math.PI / 180;
  const eps = 23.43928 * rad;
  for (let i = 0; i <= 64; i++) {
    const lambda = (i / 64) * 360 * rad;
    const sinDec = Math.sin(eps) * Math.sin(lambda);
    const dec = Math.asin(sinDec) / rad;
    const y = Math.cos(eps) * Math.sin(lambda);
    const x = Math.cos(lambda);
    let raDeg = Math.atan2(y, x) / rad;
    if (raDeg < 0) raDeg += 360;
    const raHours = raDeg / 15;
    try {
      const hor = horizonOf(date, obs, raHours, dec);
      const pos = horizontalToCartesian(hor.altitude, hor.azimuth, radius);
      eclipticTrajectory.push({
        alt: hor.altitude,
        az: hor.azimuth,
        x: pos.x,
        y: pos.y,
        z: pos.z,
      });
    } catch {}
  }

  // 5. Prochain événement crépusculaire / solaire
  const { nextEventLabel, nextEventTimeRange } = computeTwilightEvent(
    lat,
    lon,
    date,
    language,
    effectiveTz,
    obs,
    horSun,
    effectiveFallbackOffsetSeconds
  );

  // 6. Formatage date et heure selon le fuseau horaire de la localisation choisie
  const displayDate = effectiveTz
    ? date
    : new Date(date.getTime() + effectiveFallbackOffsetSeconds * 1000);
  const dOptions: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
    timeZone: effectiveTz ?? 'UTC',
  };
  const tOptions: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    // h23 : évite « 24:05:00 » après minuit (hour12:false seul donne h24 en en-US sur certains moteurs)
    hourCycle: 'h23',
    timeZone: effectiveTz ?? 'UTC',
  };
  const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
  let dateStr = displayDate.toLocaleDateString(locale, dOptions);
  let timeStr = new Intl.DateTimeFormat(locale, tOptions).format(displayDate);
  if (isKaaba || effectiveTz === 'Asia/Riyadh') {
    timeStr = `${timeStr} UTC+3`;
  }
  if (language === 'ar') {
    dateStr = toArabicDigits(dateStr);
    timeStr = toArabicDigits(timeStr);
  }

  // Temps sidéral local (LST) pour orientation dynamique temps réel des constellations
  const siderealTimeObj = Astronomy.MakeTime(date);
  const gmst = Astronomy.SiderealTime(siderealTimeObj);
  let lstHours = (gmst + lon / 15.0) % 24;
  if (lstHours < 0) lstHours += 24;

  return {
    date,
    dateStr,
    timeStr,
    observerLat: lat,
    observerLon: lon,
    lstHours,
    sun: sunLive,
    moon: moonLive,
    planets: planetsLive,
    stars: starsLive,
    sunTrajectory,
    moonTrajectory,
    equatorTrajectory,
    eclipticTrajectory,
    nextEventLabel,
    nextEventTimeRange,
  };
}
