import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CalculationMethodKey,
  MadhabKey,
  HighLatitudeRuleKey,
  PrayerOffsets,
} from './settingsService';

export interface AlAdhanPrayerTimings {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  midnight?: string;
  lastThird?: string;
}

export type AlAdhanMatchStatus =
  | 'exact_match'       // 0 min difference on all 6 canonical prayers
  | 'slight_diff'       // <= 2 min difference (acceptable astronomical refraction / rounding)
  | 'divergent'         // > 2 min difference
  | 'offline_fallback'; // network unavailable, cached data or offline fallback

export interface PrayerDiffItem {
  key: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  nameFr: string;
  nameAr: string;
  nameEn: string;
  localTime: string;
  onlineTime: string;
  diffMinutes: number; // local - online (in minutes)
}

export interface AlAdhanVerificationResult {
  lastSyncTimestamp: number;
  dateStr: string; // "DD-MM-YYYY"
  location: {
    lat: number;
    lon: number;
    cityName?: string;
  };
  status: AlAdhanMatchStatus;
  maxDiffMinutes: number;
  serverMethodName: string;
  serverTimezone: string;
  differences: PrayerDiffItem[];
  onlineTimings: AlAdhanPrayerTimings;
  source: string;
}

const STORAGE_KEY = 'wal_asr_aladhan_prayer_verification_v1';

export function mapMethodKeyToAlAdhanId(methodKey: CalculationMethodKey): number {
  switch (methodKey) {
    case 'NorthAmerica': return 2;
    case 'MuslimWorldLeague': return 3;
    case 'UmmAlQura': return 4;
    case 'Egyptian': return 5;
    case 'Tehran': return 7;
    case 'Kuwait': return 9;
    case 'Qatar': return 10;
    case 'Singapore': return 11;
    case 'Turkey': return 13;
    case 'MoonsightingCommittee': return 15;
    case 'Dubai': return 16;
    case 'Jafari': return 0;
    case 'GulfRegion': return 8;
    case 'UOIF': return 12;
    case 'Russia': return 14;
    case 'JAKIM': return 17;
    case 'Tunisia': return 18;
    case 'Algeria': return 19;
    case 'KEMENAG': return 20;
    case 'Morocco': return 21;
    case 'Lisbon': return 22;
    case 'Jordan': return 23;
    default:
      return 3; // Default MWL
  }
}

export function parseHhMmToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const clean = timeStr.trim().replace(/\s*\(.*\)/, '').substring(0, 5);
  const parts = clean.split(':');
  if (parts.length < 2) return 0;
  const hours = parseInt(parts[0], 10) || 0;
  const mins = parseInt(parts[1], 10) || 0;
  return hours * 60 + mins;
}

export function computeTimeDiffMinutes(localStr: string, onlineStr: string): number {
  const localMins = parseHhMmToMinutes(localStr);
  const onlineMins = parseHhMmToMinutes(onlineStr);
  let diff = localMins - onlineMins;
  if (diff > 720) diff -= 1440;
  if (diff < -720) diff += 1440;
  return diff;
}

export function cleanTime(timeStr?: string): string {
  if (!timeStr) return '--:--';
  return timeStr.trim().replace(/\s*\(.*\)/, '').substring(0, 5);
}

async function safeFetch(url: string, timeoutMs = 5000): Promise<Response> {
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

export async function getCachedAladhanPrayerVerification(): Promise<AlAdhanVerificationResult | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as AlAdhanVerificationResult;
    }
  } catch (e) {
    console.warn('[aladhanSync] Error reading cached verification:', e);
  }
  return null;
}

