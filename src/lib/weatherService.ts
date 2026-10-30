import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSunUp } from './ephemeris';
import { DEFAULT_ATMOSPHERE, calculatePhysicalVisibilityMeters } from './astronomyPhysics';
import { utcOffsetSecondsAt, wallTimeToInstant } from './timeZoneUtils';
import { DEFAULT_LOCATION } from './defaultLocation';

export interface HourlyWeather {
  /** Heure murale du LIEU au format Open-Meteo ("2026-10-02T14:00"), sans fuseau. */
  time: string;
  /**
   * Instant réel (ms epoch UTC) du créneau. Prioritaire sur `time` quand il est présent :
   * c'est la seule valeur sans ambiguïté autour d'un changement d'heure (02:00 se produit deux fois).
   */
  timestampMs?: number;
  label: string;
  tempC: number;
  conditionCode: number;
  precipitationProbabilityPct: number;
  /** Précipitations (mm) du créneau ; pour « Maint. » : intensité courante en mm/h. */
  precipitationMm: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  isDay: boolean;
}

export type TemperatureUnit = 'C' | 'F';

export function convertTemperature(tempC: number, unit: TemperatureUnit): number {
  return unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
}

export function formatTemperature(tempC: number, unit: TemperatureUnit): string {
  return `${Math.round(convertTemperature(tempC, unit))}°${unit}`;
}

export interface DailyWeather {
  date: string;
  dayLabel: string;
  conditionCode: number;
  maxTempC: number;
  minTempC: number;
  precipitationProbabilityPct: number;
}

export interface CurrentWeather {
  tempC: number;
  feelsLikeC: number;
  description: string;
  conditionCode: number;
  humidity: number;
  windKph: number;
  windDirectionDeg: number;
  precipitationProbabilityPct: number;
  /** Intensité de précipitation courante en mm/h. */
  precipitationRateMmH: number;
  surfacePressureHpa: number;
  /** Pression ramenée au niveau de la mer, utile à la comparaison synoptique. */
  seaLevelPressureHpa?: number;
  cloudCoverPct: number;
  cloudCoverLowPct: number;
  cloudCoverMidPct: number;
  cloudCoverHighPct: number;
  visibilityM: number;
  directNormalIrradianceWm2: number;
  diffuseRadiationWm2: number;
  aerosolOpticalDepth: number;
  dustUgM3: number;
  /** Disponibilité de la donnée API; false signifie que la valeur numérique est un recours physique. */
  aodDataAvailable?: boolean;
  dustDataAvailable?: boolean;
  elevationM: number;
  isDay: boolean;
  cityName: string;
  dewPointC?: number;
  soilTemp0cmC?: number;
  temp850hPaC?: number;
  temp500hPaC?: number;
  temp200hPaC?: number;
  /** Vitesse du vent au niveau du courant-jet (jet stream) à 200 hPa en km/h */
  windSpeed200hPaKmh?: number;
  hourly: HourlyWeather[];
  daily: DailyWeather[];
  /** Horodatage (ms) de la récupération réseau — absent du repli simulé. */
  fetchedAt?: number;
  /** Position pour laquelle ces données ont été récupérées. */
  lat?: number;
  lon?: number;
  utcOffsetSeconds?: number;
  /** Fuseau IANA du lieu (ex. "Europe/Paris"), fourni par Open-Meteo : sert à gérer l'heure d'été. */
  timezone?: string;
  /**
   * true = repli SIMULÉ : aucune donnée réelle (ni réseau, ni cache utilisable).
   * L'interface doit afficher « données indisponibles » et non ces valeurs.
   */
  isSimulated?: boolean;
  /** true = servi depuis le cache après un échec réseau, et vieux de plus de STALE_AFTER_MS. */
  isStale?: boolean;
  /** Âge (ms) des données quand elles viennent du cache. */
  cacheAgeMs?: number;
}

/**
 * Traduit un code WMO Open-Meteo en code de type OpenWeatherMap + libellé français.
 * Le libellé des précipitations faibles est « Pluie fine » partout (jamais « Bruine »,
 * terme qui ne convient pas à tous les climats).
 * `cloudCover` : nébulosité estimée par le modèle (%), -1 ou undefined = inconnue (pas d'arbitrage).
 */
function wmoToOwm(
  wmo: number,
  isDay: boolean,
  cloudCover?: number
): { code: number; desc: string } {
  const cc = cloudCover ?? -1;

  if (wmo === 0) {
    // Nébulosité estimée de 12 à 28 % (1-2 octas) : le code WMO a sous-estimé
    if (cc >= 12 && cc <= 28) return { code: 801, desc: 'Peu nuageux' };
    if (cc > 28 && cc <= 50) return { code: 802, desc: isDay ? 'Éclaircies' : 'Partiellement nuageux' };
    if (cc > 50) return { code: 803, desc: 'Très nuageux' };
    return { code: 800, desc: isDay ? 'Ensoleillé' : 'Ciel dégagé' };
  }
  if (wmo === 1) {
    // WMO 1 = principalement dégagé (1 à 2 octas)
    if (cc > 50) return { code: 803, desc: 'Très nuageux' };
    if (cc > 28) return { code: 802, desc: isDay ? 'Éclaircies' : 'Partiellement nuageux' };
    return { code: 801, desc: 'Peu nuageux' };
  }
  if (wmo === 2) {
    // Partiellement nuageux : 25–69 %. Au-delà on affine.
    if (cc > 85) return { code: 804, desc: 'Couvert' };
    if (cc > 70) return { code: 803, desc: 'Très nuageux' };
    return { code: 802, desc: isDay ? 'Éclaircies' : 'Partiellement nuageux' };
  }
  if (wmo === 3) {
    // Couvert : théoriquement ≥ 87 %. Si la nébulosité connue est nettement inférieure (< 75 %),
    // on dégrade vers « Très nuageux ». La garde > 0 exclut le cas impossible cc = 0 avec WMO 3.
    if (cc > 0 && cc < 75) return { code: 803, desc: 'Très nuageux' };
    return { code: 804, desc: 'Couvert' };
  }
  if (wmo === 45 || wmo === 48) return { code: 741, desc: 'Brouillard' };
  if (wmo >= 51 && wmo <= 55) return { code: 300, desc: 'Pluie fine' };
  if (wmo === 56 || wmo === 57) return { code: 511, desc: 'Pluie fine verglaçante' };
  if (wmo >= 61 && wmo <= 65) return { code: 500, desc: 'Pluie' };
  if (wmo === 66 || wmo === 67) return { code: 511, desc: 'Pluie verglaçante' };
  if ((wmo >= 71 && wmo <= 77) || wmo === 85 || wmo === 86) return { code: 600, desc: 'Neige' };
  if (wmo === 80 || wmo === 81) return { code: 521, desc: 'Averses' };
  if (wmo === 82) return { code: 502, desc: 'Forte pluie' };
  if (wmo >= 95) return { code: 200, desc: 'Orage' };
  return { code: 800, desc: isDay ? 'Ensoleillé' : 'Ciel dégagé' };
}

