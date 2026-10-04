import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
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
  | 'exact_match'       // 0 min de différence sur les 6 prières
  | 'slight_diff'       // <= 2 min (arrondis / réfraction)
  | 'divergent'         // > 2 min
  | 'offline_fallback'; // réseau indisponible sans comparaison possible, ou méthode non supportée

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerDiffItem {
  key: PrayerKey;
  nameFr: string;
  nameAr: string;
  nameEn: string;
  localTime: string;
  onlineTime: string;
  diffMinutes: number; // local - en ligne (minutes)
  /** false si l'une des deux heures est absente / invalide : la prière n'entre pas dans le statut */
  comparable?: boolean;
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
  /** true : réseau indisponible, on compare avec la dernière réponse en ligne valide pour les mêmes paramètres */
  fromCache?: boolean;
  /** Signature des paramètres de la requête (date, position, méthode, école, réglages) */
  paramsKey?: string;
}

const STORAGE_KEY = 'wal_asr_aladhan_prayer_verification_v1';

/** Précision des coordonnées envoyées à l'API : 3 décimales ≈ 110 m (impact sur les horaires < 1 s). */
const API_COORD_DECIMALS = 3;

const PRAYERS: Array<{ key: PrayerKey; nameFr: string; nameAr: string; nameEn: string }> = [
  { key: 'fajr', nameFr: 'Fajr', nameAr: 'الفجر', nameEn: 'Fajr' },
  { key: 'sunrise', nameFr: 'Chourouq', nameAr: 'الشروق', nameEn: 'Sunrise' },
  { key: 'dhuhr', nameFr: 'Dhouhr', nameAr: 'الظهر', nameEn: 'Dhuhr' },
  { key: 'asr', nameFr: 'Asr', nameAr: 'العصر', nameEn: 'Asr' },
  { key: 'maghrib', nameFr: 'Maghrib', nameAr: 'المغرب', nameEn: 'Maghrib' },
  { key: 'isha', nameFr: 'Icha', nameAr: 'العشاء', nameEn: 'Isha' },
];

// Identifiants des méthodes AlAdhan. Indexé par chaîne : une clé absente de cette table n'est PAS
// comparée à une autre méthode (avant, elle retombait silencieusement sur MWL -> fausses divergences).
const ALADHAN_METHOD_IDS: Record<string, number> = {
  Jafari: 0,
  Karachi: 1,
  NorthAmerica: 2,
  MuslimWorldLeague: 3,
  UmmAlQura: 4,
  Egyptian: 5,
  Tehran: 7,
  GulfRegion: 8,
  Kuwait: 9,
  Qatar: 10,
  Singapore: 11,
  UOIF: 12,
  Turkey: 13,
  Russia: 14,
  MoonsightingCommittee: 15,
  Dubai: 16,
  JAKIM: 17,
  Tunisia: 18,
  Algeria: 19,
  KEMENAG: 20,
  Morocco: 21,
  Lisbon: 22,
  Jordan: 23,
};

export function isMethodSupportedByAlAdhan(methodKey: CalculationMethodKey): boolean {
  return ALADHAN_METHOD_IDS[methodKey as string] !== undefined;
}

export function mapMethodKeyToAlAdhanId(methodKey: CalculationMethodKey): number {
  return ALADHAN_METHOD_IDS[methodKey as string] ?? 3; // MWL par défaut (voir isMethodSupportedByAlAdhan)
}

export function isValidTime(timeStr?: string): boolean {
  return !!timeStr && /^\d{1,2}:\d{2}$/.test(timeStr.trim());
}

export function parseHhMmToMinutes(timeStr: string): number {
  if (!isValidTime(timeStr)) return 0;
  const [h, m] = timeStr.trim().split(':');
  return (parseInt(h, 10) || 0) * 60 + (parseInt(m, 10) || 0);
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
  const c = timeStr.trim().replace(/\s*\(.*\)/, '').substring(0, 5);
  return isValidTime(c) ? c : '--:--';
}

