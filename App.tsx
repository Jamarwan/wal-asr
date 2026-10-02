import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useFonts } from 'expo-font';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
} from '@expo-google-fonts/outfit';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  RefreshControl,
  Platform,
  LayoutAnimation,
  UIManager,
  AppState,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';
import { BANNER_BG1_SVG_LIGHT } from './src/assets/bannerBg1Svg';
import { WALASR_LOGO_DARK_SVG, WALASR_LOGO_LIGHT_SVG } from './src/assets/walasrLogoSvg';
import * as Location from 'expo-location';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { PrayerHeroCard } from './src/components/PrayerHeroCard';
import { WeatherCard } from './src/components/WeatherCard';
import { WeatherSummaryCard } from './src/components/WeatherSummaryCard';
import { EphemerisSummaryCard } from './src/components/EphemerisSummaryCard';
import { CalendarCard } from './src/components/CalendarCard';
import { PrayerTimesList } from './src/components/PrayerTimesList';
import { EphemerisCard } from './src/components/EphemerisCard';
import { MoonCard } from './src/components/MoonCard';
import { QiblaCompass } from './src/components/QiblaCompass';
import { SettingsModal, GpsDetails } from './src/components/SettingsModal';
import { OnboardingFlow } from './src/components/OnboardingFlow';
import { MihrabSplashScreen } from './src/components/MihrabSplashScreen';
import { SunDetailView } from './src/components/SunDetailView';
import { MoonDetailView } from './src/components/MoonDetailView';
import { QuranModal } from './src/components/quran/QuranModal';
import { HeaderShortcutPill } from './src/components/HeaderShortcutPill';
import { QuranMiniPlayer } from './src/components/quran/QuranMiniPlayer';
import { SurahPickerModal } from './src/components/quran/SurahPickerModal';
import { useQuranAudio } from './src/quran/useQuranAudio';
import { syncPrayerWidget } from './src/widget/syncPrayerWidget';
import {
  schedulePrayerNotifications,
  requestNotificationPermission,
  syncOngoingPrayerNotification,
} from './src/notifications/prayerNotifications';

// ▶ JOUR/NUIT : nouveaux imports
import DynamicBanner from './src/components/DynamicBanner';
import { GoldBorderCard } from './src/components/GoldBorderCard';

import { getPrayerTimesForLocation } from './src/lib/prayerService';
import { calculateEphemeris } from './src/lib/ephemeris';
import { formatHijriUmmAlQura } from './src/lib/hijri';
import { fetchCurrentWeather, CurrentWeather } from './src/lib/weatherService';
import {
  AppSettings,
  getSettings,
  saveSettings,
  loadSettingsFromStorage,
  getCityDisplayName,
} from './src/lib/settingsService';
import {
  SupportedLanguage,
  getTranslation,
  toArabicDigits,
} from './src/lib/i18n/translations';

// En Nouvelle Architecture (Fabric), les animations de layout sont actives par défaut.
if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  (UIManager as any).setLayoutAnimationEnabledExperimental
) {
  (UIManager as any).setLayoutAnimationEnabledExperimental(true);
}

type Tab = 'dashboard' | 'prayers' | 'weather' | 'ephemeris' | 'moon' | 'qibla';

// ▶ Hauteur de la bannière d'en-tête (ajuste cette valeur pour la agrandir / réduire)
const HEADER_HEIGHT = 150;
// ▶ Petit espace entre la barre d'état et la bannière
const HEADER_TOP_GAP = 4;

