import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAstronomicalHijriDate } from './hijriUmmAlQura';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface HijriHoliday {
  name: string;
  date: string; // "DD-MM-YYYY" Hijri
  day: number;
  month: number;
  year: number;
}

export interface HijriOnlineVerification {
  lastSyncTimestamp: number;
  onlineDateStr: string; // "DD-MM-YYYY" (Hijri)
  onlineDay: number;
  onlineMonth: number;
  onlineYear: number;
  offsetFromAstro: number; // 0, +1, -1
  method: string; // "UAQ"
  status: 'verified_match' | 'official_offset_applied' | 'offline_fallback';
  sourceName: string;
  holidays?: HijriHoliday[];          // fêtes du jour en cours
  nextHoliday?: HijriHoliday | null;  // prochaine fête islamique
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'wal_asr_hijri_online_sync_v1';

/**
 * 3 miroirs officiels Aladhan pour une résilience maximale.
 * En cas d'échec du primaire, on bascule automatiquement sur le suivant.
 */
const ALADHAN_MIRRORS = [
  'https://api.aladhan.com',
  'https://api2.aladhan.com',
  'https://api3.aladhan.com',
];

// ─────────────────────────────────────────────────────────────────────────────
// Network helpers
// ─────────────────────────────────────────────────────────────────────────────

async function safeFetch(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

/**
 * Tente le même path sur chaque miroir Aladhan dans l'ordre.
 * Retourne la première réponse 2xx obtenue.
 * @param path  ex: "/v1/gToH/25-09-2026?calendarMethod=UAQ"
 */
async function fetchWithMirrorFailover(path: string): Promise<Response> {
  let lastError: unknown;
  for (const base of ALADHAN_MIRRORS) {
    try {
      const res = await safeFetch(`${base}${path}`, 4500);
      if (res.ok) return res;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('[hijriSync] All mirrors failed');
}

// ─────────────────────────────────────────────────────────────────────────────
// Cache
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Lit la dernière vérification officielle enregistrée en mémoire locale (0ms)
 */
export async function getCachedHijriVerification(): Promise<HijriOnlineVerification | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as HijriOnlineVerification;
    }
  } catch (e) {
    console.warn('[hijriSync] Error reading cached verification:', e);
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Holidays helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse le tableau `holidays` renvoyé par l'API Aladhan.
 */
function parseHolidays(
  raw: string[] | undefined,
  day: number,
  month: number,
  year: number
): HijriHoliday[] {
  if (!raw || !Array.isArray(raw)) return [];
  return raw.map((name) => ({
    name,
    date: `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`,
    day,
    month,
    year,
  }));
}

/**
 * Retourne la prochaine fête islamique à partir de la date grégorienne courante.
 * Scanne les 60 prochains jours grégoriens via l'API (avec failover miroirs).
 */
async function fetchNextHoliday(
  currentGregorian: Date,
): Promise<HijriHoliday | null> {
  for (let delta = 1; delta <= 60; delta++) {
    const d = new Date(currentGregorian);
    d.setDate(d.getDate() + delta);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    try {
      const res = await fetchWithMirrorFailover(`/v1/gToH/${dd}-${mm}-${yyyy}?calendarMethod=UAQ`);
      if (!res.ok) continue;
      const json = await res.json();
      const hijri = json?.data?.hijri;
      if (!hijri) continue;
      const hdays: string[] = hijri.holidays ?? [];
      if (hdays.length > 0) {
        const hDay = parseInt(hijri.day, 10);
        const hMonth = hijri.month?.number ? parseInt(hijri.month.number, 10) : 0;
        const hYear = parseInt(hijri.year, 10);
        return {
          name: hdays[0],
          date: hijri.date || `${hDay}-${hMonth}-${hYear}`,
          day: hDay,
          month: hMonth,
          year: hYear,
        };
      }
    } catch {
      // réseau instable sur ce delta, on continue
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Interroge l'API officielle Aladhan (méthode UAQ - Oumm al-Qura)
 * avec failover automatique sur 3 miroirs.
 * Persiste : date officielle, offsetFromAstro, holidays du jour, prochaine fête.
 */
let lastFailedAttemptTimestamp = 0;
const SYNC_FAILURE_COOLDOWN_MS = 15 * 60 * 1000; // 15 min cooldown if mirrors unreachable
const CACHE_FRESHNESS_TTL_MS = 6 * 3600 * 1000;  // 6 hours cache freshness

export async function fetchOnlineUmmAlQuraVerification(
  targetDate: Date = new Date()
): Promise<HijriOnlineVerification> {
  // Calcul astronomique local de référence (KACST)
  const localAstro = getAstronomicalHijriDate(targetDate);

  // 1. Check local cache freshness first (offline-first)
  const cached = await getCachedHijriVerification();
  if (cached && (Date.now() - cached.lastSyncTimestamp) < CACHE_FRESHNESS_TTL_MS) {
    return cached;
  }

  // 2. Throttling if recent failure happened (don't spam unreachable servers)
  if (Date.now() - lastFailedAttemptTimestamp < SYNC_FAILURE_COOLDOWN_MS) {
    if (cached) return cached;
    return {
      lastSyncTimestamp: Date.now(),
      onlineDateStr: `${localAstro.day}-${localAstro.month}-${localAstro.year}`,
      onlineDay: localAstro.day,
      onlineMonth: localAstro.month,
      onlineYear: localAstro.year,
      offsetFromAstro: 0,
      method: 'UAQ (Calcul local KACST)',
      status: 'offline_fallback',
      sourceName: 'Mécanique céleste KACST (Local autonome)',
    };
  }

  const dd = String(targetDate.getDate()).padStart(2, '0');
  const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
  const yyyy = targetDate.getFullYear();
  const dateParam = `${dd}-${mm}-${yyyy}`;

  try {
    const res = await fetchWithMirrorFailover(`/v1/gToH/${dateParam}?calendarMethod=UAQ`);

    if (res.ok) {
      const json = await res.json();
      const hijriData = json?.data?.hijri;

      if (hijriData) {
        const onlineDay = parseInt(hijriData.day, 10);
        const onlineMonth = hijriData.month?.number ? parseInt(hijriData.month.number, 10) : localAstro.month;
        const onlineYear = parseInt(hijriData.year, 10);

        // Calculer l'écart exact entre l'API officielle UAQ et le calcul local
        let offset = 0;
        if (onlineYear === localAstro.year && onlineMonth === localAstro.month) {
          offset = onlineDay - localAstro.day;
        } else if (onlineYear === localAstro.year) {
          if (onlineMonth > localAstro.month) {
            offset = 1;
          } else {
            offset = -1;
          }
        }

        // Fêtes du jour courant
        const holidays = parseHolidays(hijriData.holidays, onlineDay, onlineMonth, onlineYear);

        // Prochaine fête islamique (scan 60j, non-bloquant en cas d'erreur)
        let nextHoliday: HijriHoliday | null = null;
        try {
          nextHoliday = await fetchNextHoliday(targetDate);
        } catch {
          // réseau trop instable, nextHoliday reste null
        }

        const verification: HijriOnlineVerification = {
          lastSyncTimestamp: Date.now(),
          onlineDateStr: hijriData.date || `${onlineDay}-${onlineMonth}-${onlineYear}`,
          onlineDay,
          onlineMonth,
          onlineYear,
          offsetFromAstro: offset,
          method: 'UAQ (Umm Al-Qura, Makkah)',
          status: offset === 0 ? 'verified_match' : 'official_offset_applied',
          sourceName: 'Aladhan UAQ · Calendrier Officiel Saoudien KACST',
          holidays,
          nextHoliday,
        };

        // Persistance complète en cache local (offline-first)
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(verification)).catch(() => {});
        return verification;
      }
    }
  } catch (err) {
    lastFailedAttemptTimestamp = Date.now();
  }

  // Fallback sur le cache existant si disponible
  if (cached) {
    return cached;
  }

  // Fallback 100% autonome sur la mécanique céleste KACST
  return {
    lastSyncTimestamp: Date.now(),
    onlineDateStr: `${localAstro.day}-${localAstro.month}-${localAstro.year}`,
    onlineDay: localAstro.day,
    onlineMonth: localAstro.month,
    onlineYear: localAstro.year,
    offsetFromAstro: 0,
    method: 'UAQ (KACST Local Astronomy Engine)',
    status: 'offline_fallback',
    sourceName: 'Moteur de mécanique céleste local (KACST)',
    holidays: [],
    nextHoliday: null,
  };
}
