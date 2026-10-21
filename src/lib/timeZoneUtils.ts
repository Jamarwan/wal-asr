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
    const offset = Math.round((wallMs - ms) / 1000);
    return Number.isFinite(offset) ? offset : fallbackOffsetSeconds;
  } catch {
    return fallbackOffsetSeconds;
  }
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
