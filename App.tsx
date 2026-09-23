import React, { useState, useEffect, useCallback } from 'react';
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
import { PrayerTimesList } from './src/components/PrayerTimesList';
import { EphemerisCard } from './src/components/EphemerisCard';
import { MoonCard } from './src/components/MoonCard';
import { QiblaCompass } from './src/components/QiblaCompass';
import { SettingsModal } from './src/components/SettingsModal';
import { OnboardingFlow } from './src/components/OnboardingFlow';
import { MihrabSplashScreen } from './src/components/MihrabSplashScreen';

import { getPrayerTimesForLocation } from './src/lib/prayerService';
import { calculateEphemeris } from './src/lib/ephemeris';
import { formatHijriUmmAlQura } from './src/lib/hijri';
import { fetchCurrentWeather, CurrentWeather } from './src/lib/weatherService';
import {
  AppSettings,
  getSettings,
  saveSettings,
} from './src/lib/settingsService';

type Tab = 'dashboard' | 'prayers' | 'ephemeris' | 'moon' | 'qibla';

function MainScreen({
  settings,
  onSaveSettings,
}: {
  settings: AppSettings;
  onSaveSettings: (p: Partial<AppSettings>) => void;
}) {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();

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

  const requestGpsLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const loc = await Location.getCurrentPositionAsync({});
      let detectedCity = 'Position GPS';
      try {
        const [geo] = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        if (geo?.city) detectedCity = geo.city;
      } catch (e) {}

      setGpsCoords({
        lat: loc.coords.latitude,
        lon: loc.coords.longitude,
        cityName: detectedCity,
      });
    } catch (e) {
      console.log('GPS error:', e);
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
    isDay: true,
    hourly: [],
    cityName: activeCityName,
  });

  const loadWeather = useCallback(async () => {
    const data = await fetchCurrentWeather(activeLat, activeLon, activeCityName);
    setWeather(data);
  }, [activeLat, activeLon, activeCityName]);

  useEffect(() => {
    requestGpsLocation();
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
            <PrayerHeroCard
              prayer={prayer}
              hijriFormatted={hijri.formatted}
              cityName={activeCityName}
            />
            <WeatherCard weather={weather} />
            <PrayerTimesList prayers={prayer.prayers} />
            <EphemerisCard ephem={ephem} />
            <MoonCard ephem={ephem} prayer={prayer} />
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
            <MoonCard ephem={ephem} prayer={prayer} />
          </>
        )}

        {activeTab === 'ephemeris' && (
          <>
            <EphemerisCard ephem={ephem} />
            <WeatherCard weather={weather} />
          </>
        )}

        {activeTab === 'moon' && (
          <>
            <MoonCard ephem={ephem} prayer={prayer} />
            <PrayerHeroCard
              prayer={prayer}
              hijriFormatted={hijri.formatted}
              cityName={activeCityName}
            />
          </>
        )}

        {activeTab === 'qibla' && (
          <>
            <QiblaCompass targetAngleDeg={prayer.qiblaAngleDeg} />
            <PrayerHeroCard
              prayer={prayer}
              hijriFormatted={hijri.formatted}
              cityName={activeCityName}
            />
          </>
        )}
      </ScrollView>

      {/* Settings Modal */}
      <SettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        settings={settings}
        onSaveSettings={onSaveSettings}
        onRequestGpsLocation={requestGpsLocation}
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
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: 32,
  },
});
