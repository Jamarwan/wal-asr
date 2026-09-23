import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';
import { EphemerisData } from '../lib/ephemeris';
import { PrayerSummary } from '../lib/prayerService';
import { MoonPhaseIcon } from './MoonPhaseIcon';
import { AstroLottie } from './AstroLottie';

export function MoonCard({
  ephem,
  prayer,
  isDark = true,
}: {
  ephem: EphemerisData;
  prayer: PrayerSummary;
  isDark?: boolean;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>LUNE & SUNNAH</Text>

      <View style={styles.contentRow}>
        {/* Dynamic SVG Moon Phase */}
        <View style={styles.moonLeft}>
          <MoonPhaseIcon
            phaseAngle={ephem.phaseAngle}
            moonFraction={ephem.moonFraction}
            size={52}
            isDark={isDark}
          />
          <Text style={styles.moonPhaseName}>{ephem.moonPhase}</Text>
          <Text style={styles.moonIllum}>{Math.round(ephem.moonFraction || 0)}% illuminée</Text>
        </View>

        {/* Ephemeris & Sunnah Night Times */}
        <View style={styles.moonRight}>
          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrap}>
              <AstroLottie name="moonrise" size={20} isDark={isDark} />
              <Text style={styles.infoLabel}>Lever Lune</Text>
            </View>
            <Text style={styles.infoVal}>{ephem.moonriseTime ?? '—'}</Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrap}>
              <AstroLottie name="moonset" size={20} isDark={isDark} />
              <Text style={styles.infoLabel}>Coucher Lune</Text>
            </View>
            <Text style={styles.infoVal}>{ephem.moonsetTime ?? '—'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabelSunnah}>Milieu de la Nuit</Text>
            <Text style={styles.infoVal}>{prayer.middleOfTheNight}</Text>
          </View>

          <View style={styles.infoRowHighlight}>
            <Text style={styles.infoLabelGold}>Dernier 1/3 (Tahajjud)</Text>
            <Text style={styles.infoValGold}>{prayer.lastThirdOfTheNight}</Text>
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
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  contentRow: {
    flexDirection: 'row',
    gap: 12,
  },
  moonLeft: {
    width: 120,
    backgroundColor: Colors.cardAlt,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moonPhaseName: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
  },
  moonIllum: {
    color: Colors.cyan,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  moonRight: {
    flex: 1,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.cardAlt,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  infoLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  infoLabelSunnah: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    paddingLeft: 2,
  },
  infoVal: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  infoRowHighlight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.goldMuted,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  infoLabelGold: {
    color: Colors.goldText,
    fontSize: 11,
    fontWeight: '700',
    paddingLeft: 2,
  },
  infoValGold: {
    color: Colors.goldLight,
    fontSize: 12,
    fontWeight: '900',
  },
});
