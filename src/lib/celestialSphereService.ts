import * as Astronomy from 'astronomy-engine';
import { SupportedLanguage, toArabicDigits } from './i18n/translations';
import { BRIGHT_STARS } from './celestialService';
import { STAR_SPECTRA } from '../components/StarAstroIcon';
import { KAABA_COORDINATES } from './compass/qiblaMath';
import { calculateMoonLimbOrientation } from './astronomyPhysics';

/** Demi-diamètre apparent moyen de la Lune (°) : bord supérieur visible au lever/coucher */
const MOON_SEMIDIAMETER_DEG = 0.26;
/** Hauteur géométrique standard du lever/coucher solaire (34' réfraction + 16' demi-diamètre) */
const SUN_RISESET_ALT_DEG = -0.833;

/**
 * Coordonnées horizontales d'un astre :
 *  - `geomAlt` : hauteur géométrique (sans réfraction) → utilisée pour TOUS les seuils
 *    (lever/coucher, crépuscules), cohérente avec SearchRiseSet / SearchAltitude.
 *  - `altitude` : hauteur apparente affichée. La réfraction n'est appliquée qu'au-dessus
 *    de −1° : sous l'horizon elle n'a aucun sens physique (astronomy-engine ajoute sinon ≈0,5°).
 */
function horizonOf(date: Date, obs: Astronomy.Observer, raHours: number, dec: number) {
  const geom = Astronomy.Horizon(date, obs, raHours, dec, undefined);
  if (geom.altitude <= -1) {
    return { altitude: geom.altitude, geomAlt: geom.altitude, azimuth: geom.azimuth };
  }
  const app = Astronomy.Horizon(date, obs, raHours, dec, 'normal');
  return { altitude: app.altitude, geomAlt: geom.altitude, azimuth: app.azimuth };
}

/** Décalage (ms) d'un fuseau IANA par rapport à UTC à un instant donné */
function getTzOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Date civile (année, mois 1-12, jour) au fuseau du lieu observé (ou du téléphone si absent) */
export function getCivilDateParts(date: Date, timeZone?: string): { year: number; month: number; day: number } {
  if (!timeZone) {
    return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  }
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    return { year: get('year'), month: get('month'), day: get('day') };
  } catch {
    return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  }
}

/**
 * Instant « midi UTC » du jour civil affiché : sert de clé pour le calcul hégirien
 * (getAstronomicalHijriDate lit la date UTC). Garantit que les jours grégorien et
 * hégirien basculent ensemble à minuit du fuseau affiché.
 */
export function civilNoonUtc(date: Date, timeZone?: string): Date {
  const { year, month, day } = getCivilDateParts(date, timeZone);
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
function startOfObserverDay(date: Date, timeZone?: string): Date {
  if (!timeZone) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
  }
  try {
    const { year, month, day } = getCivilDateParts(date, timeZone);
    const utcMidnight = Date.UTC(year, month - 1, day, 0, 0, 0);
    const offset = getTzOffsetMs(new Date(utcMidnight), timeZone);
    return new Date(utcMidnight - offset);
  } catch {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
  }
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
  librationElonDeg?: number;
  librationElatDeg?: number;
  axisPositionAngleDeg?: number;
  phaseAngleDeg?: number;
  parallacticAngleDeg?: number;
  brightLimbAngleDeg?: number;
  zenithLimbAngleDeg?: number;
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
  showPaths: false,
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
  const absVal = Math.abs(val);
  const deg = Math.floor(absVal);
  const remainderMinutes = (absVal - deg) * 60;
  const min = Math.floor(remainderMinutes);
  const sec = Math.round((remainderMinutes - min) * 60);

  // Gestion de l'arrondi à 60s
  let finalSec = sec;
  let finalMin = min;
  let finalDeg = deg;
  if (finalSec >= 60) {
    finalSec = 0;
    finalMin += 1;
  }
  if (finalMin >= 60) {
    finalMin = 0;
    finalDeg += 1;
  }

  const sign = isAltitude ? (isNegative ? '-' : '+') : '';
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
  language: SupportedLanguage = 'fr'
): string {
  const fmt = (d: Date | null | undefined): string => {
    if (!d || isNaN(d.getTime())) return '--:--';
    try {
      const opts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: false };
      if (timeZone) opts.timeZone = timeZone;
      const res = new Intl.DateTimeFormat('fr-FR', opts).format(d);
      return language === 'ar' ? toArabicDigits(res) : res;
    } catch {
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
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

  const safeSearchAlt = (dir: number, fromDate: Date, limitDays: number, targetAlt: number) => {
    try {
      const res = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, dir, fromDate, limitDays, targetAlt);
      return res ? res.date : null;
    } catch {
      return null;
    }
  };

  // Minuit du LIEU OBSERVÉ (et non du téléphone) : évite de prendre les événements du mauvais jour
  const startOfDay = startOfObserverDay(date, timeZone);

  const sunrise = safeSearchRiseSet(+1, startOfDay, 1.2);
  const sunset = safeSearchRiseSet(-1, startOfDay, 1.2);
  const civilDawn = safeSearchAlt(+1, startOfDay, 1.2, -6);
  const civilDusk = safeSearchAlt(-1, startOfDay, 1.2, -6);
  const nautDawn = safeSearchAlt(+1, startOfDay, 1.2, -12);
  const nautDusk = safeSearchAlt(-1, startOfDay, 1.2, -12);
  const astroDawn = safeSearchAlt(+1, startOfDay, 1.2, -18);
  const astroDusk = safeSearchAlt(-1, startOfDay, 1.2, -18);

  const noonRes = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, startOfDay, 1.2);
  const noon = noonRes?.time?.date ?? new Date(startOfDay.getTime() + 12 * 3600000);
  const isMorning = date.getTime() < noon.getTime();

  const sep = ' — ';

  if (alt < -18) {
    if (isMorning) {
      const prevAstroDusk = safeSearchAlt(-1, new Date(startOfDay.getTime() - 24 * 3600000), 1.2, -18) || astroDusk;
      return `${fmt(prevAstroDusk)}${sep}${fmt(astroDawn)}`;
    } else {
      const nextAstroDawn = safeSearchAlt(+1, new Date(startOfDay.getTime() + 20 * 3600000), 1.2, -18) || astroDawn;
      return `${fmt(astroDusk)}${sep}${fmt(nextAstroDawn)}`;
    }
  } else if (alt < -12) {
    return isMorning
      ? `${fmt(astroDawn)}${sep}${fmt(nautDawn)}`
      : `${fmt(nautDusk)}${sep}${fmt(astroDusk)}`;
  } else if (alt < -6) {
    return isMorning
      ? `${fmt(nautDawn)}${sep}${fmt(civilDawn)}`
      : `${fmt(civilDusk)}${sep}${fmt(nautDusk)}`;
  } else if (alt < SUN_RISESET_ALT_DEG) {
    return isMorning
      ? `${fmt(civilDawn)}${sep}${fmt(sunrise)}`
      : `${fmt(sunset)}${sep}${fmt(civilDusk)}`;
  } else {
    return `${fmt(sunrise)}${sep}${fmt(sunset)}`;
  }
}

