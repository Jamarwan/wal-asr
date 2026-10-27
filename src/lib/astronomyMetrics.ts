import * as Astronomy from 'astronomy-engine';
import { calculateMoonLimbOrientation } from './astronomyPhysics';
import { utcOffsetSecondsAt, wallTimeToInstant } from './timeZoneUtils';

export const SUNRISE_GEOMETRIC_ALTITUDE_DEG = -0.833;

export interface ArcData {
  isUp: boolean;
  startLabel: 'Lev' | 'Couch';
  startTimeStr: string;
  startSub: string;
  endLabel: 'Lev' | 'Couch';
  endTimeStr: string;
  endSub: string;
  progressRatio: number;
}

export interface TwilightsData {
  currentPhaseName: string;
  morning: {
    astronomical: string;
    nautical: string;
    civil: string;
    sunrise: string;
  };
  evening: {
    sunset: string;
    civil: string;
    nautical: string;
    astronomical: string;
  };
}

export interface SunMetrics {
  altitudeDms: string;
  azimuthDms: string;
  distanceAU: string;
  zodiac: string;
  transitStr: string;
  dayLengthStr: string;
  riseStr: string;
  setStr: string;
  isDay: boolean;
  altitudeDeg: number;
  geometricAltitudeDeg: number;
  azimuthDeg: number;
  progressRatio: number;
  currentPhaseName: string;
  twilights: TwilightsData;
  arc: ArcData;
  hourAngleStr: string;
  hourAngleHours: number;
}

export interface MoonMetrics {
  altitudeDms: string;
  azimuthDms: string;
  distanceKmStr: string;
  zodiac: string;
  transitStr: string;
  riseStr: string;
  setStr: string;
  riseSub: string;
  transitSub: string;
  setSub: string;
  ageStr: string;
  fractionPct: string;
  phaseName: string;
  phaseCode: string;
  phaseAngle: number;
  illumFraction: number;
  isUp: boolean;
  altitudeDeg: number;
  azimuthDeg: number;
  progressRatio: number;
  arc: ArcData;
  librationLonDeg: number;
  librationLatDeg: number;
  librationLonStr: string;
  librationLatStr: string;
  librationLonDir: 'E' | 'W';
  librationLatDir: 'N' | 'S';
  angularDiameterStr: string;
  brightLimbAngleDeg: number;
  zenithLimbAngleDeg: number;
  hourAngleStr: string;
  hourAngleHours: number;
  phaseAnglePsiDeg: number;
  phaseAnglePsiStr: string;
  zenithLimbStr: string;
  parallacticAngleDeg: number;
  parallacticStr: string;
  diamDeg: number;
  apparentDiamStr: string;
}

const ZODIAC_SIGNS = [
  'Bélier', 'Taureau', 'Gémeaux', 'Cancer',
  'Lion', 'Vierge', 'Balance', 'Scorpion',
  'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'
];

