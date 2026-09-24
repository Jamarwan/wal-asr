import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { PrayerHeroCard } from './src/components/PrayerHeroCard';
import { WeatherCard } from './src/components/WeatherCard';
import { WeatherSummaryCard } from './src/components/WeatherSummaryCard';
import { EphemerisSummaryCard } from './src/components/EphemerisSummaryCard';
import { PrayerTimesList } from './src/components/PrayerTimesList';
import { EphemerisCard } from './src/components/EphemerisCard';
import { MoonCard } from './src/components/MoonCard';
import { QiblaCompass } from './src/components/QiblaCompass';
import { SettingsModal, GpsDetails } from './src/components/SettingsModal';
import { OnboardingFlow } from './src/components/OnboardingFlow';
import { MihrabSplashScreen } from './src/components/MihrabSplashScreen';
import { SunDetailView } from './src/components/SunDetailView';
import { MoonDetailView } from './src/components/MoonDetailView';

import { getPrayerTimesForLocation } from './src/lib/prayerService';
import { calculateEphemeris } from './src/lib/ephemeris';
import { formatHijriUmmAlQura } from './src/lib/hijri';
import { fetchCurrentWeather, CurrentWeather } from './src/lib/weatherService';
import {
  AppSettings,
  getSettings,
  saveSettings,
} from './src/lib/settingsService';

