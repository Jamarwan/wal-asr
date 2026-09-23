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
import { Colors } from './src/theme/colors';
import { formatHijriUmmAlQura } from './src/lib/hijri';
import { calculateEphemeris } from './src/lib/ephemeris';
import { getPrayerTimesForLocation } from './src/lib/prayerService';
import { fetchCurrentWeather, CurrentWeather } from './src/lib/weatherService';
import { PrayerHeroCard } from './src/components/PrayerHeroCard';
import { PrayerTimesList } from './src/components/PrayerTimesList';
import { WeatherCard } from './src/components/WeatherCard';
import { EphemerisCard } from './src/components/EphemerisCard';
import { MoonCard } from './src/components/MoonCard';
import { QiblaCompass } from './src/components/QiblaCompass';

type Tab = 'dashboard' | 'prayers' | 'ephemeris' | 'qibla';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(new Date());

  // Dakar par défaut
  const [lat] = useState(14.6937);
  const [lon] = useState(-17.4441);
  const [cityName] = useState('Dakar');

  const [weather, setWeather] = useState<CurrentWeather>({
    tempC: 28,
    feelsLikeC: 30,
    description: 'Ensoleillé',
    conditionCode: 800,
    humidity: 72,
    windKph: 16,
    isDay: true,
    hourly: [],
    cityName: 'Dakar',
  });

  const loadWeather = useCallback(async () => {
    const data = await fetchCurrentWeather(lat, lon, cityName);
    setWeather(data);
  }, [lat, lon, cityName]);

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
    await loadWeather();
    setRefreshing(false);
  }, [loadWeather]);

  const prayer = getPrayerTimesForLocation(lat, lon, now);
  const ephem = calculateEphemeris(lat, lon, now);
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
        <View style={styles.liveClock}>
          <Text style={styles.liveClockText}>
            {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}
          </Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'dashboard' && styles.tabButtonActive]}
          onPress={() => setActiveTab('dashboard')}
        >
          <Text style={[styles.tabText, activeTab === 'dashboard' && styles.tabTextActive]}>Accueil</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'prayers' && styles.tabButtonActive]}
          onPress={() => setActiveTab('prayers')}
        >
          <Text style={[styles.tabText, activeTab === 'prayers' && styles.tabTextActive]}>Prières</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'ephemeris' && styles.tabButtonActive]}
          onPress={() => setActiveTab('ephemeris')}
        >
          <Text style={[styles.tabText, activeTab === 'ephemeris' && styles.tabTextActive]}>Ciel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'qibla' && styles.tabButtonActive]}
          onPress={() => setActiveTab('qibla')}
        >
          <Text style={[styles.tabText, activeTab === 'qibla' && styles.tabTextActive]}>Qibla</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.gold} />}
      >
        {activeTab === 'dashboard' && (
          <>
            <PrayerHeroCard prayer={prayer} hijriFormatted={hijri.formatted} cityName={cityName} />
            <WeatherCard weather={weather} />
            <PrayerTimesList prayers={prayer.prayers} />
            <EphemerisCard ephem={ephem} />
            <MoonCard ephem={ephem} prayer={prayer} />
          </>
        )}

        {activeTab === 'prayers' && (
          <>
            <PrayerHeroCard prayer={prayer} hijriFormatted={hijri.formatted} cityName={cityName} />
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
            <PrayerHeroCard prayer={prayer} hijriFormatted={hijri.formatted} cityName={cityName} />
          </>
        )}
      </ScrollView>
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