export function formatDMS(deg: number): string {
  const sign = deg < 0 ? '-' : '+';
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  const s = Math.round(((abs - d) * 60 - m) * 60);
  return `${sign}${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}

export function formatAzimuthDMS(deg: number): string {
  const norm = ((deg % 360) + 360) % 360;
  const d = Math.floor(norm);
  const m = Math.floor((norm - d) * 60);
  const s = Math.round(((norm - d) * 60 - m) * 60);
  return `${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}

function getOffsetMinutes(date: Date, utcOffsetMinutes?: number, timeZone?: string | null): number {
  const fallbackOffsetSeconds = typeof utcOffsetMinutes === 'number'
    ? utcOffsetMinutes * 60
    : -date.getTimezoneOffset() * 60;
  return utcOffsetSecondsAt(timeZone, date.getTime(), fallbackOffsetSeconds) / 60;
}

export function formatTimeHM(
  date: Date | null,
  utcOffsetMinutes?: number,
  timeZone?: string | null
): string {
  if (!date || isNaN(date.getTime())) return '--:--';
  const offsetMin = getOffsetMinutes(date, utcOffsetMinutes, timeZone);
  const shifted = new Date(date.getTime() + offsetMin * 60000);
  const h = String(shifted.getUTCHours()).padStart(2, '0');
  const m = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function getDayRelativeLabel(
  eventDate: Date | null,
  refDate: Date,
  utcOffsetMinutes?: number,
  timeZone?: string | null
): string {
  if (!eventDate || isNaN(eventDate.getTime())) return '';
  const eventOffsetMin = getOffsetMinutes(eventDate, utcOffsetMinutes, timeZone);
  const refOffsetMin = getOffsetMinutes(refDate, utcOffsetMinutes, timeZone);
  const eD = new Date(eventDate.getTime() + eventOffsetMin * 60000);
  const rD = new Date(refDate.getTime() + refOffsetMin * 60000);
  const da = Date.UTC(eD.getUTCFullYear(), eD.getUTCMonth(), eD.getUTCDate());
  const db = Date.UTC(rD.getUTCFullYear(), rD.getUTCMonth(), rD.getUTCDate());
  const diffDays = Math.round((da - db) / 86400000);
  if (diffDays <= -1) return 'hier';
  if (diffDays === 0) return "aujourd'hui";
  if (diffDays >= 1) return 'demain';
  return '';
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'O';
  const latAbs = Math.abs(lat);
  const lonAbs = Math.abs(lon);
  const latD = Math.floor(latAbs);
  const latM = Math.floor((latAbs - latD) * 60);
  const latS = Math.round(((latAbs - latD) * 60 - latM) * 60);
  const lonD = Math.floor(lonAbs);
  const lonM = Math.floor((lonAbs - lonD) * 60);
  const lonS = Math.round(((lonAbs - lonD) * 60 - lonM) * 60);
  return `${latD}°${String(latM).padStart(2, '0')}'${String(latS).padStart(2, '0')}"${latDir} / ${lonD}°${String(lonM).padStart(2, '0')}'${String(lonS).padStart(2, '0')}"${lonDir}`;
}

export function formatHighPrecisionCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'O';
  const latAbs = Math.abs(lat);
  const lonAbs = Math.abs(lon);
  const latD = Math.floor(latAbs);
  const latM = Math.floor((latAbs - latD) * 60);
  const latS = Math.round(((latAbs - latD) * 60 - latM) * 60);
  const lonD = Math.floor(lonAbs);
  const lonM = Math.floor((lonAbs - lonD) * 60);
  const lonS = Math.round(((lonAbs - lonD) * 60 - lonM) * 60);
  return `${latD}°${String(latM).padStart(2, '0')}'${String(latS).padStart(2, '0')}"${latDir} · ${lonD}°${String(lonM).padStart(2, '0')}'${String(lonS).padStart(2, '0')}"${lonDir}`;
}


interface MoonPassageEvents {
  riseDate: Date | null;
  transitDate: Date | null;
  setDate: Date | null;
  startEvent: Date | null;
  endEvent: Date | null;
  startLabel: 'Lev' | 'Couch';
  endLabel: 'Lev' | 'Couch';
}

interface CachedMoonPassageEvents {
  computedAt: number;
  expiresAt: number;
  isUp: boolean;
  events: MoonPassageEvents;
}

const MOON_PASSAGE_CACHE_LIMIT = 8;
const MOON_PASSAGE_EMPTY_CACHE_TTL_MS = 60_000;
const moonPassageCache = new Map<string, CachedMoonPassageEvents>();

function getMoonPassageEvents(
  lat: number,
  lon: number,
  observer: Astronomy.Observer,
  date: Date,
  isUp: boolean
): MoonPassageEvents {
  const cacheKey = `${lat},${lon}`;
  const nowMs = date.getTime();
  const cached = moonPassageCache.get(cacheKey);

  if (
    cached &&
    cached.isUp === isUp &&
    nowMs >= cached.computedAt &&
    nowMs < cached.expiresAt
  ) {
    moonPassageCache.delete(cacheKey);
    moonPassageCache.set(cacheKey, cached);
    return cached.events;
  }

  const nextRise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, date, 2);
  const riseDate = nextRise ? nextRise.date : null;

  let transitDate: Date | null = null;
  let setDate: Date | null = null;

  if (riseDate) {
    const transit = Astronomy.SearchHourAngle(Astronomy.Body.Moon, observer, 0, riseDate);
    transitDate = transit ? transit.time.date : null;
    const moonset = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, riseDate, 2);
    setDate = moonset ? moonset.date : null;
  }

  if (!transitDate) {
    const transit = Astronomy.SearchHourAngle(Astronomy.Body.Moon, observer, 0, date);
    transitDate = transit ? transit.time.date : null;
  }
  if (!setDate) {
    const moonset = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, date, 2);
    setDate = moonset ? moonset.date : null;
  }

  let startEvent: Date | null = null;
  let endEvent: Date | null = null;
  let startLabel: 'Lev' | 'Couch' = 'Lev';
  let endLabel: 'Lev' | 'Couch' = 'Couch';

  if (isUp) {
    const lastRise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, date, -1);
    const nextSet = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, date, +1);
    startEvent = lastRise ? lastRise.date : null;
    endEvent = nextSet ? nextSet.date : null;
  } else {
    const lastSet = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, date, -1);
    const nextRise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, date, +1);
    startEvent = lastSet ? lastSet.date : null;
    endEvent = nextRise ? nextRise.date : null;
    startLabel = 'Couch';
    endLabel = 'Lev';
  }

  const events: MoonPassageEvents = {
    riseDate,
    transitDate,
    setDate,
    startEvent,
    endEvent,
    startLabel,
    endLabel,
  };
  const futureEvents = [
    riseDate,
    transitDate,
    setDate,
    startEvent,
    endEvent,
  ].filter((event): event is Date => event !== null && event.getTime() > nowMs);
  const expiresAt = futureEvents.length > 0
    ? Math.min(...futureEvents.map((event) => event.getTime()))
    : nowMs + MOON_PASSAGE_EMPTY_CACHE_TTL_MS;

  moonPassageCache.delete(cacheKey);
  moonPassageCache.set(cacheKey, { computedAt: nowMs, expiresAt, isUp, events });
  if (moonPassageCache.size > MOON_PASSAGE_CACHE_LIMIT) {
    const oldestKey = moonPassageCache.keys().next().value;
    if (oldestKey !== undefined) moonPassageCache.delete(oldestKey);
  }

  return events;
}

