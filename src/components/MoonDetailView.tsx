import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Easing } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getMoonAstronomicalData, formatCoordinates } from '../lib/astronomyMetrics';
import { EphemerisData, getPhaseTargetFraction } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { MoonPhaseIcon } from './MoonPhaseIcon';
import { AstroLottie } from './AstroLottie';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  ephem?: EphemerisData;
  prayer?: PrayerSummary;
}

function MoonProgressBar({
  fraction,
  isDark,
}: {
  fraction: number;
  isDark: boolean;
}) {
  const { theme } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: Math.min(100, Math.max(0, fraction)),
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [fraction, anim]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const leftInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[
        styles.nextPhaseTrack,
        {
          backgroundColor: isDark
            ? 'rgba(255, 255, 255, 0.12)'
            : 'rgba(0, 0, 0, 0.08)',
        },
      ]}
    >
      <Animated.View
        style={[
          styles.nextPhaseFill,
          {
            width: widthInterpolated,
            backgroundColor: theme.emerald,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.nextPhaseThumb,
          {
            left: leftInterpolated,
            backgroundColor: isDark ? theme.emeraldLight : theme.emerald,
          },
        ]}
      />
    </View>
  );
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

  // Real-time ticking every second for celestial observatory precision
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
  const currentFractionVal = ephem?.moonFraction != null 
    ? Math.round(ephem.moonFraction) 
    : (moon.fractionPct ? parseInt(moon.fractionPct, 10) : 50);

  const countdownLabel = next
    ? next.daysRemaining === 0
      ? "Aujourd'hui"
      : next.daysRemaining === 1
        ? 'Demain'
        : `Dans ${next.daysRemaining} j`
    : '';

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Observatory Time & Coordinates Bar */}
      <View style={[styles.observatoryBar, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={styles.timeRow}>
          <Text style={[styles.obsDate, { color: theme.emerald }]}>{dateStr}</Text>
          <Text style={[styles.obsTime, { color: theme.emerald }]}>{timeStr}</Text>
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
        {/* Dynamic Vector Terminator Moon Phase Icon (Large Observatory View) */}
        <View style={styles.moonIconWrap}>
          <MoonPhaseIcon
            code={ephem?.moonPhaseCode}
            phaseAngle={ephem?.phaseAngle ?? moon.phaseAngle}
            moonFraction={ephem?.moonFraction}
            size={136}
            isDark={isDark}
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

        {/* Dynamic Trajectory Arc: Follows Lever-Coucher logic & Sky arch / Under-horizon dip */}
        <CelestialTrajectoryArc
          type="moon"
          isUp={moon.arc.isUp}
          leftLabel={moon.arc.startLabel}
          leftTime={moon.arc.startTimeStr}
          leftSub={moon.arc.startSub}
          leftIcon={
            <AstroLottie
              name={moon.arc.startLabel === 'Lev' ? 'moonrise' : 'moonset'}
              size={24}
              isDark={isDark}
            />
          }
          rightLabel={moon.arc.endLabel}
          rightTime={moon.arc.endTimeStr}
          rightSub={moon.arc.endSub}
          rightIcon={
            <AstroLottie
              name={moon.arc.endLabel === 'Couch' ? 'moonset' : 'moonrise'}
              size={24}
              isDark={isDark}
            />
          }
          progressRatio={moon.arc.progressRatio}
          centerStatusText={moon.arc.isUp ? `${moon.phaseName} ${moon.fractionPct}` : 'Sous l\'horizon'}
          centerStatusIcon={moon.arc.isUp ? 'eye' : 'eye-off'}
          accentColor={theme.cyan}
        />

        {/* 3 Quick Ephemeris Metrics Row with Animated Lotties (Lever, Culmination, Coucher) */}
        <View style={styles.quickEphemerisRow}>
          {/* Lever Lune */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="moonrise" size={28} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>Lever</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{moon.riseStr}</Text>
          </View>

          {/* Culmination / Transit */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <Ionicons name="compass-outline" size={24} color={theme.emerald} style={{ marginVertical: 2 }} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>Transit</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{moon.transitStr}</Text>
          </View>

          {/* Coucher Lune */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="moonset" size={28} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>Coucher</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{moon.setStr}</Text>
          </View>
        </View>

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

        {/* Prochaine Phase Majeure — Rich Interactive & Animated Progression Card */}
        {next && (
          <View
            style={[
              styles.nextPhaseCard,
              {
                backgroundColor: isDark ? 'rgba(70, 160, 129, 0.10)' : 'rgba(31, 95, 74, 0.08)',
                borderColor: isDark ? 'rgba(70, 160, 129, 0.25)' : 'rgba(31, 95, 74, 0.20)',
              },
            ]}
          >
            {/* Ligne 1 : Bulle Icône Phase Suivante + Titre + Compte à rebours */}
            <View style={styles.nextPhaseHeader}>
              <View style={styles.nextPhaseHeaderLeft}>
                <View
                  style={[
                    styles.nextPhaseIconBubble,
                    {
                      backgroundColor: theme.emeraldMuted,
                    },
                  ]}
                >
                  <MoonPhaseIcon code={next.code} size={28} isDark={isDark} />
                </View>
                <View style={styles.nextPhaseTitleGroup}>
                  <Text style={[styles.nextPhaseSubtitle, { color: theme.textMuted }]}>
                    Prochaine phase
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.nextPhaseTitle, { color: theme.textPrimary }]}
                  >
                    {next.label}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.nextPhaseCountdownBadge,
                  {
                    backgroundColor: theme.emeraldMuted,
                    borderColor: theme.emerald,
                  },
                ]}
              >
                <Feather name="clock" size={11} color={theme.emerald} />
                <Text style={[styles.nextPhaseCountdownText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {countdownLabel}
                </Text>
              </View>
            </View>

            {/* Ligne 2 : Progression (actuel vs cible) + Animated MoonProgressBar */}
            <View style={styles.nextPhaseProgressSection}>
              <View style={styles.nextPhaseProgressLabels}>
                <Text style={[styles.nextPhaseProgressCurrent, { color: theme.textPrimary }]}>
                  {currentFractionVal}%
                  <Text style={[styles.nextPhaseProgressSubLabel, { color: theme.textMuted }]}>
                    {' '}actuel
                  </Text>
                </Text>
                <Text style={[styles.nextPhaseProgressTarget, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {targetFraction}%
                  <Text style={[styles.nextPhaseProgressSubLabel, { color: theme.textMuted }]}>
                    {' '}{next.label}
                  </Text>
                </Text>
              </View>

              <MoonProgressBar fraction={currentFractionVal} isDark={isDark} />
            </View>

            {/* Ligne 3 : Date & Heure du pic céleste */}
            <View style={styles.nextPhaseFooter}>
              <Feather name="calendar" size={12} color={theme.emerald} />
              <Text style={[styles.nextPhaseDateText, { color: theme.textSecondary }]}>
                Pic astronomique : {next.formattedDate}
              </Text>
            </View>
          </View>
        )}

        {/* Islamic Night Sunnah Timings (Tahajjud & Mid-night) */}
        {prayer && (
          <View style={[styles.sunnahCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <View style={styles.sunnahHeader}>
              <Ionicons name="moon" size={14} color={theme.emerald} />
              <Text style={[styles.sunnahTitle, { color: theme.textSecondary }]}>
                REPÈRES NOCTURNES ISLAMIQUES
              </Text>
            </View>
            <View style={styles.sunnahRow}>
              <View style={[styles.sunnahCell, { backgroundColor: 'rgba(0,0,0,0.15)' }]}>
                <Text style={[styles.sunnahLabel, { color: theme.textMuted }]}>Milieu de la nuit</Text>
                <Text style={[styles.sunnahVal, { color: theme.textPrimary }]}>{prayer.middleOfTheNight}</Text>
              </View>
              <View style={[styles.sunnahCell, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald, borderWidth: 1 }]}>
                <Text style={[styles.sunnahLabel, { color: theme.emerald }]}>Dernier 1/3 (Tahajjud)</Text>
                <Text style={[styles.sunnahVal, { color: theme.emerald }]}>{prayer.lastThirdOfTheNight}</Text>
              </View>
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
  moonIconWrap: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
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
  quickEphemerisRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 10,
    marginBottom: 12,
  },
  quickMetricCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  quickMetricLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  quickMetricValue: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricsGrid: {
    width: '100%',
    marginTop: 6,
    gap: 10,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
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
    marginTop: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  nextPhaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nextPhaseHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  nextPhaseIconBubble: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPhaseTitleGroup: {
    flex: 1,
  },
  nextPhaseSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nextPhaseTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  nextPhaseCountdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  nextPhaseCountdownText: {
    fontSize: 11,
    fontWeight: '700',
  },
  nextPhaseProgressSection: {
    marginTop: 12,
  },
  nextPhaseProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  nextPhaseProgressCurrent: {
    fontSize: 12,
    fontWeight: '800',
  },
  nextPhaseProgressTarget: {
    fontSize: 12,
    fontWeight: '800',
  },
  nextPhaseProgressSubLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  nextPhaseTrack: {
    height: 6,
    borderRadius: 3,
    position: 'relative',
    overflow: 'visible',
  },
  nextPhaseFill: {
    height: 6,
    borderRadius: 3,
  },
  nextPhaseThumb: {
    position: 'absolute',
    top: -3,
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  nextPhaseFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
  },
  nextPhaseDateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sunnahCard: {
    width: '100%',
    marginTop: 14,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 10,
  },
  sunnahHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sunnahTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sunnahRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sunnahCell: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  sunnahLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  sunnahVal: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
