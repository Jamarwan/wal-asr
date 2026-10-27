import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { formatHijriUmmAlQura } from '../lib/hijri';
import { calculateEphemeris } from '../lib/ephemeris';
import { getPrayerTimesForLocation } from '../lib/prayerService';
import { CurrentWeather, fetchCurrentWeather } from '../lib/weatherService';
import { AppSettings, loadSettingsFromStorage } from '../lib/settingsService';
import {
  markPrayerWidgetTimeZoneUnavailable,
  syncPrayerWidget,
} from './syncPrayerWidget';
import { isValidIanaTimeZone, utcOffsetSecondsAt } from '../lib/timeZoneUtils';

interface CachedGpsDetails {
  latitude: number;
  longitude: number;
  cityName?: string;
  formattedAddress?: string;
}

function isCachedGpsDetails(value: unknown): value is CachedGpsDetails {
  if (typeof value !== 'object' || value === null) return false;
  const cached = value as Partial<CachedGpsDetails>;
  return (
    typeof cached.latitude === 'number' &&
    Number.isFinite(cached.latitude) &&
    cached.latitude >= -90 &&
    cached.latitude <= 90 &&
    typeof cached.longitude === 'number' &&
    Number.isFinite(cached.longitude) &&
    cached.longitude >= -180 &&
    cached.longitude <= 180 &&
    (cached.cityName === undefined || typeof cached.cityName === 'string') &&
    (cached.formattedAddress === undefined || typeof cached.formattedAddress === 'string')
  );
}

async function getCachedGpsDetails(): Promise<CachedGpsDetails | null> {
  try {
    const raw = await AsyncStorage.getItem('wal_asr_cached_gps_details');
    if (!raw) return null;

    const value: unknown = JSON.parse(raw);
    if (!isCachedGpsDetails(value)) return null;

    return {
      latitude: value.latitude,
      longitude: value.longitude,
      cityName: value.cityName,
      formattedAddress: value.formattedAddress,
    };
  } catch (error) {
    console.warn('[widgetRefresh] Could not read cached GPS coordinates:', error);
    return null;
  }
}

function getIsDark(settings: AppSettings): boolean {
  if (settings.themeMode === 'dark') return true;
  if (settings.themeMode === 'light') return false;
  return Appearance.getColorScheme() === 'dark';
}

export async function refreshPrayerWidgetsAfterUnlock(): Promise<void> {
  const settings = await loadSettingsFromStorage();
  if (!settings.hasCompletedOnboarding) return;

  const gps = settings.locationMode === 'gps' ? await getCachedGpsDetails() : null;
  const latitude = gps?.latitude ?? settings.selectedCity.latitude;
  const longitude = gps?.longitude ?? settings.selectedCity.longitude;
  const cityName =
    gps?.cityName ||
    gps?.formattedAddress ||
    settings.selectedCity.name;
  const now = new Date();

  let weather: CurrentWeather | null = null;
  try {
    weather = await fetchCurrentWeather(latitude, longitude, cityName);
  } catch (error) {
    console.warn('[widgetRefresh] Weather refresh failed; updating with available data:', error);
  }

  const weatherMatchesLocation =
    !!weather &&
    !weather.isSimulated &&
    Math.abs((weather.lat ?? Number.POSITIVE_INFINITY) - latitude) < 0.01 &&
    Math.abs((weather.lon ?? Number.POSITIVE_INFINITY) - longitude) < 0.01;
  const timeZone = settings.locationMode === 'city' || !gps
    ? settings.selectedCity.timezone
    : weatherMatchesLocation
      ? weather?.timezone
      : undefined;
  if (!isValidIanaTimeZone(timeZone)) {
    await markPrayerWidgetTimeZoneUnavailable(settings.language);
    return;
  }
  const offsetSeconds = utcOffsetSecondsAt(
    timeZone,
    now.getTime(),
    weatherMatchesLocation ? weather?.utcOffsetSeconds ?? 0 : 0
  );
  const prayer = getPrayerTimesForLocation(
    latitude,
    longitude,
    now,
    settings.calculationMethod,
    settings.madhab,
    settings.offsets,
    settings.highLatitudeRule,
    settings.polarCircleResolution,
    offsetSeconds / 60,
    { language: settings.language, jumuahOnFriday: true },
    timeZone
  );
  const hijri = formatHijriUmmAlQura(now, settings.language, settings.hijriAdjustment, timeZone, offsetSeconds);
  const ephemeris = calculateEphemeris(
    latitude,
    longitude,
    now,
    weather && !weather.isSimulated
      ? {
          pressureHpa: weather.surfacePressureHpa,
          tempC: weather.tempC,
          cloudCoverPct: weather.cloudCoverPct,
          humidityPct: weather.humidity,
          visibilityM: weather.visibilityM,
          aerosolOpticalDepth: weather.aerosolOpticalDepth,
          dustUgM3: weather.dustUgM3,
          isSimulated: weather.isSimulated,
          temp850hPaC: weather.temp850hPaC,
          temp500hPaC: weather.temp500hPaC,
          temp200hPaC: weather.temp200hPaC,
          windSpeed200hPaKmh: weather.windSpeed200hPaKmh,
          windKph: weather.windKph,
        }
      : undefined,
    offsetSeconds / 60,
    settings.language,
    timeZone
  );

  await syncPrayerWidget({
    prayer,
    cityName,
    hijri,
    language: settings.language,
    widgetSettings: settings.widgetSettings,
    ongoingNotification: settings.ongoingNotification,
    weather,
    temperatureUnit: settings.temperatureUnit,
    ephemeris,
    isDark: getIsDark(settings),
    latitude,
    longitude,
    timeZone,
    utcOffsetSeconds: offsetSeconds,
    goldTheme: settings.goldTheme,
    homeBanner: settings.homeBanner,
  });
}
