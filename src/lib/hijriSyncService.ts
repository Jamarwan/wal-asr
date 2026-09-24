import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAstronomicalHijriDate } from './hijriUmmAlQura';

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
}

const STORAGE_KEY = 'wal_asr_hijri_online_sync_v1';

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

/**
 * Interroge l'API officielle Aladhan (méthode UAQ - Oumm al-Qura)
 * pour vérifier la concordance avec le calcul astronomique local KACST
 * et détecter d'éventuelles rectifications de la Cour Suprême saoudienne.
 */
export async function fetchOnlineUmmAlQuraVerification(
  targetDate: Date = new Date()
): Promise<HijriOnlineVerification> {
  const dd = String(targetDate.getDate()).padStart(2, '0');
  const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
  const yyyy = targetDate.getFullYear();
  const dateParam = `${dd}-${mm}-${yyyy}`;

  // Calcul astronomique local de référence (KACST)
  const localAstro = getAstronomicalHijriDate(targetDate);

  try {
    const url = `https://api.aladhan.com/v1/gToH/${dateParam}?calendarMethod=UAQ`;
    const res = await safeFetch(url, 4500);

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
        };

        // Mettre en cache pour consultation hors-ligne
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(verification)).catch(() => {});
        return verification;
      }
    }
  } catch (err) {
    // Mode hors-ligne ou délai d'attente dépassé
    console.log('[hijriSync] Network fetch error/timeout, using cache or fallback');
  }

  // Fallback sur le cache existant si disponible
  const cached = await getCachedHijriVerification();
  if (cached) {
    return cached;
  }

  // Si aucun réseau et aucun cache : Fallback 100% autonome sur la mécanique céleste KACST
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
  };
}