const UTC_DAY_MS = 86_400_000;
const NEW_MOON_CACHE_LIMIT = 4;
const newMoonDatesByUtcDay = new Map<number, Date[]>();

function getLastNewMoonDate(date: Date): Date | null {
  const dateMs = date.getTime();
  const utcDayStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  let newMoonDates = newMoonDatesByUtcDay.get(utcDayStart);

  if (!newMoonDates) {
    const searchStart = new Date(utcDayStart - 32 * UTC_DAY_MS);
    const searchEndMs = utcDayStart + UTC_DAY_MS;
    newMoonDates = [];
    let quarter = Astronomy.SearchMoonQuarter(searchStart);

    while (quarter && quarter.time.date.getTime() < searchEndMs) {
      if (quarter.quarter === 0) newMoonDates.push(quarter.time.date);
      quarter = Astronomy.NextMoonQuarter(quarter);
    }

    newMoonDatesByUtcDay.set(utcDayStart, newMoonDates);
    if (newMoonDatesByUtcDay.size > NEW_MOON_CACHE_LIMIT) {
      const oldestDay = newMoonDatesByUtcDay.keys().next().value;
      if (oldestDay !== undefined) newMoonDatesByUtcDay.delete(oldestDay);
    }
  }

  for (let index = newMoonDates.length - 1; index >= 0; index--) {
    const newMoonDate = newMoonDates[index];
    if (newMoonDate && newMoonDate.getTime() < dateMs) return newMoonDate;
  }
  return null;
}

interface ComputedTwilights {
  morning: {
    astronomical: string;
    nautical: string;
    civil: string;
    sunrise: string;
  };
  evening: {
    sunset: string;
    civil: string;
    nautical: string;
    astronomical: string;
  };
}

