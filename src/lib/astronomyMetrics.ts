import * as Astronomy from 'astronomy-engine';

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
  azimuthDeg: number;
  progressRatio: number;
}

export interface MoonMetrics {
  altitudeDms: string;
  azimuthDms: string;
  distanceKmStr: string;
  zodiac: string;
  transitStr: string;
  riseStr: string;
  setStr: string;
  ageStr: string;
  fractionPct: string;
  phaseName: string;
  phaseAngle: number;
  isUp: boolean;
  altitudeDeg: number;
  azimuthDeg: number;
  progressRatio: number;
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

export function formatTimeHM(date: Date | null): string {
  if (!date || isNaN(date.getTime())) return '--:--';
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'O';
  const latAbs = Math.abs(lat);
  const lonAbs = Math.abs(lon);
  const latD = Math.floor(latAbs);
  const latM = Math.floor((latAbs - latD) * 60);
  const lonD = Math.floor(lonAbs);
  const lonM = Math.floor((lonAbs - lonD) * 60);
  return `${latD}°${String(latM).padStart(2, '0')}'${latDir} / ${lonD}°${String(lonM).padStart(2, '0')}'${lonDir}`;
}

export function getSunAstronomicalData(lat: number, lon: number, date: Date = new Date()): SunMetrics {
  const observer = new Astronomy.Observer(lat, lon, 0);
  const sunEquator = Astronomy.Equator(Astronomy.Body.Sun, date, observer, true, true);
  const sunHorizon = Astronomy.Horizon(date, observer, sunEquator.ra, sunEquator.dec, 'normal');
  const sunEcliptic = Astronomy.SunPosition(date);

  const zodiac = ZODIAC_SIGNS[Math.floor((((sunEcliptic.elon % 360) + 360) % 360) / 30) % 12];

  const noon = new Date(date);
  noon.setHours(12, 0, 0, 0);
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

  let progressRatio = 0.5;
  if (riseDate && setDate) {
    const nowMs = date.getTime();
    const riseMs = riseDate.getTime();
    const setMs = setDate.getTime();
    if (nowMs >= riseMs && nowMs <= setMs) {
      progressRatio = (nowMs - riseMs) / (setMs - riseMs);
    } else {
      const nextRise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, date, +1);
      const nextRiseMs = nextRise ? nextRise.date.getTime() : setMs + 12 * 3600000;
      progressRatio = Math.max(0, Math.min(1, (nowMs - setMs) / (nextRiseMs - setMs)));
    }
  }

  return {
    altitudeDms: formatDMS(sunHorizon.altitude),
    azimuthDms: formatAzimuthDMS(sunHorizon.azimuth),
    distanceAU: sunEquator.dist.toFixed(4).replace('.', ',') + ' UA',
    zodiac,
    transitStr: formatTimeHM(transitDate),
    dayLengthStr,
    riseStr: formatTimeHM(riseDate),
    setStr: formatTimeHM(setDate),
    isDay: sunHorizon.altitude > 0,
    altitudeDeg: sunHorizon.altitude,
    azimuthDeg: sunHorizon.azimuth,
    progressRatio: Math.max(0.05, Math.min(0.95, progressRatio)),
  };
}

export function getMoonAstronomicalData(lat: number, lon: number, date: Date = new Date()): MoonMetrics {
  const observer = new Astronomy.Observer(lat, lon, 0);
  const moonEquator = Astronomy.Equator(Astronomy.Body.Moon, date, observer, true, true);
  const moonHorizon = Astronomy.Horizon(date, observer, moonEquator.ra, moonEquator.dec, 'normal');
  const moonGeo = Astronomy.GeoVector(Astronomy.Body.Moon, date, true);
  const moonEcl = Astronomy.Ecliptic(moonGeo);

  const zodiac = ZODIAC_SIGNS[Math.floor((((moonEcl.elon % 360) + 360) % 360) / 30) % 12];
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
  const distKm = Math.round(moonEquator.dist * 149597870.7);

  const transit = Astronomy.SearchHourAngle(Astronomy.Body.Moon, observer, 0, date);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, date, 1);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, date, 1);

  const startDate = new Date(date.getTime() - 32 * 86400000);
  let q = Astronomy.SearchMoonQuarter(startDate);
  let lastNewMoon: Date | null = null;
  while (q && q.time.date < date) {
    if (q.quarter === 0) lastNewMoon = q.time.date;
    q = Astronomy.NextMoonQuarter(q);
  }
  const ageMs = lastNewMoon ? date.getTime() - lastNewMoon.getTime() : 0;
  const ageDays = Math.floor(ageMs / 86400000);
  const ageHours = Math.floor((ageMs % 86400000) / 3600000);
  const ageMins = Math.floor((ageMs % 3600000) / 60000);
  const ageSecs = Math.floor((ageMs % 60000) / 1000);

  const angle = illum.phase_angle;
  let phaseName = 'Nouvelle lune';
  if (angle < 45) phaseName = 'Pleine lune';
  else if (angle < 90) phaseName = 'Gibbeuse';
  else if (angle < 135) phaseName = 'Premier quartier';
  else if (angle < 175) phaseName = 'Premier croissant';
  else phaseName = 'Nouvelle lune';

  const isWaxing = (ageDays < 15);
  if (phaseName === 'Gibbeuse') {
    phaseName = isWaxing ? 'Gibbeuse croissante' : 'Gibbeuse décroissante';
  } else if (phaseName === 'Premier croissant' && !isWaxing) {
    phaseName = 'Dernier croissant';
  } else if (phaseName === 'Premier quartier' && !isWaxing) {
    phaseName = 'Dernier quartier';
  }

  let progressRatio = 0.5;
  if (rise && set) {
    const riseMs = rise.date.getTime();
    const setMs = set.date.getTime();
    const nowMs = date.getTime();
    if (setMs > riseMs) {
      progressRatio = (nowMs - riseMs) / (setMs - riseMs);
    }
  }

  return {
    altitudeDms: formatDMS(moonHorizon.altitude),
    azimuthDms: formatAzimuthDMS(moonHorizon.azimuth),
    distanceKmStr: distKm.toLocaleString('fr-FR') + ' km',
    zodiac,
    transitStr: formatTimeHM(transit ? transit.time.date : null),
    riseStr: formatTimeHM(rise ? rise.date : null),
    setStr: formatTimeHM(set ? set.date : null),
    ageStr: `${ageDays}j ${ageHours}h ${ageMins}m ${ageSecs}s`,
    fractionPct: (illum.phase_fraction * 100).toFixed(1).replace('.', ',') + '%',
    phaseName,
    phaseAngle: illum.phase_angle,
    isUp: moonHorizon.altitude > 0,
    altitudeDeg: moonHorizon.altitude,
    azimuthDeg: moonHorizon.azimuth,
    progressRatio: Math.max(0.05, Math.min(0.95, progressRatio || 0.5)),
  };
}
