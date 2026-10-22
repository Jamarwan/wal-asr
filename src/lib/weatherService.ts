import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSunUp } from './ephemeris';
import { DEFAULT_ATMOSPHERE, calculatePhysicalVisibilityMeters } from './astronomyPhysics';
import { utcOffsetSecondsAt, wallTimeToInstant } from './timeZoneUtils';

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
  /** Hourly precipitation amount in mm for this forecast slot. */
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
  /** Current precipitation rate in mm/h. */
  precipitationRateMmH: number;
  surfacePressureHpa: number;
  cloudCoverPct: number;
  cloudCoverLowPct: number;
  cloudCoverMidPct: number;
  cloudCoverHighPct: number;
  visibilityM: number;
  directNormalIrradianceWm2: number;
  diffuseRadiationWm2: number;
  aerosolOpticalDepth: number;
  dustUgM3: number;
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

function wmoToOwm(
  wmo: number,
  isDay: boolean,
  cloudCover?: number,
  lat?: number,
  tempC?: number
): { code: number; desc: string } {
  const cc = cloudCover ?? -1; // -1 = inconnu, pas d'arbitrage
  const isTropical = (lat !== undefined && Math.abs(lat) <= 30) || (tempC !== undefined && tempC >= 20);

  if (wmo === 0) {
    // Si la nébulosité réelle mesurée est de 12 à 28% (1-2 octas, FEW clouds), le modèle WMO a sous-estimé
    if (cc >= 12 && cc <= 28) return { code: 801, desc: 'Peu nuageux' };
    if (cc > 28 && cc <= 50) return { code: 802, desc: isDay ? 'Éclaircies' : 'Partiellement nuageux' };
    if (cc > 50) return { code: 803, desc: 'Très nuageux' };
    return { code: 800, desc: isDay ? 'Ensoleillé' : 'Ciel dégagé' };
  }
  if (wmo === 1) {
    // WMO 1 = Mainly clear / Few clouds (1 à 2 octas)
    if (cc > 50) return { code: 803, desc: 'Très nuageux' };
    if (cc > 28) return { code: 802, desc: isDay ? 'Éclaircies' : 'Partiellement nuageux' };
    return { code: 801, desc: 'Peu nuageux' };
  }
  if (wmo === 2) {
    // Partiellement nuageux / Éclaircies : 25–69 %. Au-delà on affine.
    if (cc > 85) return { code: 804, desc: 'Couvert' };
    if (cc > 70) return { code: 803, desc: 'Très nuageux' };
    return { code: 802, desc: isDay ? 'Éclaircies' : 'Partiellement nuageux' };
  }
  if (wmo === 3) {
    // Couvert : théoriquement ≥87 %. Si cloud_cover connu et nettement inférieur (< 75 %),
    // le modèle WMO diverge de la mesure → on dégrade vers Très nuageux.
    // La garde > 0 exclut le cas impossible cc=0 avec WMO 3.
    if (cc > 0 && cc < 75) return { code: 803, desc: 'Très nuageux' };
    return { code: 804, desc: 'Couvert' };
  }
  if (wmo === 45 || wmo === 48) return { code: 741, desc: 'Brouillard' };
  if (wmo >= 51 && wmo <= 55) return { code: 300, desc: isTropical ? 'Pluie fine' : 'Bruine' };
  if (wmo === 56 || wmo === 57) return { code: 300, desc: isTropical ? 'Pluie fine verglaçante' : 'Bruine verglaçante' };
  if (wmo >= 61 && wmo <= 65) return { code: 500, desc: 'Pluie' };
  if (wmo === 66 || wmo === 67) return { code: 500, desc: 'Pluie verglaçante' };
  if ((wmo >= 71 && wmo <= 77) || wmo === 85 || wmo === 86) return { code: 600, desc: 'Neige' };
  if (wmo === 80 || wmo === 81) return { code: 521, desc: 'Averses' };
  if (wmo === 82) return { code: 502, desc: 'Forte pluie' };
  if (wmo >= 95) return { code: 200, desc: 'Orage' };
  return { code: 800, desc: isDay ? 'Ensoleillé' : 'Ciel dégagé' };
}

/**
 * Seuils d'intensité en mm/h (courants et horaires sont ramenés à la même échelle).
 * 0,5 mm/h : en dessous, simple trace de modèle -> pas de pluie affichée.
 * 1 mm/h : bruine -> pluie ; 7,6 mm/h : pluie forte (seuil OMM).
 */
