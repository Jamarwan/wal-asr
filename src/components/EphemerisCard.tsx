import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { EphemerisData } from '../lib/ephemeris';

export function EphemerisCard({ ephem }: { ephem: EphemerisData }) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>ÉPHÉMÉRIDES & CRÉPUSCULES</Text>
        {ephem.dayLength && (
          <View style={styles.dayBadge}>
            <Text style={styles.dayBadgeText}>Jour: {ephem.dayLength}</Text>
          </View>
        )}
      </View>

      {/* Soleil : Lever, Midi, Coucher */}
      <View style={styles.sunRow}>
        <View style={styles.sunCell}>
          <Ionicons name="sunny-outline" size={16} color={Colors.gold} />
          <Text style={styles.sunLabel}>Lever</Text>
          <Text style={styles.sunValue}>{ephem.sunriseTime ?? '—'}</Text>
        </View>
        <View style={styles.sunCell}>
          <Ionicons name="sunny" size={16} color={Colors.goldLight} />
          <Text style={styles.sunLabel}>Zénith</Text>
          <Text style={styles.sunValue}>{ephem.solarNoonTime ?? '—'}</Text>
        </View>
        <View style={styles.sunCell}>
          <Ionicons name="partly-sunny-outline" size={16} color={Colors.gold} />
          <Text style={styles.sunLabel}>Coucher</Text>
          <Text style={styles.sunValue}>{ephem.sunsetTime ?? '—'}</Text>
        </View>
      </View>

      {/* Les 3 Crépuscules */}
      <View style={styles.twilightGrid}>
        {/* Matin (Aube) */}
        <View style={styles.twilightCol}>
          <View style={styles.colTitleRow}>
            <Ionicons name="sunny-outline" size={12} color={Colors.gold} />
            <Text style={styles.colTitle}>Aube (Matin)</Text>
          </View>
          <View style={styles.tRow}>
            <Text style={styles.tLabel}>Civile (-6°)</Text>
            <Text style={styles.tValue}>{ephem.civilDawn ?? '—'}</Text>
          </View>
          <View style={styles.tRow}>
            <Text style={styles.tLabel}>Nautique (-12°)</Text>
            <Text style={styles.tValue}>{ephem.nauticalDawn ?? '—'}</Text>
          </View>
          <View style={styles.tRow}>
            <Text style={styles.tLabel}>Astro (-18°)</Text>
            <Text style={styles.tValue}>{ephem.astronomicalDawn ?? '—'}</Text>
          </View>
        </View>

        {/* Soir (Crépuscule) */}
        <View style={styles.twilightCol}>
          <View style={styles.colTitleRow}>
            <Ionicons name="moon-outline" size={12} color={Colors.indigo} />
            <Text style={styles.colTitle}>Crépuscule (Soir)</Text>
          </View>
          <View style={styles.tRow}>
            <Text style={styles.tLabel}>Civil (-6°)</Text>
            <Text style={styles.tValue}>{ephem.civilDusk ?? '—'}</Text>
          </View>
          <View style={styles.tRow}>
            <Text style={styles.tLabel}>Nautique (-12°)</Text>
            <Text style={styles.tValue}>{ephem.nauticalDusk ?? '—'}</Text>
          </View>
          <View style={styles.tRow}>
            <Text style={styles.tLabel}>Nuit noire (-18°)</Text>
            <Text style={styles.tValue}>{ephem.astronomicalDusk ?? '—'}</Text>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  dayBadge: {
    backgroundColor: Colors.badgeBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  dayBadgeText: {
    color: Colors.goldText,
    fontSize: 10,
    fontWeight: '600',
  },
  sunRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  sunCell: {
    flex: 1,
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    padding: 8,
    alignItems: 'center',
    gap: 3,
  },
  sunLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  sunValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  twilightGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  twilightCol: {
    flex: 1,
    backgroundColor: Colors.cardAlt,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  colTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  colTitle: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  tRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tLabel: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  tValue: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
});
