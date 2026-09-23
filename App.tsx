import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  StyleSheet,
  StatusBar,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Colors } from './src/theme/colors';
import { formatHijriUmmAlQura } from './src/lib/hijri';
import { calculateEphemeris } from './src/lib/ephemeris';
import { getPrayerTimesForLocation } from './src/lib/prayerService';
import { fetchCurrentWeather, CurrentWeather } from './src/lib/weatherService';
import {
  getSettings,
  saveSettings,
  AppSettings,
} from './src/lib/settingsService';
import { PrayerHeroCard } from './src/components/PrayerHeroCard';
import { PrayerTimesList } from './src/components/PrayerTimesList';
import { WeatherCard } from './src/components/WeatherCard';
import { EphemerisCard } from './src/components/EphemerisCard';
import { MoonCard } from './src/components/MoonCard';
import { QiblaCompass } from './src/components/QiblaCompass';
import { SettingsModal } from './src/components/SettingsModal';

type Tab = 'dashboard' | 'prayers' | 'ephemeris' | 'qibla';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(new Date());

  // Settings & Location state
  const [settings, setSettings] = useState<AppSettings>(getSettings());
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);

  // GPS position cache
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

  // Determine active coordinates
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

  const handleSaveSettings = (newPartial: Partial<AppSettings>) => {
    const updated = saveSettings(newPartial);
    setSettings({ ...updated });
  };

  const prayer = getPrayerTimesForLocation(
    activeLat,
    activeLon,
    now,
    settings.calculationMethod,
    settings.madhab,
    settings.offsets
  );

  const ephem = calculateEphemeris(activeLat, activeLon, now);
  const hijri = formatHijriUmmAlQura(now);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />

      {/* App Header */}
      <View style={styles.appHeader}>
        <View>
          <Text style={styles.brandTitle}>Wal-asr</Text>
          <Text style={styles.brandSub}>وَالْعَصْرِ · Par le Temps</Text>
        </View>

        <View style={styles.headerRight}>
          <View style={styles.liveClock}>
            <Text style={styles.liveClockText}>
              {String(now.getHours()).padStart(2, '0')}:
              {String(now.getMinutes()).padStart(2, '0')}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => setSettingsModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="options-outline" size={20} color={Colors.gold} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'dashboard' && styles.tabButtonActive]}
          onPress={() => setActiveTab('dashboard')}
        >
          <Text style={[styles.tabText, activeTab === 'dashboard' && styles.tabTextActive]}>
            Accueil
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'prayers' && styles.tabButtonActive]}
          onPress={() => setActiveTab('prayers')}
        >
          <Text style={[styles.tabText, activeTab === 'prayers' && styles.tabTextActive]}>
            Prières
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'ephemeris' && styles.tabButtonActive]}
          onPress={() => setActiveTab('ephemeris')}
        >
          <Text style={[styles.tabText, activeTab === 'ephemeris' && styles.tabTextActive]}>
            Ciel
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'qibla' && styles.tabButtonActive]}
          onPress={() => setActiveTab('qibla')}
        >
          <Text style={[styles.tabText, activeTab === 'qibla' && styles.tabTextActive]}>
            Qibla
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.gold}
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
            <WeatherCard weather={weather} />
            <EphemerisCard ephem={ephem} />
            <MoonCard ephem={ephem} prayer={prayer} />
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
        onSaveSettings={handleSaveSettings}
        onRequestGpsLocation={requestGpsLocation}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  appHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  brandTitle: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandSub: {
    color: Colors.goldText,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveClock: {
    backgroundColor: Colors.badgeBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  liveClockText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.badgeBg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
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
    backgroundColor: Colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  tabButtonActive: {
    backgroundColor: Colors.goldMuted,
    borderColor: Colors.gold,
  },
  tabText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  tabTextActive: {
    color: Colors.goldLight,
    fontWeight: '700',
  },
  scrollContent: {
    paddingBottom: 32,
  },
});
