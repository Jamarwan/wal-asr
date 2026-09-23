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

export type EphemerisData = {
  sunriseTime: string | null;
  sunsetTime: string | null;
  solarNoonTime: string | null;
  dayLength: string | null;
  dayLengthMinutes: number | null;
  // Aube & Crépuscules solaires
  astronomicalDawn: string | null; // -18°
  nauticalDawn: string | null;     // -12°
  civilDawn: string | null;        // -6°
  civilDusk: string | null;        // -6°
  nauticalDusk: string | null;     // -12°
  astronomicalDusk: string | null; // -18°
  // Lune
  moonriseTime: string | null;
  moonsetTime: string | null;
  moonPhase: string;
  moonPhaseCode: MoonPhaseCode;
  phaseAngle: number;
  moonFraction: number;
};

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
  return `${hh}:${mm}`;
}

export function calculateEphemeris(
  lat: number = 14.6937,
  lon: number = -17.4441,
  date: Date = new Date(),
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
    dayLength = `${h}h ${String(m).padStart(2, '0')}m`;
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
  const moonFraction = Math.round(Math.max(0, Math.min(1, illum.phase_fraction)) * 100);
  const phaseAngle = Astronomy.MoonPhase(date);
  const phaseCode = getMoonPhaseCode(phaseAngle);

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