/** Libellé français d'un code OWM (sert à régénérer la description d'un état de cache recalé). */
function descriptionFromOwmCode(code: number, isDay: boolean): string {
  if (code === 800) return isDay ? 'Ensoleillé' : 'Ciel dégagé';
  if (code === 801) return 'Peu nuageux';
  if (code === 802) return isDay ? 'Éclaircies' : 'Partiellement nuageux';
  if (code === 803) return 'Très nuageux';
  if (code === 804) return 'Couvert';
  if (code === 721) return 'Brume sèche';
  if (code === 761) return 'Poussière';
  if (code === 741) return 'Brouillard';
  if (code === 511) return 'Pluie verglaçante';
  if (code === 502) return 'Forte pluie';
  if (code === 521) return 'Averses';
  if (code >= 300 && code < 400) return 'Pluie fine';
  if (code >= 500 && code < 600) return 'Pluie';
  if (code >= 600 && code < 700) return 'Neige';
  if (code >= 200 && code < 300) return 'Orage';
  return isDay ? 'Ensoleillé' : 'Ciel dégagé';
}

// ───────────────────────── Seuils de précipitation ─────────────────────────
/**
 * Intensité courante (mm/h) à partir de laquelle on affiche de la pluie sans autre confirmation.
 * `current` est calculé sur des pas de 15 min : 0,1 mm sur 15 min = 0,4 mm/h, soit du bruit de modèle.
 */
export const MIN_RAIN_RATE_MMH = 0.5;

/** Intensité faible (mm/h) acceptée SI le modèle ou la probabilité confirment la pluie (et nébulosité suffisante). */
export const LOW_RAIN_RATE_MMH = 0.1;

/** Seuil horaire (mm) pour faire basculer un créneau annoncé sec vers la pluie. */
export const MIN_HOURLY_RAIN_MM = 0.5;

/** Cumul horaire (mm) en dessous duquel une pluie fine de modèle est une simple trace. */
export const TRACE_HOURLY_RAIN_MM = 0.1;

/** Nébulosité minimale (%) pour valider une pluie fine horaire de trace. */
export const MIN_HOURLY_RAIN_CLOUD_PCT = 25;

/** Probabilité (%) à partir de laquelle une pluie de trace est confirmée. */
export const MIN_HOURLY_RAIN_POP_PCT = 50;

/** Probabilité (%) en dessous de laquelle une pluie / un orage annoncé sans signal du modèle est suspect. */
export const LOW_POP_PCT = 40;

/** Nébulosité minimale (%) pour accepter une pluie faible sur le créneau courant. */
export const MIN_CURRENT_RAIN_CLOUD_PCT = 40;

/** Plancher de probabilité (%) affiché sur « Maint. » quand il pleut effectivement. */
export const RAINING_NOW_MIN_POP_PCT = 60;

/** Au-dessous de cette intensité (mm/h), un code orage non confirmé est un faux positif convectif. */
const FALSE_THUNDER_MAX_MMH = 1.5;

const RAIN_RATE_MMH = 1.0;
const HEAVY_RAIN_RATE_MMH = 7.6;
/** Neige (cm/h) : faible < 0,5 ; modérée 0,5–2 ; forte ≥ 2. */
const MODERATE_SNOW_CMH = 0.5;
const HEAVY_SNOW_CMH = 2.0;

/** Source unique de vérité « il pleut » (carte, bannière, icônes). */
export function isRainingWeather(
  w?: Pick<CurrentWeather, 'conditionCode' | 'precipitationRateMmH'> | null
): boolean {
  if (!w) return false;
  const c = w.conditionCode ?? 800;
  return (c >= 200 && c < 600) || (w.precipitationRateMmH ?? 0) >= MIN_RAIN_RATE_MMH;
}

/**
 * Code WMO cohérent avec une précipitation que le modèle n'a pas reflétée dans son code ciel.
 * `snowCmH` > 0 : la précipitation tombe en neige (Open-Meteo `snowfall`, cm/h) → codes 71/73/75.
 */
function precipitationToWmo(rateMmH: number, hasShowers: boolean, snowCmH: number = 0): number {
  if (snowCmH > 0) {
    if (snowCmH >= HEAVY_SNOW_CMH) return 75;
    if (snowCmH >= MODERATE_SNOW_CMH) return 73;
    return 71;
  }
  if (rateMmH >= HEAVY_RAIN_RATE_MMH) return 82;   // forte pluie (prioritaire sur « averses »)
  if (hasShowers) return 80;                       // averses
  if (rateMmH >= RAIN_RATE_MMH) return 61;         // pluie
  return 51;                                       // pluie fine
}

export interface HourlyWmoInput {
  rawHourlyWmo: number;
  precipMm: number;
  snowCm?: number;
  cloudCoverPct?: number | null;
  popPct?: number | null;
}

/**
 * Cohérence du code WMO d'un créneau horaire :
 * - orage (≥ 95) sans pluie au sol et faible probabilité : faux positif convectif → rétrogradé ;
 * - pluie fine du modèle (51..67) à l'état de trace, sous ciel presque dégagé et probabilité faible → ciel clair ;
 * - ciel annoncé sec (< 50) avec précipitations avérées (≥ 0,5 mm) ou neige → pluie / neige.
 */