function computeTwilights(
  obs: Astronomy.Observer,
  noon: Date,
  utcOffsetMinutes?: number,
  timeZone?: string
): ComputedTwilights {
  const safeSearch = (dir: number, targetAlt: number) => {
    try {
      if (targetAlt === 0) {
        const res = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, dir, noon, dir === 1 ? -1 : 1);
        return res ? res.date : null;
      }
      const res = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, dir, noon, dir === 1 ? -1 : 1, targetAlt);
      return res ? res.date : null;
    } catch {
      return null;
    }
  };

  const fmt = (d: Date | null) => {
    if (!d || isNaN(d.getTime())) return '--:--';
    return formatTimeHM(d, utcOffsetMinutes, timeZone);
  };

  return {
    morning: {
      astronomical: fmt(safeSearch(+1, -18)),
      nautical: fmt(safeSearch(+1, -12)),
      civil: fmt(safeSearch(+1, -6)),
      sunrise: fmt(safeSearch(+1, 0)),
    },
    evening: {
      sunset: fmt(safeSearch(-1, 0)),
      civil: fmt(safeSearch(-1, -6)),
      nautical: fmt(safeSearch(-1, -12)),
      astronomical: fmt(safeSearch(-1, -18)),
    },
  };
}

export function getSunAstronomicalData(
  lat: number,
  lon: number,
  date: Date = new Date(),
  utcOffsetSeconds?: number,
  timeZone?: string
): SunMetrics {
  const observer = new Astronomy.Observer(lat, lon, 0);
  const sunEquator = Astronomy.Equator(Astronomy.Body.Sun, date, observer, true, true);
  const sunHorizon = Astronomy.Horizon(date, observer, sunEquator.ra, sunEquator.dec, 'normal');
  const sunGeometricHorizon = Astronomy.Horizon(
    date,
    observer,
    sunEquator.ra,
    sunEquator.dec,
    undefined
  );
  const sunEcliptic = Astronomy.SunPosition(date);

  const zodiac = ZODIAC_SIGNS[Math.floor((((sunEcliptic.elon % 360) + 360) % 360) / 30) % 12];

  // Temps sidéral local et angle horaire dynamique du Soleil (Local Hour Angle, H = LST - RA)
  const lst = ((Astronomy.SiderealTime(date) + lon / 15) % 24 + 24) % 24;
  let haHours = (lst - sunEquator.ra + 24) % 24;
  if (haHours > 12) haHours -= 24;
  const haSign = haHours >= 0 ? '+' : '-';
  const haAbs = Math.abs(haHours);
  const haH = Math.floor(haAbs);
  const haM = Math.floor((haAbs - haH) * 60);
  const haS = Math.floor(((haAbs - haH) * 60 - haM) * 60);
  const hourAngleStr = `${haSign}${String(haH).padStart(2, '0')}h ${String(haM).padStart(2, '0')}m ${String(haS).padStart(2, '0')}s`;

  const fallbackOffsetSeconds = utcOffsetSeconds ?? -date.getTimezoneOffset() * 60;
  const offsetAtDate = utcOffsetSecondsAt(timeZone, date.getTime(), fallbackOffsetSeconds);
  const localDate = new Date(date.getTime() + offsetAtDate * 1000);
  const noon = wallTimeToInstant(
    localDate.getUTCFullYear(),
    localDate.getUTCMonth() + 1,
    localDate.getUTCDate(),
    12,
    0,
    timeZone,
    fallbackOffsetSeconds
  );
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, noon, -1);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, noon, +1);
  const transit = Astronomy.SearchHourAngle(Astronomy.Body.Sun, observer, 0, noon);

  const riseDate = rise ? rise.date : null;
  const setDate = set ? set.date : null;
  const transitDate = transit ? transit.time.date : null;

  let dayLengthStr = '12h00m';
  if (riseDate && setDate) {
    const diffMs = Math.abs(setDate.getTime() - riseDate.getTime());
    const hours = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    dayLengthStr = `${hours}h${String(mins).padStart(2, '0')}m`;
  }

  // Exact Lever-Coucher Arc Logic:
  // If isDay (Sun > horizon): current arc started at last sunrise (direction -1), ends at next sunset (direction +1)
  // If !isDay (Sun <= horizon, Night): current arc started at last sunset (direction -1), ends at next sunrise (direction +1)
  const isDay = sunGeometricHorizon.altitude >= SUNRISE_GEOMETRIC_ALTITUDE_DEG;
  let startEvent: Date | null = null;
  let endEvent: Date | null = null;
  let startLabel: 'Lev' | 'Couch' = 'Lev';
  let endLabel: 'Lev' | 'Couch' = 'Couch';

  if (isDay) {
    const lastRise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, date, -1);
    const nextSet = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, date, +1);
    startEvent = lastRise ? lastRise.date : null;
    endEvent = nextSet ? nextSet.date : null;
    startLabel = 'Lev';
    endLabel = 'Couch';
  } else {
    const lastSet = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, date, -1);
    const nextRise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, date, +1);
    startEvent = lastSet ? lastSet.date : null;
    endEvent = nextRise ? nextRise.date : null;
    startLabel = 'Couch';
    endLabel = 'Lev';
  }

  let progressRatio = 0.5;
  if (startEvent && endEvent) {
    const startMs = startEvent.getTime();
    const endMs = endEvent.getTime();
    const nowMs = date.getTime();
    if (endMs > startMs) {
      progressRatio = Math.max(0.04, Math.min(0.96, (nowMs - startMs) / (endMs - startMs)));
    }
  }

  const arc: ArcData = {
    isUp: isDay,
    startLabel,
    startTimeStr: formatTimeHM(startEvent, fallbackOffsetSeconds / 60, timeZone),
    startSub: getDayRelativeLabel(startEvent, date, fallbackOffsetSeconds / 60, timeZone),
    endLabel,
    endTimeStr: formatTimeHM(endEvent, fallbackOffsetSeconds / 60, timeZone),
    endSub: getDayRelativeLabel(endEvent, date, fallbackOffsetSeconds / 60, timeZone),
    progressRatio,
  };

  const utcOffsetMinutes = fallbackOffsetSeconds / 60;
  const tw = computeTwilights(observer, noon, utcOffsetMinutes, timeZone);

  let currentPhaseName = 'Journée en cours';
  if (sunHorizon.altitude > 0) {
    currentPhaseName = 'Journée en cours';
  } else if (sunHorizon.altitude > -6) {
    currentPhaseName = 'Crépuscule civil';
  } else if (sunHorizon.altitude > -12) {
    currentPhaseName = 'Crépuscule nautique';
  } else if (sunHorizon.altitude > -18) {
    currentPhaseName = 'Crépuscule astronomique';
  } else {
    currentPhaseName = 'Nuit astronomique';
  }

  const twilights: TwilightsData = {
    currentPhaseName,
    morning: tw.morning,
    evening: tw.evening,
  };

  return {
    altitudeDms: formatDMS(sunHorizon.altitude),
    azimuthDms: formatAzimuthDMS(sunHorizon.azimuth),
    distanceAU:
      Astronomy.GeoVector(Astronomy.Body.Sun, date, true)
        .Length()
        .toFixed(4)
        .replace('.', ',') + ' UA',
    zodiac,
    transitStr: formatTimeHM(transitDate, utcOffsetMinutes, timeZone),
    dayLengthStr,
    riseStr: formatTimeHM(riseDate, utcOffsetMinutes, timeZone),
    setStr: formatTimeHM(setDate, utcOffsetMinutes, timeZone),
    isDay,
    altitudeDeg: sunHorizon.altitude,
    geometricAltitudeDeg: sunGeometricHorizon.altitude,
    azimuthDeg: sunHorizon.azimuth,
    progressRatio,
    currentPhaseName,
    twilights,
    arc,
    hourAngleStr,
    hourAngleHours: haHours,
  };
}

