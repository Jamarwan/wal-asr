import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSunUp } from './ephemeris';

export interface HourlyWeather {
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
  hourly: HourlyWeather[];
  daily: DailyWeather[];
}

function wmoToOwm(wmo: number, isDay: boolean): { code: number; desc: string } {
  if (wmo === 0) return { code: 800, desc: isDay ? 'Ensoleillé' : 'Ciel dégagé' };
  if (wmo === 1) return { code: 801, desc: isDay ? 'Éclaircies' : 'Nuit dégagée' };
  if (wmo === 2) return { code: 802, desc: 'Partiellement nuageux' };
  if (wmo === 3) return { code: 804, desc: 'Couvert' };
  if (wmo === 45 || wmo === 48) return { code: 741, desc: 'Brouillard' };
  if (wmo >= 51 && wmo <= 55) return { code: 300, desc: 'Bruine' };
  if (wmo >= 61 && wmo <= 65) return { code: 500, desc: 'Pluie' };
  if (wmo === 80 || wmo === 81) return { code: 521, desc: 'Averses' };
  if (wmo === 82) return { code: 502, desc: 'Forte pluie' };
  if (wmo >= 95) return { code: 200, desc: 'Orage' };
  return { code: 800, desc: isDay ? 'Ciel dégagé' : 'Nuit claire' };
}

const DAY_NAMES = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const WEATHER_CACHE_KEY = 'WALASR_WEATHER_CACHE';
let memoryWeatherCache: CurrentWeather | null = null;