export function resolveHourlyWmo(i: HourlyWmoInput): number {
  let wmo = i.rawHourlyWmo;
  const precip = i.precipMm;
  const snow = i.snowCm ?? 0;
  const cloud = i.cloudCoverPct;
  const pop = i.popPct;

  if (wmo >= 95 && precip < FALSE_THUNDER_MAX_MMH && (pop ?? 0) < LOW_POP_PCT) {
    wmo = precip >= MIN_HOURLY_RAIN_MM ? precipitationToWmo(precip, false, snow) : 3;
  }

  if (
    wmo >= 51 &&
    wmo <= 67 &&
    precip < TRACE_HOURLY_RAIN_MM &&
    (cloud ?? 100) < MIN_HOURLY_RAIN_CLOUD_PCT &&
    (pop ?? 0) < MIN_HOURLY_RAIN_POP_PCT
  ) {
    wmo = (cloud ?? 0) >= 12 ? 1 : 0;
  }

  if ((precip >= MIN_HOURLY_RAIN_MM || snow > 0) && wmo < 50) {
    wmo = precipitationToWmo(precip, false, snow);
  }

  return wmo;
}

export interface CurrentWmoInput {
  rawWmo: number;
  currentHourlyWmo: number | null;
  curAmount: number;
  curRateMmH: number;
  curShowers: number;
  curSnowCmH: number;
  /** Probabilité de précipitation du créneau courant ; undefined si l'API ne la fournit pas. */
  popNow?: number;
  /** Nébulosité courante (%) ; undefined si inconnue. */
  cloudNow?: number;
}

/**
 * Fonction pure : cohérence entre le code WMO brut du créneau courant et les précipitations effectives.
 * - rétrograde les faux orages convectifs sans pluie au sol (< 1,5 mm/h) ;
 * - promeut un ciel annoncé sec vers pluie fine / pluie / neige si la pluie est avérée ;
 * - déclasse une pluie annoncée sans précipitation modélisée et avec une faible probabilité.
 */
export function resolveCurrentWmo(i: CurrentWmoInput): { wmo: number; rainingNow: boolean } {
  let curWmo = i.rawWmo;

  // Détection de pluie :
  // - intensité >= 0,5 mm/h : pluie certaine ;
  // - OU intensité faible (>= 0,1 mm/h) sous ciel suffisamment nuageux (>= 40 %),
  //   confirmée par un code pluie du modèle (51..67, 80..82) ou par une probabilité >= 50 %.
  const modelSaysRain =
    (i.rawWmo >= 51 && i.rawWmo <= 67) || (i.rawWmo >= 80 && i.rawWmo <= 82);
  const cloudOk = (i.cloudNow ?? 100) >= MIN_CURRENT_RAIN_CLOUD_PCT;
  const rainingNow =
    i.curRateMmH >= MIN_RAIN_RATE_MMH ||
    (i.curRateMmH >= LOW_RAIN_RATE_MMH && cloudOk && (modelSaysRain || (i.popNow ?? 0) >= MIN_HOURLY_RAIN_POP_PCT));

  // 1. Orage (WMO >= 95) : les modèles convectifs (ex. ICON) génèrent parfois un diagnostic d'orage
  // dans les masses d'air tropicales humides alors qu'au sol il ne tombe qu'une pluie fine.
  // Si la prévision horaire de l'heure en cours ne confirme pas l'orage, on réaligne le code.
  if (curWmo >= 95) {
    const isThunderstormConfirmed =
      (i.currentHourlyWmo !== null && i.currentHourlyWmo >= 95) || i.curRateMmH >= FALSE_THUNDER_MAX_MMH;
    if (!isThunderstormConfirmed) {
      if (i.currentHourlyWmo !== null && i.currentHourlyWmo >= 50) {
        curWmo = i.currentHourlyWmo;
      } else if (rainingNow) {
        curWmo = precipitationToWmo(i.curRateMmH, i.curShowers > 0, i.curSnowCmH);
      } else if (i.currentHourlyWmo !== null) {
        curWmo = i.currentHourlyWmo;
      } else {
        curWmo = 3;
      }
    }
  }

  // 2. Code ciel resté à 0–3 (ou brouillard) alors qu'il pleut : pluie fine / pluie / averses / forte pluie,
  // ou NEIGE quand elle tombe sous forme de neige. NB : valeurs de MODÈLE, pas de station.
  if (rainingNow && curWmo < 50) {
    curWmo = precipitationToWmo(i.curRateMmH, i.curShowers > 0, i.curSnowCmH);
  }

  // 3. Pluie annoncée sans précipitation modélisée et avec faible probabilité : déclassement.
  if (
    !rainingNow &&
    i.curAmount === 0 &&
    (i.popNow ?? 100) < LOW_POP_PCT &&
    ((curWmo >= 51 && curWmo <= 67) || (curWmo >= 80 && curWmo <= 82))
  ) {
    curWmo = i.currentHourlyWmo !== null && i.currentHourlyWmo < 50 ? i.currentHourlyWmo : 3;
  }

  return { wmo: curWmo, rainingNow };
}

const DAY_NAMES = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const WEATHER_CACHE_KEY = 'WALASR_WEATHER_CACHE';
const CACHE_MAX_AGE_MS = 12 * 3600 * 1000; // au-delà : mieux vaut le repli que des données périmées
export const STALE_AFTER_MS = 2 * 3600 * 1000;    // au-delà : le cache est signalé « périmé » (isStale)
const CACHE_MAX_DEG = 0.25;                // ~25 km : même lieu
const memoryWeatherCacheMap = new Map<string, CurrentWeather>();

const getLocCacheKey = (lat: number, lon: number): string =>
  `WALASR_WEATHER_CACHE_${lat.toFixed(2)}_${lon.toFixed(2)}`;

function getUsableMemoryCache(lat: number, lon: number): CurrentWeather | null {
  let best: CurrentWeather | null = null;
  let bestDist = Infinity;
  for (const cached of memoryWeatherCacheMap.values()) {
    if (!isCacheUsable(cached, lat, lon)) continue;
    // Le plus proche (et non le premier trouvé)
    const d = Math.abs((cached.lat as number) - lat) + Math.abs((cached.lon as number) - lon);
    if (d < bestDist) {
      best = cached;
      bestDist = d;
    }
  }
  return best;
}

