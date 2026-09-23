import { isSunUp } from './ephemeris';

export type HourlyForecast = {
  time: string;
  hourLabel: string;
  tempC: number;
  conditionCode: number;
  pop: number; // probabilité précipitation 0..100
  isDay: boolean;
};

export type CurrentWeather = {
  tempC: number;
  feelsLikeC: number;
  description: string;
  conditionCode: number;
  humidity: number;
  windKph: number;
  isDay: boolean;
  hourly: HourlyForecast[];
  cityName: string;
};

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

export async function fetchCurrentWeather(
  lat: number = 14.6937,
  lon: number = -17.4441,
  cityName: string = 'Dakar',
): Promise<CurrentWeather> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&timezone=auto&forecast_days=2`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const now = new Date();
    const isDay = isSunUp(lat, lon, now);
    const wmo = data.current?.weather_code ?? 0;
    const { code, desc } = wmoToOwm(wmo, isDay);

    // Prévisions 24h
    const hourly: HourlyForecast[] = [];
    const times = data.hourly?.time || [];
    const temps = data.hourly?.temperature_2m || [];
    const codes = data.hourly?.weather_code || [];
    const pops = data.hourly?.precipitation_probability || [];

    const currentHourIndex = times.findIndex((t: string) => new Date(t).getTime() >= now.getTime() - 1800000);
    const startIdx = currentHourIndex >= 0 ? currentHourIndex : 0;

    for (let i = startIdx; i < Math.min(startIdx + 24, times.length); i++) {
      const d = new Date(times[i]);
      const hourDay = isSunUp(lat, lon, d);
      const hWmo = codes[i] ?? 0;
      const hCond = wmoToOwm(hWmo, hourDay);
      const hh = String(d.getHours()).padStart(2, '0') + ':00';
      hourly.push({
        time: times[i],
        hourLabel: i === startIdx ? 'Maint.' : hh,
        tempC: Math.round(temps[i] ?? 26),
        conditionCode: hCond.code,
        pop: pops[i] ?? 0,
        isDay: hourDay,
      });
    }

    return {
      tempC: Math.round(data.current?.temperature_2m ?? 28),
      feelsLikeC: Math.round(data.current?.apparent_temperature ?? 30),
      description: desc,
      conditionCode: code,
      humidity: Math.round(data.current?.relative_humidity_2m ?? 70),
      windKph: Math.round(data.current?.wind_speed_10m ?? 15),
      isDay,
      hourly,
      cityName,
    };
  } catch {
    // Fallback gracieux si hors-ligne
    const now = new Date();
    const isDay = isSunUp(lat, lon, now);
    return {
      tempC: 28,
      feelsLikeC: 30,
      description: isDay ? 'Ensoleillé' : 'Ciel dégagé',
      conditionCode: 800,
      humidity: 72,
      windKph: 18,
      isDay,
      hourly: [],
      cityName,
    };
  }
}
