import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { EphemerisData } from '../lib/ephemeris';
import { AstroLottie } from './AstroLottie';

export function EphemerisCard({ ephem }: { ephem: EphemerisData }) {
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* Header : Titre + Badge Durée du Jour */}
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconBubble, { backgroundColor: theme.emeraldMuted }]}>
            <Ionicons name="sunny" size={16} color={theme.emerald} />
          </View>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>SOLEIL & ÉPHÉMÉRIDES</Text>
        </View>

        {ephem.dayLength && (
          <View style={[styles.dayLengthBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
            <Feather name="clock" size={11} color={theme.gold} />
            <Text style={[styles.dayLengthText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
              Jour : {ephem.dayLength}
            </Text>
          </View>
        )}
      </View>

      {/* 3 Métriques Solaires sur 1 seule ligne (Lever - Zénith - Coucher) */}
      <View style={styles.metricsRow}>
        {/* Lever */}
        <View style={[styles.metricCell, { backgroundColor: theme.cardAlt }]}>
          <View style={styles.metricIconWrap}>
            <AstroLottie name="sunrise" size={28} isDark={isDark} />
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Lever</Text>
          </View>
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{ephem.sunriseTime ?? '—'}</Text>
        </View>

        {/* Zénith / Midi solaire */}
        <View style={[styles.metricCell, { backgroundColor: theme.cardAlt }]}>
          <View style={styles.metricIconWrap}>
            <AstroLottie name="clear-day" size={28} isDark={isDark} />
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Zénith</Text>
          </View>
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{ephem.solarNoonTime ?? '—'}</Text>
        </View>

        {/* Coucher */}
        <View style={[styles.metricCell, { backgroundColor: theme.cardAlt }]}>
          <View style={styles.metricIconWrap}>
            <AstroLottie name="sunset" size={28} isDark={isDark} />
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Coucher</Text>
          </View>
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{ephem.sunsetTime ?? '—'}</Text>
        </View>
      </View>

      {/* Twilight Table */}
      <View style={styles.twilightTable}>
        <Text style={[styles.subTitle, { color: theme.textMuted }]}>CRÉPUSCULES ASTRONOMIQUES</Text>

        <View style={[styles.tRow, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.tCellLabel, { color: theme.textMuted }]}>Civil (-6°)</Text>
          <Text style={[styles.tCellVal, { color: theme.textPrimary }]}>{ephem.civilDawn ?? '—'}</Text>
          <Text style={[styles.tCellVal, { color: theme.textPrimary }]}>{ephem.civilDusk ?? '—'}</Text>
        </View>

        <View style={[styles.tRow, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.tCellLabel, { color: theme.textMuted }]}>Nautique (-12°)</Text>
          <Text style={[styles.tCellVal, { color: theme.textPrimary }]}>{ephem.nauticalDawn ?? '—'}</Text>
          <Text style={[styles.tCellVal, { color: theme.textPrimary }]}>{ephem.nauticalDusk ?? '—'}</Text>
        </View>

        <View style={styles.tRow}>
          <Text style={[styles.tCellLabel, { color: theme.textMuted }]}>Astronomique (-18°)</Text>
          <Text style={[styles.tCellVal, { color: theme.textPrimary }]}>{ephem.astronomicalDawn ?? '—'}</Text>
          <Text style={[styles.tCellVal, { color: theme.textPrimary }]}>{ephem.astronomicalDusk ?? '—'}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBubble: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  dayLengthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  dayLengthText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCell: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIconWrap: {
    alignItems: 'center',
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  twilightTable: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
  },
  subTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  tRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  tCellLabel: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1.5,
  },
  tCellVal: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
});
