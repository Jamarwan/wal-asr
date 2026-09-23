import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import LottieView from 'lottie-react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getMoonAstronomicalData, formatCoordinates } from '../lib/astronomyMetrics';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { EphemerisData, getPhaseTargetFraction } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  ephem?: EphemerisData;
  prayer?: PrayerSummary;
}

export const MoonDetailView: React.FC<Props> = ({
  lat,
  lon,
  cityName = 'Position actuelle',
  ephem,
  prayer,
}) => {
  const { theme, isDark } = useTheme();
  const [now, setNow] = useState(new Date());

  // Real-time ticking every second
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const moon = getMoonAstronomicalData(lat, lon, now);
  const coordStr = formatCoordinates(lat, lon);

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

  const next = ephem?.nextMajorPhase;
  const targetFraction = next ? getPhaseTargetFraction(next.code) : 100;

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
        {/* Dynamic Lottie Moon Animation */}
        <View style={styles.lottieWrap}>
          <LottieView
            source={require('../../assets/weather-lottie/clear-night.json')}
            autoPlay
            loop
            style={styles.lottie}
          />
        </View>

        {/* State & Phase Badge */}
        <View style={[styles.stateBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Ionicons name="eye-outline" size={16} color={theme.emerald} />
          <Text style={[styles.stateText, { color: theme.textPrimary }]}>
            {moon.phaseName}
          </Text>
          <View style={[styles.altTag, { backgroundColor: theme.emeraldMuted }]}>
            <Text style={[styles.altTagText, { color: theme.emerald }]}>{moon.fractionPct}</Text>
          </View>
        </View>

        {/* Dynamic Trajectory Arc */}
        <CelestialTrajectoryArc
          type="moon"
          leftLabel={`Lev ${moon.riseStr}`}
          leftSub="aujourd'hui"
          rightLabel={`Couch ${moon.setStr}`}
          rightSub="demain"
          progressRatio={moon.progressRatio}
          accentColor={theme.cyan}
        />

        {/* 2-Column Astronomical Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Altitude</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{moon.altitudeDms}</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Azimut</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{moon.azimuthDms}</Text>
            </View>
          </View>

          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Transit (Culmination)</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{moon.transitStr}</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Zodiaque</Text>
              <Text style={[styles.metricVal, { color: theme.emeraldLight }]}>{moon.zodiac}</Text>
            </View>
          </View>

          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Âge de la lune</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{moon.ageStr}</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Distance</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{moon.distanceKmStr}</Text>
            </View>
          </View>
        </View>

        {/* Prochaine Phase Progression Card if next is available */}
        {next && (
          <View style={[styles.nextPhaseCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <View style={styles.nextPhaseHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="sparkles" size={14} color={theme.emerald} />
                <Text style={[styles.nextPhaseTitle, { color: theme.textSecondary }]}>
                  PROCHAINE PHASE : {next.label.toUpperCase()}
                </Text>
              </View>
              <View style={[styles.countdownBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
                <Ionicons name="time-outline" size={11} color={theme.emerald} />
                <Text style={[styles.countdownText, { color: theme.emerald }]}>
                  {next.daysRemaining === 0
                    ? "Aujourd'hui"
                    : `Dans ${next.daysRemaining} j`}
                </Text>
              </View>
            </View>

            <View style={styles.progressRow}>
              <View style={[styles.progressBarTrack, { backgroundColor: isDark ? '#1F293D' : '#E2E8F0' }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${Math.min(100, Math.max(0, ephem?.moonFraction || 0))}%`,
                      backgroundColor: theme.emerald,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.nextPhaseFooter}>
              <Text style={[styles.targetDateText, { color: theme.textMuted }]}>
                Pic astronomique : {next.formattedDate}
              </Text>
              <Text style={[styles.targetPctText, { color: theme.emerald }]}>
                {targetFraction}%
              </Text>
            </View>
          </View>
        )}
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
  nextPhaseCard: {
    width: '100%',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginTop: 18,
    gap: 10,
  },
  nextPhaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nextPhaseTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  countdownText: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressRow: {
    width: '100%',
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  nextPhaseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  targetDateText: {
    fontSize: 10,
    fontWeight: '500',
  },
  targetPctText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