export function getMoonAstronomicalData(
  lat: number,
  lon: number,
  date: Date = new Date(),
  utcOffsetMinutes?: number
): MoonMetrics {
  const observer = new Astronomy.Observer(lat, lon, 0);
  const moonEquator = Astronomy.Equator(Astronomy.Body.Moon, date, observer, true, true);
  const moonHorizon = Astronomy.Horizon(date, observer, moonEquator.ra, moonEquator.dec, 'normal');
  const moonGeo = Astronomy.GeoVector(Astronomy.Body.Moon, date, true);
  const moonEcl = Astronomy.Ecliptic(moonGeo);

  const zodiac = ZODIAC_SIGNS[Math.floor((((moonEcl.elon % 360) + 360) % 360) / 30) % 12];
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
  const distKm = Math.round(moonEquator.dist * 149597870.7);

  // Temps sidéral local et angle horaire dynamique (Local Hour Angle, H = LST - RA)
  const lst = ((Astronomy.SiderealTime(date) + lon / 15) % 24 + 24) % 24;
  let haHours = (lst - moonEquator.ra + 24) % 24;
  if (haHours > 12) haHours -= 24;
  const haSign = haHours >= 0 ? '+' : '-';
  const haAbs = Math.abs(haHours);
  const haH = Math.floor(haAbs);
  const haM = Math.floor((haAbs - haH) * 60);
  const haS = Math.floor(((haAbs - haH) * 60 - haM) * 60);
  const hourAngleStr = `${haSign}${String(haH).padStart(2, '0')}h ${String(haM).padStart(2, '0')}m ${String(haS).padStart(2, '0')}s`;

  const lastNewMoon = getLastNewMoonDate(date);
  const ageMs = lastNewMoon ? date.getTime() - lastNewMoon.getTime() : 0;
  const ageDays = Math.floor(ageMs / 86400000);
  const ageHours = Math.floor((ageMs % 86400000) / 3600000);
  const ageMins = Math.floor((ageMs % 3600000) / 60000);
  const ageSecs = Math.floor((ageMs % 60000) / 1000);

  // Ecliptic elongation: 0° = Nouvelle lune, 90° = 1er quartier, 180° = Pleine lune, 270° = Dernier quartier
  const eclipticAngle = Astronomy.MoonPhase(date);
  const normAngle = ((eclipticAngle % 360) + 360) % 360;

  let phaseName = 'Gibbeuse croissante';
  let phaseCode = 'WAXING_GIBBOUS';
  if (normAngle >= 357 || normAngle < 3) {
    phaseName = 'Nouvelle lune';
    phaseCode = 'NEW_MOON';
  } else if (normAngle < 87) {
    phaseName = 'Premier croissant';
    phaseCode = 'WAXING_CRESCENT';
  } else if (normAngle <= 93) {
    phaseName = 'Premier quartier';
    phaseCode = 'FIRST_QUARTER';
  } else if (normAngle < 177) {
    phaseName = 'Gibbeuse croissante';
    phaseCode = 'WAXING_GIBBOUS';
  } else if (normAngle <= 183) {
    phaseName = 'Pleine lune';
    phaseCode = 'FULL_MOON';
  } else if (normAngle < 267) {
    phaseName = 'Gibbeuse décroissante';
    phaseCode = 'WANING_GIBBOUS';
  } else if (normAngle <= 273) {
    phaseName = 'Dernier quartier';
    phaseCode = 'LAST_QUARTER';
  } else {
    phaseName = 'Dernier croissant';
    phaseCode = 'WANING_CRESCENT';
  }

  const isUp = moonHorizon.altitude > 0;
  const passage = getMoonPassageEvents(lat, lon, observer, date, isUp);
  const { riseDate, transitDate, setDate, startEvent, endEvent, startLabel, endLabel } = passage;

  let progressRatio = 0.5;
  if (startEvent && endEvent) {
    const startMs = startEvent.getTime();
    const endMs = endEvent.getTime();
    const nowMs = date.getTime();
    if (endMs > startMs) {
      progressRatio = Math.max(0.04, Math.min(0.96, (nowMs - startMs) / (endMs - startMs)));
    }
  }

  const arc: ArcData = {
    isUp,
    startLabel,
    startTimeStr: formatTimeHM(startEvent, utcOffsetMinutes),
    startSub: getDayRelativeLabel(startEvent, date, utcOffsetMinutes),
    endLabel,
    endTimeStr: formatTimeHM(endEvent, utcOffsetMinutes),
    endSub: getDayRelativeLabel(endEvent, date, utcOffsetMinutes),
    progressRatio,
  };

  // Librations sélénographiques réelles (calculées via Astronomy.Libration)
  const lib = Astronomy.Libration(date);
  const librationLonDeg = lib.elon;
  const librationLatDeg = lib.elat;
  const librationLonStr = `${librationLonDeg >= 0 ? '+' : ''}${librationLonDeg.toFixed(2).replace('.', ',')}°`;
  const librationLatStr = `${librationLatDeg >= 0 ? '+' : ''}${librationLatDeg.toFixed(2).replace('.', ',')}°`;
  const librationLonDir: 'E' | 'W' = librationLonDeg >= 0 ? 'E' : 'W';
  const librationLatDir: 'N' | 'S' = librationLatDeg >= 0 ? 'N' : 'S';

  const diamArcMin = lib.diam_deg * 60;
  const diamMins = Math.floor(diamArcMin);
  const diamSecs = Math.round((diamArcMin - diamMins) * 60);
  const angularDiameterStr = `${diamMins}'${String(diamSecs).padStart(2, '0')}"`;

  // Orientation astrophysique exacte du limbe et des angles (Meeus Ch. 48 & calculateMoonLimbOrientation)
  const limb = calculateMoonLimbOrientation(date, lat, lon);
  const phaseAnglePsiDeg = illum.phase_angle;
  const phaseAnglePsiStr = `${phaseAnglePsiDeg.toFixed(1)}°`;
  const zenithLimbStr = `${limb.zenithLimbAngleDeg.toFixed(1)}°`;
  const parallacticStr = `${limb.parallacticAngleDeg.toFixed(1)}°`;
  const diamDeg = lib.diam_deg;
  const apparentDiamStr = `${diamDeg.toFixed(3)}° • ${angularDiameterStr}`;

  return {
    altitudeDms: formatDMS(moonHorizon.altitude),
    azimuthDms: formatAzimuthDMS(moonHorizon.azimuth),
    distanceKmStr: distKm.toLocaleString('fr-FR') + ' km',
    zodiac,
    transitStr: formatTimeHM(transitDate, utcOffsetMinutes),
    riseStr: formatTimeHM(riseDate, utcOffsetMinutes),
    setStr: formatTimeHM(setDate, utcOffsetMinutes),
    riseSub: getDayRelativeLabel(riseDate, date, utcOffsetMinutes),
    transitSub: getDayRelativeLabel(transitDate, date, utcOffsetMinutes),
    setSub: getDayRelativeLabel(setDate, date, utcOffsetMinutes),
    ageStr: `${ageDays}j ${ageHours}h ${ageMins}mn ${ageSecs}s`,
    fractionPct: (illum.phase_fraction * 100).toFixed(1).replace('.', ',') + '%',
    phaseName,
    phaseCode,
    phaseAngle: eclipticAngle,
    illumFraction: illum.phase_fraction * 100,
    isUp,
    altitudeDeg: moonHorizon.altitude,
    azimuthDeg: moonHorizon.azimuth,
    progressRatio,
    arc,
    librationLonDeg,
    librationLatDeg,
    librationLonStr,
    librationLatStr,
    librationLonDir,
    librationLatDir,
    angularDiameterStr,
    brightLimbAngleDeg: limb.brightLimbAngleDeg,
    zenithLimbAngleDeg: limb.zenithLimbAngleDeg,
    hourAngleStr,
    hourAngleHours: haHours,
    phaseAnglePsiDeg,
    phaseAnglePsiStr,
    zenithLimbStr,
    parallacticAngleDeg: limb.parallacticAngleDeg,
    parallacticStr,
    diamDeg,
    apparentDiamStr,
  };
}
