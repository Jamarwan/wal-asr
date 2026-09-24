import React from 'react';
import { View, Text, StyleSheet, DimensionValue } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { PrayerSummary } from '../lib/prayerService';

export function PrayerHeroCard({
  prayer,
  hijriFormatted,
  cityName,
}: {
  prayer: PrayerSummary;
  hijriFormatted: string;
  cityName: string;
}) {
  const { theme, isDark } = useTheme();

  const progressWidth: DimensionValue = (Math.round(prayer.progressPercent) + '%') as DimensionValue;

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* Top Header: Ville & Date Hégirienne */}
      <View style={styles.topRow}>
        <View style={[styles.cityPill, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Ionicons name="location-sharp" size={13} color={theme.emerald} />
          <Text style={[styles.cityText, { color: theme.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">{cityName}</Text>
        </View>
        <View style={[styles.hijriPill, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Feather name="moon" size={12} color={theme.emerald} />
          <Text style={[styles.hijriText, { color: theme.textPrimary }]}>{hijriFormatted}</Text>
        </View>
      </View>

      {/* Main Focus: Prochaine Prière */}
      <View style={styles.centerBlock}>
        <Text style={[styles.eyebrow, { color: theme.textMuted }]}>PROCHAINE PRIÈRE</Text>
        <View style={styles.prayerTitleRow}>
          <Text style={[styles.prayerNameEn, { color: theme.textPrimary }]}>{prayer.nextPrayerName}</Text>
          <Text style={[styles.prayerNameAr, { color: theme.emerald }]}>{prayer.nextPrayerNameAr}</Text>
        </View>

        <View style={[styles.countdownBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
          <Feather name="clock" size={14} color={isDark ? theme.emeraldLight : theme.emerald} />
          <Text style={[styles.countdownText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
            {prayer.timeRemainingStr}
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressSection}>
        <View style={[styles.progressBarTrack, { backgroundColor: theme.cardAlt }]}>
          <View
            style={[
              styles.progressBarFill,
              { width: progressWidth, backgroundColor: theme.emerald },
            ]}
          />
        </View>
        <View style={styles.progressLabels}>
          <Text style={[styles.progressSub, { color: theme.textMuted }]}>Prière précédente</Text>
          <Text style={[styles.progressPercent, { color: theme.textMuted }]}>
            {Math.round(prayer.progressPercent)}% écoulé
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  cityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  hijriPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  hijriText: {
    fontSize: 11,
    fontWeight: '600',
  },
  centerBlock: {
    alignItems: 'center',
    marginVertical: 18,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  prayerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 6,
  },
  prayerNameEn: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  prayerNameAr: {
    fontSize: 28,
    fontWeight: '800',
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 4,
  },
  countdownText: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressSection: {
    marginTop: 8,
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
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressSub: {
    fontSize: 10,
    fontWeight: '500',
  },
  progressPercent: {
    fontSize: 10,
    fontWeight: '600',
  },
});