export async function verifyPrayerTimesWithAlAdhan(params: {
  lat: number;
  lon: number;
  date?: Date;
  cityName?: string;
  methodKey?: CalculationMethodKey;
  madhabKey?: MadhabKey;
  highLatKey?: HighLatitudeRuleKey;
  offsets?: PrayerOffsets;
  localTimings: {
    fajr: string;
    sunrise: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
  };
}): Promise<AlAdhanVerificationResult> {
  const targetDate = params.date || new Date();
  const dd = String(targetDate.getDate()).padStart(2, '0');
  const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
  const yyyy = targetDate.getFullYear();
  const dateStr = `${dd}-${mm}-${yyyy}`;

  const methodId = mapMethodKeyToAlAdhanId(params.methodKey || 'MuslimWorldLeague');
  const school = params.madhabKey === 'hanafi' ? 1 : 0;
  const latAdj =
    params.highLatKey === 'seventhofthenight'
      ? 2
      : params.highLatKey === 'twilightangle'
      ? 3
      : 1;

  const offsets = params.offsets;
  const tuneStr = offsets
    ? `0,${offsets.fajr || 0},${offsets.sunrise || 0},${offsets.dhuhr || 0},${offsets.asr || 0},${offsets.maghrib || 0},0,${offsets.isha || 0},0`
    : '';

  const queryParts = [
    `latitude=${params.lat}`,
    `longitude=${params.lon}`,
    `method=${methodId}`,
    `school=${school}`,
    `latitudeAdjustmentMethod=${latAdj}`,
  ];
  if (tuneStr) {
    queryParts.push(`tune=${tuneStr}`);
  }

  const url = `https://api.aladhan.com/v1/timings/${dateStr}?${queryParts.join('&')}`;

  try {
    const res = await safeFetch(url, 5000);
    if (res.ok) {
      const json = await res.json();
      if (json?.code === 200 && json?.data?.timings) {
        const t = json.data.timings;
        const onlineTimings: AlAdhanPrayerTimings = {
          fajr: cleanTime(t.Fajr),
          sunrise: cleanTime(t.Sunrise),
          dhuhr: cleanTime(t.Dhuhr),
          asr: cleanTime(t.Asr),
          maghrib: cleanTime(t.Maghrib),
          isha: cleanTime(t.Isha),
          midnight: cleanTime(t.Midnight),
          lastThird: cleanTime(t.Lastthird),
        };

        const prayerKeys: Array<{
          key: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
          nameFr: string;
          nameAr: string;
          nameEn: string;
        }> = [
          { key: 'fajr', nameFr: 'Fajr', nameAr: 'الفجر', nameEn: 'Fajr' },
          { key: 'sunrise', nameFr: 'Chourouq', nameAr: 'الشروق', nameEn: 'Sunrise' },
          { key: 'dhuhr', nameFr: 'Dhouhr', nameAr: 'الظهر', nameEn: 'Dhuhr' },
          { key: 'asr', nameFr: 'Asr', nameAr: 'العصر', nameEn: 'Asr' },
          { key: 'maghrib', nameFr: 'Maghrib', nameAr: 'المغرب', nameEn: 'Maghrib' },
          { key: 'isha', nameFr: 'Icha', nameAr: 'العشاء', nameEn: 'Isha' },
        ];

        let maxDiff = 0;
        const differences: PrayerDiffItem[] = prayerKeys.map((item) => {
          const localVal = params.localTimings[item.key] || '--:--';
          const onlineVal = onlineTimings[item.key] || '--:--';
          const diff = computeTimeDiffMinutes(localVal, onlineVal);
          if (Math.abs(diff) > maxDiff) {
            maxDiff = Math.abs(diff);
          }
          return {
            key: item.key,
            nameFr: item.nameFr,
            nameAr: item.nameAr,
            nameEn: item.nameEn,
            localTime: localVal,
            onlineTime: onlineVal,
            diffMinutes: diff,
          };
        });

        let status: AlAdhanMatchStatus = 'exact_match';
        if (maxDiff === 0) {
          status = 'exact_match';
        } else if (maxDiff <= 2) {
          status = 'slight_diff';
        } else {
          status = 'divergent';
        }

        const result: AlAdhanVerificationResult = {
          lastSyncTimestamp: Date.now(),
          dateStr,
          location: {
            lat: params.lat,
            lon: params.lon,
            cityName: params.cityName,
          },
          status,
          maxDiffMinutes: maxDiff,
          serverMethodName: json?.data?.meta?.method?.name || 'AlAdhan API',
          serverTimezone: json?.data?.meta?.timezone || 'Auto',
          differences,
          onlineTimings,
          source: 'API AlAdhan v1 (api.aladhan.com)',
        };

        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(result)).catch(() => {});
        return result;
      }
    }
  } catch (e) {
    console.log('[aladhanSync] Network fetch failed, falling back to cache');
  }

  // Fallback to cache if available
  const cached = await getCachedAladhanPrayerVerification();
  if (cached) {
    return cached;
  }

  // Offline fallback
  const fallbackDiffs: PrayerDiffItem[] = [
    { key: 'fajr', nameFr: 'Fajr', nameAr: 'الفجر', nameEn: 'Fajr', localTime: params.localTimings.fajr, onlineTime: '--:--', diffMinutes: 0 },
    { key: 'sunrise', nameFr: 'Chourouq', nameAr: 'الشروق', nameEn: 'Sunrise', localTime: params.localTimings.sunrise, onlineTime: '--:--', diffMinutes: 0 },
    { key: 'dhuhr', nameFr: 'Dhouhr', nameAr: 'الظهر', nameEn: 'Dhuhr', localTime: params.localTimings.dhuhr, onlineTime: '--:--', diffMinutes: 0 },
    { key: 'asr', nameFr: 'Asr', nameAr: 'العصر', nameEn: 'Asr', localTime: params.localTimings.asr, onlineTime: '--:--', diffMinutes: 0 },
    { key: 'maghrib', nameFr: 'Maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', localTime: params.localTimings.maghrib, onlineTime: '--:--', diffMinutes: 0 },
    { key: 'isha', nameFr: 'Icha', nameAr: 'العشاء', nameEn: 'Isha', localTime: params.localTimings.isha, onlineTime: '--:--', diffMinutes: 0 },
  ];

  return {
    lastSyncTimestamp: Date.now(),
    dateStr,
    location: {
      lat: params.lat,
      lon: params.lon,
      cityName: params.cityName,
    },
    status: 'offline_fallback',
    maxDiffMinutes: 0,
    serverMethodName: 'Calcul astronomique local (Adhan)',
    serverTimezone: 'Local',
    differences: fallbackDiffs,
    onlineTimings: {
      fajr: params.localTimings.fajr,
      sunrise: params.localTimings.sunrise,
      dhuhr: params.localTimings.dhuhr,
      asr: params.localTimings.asr,
      maghrib: params.localTimings.maghrib,
      isha: params.localTimings.isha,
    },
    source: 'Mode hors-ligne autonome',
  };
}