/** 0,5 mm/h : un seul pas de 0,1 mm sur 15 min (= 0,4 mm/h) est du bruit de modèle. */
export const MIN_RAIN_RATE_MMH = 0.5;

/** Source unique de vérité « il pleut » (carte, bannière, icônes). */
export function isRainingWeather(
  w?: Pick<CurrentWeather, 'conditionCode' | 'precipitationRateMmH'> | null
): boolean {
  if (!w) return false;
  const c = w.conditionCode ?? 800;
  return (c >= 200 && c < 600) || (w.precipitationRateMmH ?? 0) >= MIN_RAIN_RATE_MMH;
}
const RAIN_RATE_MMH = 1.0;
const HEAVY_RAIN_RATE_MMH = 7.6;
/** Neige (cm/h) : faible < 0,5 ; modérée 0,5–2 ; forte ≥ 2. */
const MODERATE_SNOW_CMH = 0.5;
const HEAVY_SNOW_CMH = 2.0;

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
  return 51;                                       // bruine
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
  for (const cached of memoryWeatherCacheMap.values()) {
    if (isCacheUsable(cached, lat, lon)) {
      return cached;
    }
  }
  return null;
}

/** Nombre fini ou null (jamais de valeur inventée). */
function finite(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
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
  return (
    numericFields.every((field) => typeof value[field] === 'number' && Number.isFinite(value[field])) &&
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

function normalizeCachedWeather(value: unknown): CurrentWeather | null {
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
  const normalized = { ...record, precipitationRateMmH };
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
    curRateMmH?: number;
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
    // Fallback : première heure dont la fin est après maintenant
    startIdx = hourly.findIndex((h) => startOf(h) > nowMs - 3600000);
  }
  if (startIdx < 0) startIdx = 0;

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
        ? Math.max(80, item.precipitationProbabilityPct)
        : item.precipitationProbabilityPct,
      humidityPct:
        isMaint && currentWeather?.humidity != null ? currentWeather.humidity : item.humidityPct,
      windSpeedKmh:
        isMaint && currentWeather?.windKph != null ? currentWeather.windKph : item.windSpeedKmh,
    };
  });
}