/** Calcule l'état astronomique complet de la Sphère Céleste Locale */
export function computeCelestialSphere(
  lat: number,
  lon: number,
  date: Date = new Date(),
  language: SupportedLanguage = 'fr',
  timeZone?: string
): CelestialSpherePayload {
  const isKaaba = isKaabaLocation(lat, lon);
  const effectiveTz = timeZone || (isKaaba ? 'Asia/Riyadh' : undefined);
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
  let illumPct = 50;
  let phaseAngle = 90;
  let libElon = 0;
  let libElat = 0;
  let axisAngle = 17.9;
  let parallacticAngle = 0;
  let brightLimbAngle = 0;
  let zenithLimbAngle = 0;
  try {
    const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
    illumPct = Math.round(illum.phase_fraction * 100);
    phaseAngle = Number(illum.phase_angle.toFixed(2));
    const lib = Astronomy.Libration(date);
    libElon = Number(lib.elon.toFixed(2));
    libElat = Number(lib.elat.toFixed(2));

    const rot = Astronomy.RotationAxis(Astronomy.Body.Moon, date);
    const d2r = Math.PI / 180;
    const alphaM = eqMoon.ra * 15 * d2r;
    const deltaM = eqMoon.dec * d2r;
    const alpha0 = rot.ra * 15 * d2r;
    const delta0 = rot.dec * d2r;
    const numP = Math.cos(delta0) * Math.sin(alpha0 - alphaM);
    const denP =
      Math.cos(deltaM) * Math.sin(delta0) -
      Math.sin(deltaM) * Math.cos(delta0) * Math.cos(alpha0 - alphaM);
    axisAngle = Number((Math.atan2(numP, denP) * (180 / Math.PI)).toFixed(2));

    const limb = calculateMoonLimbOrientation(date, obs.latitude, obs.longitude);
    parallacticAngle = Number(limb.parallacticAngleDeg.toFixed(2));
    brightLimbAngle = Number(limb.brightLimbAngleDeg.toFixed(2));
    zenithLimbAngle = Number(limb.zenithLimbAngleDeg.toFixed(2));
  } catch {}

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
    illumPct,
    librationElonDeg: libElon,
    librationElatDeg: libElat,
    axisPositionAngleDeg: axisAngle,
    phaseAngleDeg: phaseAngle,
    parallacticAngleDeg: parallacticAngle,
    brightLimbAngleDeg: brightLimbAngle,
    zenithLimbAngleDeg: zenithLimbAngle,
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
  let nextEventLabel = '';
  try {
    const nextSunrise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, date, 1);
    const nextSunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, date, 1);
    const diffSunriseH = nextSunrise ? (nextSunrise.date.getTime() - date.getTime()) / 3600000 : 99;
    const diffSunsetH = nextSunset ? (nextSunset.date.getTime() - date.getTime()) / 3600000 : 99;

    // Libellés sur la hauteur GÉOMÉTRIQUE : cohérents avec la plage horaire (SearchAltitude)
    const sunGeomAlt = horSun.geomAlt;
    if (sunGeomAlt < -18) {
      // Nuit astronomique complète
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
        const totalMinutes = Math.round(diffSunsetH * 60);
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
    nextEventLabel = language === 'ar' ? 'السماء الصافية' : 'Ciel dégagé';
  }

  // Plage horaire du crépuscule ou de l'événement solaire actuel
  let nextEventTimeRange = '';
  try {
    nextEventTimeRange = computeTwilightTimeRange(obs, date, horSun.geomAlt, effectiveTz, language);
  } catch {
    nextEventTimeRange = '';
  }

  // 6. Formatage date et heure selon le fuseau horaire de la localisation choisie
  const dOptions: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
    ...(effectiveTz ? { timeZone: effectiveTz } : {}),
  };
  const tOptions: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    ...(effectiveTz ? { timeZone: effectiveTz } : {}),
  };
  const locale = language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR';
  let dateStr = date.toLocaleDateString(locale, dOptions);
  let timeStr = new Intl.DateTimeFormat(locale, tOptions).format(date);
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
