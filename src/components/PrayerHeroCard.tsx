import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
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
  return (
    <View style={styles.card}>
      {/* Top Header: Ville & Date Hégirienne */}
      <View style={styles.topRow}>
        <View style={styles.cityPill}>
          <Ionicons name="location-sharp" size={13} color={Colors.gold} />
          <Text style={styles.cityText}>{cityName}</Text>
        </View>
        <View style={styles.hijriPill}>
          <Feather name="moon" size={12} color={Colors.cyan} />
          <Text style={styles.hijriText}>{hijriFormatted}</Text>
        </View>
      </View>

      {/* Main Focus: Prochaine Prière */}
      <View style={styles.centerBlock}>
        <Text style={styles.preTitle}>PROCHAINE PRIÈRE</Text>
        <View style={styles.titleRow}>
          <Text style={styles.prayerTitle}>{prayer.nextPrayerName}</Text>
          <Text style={styles.prayerTitleAr}>{prayer.nextPrayerNameAr}</Text>
        </View>
        <View style={styles.timeBadge}>
          <Feather name="clock" size={14} color={Colors.goldLight} />
          <Text style={styles.timeBadgeText}>{prayer.timeRemainingStr}</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${prayer.progressPercent}%` }]} />
        </View>
        <View style={styles.progressLabels}>
          <Text style={styles.progressLabelLeft}>Prière précédente</Text>
          <Text style={styles.progressLabelRight}>{prayer.progressPercent}% écoulé</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: 18,
    marginHorizontal: 16,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.badgeBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  cityText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  hijriPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.cyanMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  hijriText: {
    color: Colors.cyan,
    fontSize: 11,
    fontWeight: '600',
  },
  centerBlock: {
    alignItems: 'center',
    marginVertical: 4,
  },
  preTitle: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    marginBottom: 8,
  },
  prayerTitle: {
    color: Colors.textPrimary,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  prayerTitleAr: {
    color: Colors.goldText,
    fontSize: 28,
    fontWeight: '700',
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.goldMuted,
    borderColor: Colors.gold,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4,
  },
  timeBadgeText: {
    color: Colors.goldLight,
    fontSize: 13,
    fontWeight: '700',
  },
  progressContainer: {
    marginTop: 18,
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.cardBorder,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.gold,
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressLabelLeft: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  progressLabelRight: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
});