/** Requête + lecture du JSON sous le même délai (le délai couvrait seulement les en-têtes). */
async function fetchJson(url: string, timeoutMs = 5000): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } finally {
    clearTimeout(timer);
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

/** Compare les horaires locaux aux horaires en ligne. Les prières sans heure valide sont ignorées. */
function buildComparison(
  localTimings: Record<PrayerKey, string>,
  onlineTimings: AlAdhanPrayerTimings
): { differences: PrayerDiffItem[]; maxDiff: number; status: AlAdhanMatchStatus } {
  let maxDiff = 0;
  let comparableCount = 0;

  const differences: PrayerDiffItem[] = PRAYERS.map((item) => {
    const localVal = localTimings[item.key] || '--:--';
    const onlineVal = onlineTimings[item.key] || '--:--';
    const comparable = isValidTime(localVal) && isValidTime(onlineVal);
    const diff = comparable ? computeTimeDiffMinutes(localVal, onlineVal) : 0;
    if (comparable) {
      comparableCount++;
      if (Math.abs(diff) > maxDiff) maxDiff = Math.abs(diff);
    }
    return {
      key: item.key,
      nameFr: item.nameFr,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      localTime: localVal,
      onlineTime: onlineVal,
      diffMinutes: diff,
      comparable,
    };
  });

  let status: AlAdhanMatchStatus;
  if (comparableCount === 0) status = 'offline_fallback';
  else if (maxDiff === 0) status = 'exact_match';
  else if (maxDiff <= 2) status = 'slight_diff';
  else status = 'divergent';

  return { differences, maxDiff, status };
}

function buildOfflineResult(
  params: { lat: number; lon: number; cityName?: string; localTimings: Record<PrayerKey, string> },
  dateStr: string,
  serverMethodName: string,
  paramsKey: string
): AlAdhanVerificationResult {
  const differences: PrayerDiffItem[] = PRAYERS.map((item) => ({
    key: item.key,
    nameFr: item.nameFr,
    nameAr: item.nameAr,
    nameEn: item.nameEn,
    localTime: params.localTimings[item.key],
    onlineTime: '--:--',
    diffMinutes: 0,
    comparable: false,
  }));

  return {
    lastSyncTimestamp: Date.now(),
    dateStr,
    location: { lat: params.lat, lon: params.lon, cityName: params.cityName },
    status: 'offline_fallback',
    maxDiffMinutes: 0,
    serverMethodName,
    serverTimezone: 'Local',
    differences,
    onlineTimings: {
      fajr: params.localTimings.fajr,
      sunrise: params.localTimings.sunrise,
      dhuhr: params.localTimings.dhuhr,
      asr: params.localTimings.asr,
      maghrib: params.localTimings.maghrib,
      isha: params.localTimings.isha,
    },
    source: 'Mode hors-ligne autonome',
    fromCache: false,
    paramsKey,
  };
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
  /**
   * Fuseau IANA du lieu (ex. "Africa/Dakar"). Si fourni, l'API renvoie les heures dans ce fuseau :
   * `localTimings` doit être exprimé dans le MÊME fuseau (sinon les écarts se chiffrent en heures).
   */
  timezone?: string;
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

  const methodKey = params.methodKey || 'MuslimWorldLeague';
  const methodId = mapMethodKeyToAlAdhanId(methodKey);
  const school = params.madhabKey === 'hanafi' ? 1 : 0;
  const latAdj =
    params.highLatKey === 'seventhofthenight'
      ? 2
      : params.highLatKey === 'twilightangle'
        ? 3
        : 1;

  const offsets = params.offsets;
  // Ordre AlAdhan : Imsak, Fajr, Sunrise, Dhuhr, Asr, Maghrib, Sunset, Isha, Midnight
  const tuneStr = offsets
    ? `0,${offsets.fajr || 0},${offsets.sunrise || 0},${offsets.dhuhr || 0},${offsets.asr || 0},${offsets.maghrib || 0},0,${offsets.isha || 0},0`
    : '';

  const latStr = params.lat.toFixed(API_COORD_DECIMALS);
  const lonStr = params.lon.toFixed(API_COORD_DECIMALS);

  // Signature : un résultat en cache n'est réutilisé que pour la MÊME date, position et configuration
  const paramsKey = [dateStr, latStr, lonStr, methodId, school, latAdj, tuneStr, params.timezone || ''].join('|');

  // Méthode sans équivalent AlAdhan : pas de comparaison (elle serait faite contre une autre méthode)
  if (!isMethodSupportedByAlAdhan(methodKey)) {
    return buildOfflineResult(params, dateStr, 'Méthode non disponible sur AlAdhan', paramsKey);
  }

  const queryParts = [
    `latitude=${latStr}`,
    `longitude=${lonStr}`,
    `method=${methodId}`,
    `school=${school}`,
    `latitudeAdjustmentMethod=${latAdj}`,
  ];
  if (tuneStr) queryParts.push(`tune=${tuneStr}`);
  if (params.timezone) queryParts.push(`timezonestring=${encodeURIComponent(params.timezone)}`);

  const url = `https://api.aladhan.com/v1/timings/${dateStr}?${queryParts.join('&')}`;

  try {
    const json = await fetchJson(url, 5000);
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

      const { differences, maxDiff, status } = buildComparison(params.localTimings, onlineTimings);

      const result: AlAdhanVerificationResult = {
        lastSyncTimestamp: Date.now(),
        dateStr,
        location: { lat: params.lat, lon: params.lon, cityName: params.cityName },
        status,
        maxDiffMinutes: maxDiff,
        serverMethodName: json?.data?.meta?.method?.name || 'AlAdhan API',
        serverTimezone: json?.data?.meta?.timezone || 'Auto',
        differences,
        onlineTimings,
        source: 'API AlAdhan v1 (api.aladhan.com)',
        fromCache: false,
        paramsKey,
      };

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(result)).catch(() => { });
      return result;
    }
  } catch (e) {
    console.log('[aladhanSync] Network fetch failed, trying cache');
  }

  // Hors ligne : on réutilise la dernière réponse en ligne SEULEMENT si elle correspond exactement
  // à la requête (même date, position, méthode, réglages). Les écarts sont recalculés avec les
  // horaires locaux actuels (ceux du cache pouvaient dater d'un autre calcul).
  const cached = await getCachedAladhanPrayerVerification();
  if (cached && cached.paramsKey === paramsKey && cached.onlineTimings) {
    const { differences, maxDiff, status } = buildComparison(params.localTimings, cached.onlineTimings);
    return {
      ...cached,
      status,
      maxDiffMinutes: maxDiff,
      differences,
      fromCache: true,
    };
  }

  return buildOfflineResult(params, dateStr, 'Calcul astronomique local (Adhan)', paramsKey);
}