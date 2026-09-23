import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { EphemerisData } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';

export function MoonCard({
  ephem,
  prayer,
}: {
  ephem: EphemerisData;
  prayer: PrayerSummary;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>LUNE & SUNNAH</Text>

      <View style={styles.mainRow}>
        <View style={styles.moonVisualCol}>
          <View style={styles.moonCircle}>
            <Ionicons name="moon" size={32} color={Colors.indigo} />
          </View>
          <Text style={styles.moonPhaseName}>{ephem.moonPhase}</Text>
          <Text style={styles.illumText}>{ephem.moonFraction}% illuminée</Text>
        </View>

        <View style={styles.timesCol}>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Lever de la Lune</Text>
            <Text style={styles.timeVal}>{ephem.moonriseTime ?? '—'}</Text>
          </View>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Coucher de la Lune</Text>
            <Text style={styles.timeVal}>{ephem.moonsetTime ?? '—'}</Text>
          </View>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Milieu de la Nuit</Text>
            <Text style={styles.timeVal}>{prayer.middleOfTheNight}</Text>
          </View>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Dernier 1/3 (Tahajjud)</Text>
            <Text style={styles.timeValHighlight}>{prayer.lastThirdOfTheNight}</Text>
          </View>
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
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  mainRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  moonVisualCol: {
    alignItems: 'center',
    width: 110,
    backgroundColor: Colors.cardAlt,
    borderRadius: 14,
    padding: 12,
  },
  moonCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.indigoMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  moonPhaseName: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  illumText: {
    color: Colors.indigo,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  timesCol: {
    flex: 1,
    gap: 8,
  },
  timeBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.cardAlt,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  timeLabel: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  timeVal: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  timeValHighlight: {
    color: Colors.goldLight,
    fontSize: 12,
    fontWeight: '700',
  },
});
