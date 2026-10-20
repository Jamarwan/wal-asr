import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSunUp } from './ephemeris';
import { DEFAULT_ATMOSPHERE, calculatePhysicalVisibilityMeters } from './astronomyPhysics';

export interface HourlyWeather {
  /** Heure murale du LIEU au format Open-Meteo ("2026-10-02T14:00"), sans fuseau. */
  time: string;
  label: string;
  tempC: number;
  conditionCode: number;
  precipitationProbabilityPct: number;
  precipitationMm: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  isDay: boolean;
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
  precipitationMm: number;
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
  hourly: HourlyWeather[];
  daily: DailyWeather[];
  /** Horodatage (ms) de la récupération réseau — absent du repli simulé. */
  fetchedAt?: number;
  /** Position pour laquelle ces données ont été récupérées. */
  lat?: number;
  lon?: number;
  utcOffsetSeconds?: number;
}

/**
 * Détermine si le lieu ou les conditions météorologiques correspondent à un climat
 * tropical, sub-tropical ou chaud (ex. Dakar, Afrique subsaharienne, Maghreb estival,
 * Moyen-Orient, Golfe, Asie du Sud, Antilles, etc.) par opposition aux climats
 * tempérés océaniques ou froids (ex. Europe de l'Ouest/Nord, Canada).
 *
 * En zone tropicale / chaude (|lat| <= 30° ou temp >= 22°C) :
 * - WMO 51–55 est décrit comme « Pluie fine » (gouttes de pluie par coalescence chaude),
 *   car le phénomène de « Bruine » (stratus maritime frais d'Europe avec gouttelettes < 0.5 mm)
 *   n'existe pas dans ces atmosphères chaudes.
 * - En cas de visibilité réduite avec air sec ou poussiéreux (Harmattan, brume sèche),
 *   le terme approprié est « Brume de poussière » ou « Brume de sable » plutôt que « Brouillard ».
 *
 * En zone tempérée / froide (ex. Europe, Amérique du Nord en hiver/printemps) :
 * - WMO 51–55 conserve son terme météorologique officiel : « Bruine ».
 */
export function isWarmOrTropicalLocation(lat?: number, tempC?: number): boolean {
  if (lat !== undefined && Number.isFinite(lat)) {
    // Ceinture tropicale et sub-tropicale (|lat| <= 30°) : Afrique subsaharienne, Maghreb sud, Golfe, etc.
    if (Math.abs(lat) <= 30) return true;
    // Zone tempérée (|lat| > 30°) uniquement en période chaude (température >= 22°C)
    if (tempC !== undefined && Number.isFinite(tempC) && tempC >= 22) return true;
    return false;
  }
  if (tempC !== undefined && Number.isFinite(tempC)) {
    return tempC >= 20;
  }
  return false;
}

function wmoToOwm(
  wmo: number,
  isDay: boolean,
  cloudCover?: number,
  lat?: number,
  tempC?: number,
  humidity?: number,
  dustUgM3?: number
): { code: number; desc: string } {
  const cc = cloudCover ?? -1; // -1 = inconnu, pas d'arbitrage
  const isWarm = isWarmOrTropicalLocation(lat, tempC);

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
  if (wmo === 45 || wmo === 48) {
    // Si l'air est sec (humidité < 72 %) et chargé en poussières dans une zone chaude/aride (ex. Dakar / Sahel)
    const isDustHaze = (dustUgM3 !== undefined && dustUgM3 > 50) || (humidity !== undefined && humidity < 72 && isWarm);
    if (isDustHaze) {
      return { code: 761, desc: 'Brume de poussière' };
    }
    return { code: 741, desc: 'Brouillard' };
  }
  if (wmo >= 51 && wmo <= 55) {
    const desc = isWarm ? 'Pluie fine' : 'Bruine';
    return { code: 300, desc };
  }
  if (wmo === 56 || wmo === 57) {
    const desc = isWarm ? 'Pluie fine verglaçante' : 'Bruine verglaçante';
    return { code: 300, desc };
  }
  if (wmo >= 61 && wmo <= 65) return { code: 500, desc: 'Pluie' };
  if (wmo === 66 || wmo === 67) return { code: 500, desc: 'Pluie verglaçante' };
  if ((wmo >= 71 && wmo <= 77) || wmo === 85 || wmo === 86) return { code: 600, desc: 'Neige' };
  if (wmo === 80 || wmo === 81) return { code: 521, desc: 'Averses' };
  if (wmo === 82) return { code: 502, desc: 'Forte pluie' };
  if (wmo >= 95) return { code: 200, desc: 'Orage' };
  return { code: 800, desc: isDay ? 'Ciel dégagé' : 'Nuit claire' };
}

