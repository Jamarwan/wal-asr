/**
 * timeZoneUtils.ts
 *
 * Utilitaires de conversion et de gestion précise des fuseaux horaires (IANA) et du décalage UTC,
 * prenant en charge les passages à l'heure d'été / hiver (DST transitions).
 */

const dtfCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat | null {
  try {
    let f = dtfCache.get(timeZone);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      dtfCache.set(timeZone, f);
    }
    return f;
  } catch {
    return null; // Intl absent ou fuseau inconnu
  }
}

export function isValidIanaTimeZone(timeZone: unknown): timeZone is string {
  return typeof timeZone === 'string' && timeZone.length > 0 && getFormatter(timeZone) !== null;
}

/**
 * Calcule le décalage UTC réel (en secondes) d'un fuseau IANA à un instant `ms` donné.
 * Si `timeZone` est absent ou invalide, retourne `fallbackOffsetSeconds`.
 */
export function utcOffsetSecondsAt(
  timeZone?: string | null,
  ms: number = Date.now(),
  fallbackOffsetSeconds: number = 0
): number {
  if (!timeZone) return fallbackOffsetSeconds;
  const formatter = getFormatter(timeZone);
  if (!formatter) return fallbackOffsetSeconds;

  try {
    const d = new Date(ms);
    const parts = formatter.formatToParts(d);
    const p: Record<string, number> = {};
    for (const part of parts) {
      if (part.type !== 'literal') {
        p[part.type] = parseInt(part.value, 10);
      }
    }

    let h = (p.hour ?? 0) % 24; // standard 24h wrapping
    const year = p.year ?? d.getUTCFullYear();
    const month = (p.month ?? (d.getUTCMonth() + 1)) - 1;
    const day = p.day ?? d.getUTCDate();
    const wallMs = Date.UTC(year, month, day, h, p.minute ?? 0, p.second ?? 0);
    if (isNaN(wallMs)) return fallbackOffsetSeconds;
    const epochSecondMs = Math.floor(ms / 1000) * 1000;
    const offset = (wallMs - epochSecondMs) / 1000;
    return Number.isFinite(offset) ? offset : fallbackOffsetSeconds;
  } catch {
    return fallbackOffsetSeconds;
  }
}

export interface LocationDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function getLocationDateParts(
  date: Date,
  timeZone?: string | null,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): LocationDateParts {
  if (timeZone) {
    const formatter = getFormatter(timeZone);
    if (formatter) {
      try {
        const parts = formatter.formatToParts(date);
        const values: Record<string, number> = {};
        for (const part of parts) {
          if (part.type !== 'literal') values[part.type] = Number(part.value);
        }
        return {
          year: values.year,
          month: values.month,
          day: values.day,
          hour: values.hour % 24,
          minute: values.minute,
          second: values.second,
        };
      } catch {
        // Fall through to the explicitly supplied offset.
      }
    }
  }

  const shifted = new Date(date.getTime() + fallbackOffsetSeconds * 1000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

export function getLocationCalendarDate(
  year: number,
  month: number,
  day: number,
  timeZone?: string | null,
  fallbackOffsetSeconds: number = 0
): Date {
  return wallTimeToInstant(year, month, day, 12, 0, timeZone, fallbackOffsetSeconds);
}

export function getLocationDateAnchor(
  date: Date,
  timeZone?: string | null,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): Date {
  const parts = getLocationDateParts(date, timeZone, fallbackOffsetSeconds);
  return getLocationCalendarDate(
    parts.year,
    parts.month,
    parts.day,
    timeZone,
    fallbackOffsetSeconds
  );
}

export function addLocationCalendarDays(
  date: Date,
  days: number,
  timeZone?: string | null,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): Date {
  const parts = getLocationDateParts(date, timeZone, fallbackOffsetSeconds);
  const next = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days, 12));
  return getLocationCalendarDate(
    next.getUTCFullYear(),
    next.getUTCMonth() + 1,
    next.getUTCDate(),
    timeZone,
    fallbackOffsetSeconds
  );
}

/**
 * Convertit une date et heure murale du lieu (année, mois 1-12, jour, heure, minute)
 * dans le fuseau `timeZone` en son instant réel UTC (Date).
 */
export function wallTimeToInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone?: string | null,
  fallbackOffsetSeconds: number = 0
): Date {
  const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute);
  const off1 = utcOffsetSecondsAt(timeZone, naiveUtcMs - fallbackOffsetSeconds * 1000, fallbackOffsetSeconds);
  let instantMs = naiveUtcMs - off1 * 1000;

  // Affinement autour de la transition heure d'été / heure d'hiver
  const off2 = utcOffsetSecondsAt(timeZone, instantMs, off1);
  if (off2 !== off1) {
    instantMs = naiveUtcMs - off2 * 1000;
  }

  return new Date(instantMs);
}
