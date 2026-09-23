import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import LottieView from 'lottie-react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getSunAstronomicalData, formatCoordinates } from '../lib/astronomyMetrics';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { EphemerisData } from '../lib/ephemeris';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  ephem?: EphemerisData;
}

export const SunDetailView: React.FC<Props> = ({
  lat,
  lon,
  cityName = 'Position actuelle',
  ephem,
}) => {
  const { theme, isDark } = useTheme();
  const [now, setNow] = useState(new Date());

  // Real-time ticking every second for celestial observatory precision
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const sun = getSunAstronomicalData(lat, lon, now);
  const coordStr = formatCoordinates(lat, lon);

  // Formatted date string (e.g., 23 sept. 2026, mer. 23:48:33)
  const dateStr = now.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
  });
  const timeStr = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Observatory Time & Coordinates Bar */}
      <View style={[styles.observatoryBar, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={styles.timeRow}>
          <Text style={[styles.obsDate, { color: theme.gold }]}>{dateStr}</Text>
          <Text style={[styles.obsTime, { color: theme.gold }]}>{timeStr}</Text>
        </View>
        <View style={styles.coordRow}>
          <Ionicons name="location-outline" size={13} color={theme.emerald} />
          <Text style={[styles.obsCoord, { color: theme.emeraldLight }]}>
            {cityName} · {coordStr}
          </Text>
        </View>
      </View>

      {/* Main Celestial Card */}
      <View style={[styles.mainCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        {/* Dynamic Lottie Sun Animation */}
        <View style={styles.lottieWrap}>
          <LottieView
            source={require('../../assets/weather-lottie/clear-day.json')}
            autoPlay
            loop
            style={styles.lottie}
          />
        </View>

        {/* State Badge */}
        <View style={[styles.stateBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Ionicons
            name={sun.isDay ? 'sunny' : 'moon-outline'}
            size={16}
            color={sun.isDay ? theme.gold : theme.textSecondary}
          />
          <Text style={[styles.stateText, { color: theme.textPrimary }]}>
            {sun.isDay ? 'Journée en cours' : 'Nuit astronomique'}
          </Text>
          <View style={[styles.altTag, { backgroundColor: theme.emeraldMuted }]}>
            <Text style={[styles.altTagText, { color: theme.emerald }]}>Alt: {sun.altitudeDms}</Text>
          </View>
        </View>

        {/* Dynamic Trajectory Arc */}
        <CelestialTrajectoryArc
          type="sun"
          leftLabel={`Couch ${sun.setStr}`}
          leftSub="aujourd'hui"
          rightLabel={`Lev ${sun.riseStr}`}
          rightSub="demain"
          progressRatio={sun.progressRatio}
          accentColor={theme.gold}
        />

        {/* 2-Column Astronomical Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Altitude</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{sun.altitudeDms}</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Azimut</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{sun.azimuthDms}</Text>
            </View>
          </View>

          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Transit (Midi)</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{sun.transitStr}</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Zodiaque</Text>
              <Text style={[styles.metricVal, { color: theme.emeraldLight }]}>{sun.zodiac}</Text>
            </View>
          </View>

          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Durée du jour</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{sun.dayLengthStr}</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Distance</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{sun.distanceAU}</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  observatoryBar: {
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  obsDate: {
    fontSize: 14,
    fontWeight: '700',
  },
  obsTime: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  coordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  obsCoord: {
    fontSize: 11,
    fontWeight: '600',
  },
  mainCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 24,
  },
  lottieWrap: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  lottie: {
    width: 140,
    height: 140,
  },
  stateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginVertical: 8,
  },
  stateText: {
    fontSize: 13,
    fontWeight: '700',
  },
  altTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  altTagText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metricsGrid: {
    width: '100%',
    marginTop: 16,
    gap: 12,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  metricCell: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