/**
 * Seuils d'intensité en mm/h (courants et horaires sont ramenés à la même échelle).
 * 0,5 mm/h : en dessous, simple trace de modèle -> pas de pluie affichée.
 * 1 mm/h : pluie fine / bruine -> pluie ; 7,6 mm/h : pluie forte (seuil OMM).
 */
export const MIN_RAIN_RATE_MMH = 0.5;
const RAIN_RATE_MMH = 1.0;
const HEAVY_RAIN_RATE_MMH = 7.6;

function precipitationToWmo(rateMmH: number, hasShowers: boolean): number {
  if (hasShowers) return 80;                       // averses
  if (rateMmH >= HEAVY_RAIN_RATE_MMH) return 82;   // forte pluie
  if (rateMmH >= RAIN_RATE_MMH) return 61;         // pluie
  return 51;                                       // pluie fine (zone chaude) ou bruine (Europe)
}

const DAY_NAMES = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const WEATHER_CACHE_KEY = 'WALASR_WEATHER_CACHE';
const CACHE_MAX_AGE_MS = 12 * 3600 * 1000; // au-delà : mieux vaut le repli que des données périmées
const CACHE_MAX_DEG = 0.25;                // ~25 km : même lieu
let memoryWeatherCache: CurrentWeather | null = null;

function isCacheUsable(c: CurrentWeather | null, lat: number, lon: number): c is CurrentWeather {
  if (!c || c.fetchedAt === undefined) return false;
  if (Date.now() - c.fetchedAt > CACHE_MAX_AGE_MS) return false;
  if (c.lat !== undefined && c.lon !== undefined) {
    return Math.abs(c.lat - lat) <= CACHE_MAX_DEG && Math.abs(c.lon - lon) <= CACHE_MAX_DEG;
  }
  return true;
}

async function fetchWithTimeout(url: string, timeoutMs: number = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Convertit une heure murale du lieu ("2026-10-02T14:00", sans fuseau) en instant réel.
 * `new Date("2026-10-02T14:00")` l'interpréterait dans le fuseau de l'APPAREIL, ce qui fausse
 * isSunUp et la recherche de l'heure courante dès que l'appareil n'est pas dans le fuseau du lieu.
 */
export function parseLocalIso(iso: string, utcOffsetSeconds: number): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  if (!m) return new Date(iso);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - utcOffsetSeconds * 1000);
}