/** AOD & poussières (CAMS). Ne rejette jamais : renvoie les valeurs par défaut en cas d'échec. */
async function fetchAirQuality(lat: number, lon: number): Promise<{ aod: number; dust: number }> {
  let aod: number = DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
  let dust: number = DEFAULT_ATMOSPHERE.dustUgM3;
  try {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm10,dust,aerosol_optical_depth&timezone=auto`;
    const aqRes = await fetchWithTimeout(aqUrl, 3500);
    if (aqRes && aqRes.ok) {
      const aqData = await aqRes.json();
      const a = finite(aqData.current?.aerosol_optical_depth);
      const d = finite(aqData.current?.dust);
      if (a !== null) aod = a;
      if (d !== null) dust = d;
    }
  } catch {
    // valeurs par défaut
  }
  return { aod, dust };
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
  lat: number = 14.6937,
  lon: number = -17.4441,
  cityName: string = 'Dakar',
): Promise<CurrentWeather> {
  try {
    // Qualité de l'air lancée EN PARALLÈLE de la prévision (ne bloque plus 3,5 s de plus)
    const airQualityPromise = fetchAirQuality(lat, lon);

    const atmosphericFields =
      'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,precipitation,rain,showers,snowfall,surface_pressure,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,direct_normal_irradiance,diffuse_radiation,dew_point_2m,soil_temperature_0cm,temperature_850hPa,temperature_500hPa,temperature_200hPa,wind_speed_200hPa';
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&${atmosphericFields}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,snowfall,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,cloud_cover_mean&timezone=auto&timeformat=unixtime&forecast_days=7`;

    const data = await fetchJsonWithRetry(forecastUrl, 10000, 2);
    const { aod, dust } = await airQualityPromise;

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

    // Extraction préalable des séries horaires pour valider la cohérence physique du créneau actuel
    const times: Array<number | string> = data.hourly?.time || [];
    const timeToMs = (t: number | string): number =>
      typeof t === 'number' ? t * 1000 : parseTime(String(t)).getTime();
    const currentHourIndex = times.findIndex((t) => timeToMs(t) > now.getTime() - 3600000);
    const startIdx = currentHourIndex >= 0 ? currentHourIndex : 0;
    const rawHourlyCodes: unknown[] = data.hourly?.weather_code || [];
    const currentHourlyWmo = finite(rawHourlyCodes[startIdx]);

    const isDay = isSunUp(lat, lon, now);
    let curWmo = rawWmo;
    const curRain = Number(data.current?.rain ?? 0);
    const curShowers = Number(data.current?.showers ?? 0);
    const curAmount = Math.max(Number(data.current?.precipitation ?? 0), curRain + curShowers);

    // `current` est calculé sur des pas de 15 min (interval = 900 s) : precipitation est la somme des
    // 15 dernières minutes, alors que hourly.precipitation est celle de l'heure précédente.
    // On convertit en mm/h (et cm/h pour la neige) pour tout comparer à la même échelle.
    const intervalSec = Number(data.current?.interval) > 0 ? Number(data.current.interval) : 900;
    const curRateMmH = curAmount * (3600 / intervalSec);
    const curSnowCmH = Number(data.current?.snowfall ?? 0) * (3600 / intervalSec);
    const rainingNow = curRateMmH >= MIN_RAIN_RATE_MMH;

    // 1. Incohérence orage (WMO >= 95) :
    // Dans les modèles numériques (ex. ICON), un diagnostic d'orage est parfois généré
    // par paramétrisation thermique/convective (CAPE > 2000 J/kg) dans les masses d'air tropicales
    // humides, alors qu'au sol il ne tombe qu'une pluie fine ou des gouttes légères (< 1,5 mm/h).
    // Si la prévision horaire multi-modèle de l'heure en cours ne confirme pas d'orage (currentHourlyWmo < 95),
    // le code 95 est un faux positif évident en contradiction flagrante avec la réalité au sol et les heures suivantes.
    // On réaligne curWmo sur la prévision horaire consensus ou sur l'intensité réelle des précipitations.
    if (curWmo >= 95) {
      const isThunderstormConfirmed =
        (currentHourlyWmo !== null && currentHourlyWmo >= 95) || curRateMmH >= 1.5;
      if (!isThunderstormConfirmed) {
        if (currentHourlyWmo !== null && currentHourlyWmo >= 50) {
          curWmo = currentHourlyWmo;
        } else if (rainingNow) {
          curWmo = precipitationToWmo(curRateMmH, curShowers > 0, curSnowCmH);
        } else if (currentHourlyWmo !== null) {
          curWmo = currentHourlyWmo;
        } else {
          curWmo = 3;
        }
      }
    }

    // 2. Cohérence code ciel / précipitations : si le modèle donne des précipitations alors que son code ciel
    // est resté à 0–3 (ou brouillard), on bascule vers bruine / pluie fine / pluie / averses / forte pluie, ou
    // vers la NEIGE quand elle tombe sous forme de neige (froid : Montréal, Moscou, Oslo…).
    // NB : valeurs de MODÈLE, pas des mesures de station.
    if (rainingNow && curWmo < 50) {
      curWmo = precipitationToWmo(curRateMmH, curShowers > 0, curSnowCmH);
    }

    // 3. Bruine/pluie déclarée par le modèle sous le seuil effectif (< 0,5 mm/h) : on la déclasse.
    if (!rainingNow && ((curWmo >= 51 && curWmo <= 67) || (curWmo >= 80 && curWmo <= 82))) {
      curWmo = currentHourlyWmo !== null && currentHourlyWmo < 50 ? currentHourlyWmo : 3;
    }

    const humidityVal = Math.round(finite(data.current?.relative_humidity_2m) ?? DEFAULT_ATMOSPHERE.humidityPct);
    const curCloudCover = Math.round(finite(data.current?.cloud_cover) ?? -1);
    const { code, desc } = wmoToOwm(curWmo, isDay, curCloudCover, lat, curTemp);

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
      physicalVisibilityM < 10000 && // brume sèche : visibilité réduite (< 10 km) par des particules, air peu humide
      humidityVal < 70;
    const finalCode = isDusty ? (physicalVisibilityM < 5000 ? 761 : 721) : code;
    const finalDesc = isDusty ? (physicalVisibilityM < 5000 ? 'Poussière' : 'Brume sèche') : desc;

    // 1. Prévisions horaires (stockage étendu jusqu'à 72h pour glissement dynamique temps réel)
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
      let hWmo = finite(codes[i]) ?? 0;
      const hPrecip = finite(precips[i]) ?? 0;
      const hSnow = finite(snows[i]) ?? 0;

      // Pour « Maint. », on aligne rigoureusement avec la météo temps réel
      let hCode: number;
      if (isMaint) {
        hCode = finalCode;
      } else {
        if ((hPrecip >= MIN_RAIN_RATE_MMH || hSnow > 0) && hWmo < 50) {
          hWmo = precipitationToWmo(hPrecip, false, hSnow);
        }
        hCode = wmoToOwm(
          hWmo,
          hIsDay,
          finite(hourlyCloudCovers[i]) ?? -1,
          lat,
          typeof hTemp === 'number' ? hTemp : undefined
        ).code;
      }

      // Heure murale du lieu lue directement dans la chaîne ISO
      const hourLabel = isMaint ? 'Maint.' : `${tIso.slice(11, 13)}:00`;

      hourly.push({
        time: tIso,
        timestampMs: tMs,
        label: hourLabel,
        tempC: isMaint ? Math.round(curTemp) : Math.round(hTemp as number),
        conditionCode: hCode,
        // Il pleut en ce moment : probabilité du modèle avec plancher à 80 %
        precipitationProbabilityPct: isMaint && rainingNow
          ? Math.max(80, Math.round(finite(pops[i]) ?? 0))
          : Math.round(finite(pops[i]) ?? 0),
        precipitationMm: Number(hPrecip.toFixed(1)),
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
      const dCode = wmoToOwm(
        finite(dCodes[i]) ?? 0,
        true,
        finite(dCloudCovers[i]) ?? -1,
        lat,
        typeof dMax === 'number' ? dMax : undefined
      ).code;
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
        hourly[0]?.precipitationProbabilityPct ?? Math.round(finite(pops[startIdx]) ?? 0),
      // mm/h (intensité), pas la quantité des 15 dernières minutes
      precipitationRateMmH: Number(curRateMmH.toFixed(1)),
      surfacePressureHpa: Math.round(finite(data.current?.surface_pressure) ?? DEFAULT_ATMOSPHERE.pressureHpa),
      cloudCoverPct: Math.round(finite(data.current?.cloud_cover) ?? -1),
      cloudCoverLowPct: Math.round(finite(data.current?.cloud_cover_low) ?? 0),
      cloudCoverMidPct: Math.round(finite(data.current?.cloud_cover_mid) ?? 0),
      cloudCoverHighPct: Math.round(finite(data.current?.cloud_cover_high) ?? 0),
      visibilityM: physicalVisibilityM,
      directNormalIrradianceWm2: Math.round(finite(data.current?.direct_normal_irradiance) ?? 0),
      diffuseRadiationWm2: Math.round(finite(data.current?.diffuse_radiation) ?? 0),
      aerosolOpticalDepth: aod,
      dustUgM3: dust,
      elevationM: Math.round(finite(data.elevation) ?? 0),
      isDay,
      dewPointC: finite(data.current?.dew_point_2m) !== null ? Math.round(data.current.dew_point_2m) : undefined,
      soilTemp0cmC: finite(data.current?.soil_temperature_0cm) !== null ? Math.round(data.current.soil_temperature_0cm) : undefined,
      temp850hPaC: finite(data.current?.temperature_850hPa) !== null ? Math.round(data.current.temperature_850hPa) : undefined,
      temp500hPaC: finite(data.current?.temperature_500hPa) !== null ? Math.round(data.current.temperature_500hPa) : undefined,
      temp200hPaC: finite(data.current?.temperature_200hPa) !== null ? Math.round(data.current.temperature_200hPa) : undefined,
      windSpeed200hPaKmh: finite(data.current?.wind_speed_200hPa) !== null ? Math.round(data.current.wind_speed_200hPa) : undefined,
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
    AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(result)).catch(() => { });
    return result;
  } catch (e) {
    console.log('[weatherService] Network fetch failed, serving cache:', e);
    const refresh = (c: CurrentWeather): CurrentWeather => {
      const age = c.fetchedAt !== undefined ? Date.now() - c.fetchedAt : undefined;
      return {
        ...c,
        isDay: isSunUp(lat, lon, new Date()),
        cityName,
        cacheAgeMs: age,
        isStale: age !== undefined && age > STALE_AFTER_MS,
      };
    };

    const memCache = getUsableMemoryCache(lat, lon);
    if (memCache) {
      return refresh(memCache);
    }
    try {
      const locKey = getLocCacheKey(lat, lon);
      let raw = await AsyncStorage.getItem(locKey);
      if (!raw) {
        raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
      }
      if (raw) {
        const cached = normalizeCachedWeather(JSON.parse(raw) as unknown);
        if (isCacheUsable(cached, lat, lon)) {
          memoryWeatherCacheMap.set(`${lat.toFixed(2)}_${lon.toFixed(2)}`, cached);
          return refresh(cached);
        }
      }
    } catch {
      // Ignorer l'erreur de lecture du cache
    }
    return generateFallbackForecast(lat, lon, cityName);
  }
}