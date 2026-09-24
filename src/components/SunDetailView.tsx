import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getSunAstronomicalData, formatCoordinates } from '../lib/astronomyMetrics';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { AstroLottie } from './AstroLottie';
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
        {/* Dynamic Lottie Sun Animation - Sized to match the Moon's visual footprint */}
        <View style={styles.lottieWrap}>
          <AstroLottie name="clear-day" size={168} isDark={isDark} />
        </View>

        {/* State Badge with Exact Twilight & Solar Phase */}
        <View style={[styles.stateBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Ionicons
            name={sun.isDay ? 'sunny' : 'moon-outline'}
            size={16}
            color={sun.isDay ? theme.gold : theme.textSecondary}
          />
          <Text style={[styles.stateText, { color: theme.textPrimary }]}>
            {sun.currentPhaseName}
          </Text>
          <View style={[styles.altTag, { backgroundColor: theme.emeraldMuted }]}>
            <Text style={[styles.altTagText, { color: theme.emerald }]}>Alt: {sun.altitudeDms}</Text>
          </View>
        </View>

        {/* Dynamic Trajectory Arc: Follows Lever-Coucher logic & Day arch / Night dip */}
        <CelestialTrajectoryArc
          type="sun"
          isUp={sun.arc.isUp}
          leftLabel={sun.arc.startLabel}
          leftTime={sun.arc.startTimeStr}
          leftSub={sun.arc.startSub}
          leftIcon={
            <AstroLottie
              name={sun.arc.startLabel === 'Lev' ? 'sunrise' : 'sunset'}
              size={24}
              isDark={isDark}
            />
          }
          rightLabel={sun.arc.endLabel}
          rightTime={sun.arc.endTimeStr}
          rightSub={sun.arc.endSub}
          rightIcon={
            <AstroLottie
              name={sun.arc.endLabel === 'Couch' ? 'sunset' : 'sunrise'}
              size={24}
              isDark={isDark}
            />
          }
          progressRatio={sun.arc.progressRatio}
          centerStatusText={sun.arc.isUp ? 'Visible' : 'Non visible'}
          centerStatusIcon={sun.arc.isUp ? 'eye' : 'eye-off'}
          accentColor={theme.gold}
        />

        {/* 3 Quick Ephemeris Metrics Row with Animated Lotties (Lever, Zénith, Coucher) */}
        <View style={styles.quickEphemerisRow}>
          {/* Lever */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="sunrise" size={28} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>Lever</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{sun.riseStr}</Text>
          </View>

          {/* Zénith (Midi Solaire) */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="clear-day" size={26} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>Zénith</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{sun.transitStr}</Text>
          </View>

          {/* Coucher */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="sunset" size={28} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>Coucher</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{sun.setStr}</Text>
          </View>
        </View>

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

        {/* Crépuscules Card: Civil, Nautique, Astronomique (Aube & Crépuscule du soir) */}
        <View style={[styles.twilightCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <View style={styles.twilightHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="sunny-outline" size={15} color={theme.gold} />
              <Text style={[styles.twilightTitle, { color: theme.textSecondary }]}>
                CRÉPUSCULES ASTRONOMIQUES
              </Text>
            </View>
            <View style={[styles.twilightPhaseBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
              <Text style={[styles.twilightPhaseText, { color: theme.emerald }]}>
                {sun.currentPhaseName}
              </Text>
            </View>
          </View>

          {/* 2 Columns: Aube (Matin) & Crépuscule (Soir) */}
          <View style={styles.twilightColumnsRow}>
            {/* Colonne Matin */}
            <View style={styles.twilightCol}>
              <View style={styles.twilightColHeader}>
                <Ionicons name="partly-sunny-outline" size={13} color={theme.gold} />
                <Text style={[styles.twilightColTitle, { color: theme.gold }]}>Aube (Matin)</Text>
              </View>

              <View style={styles.twilightRow}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>Astronomique (-18°)</Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {sun.twilights.morning.astronomical}
                </Text>
              </View>

              <View style={styles.twilightRow}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>Nautique (-12°)</Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {sun.twilights.morning.nautical}
                </Text>
              </View>

              <View style={styles.twilightRow}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>Civil (-6°)</Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {sun.twilights.morning.civil}
                </Text>
              </View>

              <View style={[styles.twilightRowHighlight, { backgroundColor: 'rgba(0,0,0,0.18)' }]}>
                <Text style={[styles.twilightRowLabelHighlight, { color: theme.emerald }]}>Lever (0°)</Text>
                <Text style={[styles.twilightRowValueHighlight, { color: theme.emerald }]}>
                  {sun.twilights.morning.sunrise}
                </Text>
              </View>
            </View>

            {/* Séparateur vertical */}
            <View style={[styles.twilightColDivider, { backgroundColor: theme.cardBorder }]} />

            {/* Colonne Soir */}
            <View style={styles.twilightCol}>
              <View style={styles.twilightColHeader}>
                <Ionicons name="moon-outline" size={13} color={theme.cyan} />
                <Text style={[styles.twilightColTitle, { color: theme.cyan }]}>Crépuscule (Soir)</Text>
              </View>

              <View style={[styles.twilightRowHighlight, { backgroundColor: 'rgba(0,0,0,0.18)' }]}>
                <Text style={[styles.twilightRowLabelHighlight, { color: theme.gold }]}>Coucher (0°)</Text>
                <Text style={[styles.twilightRowValueHighlight, { color: theme.gold }]}>
                  {sun.twilights.evening.sunset}
                </Text>
              </View>

              <View style={styles.twilightRow}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>Civil (-6°)</Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {sun.twilights.evening.civil}
                </Text>
              </View>

              <View style={styles.twilightRow}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>Nautique (-12°)</Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {sun.twilights.evening.nautical}
                </Text>
              </View>

              <View style={styles.twilightRow}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>Astronomique (-18°)</Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {sun.twilights.evening.astronomical}
                </Text>
              </View>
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
    width: 168,
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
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
  twilightCard: {
    width: '100%',
    marginTop: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 12,
  },
  twilightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  twilightTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  twilightPhaseBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  twilightPhaseText: {
    fontSize: 10,
    fontWeight: '700',
  },
  twilightColumnsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  twilightCol: {
    flex: 1,
    gap: 6,
  },
  twilightColDivider: {
    width: 1,
    height: '100%',
  },
  twilightColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  twilightColTitle: {
    fontSize: 11,
    fontWeight: '800',
  },
  twilightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 2,
  },
  twilightRowLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  twilightRowValue: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  twilightRowHighlight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  twilightRowLabelHighlight: {
    fontSize: 10,
    fontWeight: '800',
  },
  twilightRowValueHighlight: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