type Tab = 'dashboard' | 'prayers' | 'weather' | 'ephemeris' | 'moon' | 'qibla';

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

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(new Date());

  const androidStatusBarHeight = StatusBar.currentHeight ?? 0;
  const topPadding = Math.max(insets.top, androidStatusBarHeight) + 8;

  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lon: number;
    cityName: string;
  } | null>(null);
  const [gpsDetails, setGpsDetails] = useState<GpsDetails | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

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
        } catch {}
      }

      // 1. Instant fix from last known hardware position
      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown && lastKnown.coords) {
          setGpsCoords((prev) => prev || {
            lat: lastKnown.coords.latitude,
            lon: lastKnown.coords.longitude,
            cityName: 'Position actuelle',
          });
        }
      } catch {}

      // 2. High precision fresh GPS fix directly from hardware GNSS satellites
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });

      let detectedCity = '';
      let district = '';
      let region = '';
      let country = '';
      let formattedAddress = '';

      // Step A: Native Geocoder on Android/iOS
      try {
        const geocoded = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });

        if (geocoded && geocoded.length > 0) {
          const geo = geocoded[0];
          district = geo.district || geo.subregion || geo.street || '';
          detectedCity = geo.city || geo.subregion || geo.region || '';
          region = geo.region || '';
          country = geo.country || '';
          formattedAddress = [district, detectedCity, country].filter(Boolean).join(', ');
        }
      } catch (e) {
        console.log('Native reverseGeocode error:', e);
      }

      // Step B: Purely dynamic online reverse-geocoding enrichment (Zero hardcoding)
      // Resolves exact neighborhood boundaries based strictly on real latitude & longitude
      try {
        const photonRes = await fetch(
          `https://photon.komoot.io/reverse?lat=${loc.coords.latitude}&lon=${loc.coords.longitude}`,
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
              (item, idx, arr) => item && arr.indexOf(item) === idx
            );
            formattedAddress = parts.join(', ');
          }
        }
      } catch (e) {
        // Fallback to native geocoding
      }

      // If city is still empty, fallback cleanly
      if (!detectedCity) {
        detectedCity = district || region || 'Position satellite';
      }

      // Clean city resolution:
      // The hero card and weather header display the recognized city name (e.g. "Dakar").
      // The district/neighborhood is preserved in gpsDetails for granular telemetry.
      const primaryCity = detectedCity || (district?.toLowerCase().includes('dakar') ? 'Dakar' : district) || 'Dakar';
      const displayName = primaryCity;

      const details: GpsDetails = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        altitude: loc.coords.altitude != null ? Math.round(loc.coords.altitude) : null,
        accuracy: loc.coords.accuracy != null ? Number(loc.coords.accuracy.toFixed(1)) : null,
        heading: loc.coords.heading != null ? Math.round(loc.coords.heading) : null,
        speed: loc.coords.speed != null ? Number(loc.coords.speed.toFixed(1)) : null,
        cityName: displayName,
        district: district || undefined,
        region: region || undefined,
        country: country || undefined,
        formattedAddress: formattedAddress || displayName,
        timestamp: loc.timestamp,
      };

      setGpsDetails(details);
      setGpsCoords({
        lat: loc.coords.latitude,
        lon: loc.coords.longitude,
        cityName: displayName,
      });
    } catch (e: any) {
      console.log('GPS Error:', e);
      setGpsError(e?.message || 'Erreur acquisition satellite');
    } finally {
      setIsLocating(false);
    }
  }, []);

  const activeLat =
    settings.locationMode === 'city'
      ? settings.selectedCity.latitude
      : (gpsCoords?.lat ?? settings.selectedCity.latitude);

  const activeLon =
    settings.locationMode === 'city'
      ? settings.selectedCity.longitude
      : (gpsCoords?.lon ?? settings.selectedCity.longitude);

  const activeCityName =
    settings.locationMode === 'city'
      ? settings.selectedCity.name
      : (gpsCoords?.cityName ?? settings.selectedCity.name);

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
    isDay: true,
    hourly: [],
    daily: [],
    cityName: activeCityName,
  });

  const loadWeather = useCallback(async () => {
    const data = await fetchCurrentWeather(activeLat, activeLon, activeCityName);
    setWeather(data);
  }, [activeLat, activeLon, activeCityName]);

  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let isMounted = true;

    requestGpsLocation();

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Highest,
        timeInterval: 8000,
        distanceInterval: 5,
      },
      (freshLoc) => {
        if (!isMounted) return;
        setGpsCoords((prev) => ({
          lat: freshLoc.coords.latitude,
          lon: freshLoc.coords.longitude,
          cityName: prev?.cityName || 'Position satellite',
        }));
        setGpsDetails((prev) => ({
          latitude: freshLoc.coords.latitude,
          longitude: freshLoc.coords.longitude,
          altitude: freshLoc.coords.altitude != null ? Math.round(freshLoc.coords.altitude) : (prev?.altitude ?? null),
          accuracy: freshLoc.coords.accuracy != null ? Number(freshLoc.coords.accuracy.toFixed(1)) : (prev?.accuracy ?? null),
          heading: freshLoc.coords.heading != null ? Math.round(freshLoc.coords.heading) : (prev?.heading ?? null),
          speed: freshLoc.coords.speed != null ? Number(freshLoc.coords.speed.toFixed(1)) : (prev?.speed ?? null),
          cityName: prev?.cityName || 'Position satellite',
          district: prev?.district,
          region: prev?.region,
          country: prev?.country,
          formattedAddress: prev?.formattedAddress,
          timestamp: freshLoc.timestamp,
        }));
      }
    ).then((sub) => {
      subscription = sub;
    }).catch(() => {});

    return () => {
      isMounted = false;
      if (subscription) subscription.remove();
    };
  }, [requestGpsLocation]);

  useEffect(() => {
    loadWeather();
    const interval = setInterval(() => {
      setNow(new Date());
    }, 10000);
    return () => clearInterval(interval);
  }, [loadWeather]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    if (settings.locationMode === 'gps') {
      await requestGpsLocation();
    }
    await loadWeather();
    setRefreshing(false);
  }, [loadWeather, requestGpsLocation, settings.locationMode]);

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

  const ephem = calculateEphemeris(activeLat, activeLon, now);
  const hijri = formatHijriUmmAlQura(now);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.bg}
        translucent={true}
      />

      {/* App Header with safe notch padding */}
      <View style={[styles.appHeader, { paddingTop: topPadding }]}>
        <View>
          <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>Wal-asr</Text>
          <Text style={[styles.brandSub, { color: theme.emerald }]}>وَالْعَصْرِ · Par le Temps</Text>
        </View>

        <View style={styles.headerRight}>
          {/* Pastille Qibla */}
          <TouchableOpacity
            style={[
              styles.qiblaBadge,
              {
                backgroundColor: activeTab === 'qibla' ? theme.emerald : theme.badgeBg,
                borderColor: activeTab === 'qibla' ? theme.emeraldLight : theme.border,
              },
            ]}
            onPress={() => setActiveTab(activeTab === 'qibla' ? 'dashboard' : 'qibla')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="compass-outline"
              size={15}
              color={activeTab === 'qibla' ? '#FFFFFF' : theme.emerald}
            />
            <Text
              style={[
                styles.qiblaBadgeText,
                { color: activeTab === 'qibla' ? '#FFFFFF' : theme.textPrimary },
              ]}
            >
              Qibla
            </Text>
          </TouchableOpacity>

          <View style={[styles.liveClock, { backgroundColor: theme.badgeBg }]}>
            <Text style={[styles.liveClockText, { color: theme.textPrimary }]}>
              {String(now.getHours()).padStart(2, '0')}:
              {String(now.getMinutes()).padStart(2, '0')}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.settingsBtn, { backgroundColor: theme.badgeBg, borderColor: theme.border }]}
            onPress={() => setSettingsModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="options-outline" size={20} color={theme.emerald} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {[
          { key: 'dashboard', label: 'Accueil' },
          { key: 'prayers', label: 'Prières' },
          { key: 'weather', label: 'Météo' },
          { key: 'ephemeris', label: 'Soleil' },
          { key: 'moon', label: 'Lune' },
        ].map((t) => {
          const isActive = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[
                styles.tabButton,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
                isActive && { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald },
              ]}
              onPress={() => setActiveTab(t.key as Tab)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: theme.textSecondary },
                  isActive && { color: isDark ? theme.emeraldLight : theme.emerald, fontWeight: '800' },
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        ref={mainScrollRef}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.emerald}
          />
        }
      >
        {activeTab === 'dashboard' && (
          <>
            {/* Résumé 1 : Prières (Prochaine Prière Hero) */}
            <PrayerHeroCard
              prayer={prayer}
              hijriFormatted={hijri.formatted}
              cityName={activeCityName}
            />

            {/* Résumé 2 : Météo Actuelle */}
            <WeatherSummaryCard
              weather={weather}
              onPressDetails={() => setActiveTab('weather')}
            />

            {/* Résumé 3 : Éphémérides Célestes (Soleil & Lune) */}
            <EphemerisSummaryCard
              ephem={ephem}
              onPressSun={() => setActiveTab('ephemeris')}
              onPressMoon={() => setActiveTab('moon')}
            />
          </>
        )}

        {activeTab === 'prayers' && (
          <>
            <PrayerHeroCard
              prayer={prayer}
              hijriFormatted={hijri.formatted}
              cityName={activeCityName}
            />
            <PrayerTimesList prayers={prayer.prayers} />
          </>
        )}

        {activeTab === 'weather' && (
          <WeatherCard weather={weather} scrollRef={mainScrollRef} />
        )}

        {activeTab === 'ephemeris' && (
          <SunDetailView
            lat={activeLat}
            lon={activeLon}
            cityName={activeCityName}
            ephem={ephem}
          />
        )}

        {activeTab === 'moon' && (
          <MoonDetailView
            lat={activeLat}
            lon={activeLon}
            cityName={activeCityName}
            ephem={ephem}
            prayer={prayer}
          />
        )}

        {activeTab === 'qibla' && (
          <QiblaCompass targetAngleDeg={prayer.qiblaAngleDeg} />
        )}
      </ScrollView>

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
    </SafeAreaView>
  );
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => getSettings());
  const [isSplashDone, setIsSplashDone] = useState(false);

  const handleSaveSettings = (newPartial: Partial<AppSettings>) => {
    const updated = saveSettings(newPartial);
    setSettings({ ...updated });
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider themeMode={settings.themeMode}>
        {!isSplashDone ? (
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
  appHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qiblaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  qiblaBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  liveClock: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  liveClockText: {
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  tabText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  scrollContent: {
    paddingBottom: 32,
  },
});