function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
    Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function resolveLocationTelemetry(
  coords: {
    latitude: number;
    longitude: number;
    altitude?: number | null;
    accuracy?: number | null;
    heading?: number | null;
    speed?: number | null;
  },
  lang: SupportedLanguage,
  timestamp: number = Date.now()
): Promise<GpsDetails> {
  let detectedCity = '';
  let district = '';
  let region = '';
  let country = '';
  let formattedAddress = '';

  const lat = coords.latitude;
  const lon = coords.longitude;

  // 1. Primary: Multilingual online reverse-geocode via BigDataCloud client API
  // Fully localized into Arabic (دكار، السنغال), French, English with zero API keys
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${lang}`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (res.ok) {
      const data = await res.json();
      district = data.locality || '';
      detectedCity = data.city || data.principalSubdivision || '';
      region = data.principalSubdivision || '';
      country = data.countryName || '';

      const parts = [district, detectedCity, country].filter(
        (item, idx, arr) => Boolean(item) && arr.indexOf(item) === idx
      );
      formattedAddress = parts.join(', ');
    }
  } catch (e) {
    // network timeout or offline
  }

  // 2. Secondary fallback: Photon Komoot (OpenStreetMap)
  if (!detectedCity && !district) {
    try {
      const photonRes = await fetch(
        `https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`,
        { signal: AbortSignal.timeout(3000) }
      );
      if (photonRes.ok) {
        const photonJson = await photonRes.json();
        const props = photonJson?.features?.[0]?.properties;
        if (props) {
          if (props.city) detectedCity = props.city;
          if (props.locality || props.district) {
            district = props.locality || props.district;
          }
          if (props.country) country = props.country;
          if (props.state) region = props.state;

          const parts = [props.locality, props.district, props.city, props.country].filter(
            (item, idx, arr) => Boolean(item) && arr.indexOf(item) === idx
          );
          formattedAddress = parts.join(', ');
        }
      }
    } catch (e) { }
  }

  // 3. Tertiary fallback: Native OS geocoder
  if (!detectedCity && !district) {
    try {
      const geocoded = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lon,
      });
      if (geocoded && geocoded.length > 0) {
        const geo = geocoded[0];
        district = geo.district || geo.subregion || geo.street || '';
        detectedCity = geo.city || geo.subregion || geo.region || '';
        region = geo.region || '';
        country = geo.country || '';
        formattedAddress = [district, detectedCity, country].filter(Boolean).join(', ');
      }
    } catch (e) { }
  }

  const fallbackName =
    lang === 'ar' ? 'الموقع الحالي' : lang === 'en' ? 'Current location' : 'Position actuelle';
  const primaryCity = detectedCity || district || region || fallbackName;

  return {
    latitude: lat,
    longitude: lon,
    altitude: coords.altitude != null ? Math.round(coords.altitude) : null,
    accuracy: coords.accuracy != null ? Number(coords.accuracy.toFixed(1)) : null,
    heading: coords.heading != null ? Math.round(coords.heading) : null,
    speed: coords.speed != null ? Number(coords.speed.toFixed(1)) : null,
    cityName: primaryCity,
    district: district || undefined,
    region: region || undefined,
    country: country || undefined,
    formattedAddress: formattedAddress || primaryCity,
    timestamp,
  };
}

function MainScreen({
  settings,
  onSaveSettings,
}: {
  settings: AppSettings;
  onSaveSettings: (p: Partial<AppSettings>) => void;
}) {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const mainScrollRef = useRef<ScrollView>(null);

  const t = getTranslation(settings.language);
  const isRTL = t.isRTL;

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const previousTabRef = useRef<Tab>('dashboard');

  const dismissQibla = useCallback(() => {
    if (activeTab === 'qibla') {
      setActiveTab(previousTabRef.current && previousTabRef.current !== 'qibla' ? previousTabRef.current : 'dashboard');
    }
  }, [activeTab]);

  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [quranModalVisible, setQuranModalVisible] = useState(false);
  const [surahPickerVisible, setSurahPickerVisible] = useState(false);
  const quranAudio = useQuranAudio();
  const [floatingDismissed, setFloatingDismissed] = useState(false);
  const lastActiveSurahAyah = useRef<string | null>(null);

  // Re-enable floating player whenever a new recitation starts
  useEffect(() => {
    if (quranAudio.surahNumber !== null && quranAudio.ayahNumber !== null) {
      const key = `${quranAudio.surahNumber}:${quranAudio.ayahNumber}`;
      if (lastActiveSurahAyah.current !== key) {
        lastActiveSurahAyah.current = key;
        setFloatingDismissed(false);
      }
    }
  }, [quranAudio.surahNumber, quranAudio.ayahNumber]);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(new Date());

  const androidStatusBarHeight = StatusBar.currentHeight ?? 0;
  // Le SafeAreaView ne gère plus le haut (edges={['left','right']}) :
  // on applique ici l'inset du notch / barre d'état + un petit espace.
  const topPadding = insets.top + HEADER_TOP_GAP;

  // Global Keep Awake if set to 'always'
  useEffect(() => {
    if (settings.keepAwakeMode === 'always') {
      activateKeepAwakeAsync('wal_asr_global').catch(() => { });
    } else {
      deactivateKeepAwake('wal_asr_global').catch(() => { });
    }
    return () => {
      deactivateKeepAwake('wal_asr_global').catch(() => { });
    };
  }, [settings.keepAwakeMode]);

  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lon: number;
    cityName: string;
  } | null>(null);
  const [gpsDetails, setGpsDetails] = useState<GpsDetails | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const lastLocRef = useRef<Location.LocationObject | null>(null);
  const lastGeocodedCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const lastWeatherCoordsRef = useRef<{ lat: number; lon: number; cityName?: string } | null>(null);
  const isGeocodingRef = useRef<boolean>(false);
  const settingsLanguageRef = useRef(settings.language);

  useEffect(() => {
    settingsLanguageRef.current = settings.language;
  }, [settings.language]);

  const requestGpsLocation = useCallback(async () => {
    try {
      setIsLocating(true);
      setGpsError(null);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsError('Autorisation localisation refusée dans Android');
        setIsLocating(false);
        return;
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setGpsError('Services de localisation désactivés sur le mobile');
        setIsLocating(false);
        return;
      }

      if (Platform.OS === 'android') {
        try {
          await Location.enableNetworkProviderAsync();
        } catch { }
      }

      // 1. Instant fix from last known hardware position
      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown && lastKnown.coords) {
          lastLocRef.current = lastKnown;
          setGpsCoords((prev) => prev || {
            lat: lastKnown.coords.latitude,
            lon: lastKnown.coords.longitude,
            cityName: settings.language === 'ar' ? 'الموقع الحالي' : settings.language === 'en' ? 'Current location' : 'Position actuelle',
          });
        }
      } catch { }

      // 2. High precision fresh GPS fix directly from hardware GNSS satellites
      const loc = await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Délai expiré pour la localisation GPS')), 10000)
        )
      ]);

      lastLocRef.current = loc;
      lastGeocodedCoordsRef.current = { lat: loc.coords.latitude, lon: loc.coords.longitude };

      const details = await resolveLocationTelemetry(loc.coords, settingsLanguageRef.current, loc.timestamp);
      setGpsDetails(details);
      setGpsCoords({
        lat: loc.coords.latitude,
        lon: loc.coords.longitude,
        cityName: details.cityName,
      });
    } catch (e: any) {
      console.log('GPS Error:', e);
      setGpsError(e?.message || 'Erreur acquisition satellite');
    } finally {
      setIsLocating(false);
    }
  }, [settings.language]);

  const activeLat =
    settings.locationMode === 'city'
      ? settings.selectedCity.latitude
      : (gpsCoords?.lat ?? settings.selectedCity.latitude);

  const activeLon =
    settings.locationMode === 'city'
      ? settings.selectedCity.longitude
      : (gpsCoords?.lon ?? settings.selectedCity.longitude);

  const fallbackLocationName =
    settings.language === 'ar' ? 'الموقع الحالي' : settings.language === 'en' ? 'Current location' : 'Position actuelle';

  const activeCityName: string =
    settings.locationMode === 'city'
      ? (getCityDisplayName(settings.selectedCity, settings.language) || fallbackLocationName)
      : (gpsCoords?.cityName || getCityDisplayName(settings.selectedCity, settings.language) || fallbackLocationName);

  const [weather, setWeather] = useState<CurrentWeather>({
    tempC: 28,
    feelsLikeC: 30,
    description: 'Ensoleillé',
    conditionCode: 800,
    humidity: 72,
    windKph: 16,
    windDirectionDeg: 90,
    precipitationProbabilityPct: 10,
    precipitationMm: 0,
    surfacePressureHpa: 1013,
    cloudCoverPct: 20,
    isDay: true,
    hourly: [],
    daily: [],
    cityName: activeCityName,
  });

  const loadWeather = useCallback(async (lat: number, lon: number, cityName: string) => {
    try {
      const data = await fetchCurrentWeather(lat, lon, cityName);
      setWeather(data);
    } catch (e) {
      console.log('Weather fetch error:', e);
    }
  }, []);

  // Real-time GPS movement watcher
  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let isMounted = true;

    if (settings.locationMode !== 'gps') {
      return;
    }

    requestGpsLocation();

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Highest,
        timeInterval: 4000,
        distanceInterval: 5,
      },
      async (freshLoc) => {
        if (!isMounted) return;
        lastLocRef.current = freshLoc;

        const newLat = freshLoc.coords.latitude;
        const newLon = freshLoc.coords.longitude;

        // A. Instant hardware telemetry stream (coordinates, speed, heading, altitude)
        setGpsCoords((prev) => ({
          lat: newLat,
          lon: newLon,
          cityName: prev?.cityName || (settingsLanguageRef.current === 'ar' ? 'الموقع الحالي' : settingsLanguageRef.current === 'en' ? 'Current location' : 'Position actuelle'),
        }));

        setGpsDetails((prev) => ({
          latitude: newLat,
          longitude: newLon,
          altitude: freshLoc.coords.altitude != null ? Math.round(freshLoc.coords.altitude) : (prev?.altitude ?? null),
          accuracy: freshLoc.coords.accuracy != null ? Number(freshLoc.coords.accuracy.toFixed(1)) : (prev?.accuracy ?? null),
          heading: freshLoc.coords.heading != null ? Math.round(freshLoc.coords.heading) : (prev?.heading ?? null),
          speed: freshLoc.coords.speed != null ? Number(freshLoc.coords.speed.toFixed(1)) : (prev?.speed ?? null),
          cityName: prev?.cityName || 'Position actuelle',
          district: prev?.district,
          region: prev?.region,
          country: prev?.country,
          formattedAddress: prev?.formattedAddress,
          timestamp: freshLoc.timestamp,
        }));

        // B. Dynamic reverse geocoding if moved >= 300 meters from last reverse-geocoded location
        const lastGeo = lastGeocodedCoordsRef.current;
        const distFromLastGeo = lastGeo
          ? calculateHaversineDistanceKm(lastGeo.lat, lastGeo.lon, newLat, newLon)
          : Infinity;

        if (distFromLastGeo >= 0.3 && !isGeocodingRef.current) {
          isGeocodingRef.current = true;
          try {
            const details = await resolveLocationTelemetry(freshLoc.coords, settingsLanguageRef.current, freshLoc.timestamp);
            if (isMounted) {
              lastGeocodedCoordsRef.current = { lat: newLat, lon: newLon };
              setGpsDetails(details);
              setGpsCoords({
                lat: newLat,
                lon: newLon,
                cityName: details.cityName,
              });
            }
          } catch (e) {
            console.log('Error resolving telemetry on movement:', e);
          } finally {
            isGeocodingRef.current = false;
          }
        }
      }
    ).then((sub) => {
      subscription = sub;
    }).catch(() => { });

    return () => {
      isMounted = false;
      if (subscription) subscription.remove();
    };
  }, [requestGpsLocation, settings.locationMode]);

  // Sync localized address and city when user changes language
  useEffect(() => {
    if (settings.locationMode === 'gps' && lastLocRef.current) {
      resolveLocationTelemetry(
        lastLocRef.current.coords,
        settings.language,
        lastLocRef.current.timestamp
      ).then((details) => {
        setGpsDetails(details);
        setGpsCoords((prev) =>
          prev ? { ...prev, cityName: details.cityName } : null
        );
      }).catch(() => { });
    }
  }, [settings.language, settings.locationMode]);

  // Weather update on location or significant movement (>= 1.5 km or city switch)
  useEffect(() => {
    const lastWeather = lastWeatherCoordsRef.current;
    const dist = lastWeather
      ? calculateHaversineDistanceKm(lastWeather.lat, lastWeather.lon, activeLat, activeLon)
      : Infinity;

    if (dist >= 1.5 || !lastWeather || lastWeather.cityName !== activeCityName) {
      lastWeatherCoordsRef.current = { lat: activeLat, lon: activeLon, cityName: activeCityName };
      loadWeather(activeLat, activeLon, activeCityName);
    }
  }, [activeLat, activeLon, activeCityName, loadWeather]);

  // Live clock tick
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    if (settings.locationMode === 'gps') {
      await requestGpsLocation();
    }
    await loadWeather(activeLat, activeLon, activeCityName);
    lastWeatherCoordsRef.current = { lat: activeLat, lon: activeLon, cityName: activeCityName };
    setRefreshing(false);
  }, [activeLat, activeLon, activeCityName, loadWeather, requestGpsLocation, settings.locationMode]);

  const prayer = getPrayerTimesForLocation(
    activeLat,
    activeLon,
    now,
    settings.calculationMethod,
    settings.madhab,
    settings.offsets,
    settings.highLatitudeRule,
    settings.polarCircleResolution
  );

  const ephem = calculateEphemeris(activeLat, activeLon, now, {
    pressureHpa: weather.surfacePressureHpa,
    tempC: weather.tempC,
    cloudCoverPct: weather.cloudCoverPct,
    humidityPct: weather.humidity,
  });
  const hijri = formatHijriUmmAlQura(now, settings.language, settings.hijriAdjustment);

  // Request notification permission once on launch
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // Synchronize native widgets and schedule exact prayer notifications
  const syncWidgetsAndNotifications = useCallback(() => {
    syncPrayerWidget({
      prayer,
      cityName: activeCityName,
      hijri,
      language: settings.language,
      widgetSettings: settings.widgetSettings,
    });
    schedulePrayerNotifications({
      prayers: prayer.prayers,
      cityName: activeCityName,
      settings,
      language: settings.language,
      latitude: activeLat,
      longitude: activeLon,
    });
    syncOngoingPrayerNotification({
      prayer,
      cityName: activeCityName,
      hijri,
      settings,
      language: settings.language,
    });
  }, [
    prayer,
    activeCityName,
    hijri,
    settings,
    activeLat,
    activeLon,
  ]);

  useEffect(() => {
    syncWidgetsAndNotifications();
  }, [syncWidgetsAndNotifications]);

  // Re-sync widgets when the app is brought back to the foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncWidgetsAndNotifications();
      }
    });
    return () => sub.remove();
  }, [syncWidgetsAndNotifications]);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'dashboard', label: t.tabDashboard },
    { key: 'prayers', label: t.tabPrayers },
    { key: 'moon', label: t.tabMoon },
    { key: 'weather', label: t.tabWeather },
  ];

  const handleSelectTab = (tabKey: Tab) => {
    if (tabKey === 'qibla') {
      if (activeTab !== 'qibla') {
        previousTabRef.current = activeTab;
      }
    }
    setActiveTab(tabKey);
    mainScrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const cycleLanguage = useCallback(() => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch { }
    const nextLang: SupportedLanguage =
      settings.language === 'fr'
        ? 'ar'
        : settings.language === 'ar'
          ? 'en'
          : 'fr';
    onSaveSettings({ language: nextLang });
  }, [settings.language, onSaveSettings]);

  const pillBg = isDark ? '#0f4d44' : '#00798e';
  const pillFg = '#f2e7d2';
  const pillFgSoft = 'rgba(242, 231, 210, 0.70)';
  const pillSeparator = 'rgba(207, 174, 104, 0.35)';

  return (
    // edges={['left','right']} : le haut est géré manuellement via marginTop de la bannière
    // (évite le double décalage insets.top qui créait un grand vide sous la barre d'état).
    <SafeAreaView
      edges={['left', 'right']}
      style={[styles.container, { backgroundColor: theme.bg }]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.bg}
        translucent={true}
      />

      {/* ▶ JOUR/NUIT : bannière d'en-tête avec contour or métallisé Wal-Asr */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={14}
        angle="horizontal"
        glow={true}
        style={[styles.appHeaderWrapper, { marginTop: topPadding, width: 'auto', zIndex: 60 }]}
      >
        <DynamicBanner
          lightXml={BANNER_BG1_SVG_LIGHT}
          lat={activeLat}
          lon={activeLon}
          style={{ width: '100%' }}
        >
          {(isNight) => (
            <View style={[styles.appHeader, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
              <View>
                {settings.language === 'ar' ? (
                  <Text style={[styles.brandTitle, { color: isNight ? '#F2E7D2' : '#0F4D44' }]}>
                    {'العَصْر'}
                  </Text>
                ) : (
                  <SvgXml
                    xml={isNight ? WALASR_LOGO_DARK_SVG : WALASR_LOGO_LIGHT_SVG}
                    width={110}
                    height={22}
                  />
                )}
              </View>
            </View>
          )}
        </DynamicBanner>
      </GoldBorderCard>

      {/* Conteneur principal avec Défilement Arrière-Plan et Menu Flottant Haut */}
      <View style={styles.mainScrollContainer}>
        {/* Tab content inside main scroll view */}
        <ScrollView
          ref={mainScrollRef}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: 78,
              paddingBottom: insets.bottom + 85,
            },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.emerald}
            />
          }
        >
          {/* Floating Quran Mini Player when active outside Quran modal */}
          {!quranModalVisible && !floatingDismissed && quranAudio.surahNumber !== null && quranAudio.ayahNumber !== null && (
            <View style={{ marginTop: 2, marginBottom: 4 }}>
              <QuranMiniPlayer
                surahNumber={quranAudio.surahNumber}
                ayahNumber={quranAudio.ayahNumber}
                reciterId={quranAudio.reciterId}
                isPlaying={quranAudio.isPlaying}
                isLoading={quranAudio.isLoading}
                volume={quranAudio.volume}
                isMuted={quranAudio.isMuted}
                isRTL={isRTL}
                language={settings.language}
                onPlayPause={() => {
                  if (quranAudio.isPlaying) {
                    quranAudio.pauseQuranAudio();
                  } else {
                    quranAudio.resumeQuranAudio();
                  }
                }}
                onNext={quranAudio.playNextAyah}
                onPrevious={quranAudio.playPreviousAyah}
                onNextSurah={quranAudio.playNextSurah}
                onPreviousSurah={quranAudio.playPreviousSurah}
                onStop={() => {
                  try {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  } catch { }
                  setFloatingDismissed(true);
                  quranAudio.stopQuranAudio();
                }}
                onOpenSurahPicker={() => setSurahPickerVisible(true)}
                onOpenReciterPicker={() => {
                  dismissQibla();
                  setQuranModalVisible(true);
                }}
                onOpenQuran={() => {
                  dismissQibla();
                  setQuranModalVisible(true);
                }}
                onVolumeChange={quranAudio.setAudioVolume}
                onToggleMute={quranAudio.toggleAudioMute}
              />
            </View>
          )}

          {activeTab === 'dashboard' && (
            <>
              <PrayerHeroCard
                prayer={prayer}
                hijriFormatted={hijri.formatted}
                cityName={activeCityName}
                language={settings.language}
              />
              <WeatherSummaryCard
                weather={weather}
                ephem={ephem}
                onPressDetails={() => handleSelectTab('weather')}
                language={settings.language}
              />
              <CalendarCard
                initialDate={now}
                language={settings.language}
                onSelectDate={() => { }}
                showWeekStrip={false}
                showConcordance={false}
                style={{ marginTop: 26 }}
              />
              <EphemerisSummaryCard
                ephem={ephem}
                lat={activeLat}
                lon={activeLon}
                cityName={activeCityName}
                onPressSun={() => handleSelectTab('prayers')}
                onPressMoon={() => handleSelectTab('moon')}
                language={settings.language}
                showSkyConditions={false}
              />
            </>
          )}

          {activeTab === 'prayers' && (
            <>
              <PrayerTimesList
                prayers={prayer.prayers}
                lat={activeLat}
                lon={activeLon}
                settings={settings}
                prayerSummary={prayer}
                cityName={activeCityName}
                hijriFormatted={hijri.formatted}
              />
              <SunDetailView
                lat={activeLat}
                lon={activeLon}
                cityName={activeCityName}
                ephem={ephem}
                language={settings.language}
              />
            </>
          )}

          {activeTab === 'weather' && (
            <WeatherCard
              weather={weather}
              ephem={ephem}
              scrollRef={mainScrollRef}
              language={settings.language}
              lat={activeLat}
              lon={activeLon}
              cityName={activeCityName}
              hijriFormatted={hijri.formatted}
            />
          )}

          {activeTab === 'moon' && (
            <>
              <CalendarCard
                initialDate={now}
                language={settings.language}
                onSelectDate={() => { }}
                style={{ marginTop: 0 }}
              />
              <MoonDetailView
                lat={activeLat}
                lon={activeLon}
                cityName={activeCityName}
                ephem={ephem}
                prayer={prayer}
                language={settings.language}
                hijriAdjustment={settings.hijriAdjustment}
              />
            </>
          )}

          {activeTab === 'qibla' && (
            <QiblaCompass
              targetAngleDeg={prayer.qiblaAngleDeg}
              latitude={activeLat}
              longitude={activeLon}
              language={settings.language}
              onClose={dismissQibla}
            />
          )}
        </ScrollView>

        {/* ── 1. Fondu haut de page (masque doucement le contenu qui défile derrière la pastille haute) ── */}
        <View
          pointerEvents="none"
          style={styles.topFadeContainer}
        >
          {[0.95, 0.75, 0.50, 0.25, 0.08, 0.00].map((opacity, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                backgroundColor: isDark
                  ? `rgba(18, 19, 22, ${opacity})`
                  : `rgba(250, 247, 242, ${opacity})`,
              }}
            />
          ))}
        </View>

        {/* ── 2. Pastille flottante en haut (style FloatingTabPill comme en bas) ── */}
        <View
          pointerEvents="box-none"
          style={styles.floatingTopNavWrapper}
        >
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={23}
            angle="diagonal"
            innerBackgroundColor={pillBg}
            glow={true}
            style={{ marginHorizontal: 16 }}
          >
            <View
              style={[
                styles.floatingNavCapsule,
                {
                  backgroundColor: 'transparent',
                  borderWidth: 0,
                  shadowOpacity: 0,
                  elevation: 0,
                  marginHorizontal: 0,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <View style={[styles.tabsInnerGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                {tabs.map((tabItem) => {
                  const isActive = activeTab === tabItem.key;
                  return (
                    <React.Fragment key={tabItem.key}>
                      <TouchableOpacity
                        style={[
                          styles.floatingTabItem,
                          isActive && {
                            backgroundColor: '#f2e7d2',
                            borderRadius: 19,
                          },
                        ]}
                        onPress={() => handleSelectTab(tabItem.key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isActive }}
                        activeOpacity={0.72}
                        focusable={false}
                      >
                        <Text
                          style={[
                            styles.floatingTabText,
                            {
                              color: isActive
                                ? (isDark ? '#059669' : '#00798e')
                                : pillFg,
                              fontFamily: isActive ? 'Outfit_700Bold' : 'Outfit_500Medium',
                              fontWeight: isActive ? '700' : '500',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {tabItem.label}
                        </Text>
                      </TouchableOpacity>

                      <View style={[styles.floatingNavDivider, { backgroundColor: pillSeparator }]} />
                    </React.Fragment>
                  );
                })}
              </View>

              <TouchableOpacity
                style={styles.floatingLangBtn}
                onPress={cycleLanguage}
                activeOpacity={0.72}
                focusable={false}
                accessibilityRole="button"
                accessibilityLabel={
                  settings.language === 'fr'
                    ? 'Langue : Français (toucher pour changer)'
                    : settings.language === 'ar'
                      ? 'اللغة: العربية (المس للتغيير)'
                      : 'Language: English (tap to change)'
                }
              >
                <Ionicons name="globe-outline" size={14} color={pillFg} />
                <Text
                  style={[
                    styles.floatingLangText,
                    { color: pillFg, fontFamily: 'Outfit_700Bold' },
                    isRTL ? { marginRight: 2 } : { marginLeft: 2 },
                  ]}
                >
                  {settings.language === 'ar' ? 'ع' : settings.language.toUpperCase()}
                </Text>
              </TouchableOpacity>
            </View>
          </GoldBorderCard>
        </View>
      </View>

      {/* Settings Modal */}
      <SettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        settings={settings}
        onSaveSettings={onSaveSettings}
        onRequestGpsLocation={requestGpsLocation}
        gpsDetails={gpsDetails}
        isLocating={isLocating}
        gpsError={gpsError}
      />

      {/* Saint Coran - Module de Lecture et d'Écoute */}
      <QuranModal
        visible={quranModalVisible}
        onClose={() => {
          setFloatingDismissed(false);
          setQuranModalVisible(false);
          dismissQibla();
        }}
        keepAwakeMode={settings.keepAwakeMode}
        quranSettings={settings.quranSettings}
        onSaveSettings={onSaveSettings}
        language={settings.language}
      />

      {/* Surah Picker Modal for Home Mini Player */}
      <SurahPickerModal
        visible={surahPickerVisible}
        selectedSurahNumber={quranAudio.surahNumber || 1}
        onSelectSurah={(surah) => {
          setSurahPickerVisible(false);
          quranAudio.playAyah(surah.number, 1);
        }}
        onClose={() => setSurahPickerVisible(false)}
        language={settings.language}
      />
      {/* ── Pastille flottante en bas (style FloatingTabPill YO) ── */}
      {/* box-none : l'enveloppe plein-écran ne capture aucun touch, */}
      {/* seule la pastille elle-même reste interactive.            */}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: insets.bottom + 16,
          alignItems: 'center',
          zIndex: 50,
        }}
      >
        <HeaderShortcutPill
          isDark={isDark}
          accentColor={theme.emerald}
          accentLight={theme.emeraldLight}
          items={[
            {
              id: 'qibla',
              icon: 'compass-outline',
              label: t.tabQibla,
              active: activeTab === 'qibla' && !quranModalVisible,
              onPress: () => handleSelectTab(activeTab === 'qibla' ? (previousTabRef.current || 'dashboard') : 'qibla'),
            },
            {
              id: 'quran',
              icon: 'book-outline',
              label: t.tabQuran,
              active: quranModalVisible,
              accessibilityLabel: 'Saint Coran - Lecture et Écoute',
              onPress: () => {
                dismissQibla();
                setQuranModalVisible(true);
              },
            },
            {
              id: 'theme',
              icon:
                settings.themeMode === 'auto'
                  ? 'phone-portrait-outline'
                  : settings.themeMode === 'light'
                    ? 'sunny-outline'
                    : 'moon-outline',
              label: '',
              accessibilityLabel:
                settings.themeMode === 'auto'
                  ? (settings.language === 'ar' ? 'الوضع التلقائي (حسب الهاتف)' : settings.language === 'en' ? 'Auto mode (system)' : 'Mode automatique (système)')
                  : settings.themeMode === 'light'
                    ? (settings.language === 'ar' ? 'الوضع النهاري' : settings.language === 'en' ? 'Light mode' : 'Mode clair')
                    : (settings.language === 'ar' ? 'الوضع الليلي' : settings.language === 'en' ? 'Dark mode' : 'Mode sombre'),
              onPress: () => {
                const nextMode =
                  settings.themeMode === 'auto'
                    ? 'light'
                    : settings.themeMode === 'light'
                      ? 'dark'
                      : 'auto';
                onSaveSettings({ themeMode: nextMode });
              },
            },
            {
              id: 'settings',
              icon: 'options-outline',
              label: '',
              accessibilityLabel: 'Réglages',
              onPress: () => {
                dismissQibla();
                setSettingsModalVisible(true);
              },
            },
          ]}
        />
      </View>

      {/* ── Fondu bas de page (masque le contenu qui passe derrière la pastille) ── */}
      {/* Implémenté sans expo-linear-gradient : calques rgba empilés.             */}
      {/* pointerEvents="none" : totalement transparent aux touches.               */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: insets.bottom + 80,
        }}
      >
        {/* 6 tranches du plus transparent (haut) au plus opaque (bas) */}
        {[0.00, 0.05, 0.15, 0.30, 0.55, 0.80].map((opacity, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              backgroundColor: isDark
                ? `rgba(11, 19, 30, ${opacity})`
                : `rgba(246, 241, 234, ${opacity})`,
            }}
          />
        ))}
      </View>

    </SafeAreaView>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    Outfit_900Black,
  });
  const [settings, setSettings] = useState<AppSettings>(() => getSettings());
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    loadSettingsFromStorage()
      .then((loaded) => {
        if (isMounted) {
          setSettings({ ...loaded });
          setIsSettingsLoaded(true);
        }
      })
      .catch((err) => {
        console.warn('[App] Error loading persistent settings:', err);
        if (isMounted) {
          setIsSettingsLoaded(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveSettings = (newPartial: Partial<AppSettings>) => {
    const updated = saveSettings(newPartial);
    setSettings({ ...updated });
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider themeMode={settings.themeMode}>
        {!isSplashDone || !isSettingsLoaded || !fontsLoaded ? (
          <MihrabSplashScreen onFinish={() => setIsSplashDone(true)} />
        ) : !settings.hasCompletedOnboarding ? (
          <OnboardingFlow
            initialSettings={settings}
            onComplete={handleSaveSettings}
          />
        ) : (
          <MainScreen settings={settings} onSaveSettings={handleSaveSettings} />
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  appHeaderWrapper: {
    overflow: 'hidden',
    position: 'relative',
    marginHorizontal: 12,
    borderRadius: 14,
    minHeight: HEADER_HEIGHT,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    minHeight: HEADER_HEIGHT,
  },
  brandTitle: {
    fontFamily: 'Outfit_900Black',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  brandSub: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  mainScrollContainer: {
    flex: 1,
    position: 'relative',
  },
  scrollView: {
    flex: 1,
  },
  topFadeContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 70,
    zIndex: 35,
  },
  floatingTopNavWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 16,
    zIndex: 50,
  },
  floatingNavCapsule: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingHorizontal: 8,
    borderRadius: 23,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 5,
  },
  tabsInnerGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  floatingTabItem: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingTabText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_500Medium',
  },
  floatingNavDivider: {
    width: 1,
    height: 20,
    marginHorizontal: 3,
  },
  floatingLangBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    paddingHorizontal: 8,
  },
  floatingLangText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    fontWeight: '800',
  },
  floatingQuranWrap: {
    zIndex: 10,
  },
  scrollContent: {
    paddingBottom: 90,
  },
});