async function fetchWithTimeout(url: string, timeoutMs: number = 7000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function generateFallbackForecast(lat: number, lon: number, cityName: string): CurrentWeather {
  const now = new Date();
  const isDay = isSunUp(lat, lon, now);
  const hourly: HourlyWeather[] = [];
  for (let i = 0; i < 24; i++) {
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
    visibilityM: 25000,
    directNormalIrradianceWm2: isDay ? 600 : 0,
    diffuseRadiationWm2: isDay ? 100 : 0,
    aerosolOpticalDepth: 0.15,
    dustUgM3: 20,
    elevationM: 15,
    isDay,
    hourly,
    daily,
    cityName,
  };
}

export async function fetchCurrentWeather(
  lat: number = 14.6937,
  lon: number = -17.4441,
  cityName: string = 'Dakar',
): Promise<CurrentWeather> {
  try {
    // Modèle ECMWF IFS (European Centre for Medium-Range Weather Forecasts) : référence mondiale n°1
    const atmosphericFields =
      'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,precipitation,surface_pressure,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,direct_normal_irradiance,diffuse_radiation';
    const ecmwfUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&models=ecmwf_ifs025&${atmosphericFields}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;
    const fallbackUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&${atmosphericFields}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;

    let res: Response | null = null;
    try {
      res = await fetchWithTimeout(ecmwfUrl, 7000);
      if (!res.ok) {
        res = await fetchWithTimeout(fallbackUrl, 7000);
      }
    } catch {
      // Si ECMWF échoue ou timeout, essai direct du fallback standard
      try {
        res = await fetchWithTimeout(fallbackUrl, 7000);
      } catch {
        res = null;
      }
    }

    if (!res || !res.ok) {
      throw new Error(`Open-Meteo HTTP ${res?.status ?? 'Unreachable'}`);
    }
    const data = await res.json();

    // Récupération asynchrone tolérante de la qualité de l'air (AOD & poussières désertiques CAMS)
    let aod = 0.15;
    let dust = 20;
    try {
      const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm10,dust,aerosol_optical_depth&timezone=auto`;
      const aqRes = await fetchWithTimeout(aqUrl, 3500);
      if (aqRes && aqRes.ok) {
        const aqData = await aqRes.json();
        if (aqData.current?.aerosol_optical_depth !== undefined && aqData.current?.aerosol_optical_depth !== null) {
          aod = Number(aqData.current.aerosol_optical_depth);
        }
        if (aqData.current?.dust !== undefined && aqData.current?.dust !== null) {
          dust = Number(aqData.current.dust);
        }
      }
    } catch {
      // Poursuivre avec les valeurs de repli sans bloquer
    }

    const now = new Date();
    const isDay = isSunUp(lat, lon, now);
    const curWmo = data.current?.weather_code ?? 0;
    const { code, desc } = wmoToOwm(curWmo, isDay);

    // 1. Prévisions horaires 24h
    const hourly: HourlyWeather[] = [];
    const times: string[] = data.hourly?.time || [];
    const temps: number[] = data.hourly?.temperature_2m || [];
    const codes: number[] = data.hourly?.weather_code || [];
    const pops: number[] = data.hourly?.precipitation_probability || [];
    const precips: number[] = data.hourly?.precipitation || [];
    const humidities: number[] = data.hourly?.relative_humidity_2m || [];
    const windSpeeds: number[] = data.hourly?.wind_speed_10m || [];
    const windDirs: number[] = data.hourly?.wind_direction_10m || [];

    const currentHourIndex = times.findIndex((t: string) => new Date(t).getTime() >= now.getTime() - 1800000);
    const startIdx = currentHourIndex >= 0 ? currentHourIndex : 0;

    for (let i = startIdx; i < Math.min(startIdx + 24, times.length); i++) {
      const tIso = times[i];
      const hDate = new Date(tIso);
      const hIsDay = isSunUp(lat, lon, hDate);
      const hWmo = codes[i] ?? 0;
      const { code: hCode } = wmoToOwm(hWmo, hIsDay);
      const hourLabel = i === startIdx ? 'Maint.' : `${String(hDate.getHours()).padStart(2, '0')}:00`;

      hourly.push({
        time: tIso,
        label: hourLabel,
        tempC: Math.round(temps[i] ?? 25),
        conditionCode: hCode,
        precipitationProbabilityPct: Math.round(pops[i] ?? 0),
        precipitationMm: Number((precips[i] ?? 0).toFixed(1)),
        humidityPct: Math.round(humidities[i] ?? 70),
        windSpeedKmh: Math.round(windSpeeds[i] ?? 15),
        windDirectionDeg: Math.round(windDirs[i] ?? 0),
        isDay: hIsDay,
      });
    }

    // 2. Prévisions quotidiennes 7 jours
    const daily: DailyWeather[] = [];
    const dTimes: string[] = data.daily?.time || [];
    const dCodes: number[] = data.daily?.weather_code || [];
    const dMaxTemps: number[] = data.daily?.temperature_2m_max || [];
    const dMinTemps: number[] = data.daily?.temperature_2m_min || [];
    const dPops: number[] = data.daily?.precipitation_probability_max || [];

    for (let i = 0; i < Math.min(7, dTimes.length); i++) {
      const dDate = new Date(dTimes[i] + 'T12:00:00Z');
      const dCode = wmoToOwm(dCodes[i] ?? 0, true).code;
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

    const result: CurrentWeather = {
      tempC: Math.round(data.current?.temperature_2m ?? 27),
      feelsLikeC: Math.round(data.current?.apparent_temperature ?? 29),
      description: desc,
      conditionCode: code,
      humidity: Math.round(data.current?.relative_humidity_2m ?? 75),
      windKph: Math.round(data.current?.wind_speed_10m ?? 18),
      windDirectionDeg: Math.round(data.current?.wind_direction_10m ?? 90),
      precipitationProbabilityPct: Math.round(pops[startIdx] ?? 0),
      precipitationMm: Number((data.current?.precipitation ?? 0).toFixed(1)),
      surfacePressureHpa: Math.round(data.current?.surface_pressure ?? 1013),
      cloudCoverPct: Math.round(data.current?.cloud_cover ?? 0),
      cloudCoverLowPct: Math.round(data.current?.cloud_cover_low ?? 0),
      cloudCoverMidPct: Math.round(data.current?.cloud_cover_mid ?? 0),
      cloudCoverHighPct: Math.round(data.current?.cloud_cover_high ?? 0),
      visibilityM: Math.round(data.current?.visibility ?? 25000),
      directNormalIrradianceWm2: Math.round(data.current?.direct_normal_irradiance ?? (isDay ? 500 : 0)),
      diffuseRadiationWm2: Math.round(data.current?.diffuse_radiation ?? (isDay ? 100 : 0)),
      aerosolOpticalDepth: aod,
      dustUgM3: dust,
      elevationM: Math.round(data.elevation ?? 10),
      isDay,
      hourly,
      daily,
      cityName,
    };

    memoryWeatherCache = result;
    AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(result)).catch(() => {});
    return result;
  } catch (e) {
    console.log('[weatherService] Network fetch failed, serving cache:', e);
    if (memoryWeatherCache) {
      memoryWeatherCache.isDay = isSunUp(lat, lon, new Date());
      return memoryWeatherCache;
    }
    try {
      const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
      if (raw) {
        const cached: CurrentWeather = JSON.parse(raw);
        cached.isDay = isSunUp(lat, lon, new Date());
        memoryWeatherCache = cached;
        return cached;
      }
    } catch {
      // Ignorer l'erreur de lecture du cache
    }
    return generateFallbackForecast(lat, lon, cityName);
  }
}
