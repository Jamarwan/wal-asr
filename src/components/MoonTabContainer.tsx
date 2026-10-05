import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Animated } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard, WALASR_GOLD_PALETTE } from './GoldBorderCard';
import { CalendarCard } from './CalendarCard';
import { MoonDetailView } from './MoonDetailView';
import { AppSettings } from '../lib/settingsService';
import { EphemerisData } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';
import { CurrentWeather } from '../lib/weatherService';

interface MoonTabContainerProps {
  now: Date;
  settings: AppSettings;
  activeLat: number;
  activeLon: number;
  activeCityName: string;
  ephem: EphemerisData;
  prayer: PrayerSummary;
  weather: CurrentWeather;
}

export function MoonTabContainer({
  now,
  settings,
  activeLat,
  activeLon,
  activeCityName,
  ephem,
  prayer,
  weather,
}: MoonTabContainerProps) {
  const { theme, isDark } = useTheme();
  const [isReady, setIsReady] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const isRTL = settings.language === 'ar';

  useEffect(() => {
    // Permet au thread UI d'activer instantanément la pastille de l'onglet sans aucun gel
    const timer = setTimeout(() => {
      setIsReady(true);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }, 45);

    return () => clearTimeout(timer);
  }, [fadeAnim]);

  if (!isReady) {
    return (
      <View style={styles.loaderWrapper}>
        <GoldBorderCard
          palette={WALASR_GOLD_PALETTE}
          borderWidth={1.5}
          borderRadius={20}
          angle="diagonal"
          glow={true}
          innerBackgroundColor={isDark ? '#0F1518' : '#FAF6F0'}
          style={styles.loaderCard}
          contentStyle={styles.loaderCardContent}
        >
          {/* Titre */}
          <Text style={[styles.loaderTitle, { color: theme.textPrimary }]}>
            {isRTL
              ? 'جارٍ حساب الإحداثيات الفلكية...'
              : settings.language === 'en'
              ? 'Calculating astronomical data...'
              : 'Calculs astronomiques en cours...'}
          </Text>

          {/* Sous-titre explicatif */}
          <Text style={[styles.loaderSubtitle, { color: theme.textSecondary }]}>
            {isRTL
              ? 'تهيئة مسار القمر ومراحل الهلال والتقويم الفلكي بدقة...'
              : settings.language === 'en'
              ? 'Aligning lunar ephemeris, trajectory arc and perpetual calendar...'
              : 'Alignement des éphémérides lunaires, trajectoire céleste et calendrier perpétuel...'}
          </Text>

          {/* Indicateur d'activité Or */}
          <View style={styles.indicatorRow}>
            <ActivityIndicator size="small" color="#CFAE68" />
            <Text style={styles.indicatorText}>
              {isRTL ? 'وَالْعَصْرِ' : 'Wal-Asr Observatory'}
            </Text>
          </View>
        </GoldBorderCard>
      </View>
    );
  }

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <CalendarCard
        initialDate={now}
        language={settings.language}
        onSelectDate={() => {}}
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
        timezone={
          settings.locationMode === 'city'
            ? settings.selectedCity.timezone
            : settings.selectedCity?.timezone || undefined
        }
        utcOffsetSeconds={weather?.utcOffsetSeconds}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  loaderWrapper: {
    paddingHorizontal: 2,
    paddingTop: 10,
    paddingBottom: 40,
  },
  loaderCard: {
    width: '100%',
  },
  loaderCardContent: {
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  loaderTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 17,
    textAlign: 'center',
    marginBottom: 8,
  },
  loaderSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    maxWidth: 320,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(207, 174, 104, 0.12)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
  },
  indicatorText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    color: '#CFAE68',
    letterSpacing: 0.4,
  },
});