/** Nombre fini ou null (jamais de valeur inventée). */
function finite(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Nombre arrondi ou undefined (champ optionnel). */
function roundOrUndefined(v: unknown): number | undefined {
  const n = finite(v);
  return n !== null ? Math.round(n) : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isHourlyWeatherRecord(value: unknown): value is HourlyWeather {
  if (!isRecord(value)) return false;
  return (
    typeof value.time === 'string' &&
    typeof value.label === 'string' &&
    typeof value.tempC === 'number' &&
    typeof value.conditionCode === 'number' &&
    typeof value.precipitationProbabilityPct === 'number' &&
    typeof value.precipitationMm === 'number' &&
    typeof value.humidityPct === 'number' &&
    typeof value.windSpeedKmh === 'number' &&
    typeof value.windDirectionDeg === 'number' &&
    typeof value.isDay === 'boolean'
  );
}

function isDailyWeatherRecord(value: unknown): value is DailyWeather {
  if (!isRecord(value)) return false;
  return (
    typeof value.date === 'string' &&
    typeof value.dayLabel === 'string' &&
    typeof value.conditionCode === 'number' &&
    typeof value.maxTempC === 'number' &&
    typeof value.minTempC === 'number' &&
    typeof value.precipitationProbabilityPct === 'number'
  );
}

function isCurrentWeatherRecord(
  value: Record<string, unknown>
): value is Record<string, unknown> & CurrentWeather {
  const numericFields = [
    'tempC', 'feelsLikeC', 'conditionCode', 'humidity', 'windKph', 'windDirectionDeg',
    'precipitationProbabilityPct', 'precipitationRateMmH', 'surfacePressureHpa',
    'cloudCoverPct', 'cloudCoverLowPct', 'cloudCoverMidPct', 'cloudCoverHighPct',
    'visibilityM', 'directNormalIrradianceWm2', 'diffuseRadiationWm2',
    'aerosolOpticalDepth', 'dustUgM3', 'elevationM',
  ];
  const optionalNumericFields = ['seaLevelPressureHpa'];
  const optionalBooleanFields = ['aodDataAvailable', 'dustDataAvailable'];
  return (
    numericFields.every((field) => typeof value[field] === 'number' && Number.isFinite(value[field])) &&
    optionalNumericFields.every((field) => value[field] === undefined || (typeof value[field] === 'number' && Number.isFinite(value[field]))) &&
    optionalBooleanFields.every((field) => value[field] === undefined || typeof value[field] === 'boolean') &&
    typeof value.description === 'string' &&
    typeof value.isDay === 'boolean' &&
    typeof value.cityName === 'string' &&
    typeof value.fetchedAt === 'number' &&
    typeof value.lat === 'number' &&
    typeof value.lon === 'number' &&
    Array.isArray(value.hourly) &&
    value.hourly.every(isHourlyWeatherRecord) &&
    Array.isArray(value.daily) &&
    value.daily.every(isDailyWeatherRecord)
  );
}

/**
 * Valide et normalise un état météo relu depuis AsyncStorage (rétro-compatible avec l'ancien champ
 * `precipitationMm`). Exportée : la bannière s'en sert pour n'accepter que des données valides.
 */
export function normalizeCachedWeather(value: unknown): CurrentWeather | null {
  if (!isRecord(value)) return null;
  const record = value;
  const legacyPrecipitation = finite(record.precipitationMm);
  const precipitationRateMmH = finite(record.precipitationRateMmH) ?? legacyPrecipitation;
  if (
    precipitationRateMmH === null ||
    typeof record.fetchedAt !== 'number' ||
    typeof record.lat !== 'number' ||
    typeof record.lon !== 'number' ||
    !Array.isArray(record.hourly) ||
    !Array.isArray(record.daily)
  ) {
    return null;
  }
  const normalized = {
    ...record,
    precipitationRateMmH,
    aodDataAvailable: record.aodDataAvailable === true,
    dustDataAvailable: record.dustDataAvailable === true,
  };
  return isCurrentWeatherRecord(normalized) ? normalized : null;
}

function isCacheUsable(c: CurrentWeather | null, lat: number, lon: number): c is CurrentWeather {
  if (!c || c.fetchedAt === undefined) return false;
  if (Date.now() - c.fetchedAt > CACHE_MAX_AGE_MS) return false;
  if (c.lat !== undefined && c.lon !== undefined) {
    return Math.abs(c.lat - lat) <= CACHE_MAX_DEG && Math.abs(c.lon - lon) <= CACHE_MAX_DEG;
  }
  return false;
}

async function fetchWithTimeout(url: string, timeoutMs: number = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * GET JSON avec une nouvelle tentative sur erreur réseau, 429 ou 5xx
 * (une 4xx autre que 429 est définitive : inutile de réessayer).
 */
async function fetchJsonWithRetry(url: string, timeoutMs: number = 10000, attempts: number = 2): Promise<any> {
  let lastErr: unknown = null;
  for (let a = 0; a < attempts; a++) {
    if (a > 0) await new Promise((r) => setTimeout(r, 1000));
    try {
      const res = await fetchWithTimeout(url, timeoutMs);
      if (res.ok) return await res.json();
      lastErr = new Error(`Open-Meteo HTTP ${res.status}`);
      if (res.status !== 429 && res.status < 500) break;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error('Open-Meteo unreachable');
}

/**
 * Convertit une heure murale du lieu ("2026-10-02T14:00", sans fuseau) en instant réel.
 * `new Date("2026-10-02T14:00")` l'interpréterait dans le fuseau de l'APPAREIL.
 *
 * Si `timeZone` (IANA) est fourni, le décalage est calculé À CET INSTANT : l'heure d'été est donc
 * correcte sur toute la fenêtre de prévision (Open-Meteo ne donne qu'un décalage, celui de maintenant).
 * Sans `timeZone`, on applique `utcOffsetSeconds` tel quel (comportement historique).
 */
export function parseLocalIso(iso: string, utcOffsetSeconds: number, timeZone?: string | null): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  if (!m) return new Date(iso);
  if (timeZone) {
    return wallTimeToInstant(+m[1], +m[2], +m[3], +m[4], +m[5], timeZone, utcOffsetSeconds);
  }
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - utcOffsetSeconds * 1000);
}

/**
 * Recalcule dynamiquement la tranche glissante des 24 prochaines heures en temps réel à partir de `now`,
 * évitant tout décalage d'affichage au passage d'une nouvelle heure ou de minuit.
 * `timeZone` (IANA, ex. CurrentWeather.timezone) active la gestion de l'heure d'été.
 *
 * `currentWeather` n'est appliqué au premier créneau (« Maint. ») que s'il correspond à l'heure en cours :
 * passer les valeurs de l'état météo courant (déjà recalé si l'état vient du cache).
 */
export function getActive24hForecast(
  hourly: HourlyWeather[],
  now: Date,
  utcOffsetSeconds: number = 0,
  currentWeather?: {
    tempC?: number;
    conditionCode?: number;
    isDay?: boolean;
    rainingNow?: boolean;
    humidity?: number;
    windKph?: number;
  },
  timeZone?: string | null
): HourlyWeather[] {
  if (!hourly || hourly.length === 0) return [];

  const nowMs = now.getTime();
  const startOf = (h: HourlyWeather) =>
    h.timestampMs ?? parseLocalIso(h.time, utcOffsetSeconds, timeZone).getTime();

  // Trouve l'index de l'heure en cours : créneau [tMs, tMs + 3600000[
  let startIdx = hourly.findIndex((h) => {
    const tMs = startOf(h);
    return tMs <= nowMs && tMs + 3600000 > nowMs;
  });

  if (startIdx < 0) {
    // Repli : première heure dont la fin est après maintenant
    startIdx = hourly.findIndex((h) => startOf(h) > nowMs - 3600000);
  }
  // Toutes les heures sont passées : ne pas afficher des données d'hier comme « Maint. »
  if (startIdx < 0) return [];

  const slice = hourly.slice(startIdx, startIdx + 24);
  return slice.map((item, idx) => {
    const isMaint = idx === 0;
    const hourLabel = isMaint ? 'Maint.' : `${item.time.slice(11, 13)}:00`;
    return {
      ...item,
      label: hourLabel,
      tempC: isMaint && currentWeather?.tempC != null ? currentWeather.tempC : item.tempC,
      conditionCode: isMaint && currentWeather?.conditionCode != null ? currentWeather.conditionCode : item.conditionCode,
      isDay: isMaint && currentWeather?.isDay != null ? currentWeather.isDay : item.isDay,
      precipitationProbabilityPct: isMaint && currentWeather?.rainingNow
        ? Math.max(RAINING_NOW_MIN_POP_PCT, item.precipitationProbabilityPct)
        : item.precipitationProbabilityPct,
      humidityPct:
        isMaint && currentWeather?.humidity != null ? currentWeather.humidity : item.humidityPct,
      windSpeedKmh:
        isMaint && currentWeather?.windKph != null ? currentWeather.windKph : item.windSpeedKmh,
    };
  });
}

/** AOD & poussières (CAMS); les indicateurs empêchent de confondre les valeurs de recours avec des données API. */
async function fetchAirQuality(lat: number, lon: number): Promise<{
  aod: number;
  dust: number;
  aodDataAvailable: boolean;
  dustDataAvailable: boolean;
}> {
  let aod: number = DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
  let dust: number = DEFAULT_ATMOSPHERE.dustUgM3;
  let aodDataAvailable = false;
  let dustDataAvailable = false;
  try {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm10,dust,aerosol_optical_depth&timezone=auto`;
    const aqRes = await fetchWithTimeout(aqUrl, 3500);
    if (aqRes && aqRes.ok) {
      const aqData = await aqRes.json();
      const a = finite(aqData.current?.aerosol_optical_depth);
      const d = finite(aqData.current?.dust);
      if (a !== null) {
        aod = a;
        aodDataAvailable = true;
      }
      if (d !== null) {
        dust = d;
        dustDataAvailable = true;
      }
    } else {
      throw new Error(`Open-Meteo air-quality HTTP ${aqRes?.status ?? 'unavailable'}`);
    }
  } catch (error) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[weatherService] Air-quality data unavailable:', error);
    }
  }
  return { aod, dust, aodDataAvailable, dustDataAvailable };
}

/**
 * Recale un état servi depuis le cache : valeurs « courantes » reprises du créneau horaire de MAINTENANT
 * (au lieu de l'état figé au moment de la récupération), libellé régénéré, jours passés retirés et
 * étiquette « Auj. » recalculée.
 */
function refreshCached(c: CurrentWeather, lat: number, lon: number, cityName: string): CurrentWeather {
  const nowMs = Date.now();
  const age = c.fetchedAt !== undefined ? nowMs - c.fetchedAt : undefined;
  const isDay = isSunUp(lat, lon, new Date(nowMs));

  const slot = c.hourly.find(
    (h) => h.timestampMs !== undefined && h.timestampMs <= nowMs && h.timestampMs + 3600000 > nowMs
  );
  // Le premier créneau du cache est déjà « Maint. » à l'heure de la récupération : on ne recale que si l'heure a changé.
  const useSlot = !!slot && slot.timestampMs !== c.hourly[0]?.timestampMs;

  const offsetNow = utcOffsetSecondsAt(c.timezone, nowMs, c.utcOffsetSeconds ?? 0);
  const todayWall = new Date(nowMs + offsetNow * 1000).toISOString().slice(0, 10);
  const relabeled = c.daily
    .filter((d) => d.date >= todayWall)
    .map((d) => ({
      ...d,
      dayLabel: d.date === todayWall ? 'Auj.' : DAY_NAMES[new Date(d.date + 'T12:00:00Z').getUTCDay()] || 'Jour',
    }));

  const overrides: Partial<CurrentWeather> = useSlot && slot
    ? {
      tempC: slot.tempC,
      feelsLikeC: Math.round(slot.tempC + (c.feelsLikeC - c.tempC)),
      conditionCode: slot.conditionCode,
      description: descriptionFromOwmCode(slot.conditionCode, isDay),
      humidity: slot.humidityPct,
      windKph: slot.windSpeedKmh,
      windDirectionDeg: slot.windDirectionDeg,
      precipitationProbabilityPct: slot.precipitationProbabilityPct,
      precipitationRateMmH: slot.precipitationMm,
    }
    : {};

  return {
    ...c,
    ...overrides,
    daily: relabeled.length > 0 ? relabeled : c.daily,
    isDay,
    cityName,
    cacheAgeMs: age,
    isStale: age !== undefined && age > STALE_AFTER_MS,
  };
}

/**
 * Repli quand ni le réseau ni un cache utilisable ne sont disponibles.
 *
 * ⚠️ AUCUNE donnée météo réelle : les valeurs sont neutres et IDENTIQUES partout.
 * `isSimulated: true` et la description « Données indisponibles » signalent qu'il ne faut pas les
 * présenter comme une météo (l'interface doit tester `isSimulated`).
 * Les heures sont des heures murales du LIEU (fuseau du dernier cache proche, sinon lon/15).
 */
function generateFallbackForecast(lat: number, lon: number, cityName: string): CurrentWeather {
  const now = new Date();
  const known = getUsableMemoryCache(lat, lon);
  const nearKnown =
    known &&
    known.lat !== undefined &&
    known.lon !== undefined &&
    known.utcOffsetSeconds !== undefined &&
    Math.abs(known.lat - lat) <= 2 &&
    Math.abs(known.lon - lon) <= 2;
  const timezone = nearKnown ? known!.timezone : undefined;
  const baseOffset = nearKnown ? (known!.utcOffsetSeconds as number) : Math.round(lon / 15) * 3600;
  const offsetAt = (ms: number) => utcOffsetSecondsAt(timezone, ms, baseOffset);

  const isDay = isSunUp(lat, lon, now);
  const off0 = offsetAt(now.getTime());
  const startMs = Math.floor((now.getTime() + off0 * 1000) / 3600000) * 3600000 - off0 * 1000;

  const hourly: HourlyWeather[] = [];
  for (let i = 0; i < 48; i++) {
    const ms = startMs + i * 3600000;
    const wall = new Date(ms + offsetAt(ms) * 1000).toISOString().slice(0, 16); // "2026-10-21T14:00"
    hourly.push({
      time: wall,
      timestampMs: ms,
      label: i === 0 ? 'Maint.' : `${wall.slice(11, 13)}:00`,
      tempC: 25,
      conditionCode: 800,
      precipitationProbabilityPct: 0,
      precipitationMm: 0,
      humidityPct: DEFAULT_ATMOSPHERE.humidityPct,
      windSpeedKmh: 0,
      windDirectionDeg: 0,
      isDay: isSunUp(lat, lon, new Date(ms)),
    });
  }
  const daily: DailyWeather[] = [];
  for (let i = 0; i < 7; i++) {
    const wallDay = new Date(now.getTime() + off0 * 1000 + i * 86400000);
    daily.push({
      date: wallDay.toISOString().split('T')[0],
      dayLabel: i === 0 ? 'Auj.' : DAY_NAMES[wallDay.getUTCDay()] || 'Jour',
      conditionCode: 800,
      maxTempC: 25,
      minTempC: 25,
      precipitationProbabilityPct: 0,
    });
  }

  const fallbackVisibility = calculatePhysicalVisibilityMeters(
    null,
    DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
    DEFAULT_ATMOSPHERE.dustUgM3,
    DEFAULT_ATMOSPHERE.humidityPct,
    800
  );

  return {
    tempC: 25,
    feelsLikeC: 25,
    description: 'Données indisponibles',
    conditionCode: 800,
    humidity: DEFAULT_ATMOSPHERE.humidityPct,
    windKph: 0,
    windDirectionDeg: 0,
    precipitationProbabilityPct: 0,
    precipitationRateMmH: 0,
    surfacePressureHpa: Math.round(DEFAULT_ATMOSPHERE.pressureHpa),
    cloudCoverPct: 0,
    cloudCoverLowPct: 0,
    cloudCoverMidPct: 0,
    cloudCoverHighPct: 0,
    visibilityM: fallbackVisibility,
    directNormalIrradianceWm2: 0,
    diffuseRadiationWm2: 0,
    aerosolOpticalDepth: DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
    dustUgM3: DEFAULT_ATMOSPHERE.dustUgM3,
    aodDataAvailable: false,
    dustDataAvailable: false,
    elevationM: 0,
    isDay,
    hourly,
    daily,
    cityName,
    utcOffsetSeconds: off0,
    timezone,
    isSimulated: true,
    // fetchedAt volontairement absent : le repli simulé ne doit pas être traité comme un vrai cache réseau
    fetchedAt: undefined,
  };
}

export async function fetchCurrentWeather(
  lat: number = DEFAULT_LOCATION.lat,
  lon: number = DEFAULT_LOCATION.lon,
  cityName: string = DEFAULT_LOCATION.cityName,
  options?: { isolatedCache?: boolean },
): Promise<CurrentWeather> {
  try {
    // Qualité de l'air lancée EN PARALLÈLE de la prévision (ne bloque plus 3,5 s de plus)
    const airQualityPromise = fetchAirQuality(lat, lon);

    const atmosphericFields =
      'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,precipitation,rain,showers,snowfall,surface_pressure,pressure_msl,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,direct_normal_irradiance,diffuse_radiation,dew_point_2m,soil_temperature_0cm,temperature_850hPa,temperature_500hPa,temperature_200hPa,wind_speed_200hPa';
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&${atmosphericFields}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,snowfall,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,cloud_cover_mean&timezone=auto&timeformat=unixtime&forecast_days=7`;

    const data = await fetchJsonWithRetry(forecastUrl, 10000, 2);
    const { aod, dust, aodDataAvailable, dustDataAvailable } = await airQualityPromise;

    // Sans température ni code météo actuels, on n'invente rien : on laisse le cache / le repli signalé prendre le relais.
    const curTemp = finite(data.current?.temperature_2m);
    const rawWmo = finite(data.current?.weather_code);
    if (curTemp === null || rawWmo === null) {
      throw new Error('Open-Meteo: réponse sans conditions actuelles');
    }

    // Fuseau du lieu (IANA) et décalage de maintenant (secours si Intl est indisponible)
    const now = new Date();
    const timezone: string | undefined = typeof data.timezone === 'string' ? data.timezone : undefined;
    const utcOffsetSeconds: number =
      typeof data.utc_offset_seconds === 'number' ? data.utc_offset_seconds : -now.getTimezoneOffset() * 60;
    const parseTime = (iso: string) => parseLocalIso(iso, utcOffsetSeconds, timezone);

    // Séries horaires : créneau courant = premier créneau dont la fin est après maintenant
    const times: Array<number | string> = data.hourly?.time || [];
    const timeToMs = (t: number | string): number =>
      typeof t === 'number' ? t * 1000 : parseTime(String(t)).getTime();
    const currentHourIndex = times.findIndex((t) => timeToMs(t) > now.getTime() - 3600000);
    const startIdx = currentHourIndex >= 0 ? currentHourIndex : 0;
    const rawHourlyCodes: unknown[] = data.hourly?.weather_code || [];
    const currentHourlyWmo = finite(rawHourlyCodes[startIdx]);

    const isDay = isSunUp(lat, lon, now);
    const curRain = Number(data.current?.rain ?? 0);
    const curShowers = Number(data.current?.showers ?? 0);
    const curAmount = Math.max(Number(data.current?.precipitation ?? 0), curRain + curShowers);

    // `current` est calculé sur des pas de 15 min (interval = 900 s) : precipitation est la somme des
    // 15 dernières minutes, alors que hourly.precipitation est celle de l'heure précédente.
    // On convertit en mm/h (et cm/h pour la neige) pour tout comparer à la même échelle.
    const intervalSec = Number(data.current?.interval) > 0 ? Number(data.current.interval) : 900;
    const curRateMmH = curAmount * (3600 / intervalSec);
    const curSnowCmH = Number(data.current?.snowfall ?? 0) * (3600 / intervalSec);

    const popNow = roundOrUndefined(data.hourly?.precipitation_probability?.[startIdx]);
    const cloudNow = roundOrUndefined(data.current?.cloud_cover);

    const { wmo: curWmo, rainingNow } = resolveCurrentWmo({
      rawWmo,
      currentHourlyWmo,
      curAmount,
      curRateMmH,
      curShowers,
      curSnowCmH,
      popNow,
      cloudNow,
    });

    const humidityVal = Math.round(finite(data.current?.relative_humidity_2m) ?? DEFAULT_ATMOSPHERE.humidityPct);
    // -1 = nébulosité inconnue pour wmoToOwm (pas d'arbitrage) ; jamais exposé hors de ce calcul.
    const { code, desc } = wmoToOwm(curWmo, isDay, cloudNow ?? -1);

    // Visibilité physique calculée avec le code ciel D'ORIGINE (avant l'éventuelle étiquette « poussière »).
    const physicalVisibilityM = calculatePhysicalVisibilityMeters(
      finite(data.current?.visibility),
      aod,
      dust,
      humidityVal,
      code
    );

    // Poussière / brume sèche (harmattan, Sahara, Arabie…) : le code WMO du modèle ne la décrit pas.
    // Ciel « dégagé » ou nuageux + aérosols élevés + visibilité faible + air sec → on l'affiche
    // (OWM 721 brume sèche ; 761 poussière si la visibilité tombe sous 5 km).
    const isDusty =
      code >= 800 && code <= 804 &&
      (aod > 0.45 || dust > 50) &&
      physicalVisibilityM < 10000 &&
      humidityVal < 70;
    const finalCode = isDusty ? (physicalVisibilityM < 5000 ? 761 : 721) : code;
    const finalDesc = isDusty ? (physicalVisibilityM < 5000 ? 'Poussière' : 'Brume sèche') : desc;

    // Diagnostic (développement uniquement) : ligne [wx] + dernière réponse brute relisible après coup
    // via AsyncStorage.getItem('WALASR_WX_DEBUG').
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      AsyncStorage.setItem('WALASR_WX_DEBUG', JSON.stringify(data.current)).catch(() => { });
      console.log(
        `[wx] rawWmo=${rawWmo} curWmo=${curWmo} desc="${finalDesc}" curAmount=${curAmount.toFixed(2)}mm curRate=${curRateMmH.toFixed(2)}mm/h rainingNow=${rainingNow} popNow=${popNow ?? 'N/A'}% cloudNow=${cloudNow ?? 'N/A'}% hourlyWmo=${currentHourlyWmo ?? 'N/A'} interval=${intervalSec}s AOD=${aod.toFixed(2)} dust=${dust.toFixed(1)}µg vis=${Math.round(physicalVisibilityM / 1000)}km`
      );
    }

    // 1. Prévisions horaires (stockage étendu jusqu'à 72 h pour glissement dynamique temps réel)
    const hourly: HourlyWeather[] = [];
    const timeToWall = (t: number | string): string =>
      typeof t === 'number'
        ? new Date(t * 1000 + utcOffsetSecondsAt(timezone, t * 1000, utcOffsetSeconds) * 1000)
          .toISOString()
          .slice(0, 16)
        : String(t).slice(0, 16);
    const temps: unknown[] = data.hourly?.temperature_2m || [];
    const codes: unknown[] = rawHourlyCodes;
    const pops: unknown[] = data.hourly?.precipitation_probability || [];
    const precips: unknown[] = data.hourly?.precipitation || [];
    const snows: unknown[] = data.hourly?.snowfall || [];
    const humidities: unknown[] = data.hourly?.relative_humidity_2m || [];
    const windSpeeds: unknown[] = data.hourly?.wind_speed_10m || [];
    const windDirs: unknown[] = data.hourly?.wind_direction_10m || [];
    const hourlyCloudCovers: unknown[] = data.hourly?.cloud_cover || [];

    for (let i = startIdx; i < Math.min(startIdx + 72, times.length); i++) {
      const tMs = timeToMs(times[i]);
      const tIso = timeToWall(times[i]); // heure murale du lieu, avec le bon décalage à CET instant
      const isMaint = (i === startIdx);
      const hTemp = finite(temps[i]);
      if (!isMaint && hTemp === null) continue; // créneau sans température : on ne l'invente pas

      const hDate = new Date(tMs); // instant réel (heure d'été comprise)
      const hIsDay = isSunUp(lat, lon, hDate);
      const hPrecip = finite(precips[i]) ?? 0;
      const hSnow = finite(snows[i]) ?? 0;
      const hCloud = finite(hourlyCloudCovers[i]);
      const hPop = finite(pops[i]);

      // Pour « Maint. », on aligne rigoureusement avec la météo temps réel
      let hCode: number;
      if (isMaint) {
        hCode = finalCode;
      } else {
        const hWmo = resolveHourlyWmo({
          rawHourlyWmo: finite(codes[i]) ?? 0,
          precipMm: hPrecip,
          snowCm: hSnow,
          cloudCoverPct: hCloud,
          popPct: hPop,
        });
        hCode = wmoToOwm(hWmo, hIsDay, hCloud ?? -1).code;
      }

      const hourLabel = isMaint ? 'Maint.' : `${tIso.slice(11, 13)}:00`;

      hourly.push({
        time: tIso,
        timestampMs: tMs,
        label: hourLabel,
        tempC: isMaint ? Math.round(curTemp) : Math.round(hTemp as number),
        conditionCode: hCode,
        // Il pleut en ce moment : probabilité du modèle avec un plancher modéré
        precipitationProbabilityPct: isMaint && rainingNow
          ? Math.max(RAINING_NOW_MIN_POP_PCT, Math.round(hPop ?? 0))
          : Math.round(hPop ?? 0),
        // « Maint. » : intensité courante (mm/h) ; autres créneaux : cumul horaire
        precipitationMm: isMaint ? Number(curRateMmH.toFixed(1)) : Number(hPrecip.toFixed(1)),
        humidityPct: isMaint ? humidityVal : Math.round(finite(humidities[i]) ?? humidityVal),
        windSpeedKmh: isMaint
          ? Math.round(finite(data.current?.wind_speed_10m) ?? 0)
          : Math.round(finite(windSpeeds[i]) ?? 0),
        windDirectionDeg: isMaint
          ? Math.round(finite(data.current?.wind_direction_10m) ?? 0)
          : Math.round(finite(windDirs[i]) ?? 0),
        isDay: isMaint ? isDay : hIsDay,
      });
    }

    // 2. Prévisions quotidiennes 7 jours
    const daily: DailyWeather[] = [];
    // Jours : en unixtime, l'epoch est le minuit local (UTC) ; on y ajoute le décalage en vigueur à cet instant.
    const dTimesRaw: Array<number | string> = data.daily?.time || [];
    const dTimes: string[] = dTimesRaw.map((t) =>
      typeof t === 'number'
        ? new Date(t * 1000 + utcOffsetSecondsAt(timezone, t * 1000, utcOffsetSeconds) * 1000)
          .toISOString()
          .slice(0, 10)
        : String(t).slice(0, 10)
    );
    const dCodes: unknown[] = data.daily?.weather_code || [];
    const dMaxTemps: unknown[] = data.daily?.temperature_2m_max || [];
    const dMinTemps: unknown[] = data.daily?.temperature_2m_min || [];
    const dPops: unknown[] = data.daily?.precipitation_probability_max || [];
    const dCloudCovers: unknown[] = data.daily?.cloud_cover_mean || [];

    for (let i = 0; i < Math.min(7, dTimes.length); i++) {
      const dMax = finite(dMaxTemps[i]);
      const dMin = finite(dMinTemps[i]);
      if (dMax === null || dMin === null) continue; // jour sans températures : ignoré plutôt qu'inventé

      const dDate = new Date(dTimes[i] + 'T12:00:00Z');
      const dCode = wmoToOwm(finite(dCodes[i]) ?? 0, true, finite(dCloudCovers[i]) ?? -1).code;
      const dayLabel = i === 0 ? 'Auj.' : DAY_NAMES[dDate.getUTCDay()] || 'Jour';

      daily.push({
        date: dTimes[i],
        dayLabel,
        conditionCode: dCode,
        maxTempC: Math.round(dMax),
        minTempC: Math.round(dMin),
        precipitationProbabilityPct: Math.round(finite(dPops[i]) ?? 0),
      });
    }

    const result: CurrentWeather = {
      tempC: Math.round(curTemp),
      feelsLikeC: Math.round(finite(data.current?.apparent_temperature) ?? curTemp),
      description: finalDesc,
      conditionCode: finalCode,
      humidity: humidityVal,
      windKph: Math.round(finite(data.current?.wind_speed_10m) ?? 0),
      windDirectionDeg: Math.round(finite(data.current?.wind_direction_10m) ?? 0),
      // Mêmes valeurs que le créneau « Maint. » (sinon la carte pouvait afficher 5 % sous la pluie)
      precipitationProbabilityPct:
        hourly[0]?.precipitationProbabilityPct ?? Math.round(finite(data.hourly?.precipitation_probability?.[startIdx]) ?? 0),
      // mm/h (intensité), pas la quantité des 15 dernières minutes
      precipitationRateMmH: Number(curRateMmH.toFixed(1)),
      surfacePressureHpa: finite(data.current?.surface_pressure) ?? DEFAULT_ATMOSPHERE.pressureHpa,
      seaLevelPressureHpa: finite(data.current?.pressure_msl) ?? undefined,
      cloudCoverPct: Math.round(finite(data.current?.cloud_cover) ?? 0),
      cloudCoverLowPct: Math.round(finite(data.current?.cloud_cover_low) ?? 0),
      cloudCoverMidPct: Math.round(finite(data.current?.cloud_cover_mid) ?? 0),
      cloudCoverHighPct: Math.round(finite(data.current?.cloud_cover_high) ?? 0),
      visibilityM: physicalVisibilityM,
      directNormalIrradianceWm2: Math.round(finite(data.current?.direct_normal_irradiance) ?? 0),
      diffuseRadiationWm2: Math.round(finite(data.current?.diffuse_radiation) ?? 0),
      aerosolOpticalDepth: aod,
      dustUgM3: dust,
      aodDataAvailable,
      dustDataAvailable,
      elevationM: Math.round(finite(data.elevation) ?? 0),
      isDay,
      dewPointC: roundOrUndefined(data.current?.dew_point_2m),
      soilTemp0cmC: roundOrUndefined(data.current?.soil_temperature_0cm),
      temp850hPaC: roundOrUndefined(data.current?.temperature_850hPa),
      temp500hPaC: roundOrUndefined(data.current?.temperature_500hPa),
      temp200hPaC: roundOrUndefined(data.current?.temperature_200hPa),
      windSpeed200hPaKmh: roundOrUndefined(data.current?.wind_speed_200hPa),
      hourly,
      daily,
      cityName,
      fetchedAt: Date.now(),
      lat,
      lon,
      utcOffsetSeconds,
      timezone,
    };

    memoryWeatherCacheMap.set(`${lat.toFixed(2)}_${lon.toFixed(2)}`, result);
    const locKey = getLocCacheKey(lat, lon);
    AsyncStorage.setItem(locKey, JSON.stringify(result)).catch(() => { });
    // Un fetch isolé (ex. La Mecque en mode Kaaba) ne doit jamais écraser le cache de la position locale.
    if (!options?.isolatedCache) {
      AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(result)).catch(() => { });
    }
    return result;
  } catch (e) {
    console.log('[weatherService] Network fetch failed, serving cache:', e);

    const memCache = getUsableMemoryCache(lat, lon);
    if (memCache) {
      return refreshCached(memCache, lat, lon, cityName);
    }
    try {
      const locKey = getLocCacheKey(lat, lon);
      let raw = await AsyncStorage.getItem(locKey);
      if (!raw && !options?.isolatedCache) {
        raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
      }
      if (raw) {
        const cached = normalizeCachedWeather(JSON.parse(raw) as unknown);
        if (isCacheUsable(cached, lat, lon)) {
          memoryWeatherCacheMap.set(`${lat.toFixed(2)}_${lon.toFixed(2)}`, cached);
          return refreshCached(cached, lat, lon, cityName);
        }
      }
    } catch {
      // Ignorer l'erreur de lecture du cache
    }
    return generateFallbackForecast(lat, lon, cityName);
  }
}