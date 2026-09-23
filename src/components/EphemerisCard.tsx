import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { EphemerisData } from '../lib/ephemeris';
import { AstroLottie } from './AstroLottie';

export function EphemerisCard({
  ephem,
  isDark = true,
}: {
  ephem: EphemerisData;
  isDark?: boolean;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.sectionTitle}>ÉPHÉMÉRIDES & CRÉPUSCULES</Text>
        </View>
        {ephem.dayLength && (
          <View style={styles.badge}>
            <Feather name="clock" size={11} color={Colors.gold} />
            <Text style={styles.badgeText}>Jour: {ephem.dayLength}</Text>
          </View>
        )}
      </View>

      {/* 3 Main Solar Milestones with animated AstroLottie */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCell}>
          <View style={styles.metricIconWrap}>
            <AstroLottie name="sunrise" size={32} isDark={isDark} />
            <Text style={styles.metricLabel}>Lever</Text>
          </View>
          <Text style={styles.metricValue}>{ephem.sunriseTime ?? '—'}</Text>
        </View>

        <View style={styles.metricCell}>
          <View style={styles.metricIconWrap}>
            <AstroLottie name="clear-day" size={28} isDark={isDark} />
            <Text style={styles.metricLabel}>Zénith</Text>
          </View>
          <Text style={styles.metricValue}>{ephem.solarNoonTime ?? '—'}</Text>
        </View>

        <View style={styles.metricCell}>
          <View style={styles.metricIconWrap}>
            <AstroLottie name="sunset" size={32} isDark={isDark} />
            <Text style={styles.metricLabel}>Coucher</Text>
          </View>
          <Text style={styles.metricValue}>{ephem.sunsetTime ?? '—'}</Text>
        </View>
      </View>

      {/* Detailed 3 Twilights Matrix */}
      <View style={styles.twilightGrid}>
        {/* Morning Dawn */}
        <View style={styles.twilightCol}>
          <View style={styles.twilightColHeader}>
            <AstroLottie name="sunrise" size={18} isDark={isDark} />
            <Text style={styles.twilightColTitle}>Aube (Matin)</Text>
          </View>
          <View style={styles.twilightRow}>
            <Text style={styles.twilightLabel}>Civile (-6°)</Text>
            <Text style={styles.twilightVal}>{ephem.civilDawn ?? '—'}</Text>
          </View>
          <View style={styles.twilightRow}>
            <Text style={styles.twilightLabel}>Nautique (-12°)</Text>
            <Text style={styles.twilightVal}>{ephem.nauticalDawn ?? '—'}</Text>
          </View>
          <View style={styles.twilightRow}>
            <Text style={styles.twilightLabel}>Astro (-18°)</Text>
            <Text style={styles.twilightValBold}>{ephem.astronomicalDawn ?? '—'}</Text>
          </View>
        </View>

        {/* Evening Dusk */}
        <View style={styles.twilightCol}>
          <View style={styles.twilightColHeader}>
            <AstroLottie name="sunset" size={18} isDark={isDark} />
            <Text style={styles.twilightColTitle}>Crépuscule (Soir)</Text>
          </View>
          <View style={styles.twilightRow}>
            <Text style={styles.twilightLabel}>Civil (-6°)</Text>
            <Text style={styles.twilightVal}>{ephem.civilDusk ?? '—'}</Text>
          </View>
          <View style={styles.twilightRow}>
            <Text style={styles.twilightLabel}>Nautique (-12°)</Text>
            <Text style={styles.twilightVal}>{ephem.nauticalDusk ?? '—'}</Text>
          </View>
          <View style={styles.twilightRow}>
            <Text style={styles.twilightLabel}>Nuit noire (-18°)</Text>
            <Text style={styles.twilightValBold}>{ephem.astronomicalDusk ?? '—'}</Text>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.goldMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  badgeText: {
    color: Colors.goldText,
    fontSize: 11,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricCell: {
    flex: 1,
    backgroundColor: Colors.cardAlt,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 88,
  },
  metricIconWrap: {
    alignItems: 'center',
    gap: 2,
  },
  metricLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  metricValue: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  twilightGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  twilightCol: {
    flex: 1,
    backgroundColor: Colors.cardAlt,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  twilightColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  twilightColTitle: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  twilightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  twilightLabel: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  twilightVal: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  twilightValBold: {
    color: Colors.goldLight,
    fontSize: 12,
    fontWeight: '800',
  },
});