/**
 * Recalcule dynamiquement la tranche glissante des 24 prochaines heures en temps réel à partir de `now`,
 * évitant tout décalage d'affichage au passage d'une nouvelle heure ou de minuit.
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
  }
): HourlyWeather[] {
  if (!hourly || hourly.length === 0) return [];

  const nowMs = now.getTime();
  // Trouve l'index de l'heure en cours : créneau [tMs, tMs + 3600000[
  let startIdx = hourly.findIndex((h) => {
    const tMs = parseLocalIso(h.time, utcOffsetSeconds).getTime();
    return tMs <= nowMs && tMs + 3600000 > nowMs;
  });

  if (startIdx < 0) {
    // Fallback : première heure dont la fin est après maintenant
    startIdx = hourly.findIndex(
      (h) => parseLocalIso(h.time, utcOffsetSeconds).getTime() > nowMs - 3600000
    );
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
      precipitationProbabilityPct:
        isMaint && (currentWeather?.curRateMmH ?? 0) >= 2.0
          ? Math.max(80, item.precipitationProbabilityPct)
          : item.precipitationProbabilityPct,
      precipitationMm:
        isMaint && currentWeather?.curRateMmH != null ? currentWeather.curRateMmH : item.precipitationMm,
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
      const a = aqData.current?.aerosol_optical_depth;
      const d = aqData.current?.dust;
      if (a !== undefined && a !== null && Number.isFinite(Number(a))) aod = Number(a);
      if (d !== undefined && d !== null && Number.isFinite(Number(d))) dust = Number(d);
    }
  } catch {
    // valeurs par défaut
  }
  return { aod, dust };
}

function generateFallbackForecast(lat: number, lon: number, cityName: string): CurrentWeather {
  const now = new Date();
  const isDay = isSunUp(lat, lon, now);
  const hourly: HourlyWeather[] = [];
  for (let i = 0; i < 48; i++) {
    const hDate = new Date(now.getTime() + i * 3600000);
    const hIsDay = isSunUp(lat, lon, hDate);
    const label = i === 0 ? 'Maint.' : `${String(hDate.getHours()).padStart(2, '0')}:00`;
    hourly.push({
      time: hDate.toISOString(),
      label,
      tempC: hIsDay ? 28 : 24,
      conditionCode: 800,
      precipitationProbabilityPct: 0,
      precipitationMm: 0,
      humidityPct: 70,
      windSpeedKmh: 15,
      windDirectionDeg: 90,
      isDay: hIsDay,
    });
  }
  const daily: DailyWeather[] = [];
  for (let i = 0; i < 7; i++) {
    const dDate = new Date(now.getTime() + i * 86400000);
    const dayLabel = i === 0 ? 'Auj.' : DAY_NAMES[dDate.getDay()] || 'Jour';
    daily.push({
      date: dDate.toISOString().split('T')[0],
      dayLabel,
      conditionCode: 800,
      maxTempC: 30,
      minTempC: 23,
      precipitationProbabilityPct: 0,
    });
  }

  const fallbackVisibility = calculatePhysicalVisibilityMeters(
    null,
    DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
    DEFAULT_ATMOSPHERE.dustUgM3,
    72,
    800
  );

  // Repli simulé : les champs optionnels (point de rosée, sol, températures en altitude)
  // sont laissés vides plutôt que remplis de valeurs inventées.
  return {
    tempC: isDay ? 28 : 25,
    feelsLikeC: isDay ? 30 : 26,
    description: isDay ? 'Ensoleillé' : 'Ciel dégagé',
    conditionCode: 800,
    humidity: 72,
    windKph: 16,
    windDirectionDeg: 90,
    precipitationProbabilityPct: 0,
    precipitationMm: 0,
    surfacePressureHpa: 1013,
    cloudCoverPct: 15,
    cloudCoverLowPct: 10,
    cloudCoverMidPct: 5,
    cloudCoverHighPct: 5,
    visibilityM: fallbackVisibility,
    directNormalIrradianceWm2: isDay ? 600 : 0,
    diffuseRadiationWm2: isDay ? 100 : 0,
    aerosolOpticalDepth: DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
    dustUgM3: DEFAULT_ATMOSPHERE.dustUgM3,
    elevationM: 15,
    isDay,
    hourly,
    daily,
    cityName,
    utcOffsetSeconds: -now.getTimezoneOffset() * 60,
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
      'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,precipitation,rain,showers,surface_pressure,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,direct_normal_irradiance,diffuse_radiation,dew_point_2m,soil_temperature_0cm,temperature_850hPa,temperature_500hPa,temperature_200hPa';
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&${atmosphericFields}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,cloud_cover_mean&timezone=auto&forecast_days=7`;

    let res: Response | null = null;
    try {
      res = await fetchWithTimeout(forecastUrl, 10000);
    } catch {
      try {
        await new Promise((r) => setTimeout(r, 1000));
        res = await fetchWithTimeout(forecastUrl, 10000);
      } catch {
        res = null;
      }
    }

    if (!res || !res.ok) {
      throw new Error(`Open-Meteo HTTP ${res?.status ?? 'Unreachable'}`);
    }
    const data = await res.json();
    const { aod, dust } = await airQualityPromise;

    // Décalage UTC du lieu (fourni par Open-Meteo avec timezone=auto)
    const now = new Date();
    const utcOffsetSeconds: number =
      typeof data.utc_offset_seconds === 'number' ? data.utc_offset_seconds : -now.getTimezoneOffset() * 60;

    const isDay = isSunUp(lat, lon, now);
    let curWmo = data.current?.weather_code ?? 0;
    const curRain = Number(data.current?.rain ?? 0);
    const curShowers = Number(data.current?.showers ?? 0);
    const curAmount = Math.max(Number(data.current?.precipitation ?? 0), curRain + curShowers);

    // `current` est calculé sur des pas de 15 min (interval = 900 s) : precipitation est la somme des
    // 15 dernières minutes, alors que hourly.precipitation est celle de l'heure précédente.
    // On convertit en mm/h pour tout comparer à la même échelle.
    const intervalSec = Number(data.current?.interval) > 0 ? Number(data.current.interval) : 900;
    const curRateMmH = curAmount * (3600 / intervalSec);
    const rainingNow = curRateMmH >= MIN_RAIN_RATE_MMH;

    // Cohérence code ciel / précipitations : si le modèle donne de la pluie alors que son code ciel
    // est resté à 0–3 (ou brouillard), on bascule vers bruine / pluie / averses / forte pluie.
    // NB : valeurs de MODÈLE, pas des mesures de station.
    if (rainingNow && curWmo < 50) {
      curWmo = precipitationToWmo(curRateMmH, curShowers > 0);
    }

    const humidityVal = Math.round(data.current?.relative_humidity_2m ?? 75);
    const curCloudCover = Math.round(data.current?.cloud_cover ?? -1);
    const curTemp = data.current?.temperature_2m != null ? Math.round(data.current.temperature_2m) : undefined;
    const { code, desc } = wmoToOwm(curWmo, isDay, curCloudCover, lat, curTemp, humidityVal, dust);

    // 1. Prévisions horaires (stockage étendu jusqu'à 72h pour glissement dynamique temps réel)
    const hourly: HourlyWeather[] = [];
    const times: string[] = data.hourly?.time || [];
    const temps: number[] = data.hourly?.temperature_2m || [];
    const codes: number[] = data.hourly?.weather_code || [];
    const pops: number[] = data.hourly?.precipitation_probability || [];
    const precips: number[] = data.hourly?.precipitation || [];
    const humidities: number[] = data.hourly?.relative_humidity_2m || [];
    const windSpeeds: number[] = data.hourly?.wind_speed_10m || [];
    const windDirs: number[] = data.hourly?.wind_direction_10m || [];
    const hourlyCloudCovers: number[] = data.hourly?.cloud_cover || [];

    // Créneau de l'HEURE EN COURS (ex. 01:00 à 01:46) : la première heure dont la fin est après maintenant.
    const currentHourIndex = times.findIndex(
      (t: string) => parseLocalIso(t, utcOffsetSeconds).getTime() > now.getTime() - 3600000
    );
    const startIdx = currentHourIndex >= 0 ? currentHourIndex : 0;

    for (let i = startIdx; i < Math.min(startIdx + 72, times.length); i++) {
      const tIso = times[i];
      const hDate = parseLocalIso(tIso, utcOffsetSeconds); // instant réel
      const hIsDay = isSunUp(lat, lon, hDate);
      let hWmo = codes[i] ?? 0;
      const hPrecip = Number(precips[i] ?? 0);
      const isMaint = (i === startIdx);

      // Pour « Maint. », on aligne rigoureusement avec la météo temps réel
      let hCode: number;
      if (isMaint) {
        hCode = code;
      } else {
        if (hPrecip >= MIN_RAIN_RATE_MMH && hWmo < 50) {
          hWmo = precipitationToWmo(hPrecip, false);
        } else if (hWmo < 2 && (pops[i] ?? 0) >= 50) {
          // Risque de pluie important (>= 50 %) sous un ciel annoncé sans nuage :
          // L'ondée convective se développe sous des nuages. On bascule vers Éclaircies (WMO 2)
          // pour éviter la dissonance visuelle d'un plein soleil radieux avec un fort risque de pluie.
          hWmo = 2;
        }
        hCode = wmoToOwm(hWmo, hIsDay, Number(hourlyCloudCovers[i] ?? -1), lat, temps[i], humidities[i], dust).code;
      }

      // Heure murale du lieu lue directement dans la chaîne ISO
      const hourLabel = isMaint ? 'Maint.' : `${tIso.slice(11, 13)}:00`;

      hourly.push({
        time: tIso,
        label: hourLabel,
        tempC: isMaint ? Math.round(data.current?.temperature_2m ?? temps[i] ?? 25) : Math.round(temps[i] ?? 25),
        conditionCode: hCode,
        // Probabilité statistique réelle de l'heure fournie par le modèle (plancher à 80 % uniquement si averse établie >= 2 mm/h)
        precipitationProbabilityPct:
          isMaint && curRateMmH >= 2.0
            ? Math.max(80, Math.round(pops[i] ?? 0))
            : Math.round(pops[i] ?? 0),
        // mm/h pour « Maint. » (même échelle que les créneaux suivants : somme d'une heure)
        precipitationMm: isMaint ? Number(curRateMmH.toFixed(1)) : Number((precips[i] ?? 0).toFixed(1)),
        humidityPct: isMaint ? humidityVal : Math.round(humidities[i] ?? 70),
        windSpeedKmh: isMaint ? Math.round(data.current?.wind_speed_10m ?? 15) : Math.round(windSpeeds[i] ?? 15),
        windDirectionDeg: Math.round(windDirs[i] ?? 0),
        isDay: isMaint ? isDay : hIsDay,
      });
    }

    // 2. Prévisions quotidiennes 7 jours
    const daily: DailyWeather[] = [];
    const dTimes: string[] = data.daily?.time || [];
    const dCodes: number[] = data.daily?.weather_code || [];
    const dMaxTemps: number[] = data.daily?.temperature_2m_max || [];
    const dMinTemps: number[] = data.daily?.temperature_2m_min || [];
    const dPops: number[] = data.daily?.precipitation_probability_max || [];
    const dCloudCovers: number[] = data.daily?.cloud_cover_mean || [];

    for (let i = 0; i < Math.min(7, dTimes.length); i++) {
      const dDate = new Date(dTimes[i] + 'T12:00:00Z');
      const dCode = wmoToOwm(dCodes[i] ?? 0, true, Number(dCloudCovers[i] ?? -1), lat, dMaxTemps[i]).code;
      const dayLabel = i === 0 ? 'Auj.' : DAY_NAMES[dDate.getUTCDay()] || 'Jour';

      daily.push({
        date: dTimes[i],
        dayLabel,
        conditionCode: dCode,
        maxTempC: Math.round(dMaxTemps[i] ?? 28),
        minTempC: Math.round(dMinTemps[i] ?? 22),
        precipitationProbabilityPct: Math.round(dPops[i] ?? 0),
      });
    }

    const rawVis = data.current?.visibility;
    const physicalVisibilityM = calculatePhysicalVisibilityMeters(
      rawVis,
      aod,
      dust,
      humidityVal,
      code
    );

    const result: CurrentWeather = {
      tempC: Math.round(data.current?.temperature_2m ?? 27),
      feelsLikeC: Math.round(data.current?.apparent_temperature ?? 29),
      description: desc,
      conditionCode: code,
      humidity: humidityVal,
      windKph: Math.round(data.current?.wind_speed_10m ?? 18),
      windDirectionDeg: Math.round(data.current?.wind_direction_10m ?? 90),
      // Mêmes valeurs que le créneau « Maint. » (sinon la carte pouvait afficher 5 % sous la pluie)
      precipitationProbabilityPct:
        hourly[0]?.precipitationProbabilityPct ?? Math.round(pops[startIdx] ?? 0),
      // mm/h (intensité), pas la quantité des 15 dernières minutes
      precipitationMm: Number(curRateMmH.toFixed(1)),
      surfacePressureHpa: Math.round(data.current?.surface_pressure ?? 1013),
      cloudCoverPct: Math.round(data.current?.cloud_cover ?? 0),
      cloudCoverLowPct: Math.round(data.current?.cloud_cover_low ?? 0),
      cloudCoverMidPct: Math.round(data.current?.cloud_cover_mid ?? 0),
      cloudCoverHighPct: Math.round(data.current?.cloud_cover_high ?? 0),
      visibilityM: physicalVisibilityM,
      directNormalIrradianceWm2: Math.round(data.current?.direct_normal_irradiance ?? (isDay ? 500 : 0)),
      diffuseRadiationWm2: Math.round(data.current?.diffuse_radiation ?? (isDay ? 100 : 0)),
      aerosolOpticalDepth: aod,
      dustUgM3: dust,
      elevationM: Math.round(data.elevation ?? 10),
      isDay,
      dewPointC: data.current?.dew_point_2m != null ? Math.round(data.current.dew_point_2m) : undefined,
      soilTemp0cmC: data.current?.soil_temperature_0cm != null ? Math.round(data.current.soil_temperature_0cm) : undefined,
      temp850hPaC: data.current?.temperature_850hPa != null ? Math.round(data.current.temperature_850hPa) : undefined,
      temp500hPaC: data.current?.temperature_500hPa != null ? Math.round(data.current.temperature_500hPa) : undefined,
      temp200hPaC: data.current?.temperature_200hPa != null ? Math.round(data.current.temperature_200hPa) : undefined,
      hourly,
      daily,
      cityName,
      fetchedAt: Date.now(),
      lat,
      lon,
      utcOffsetSeconds,
    };

    memoryWeatherCache = result;
    AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(result)).catch(() => { });
    return result;
  } catch (e) {
    console.log('[weatherService] Network fetch failed, serving cache:', e);
    const refresh = (c: CurrentWeather): CurrentWeather => ({
      ...c,
      isDay: isSunUp(lat, lon, new Date()),
      cityName,
    });

    if (isCacheUsable(memoryWeatherCache, lat, lon)) {
      return refresh(memoryWeatherCache);
    }
    try {
      const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
      if (raw) {
        const cached: CurrentWeather = JSON.parse(raw);
        if (isCacheUsable(cached, lat, lon)) {
          memoryWeatherCache = cached;
          return refresh(cached);
        }
      }
    } catch {
      // Ignorer l'erreur de lecture du cache
    }
    return generateFallbackForecast(lat, lon, cityName);
  }
}