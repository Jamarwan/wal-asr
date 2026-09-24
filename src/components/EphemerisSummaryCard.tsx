import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { EphemerisData } from '../lib/ephemeris';
import { MoonPhaseIcon } from './MoonPhaseIcon';

export interface EphemerisSummaryCardProps {
  ephem: EphemerisData;
  onPressSun?: () => void;
  onPressMoon?: () => void;
}

export function EphemerisSummaryCard({
  ephem,
  onPressSun,
  onPressMoon,
}: EphemerisSummaryCardProps) {
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* Top Header Row */}
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Ionicons name="planet-outline" size={13} color={theme.emerald} />
          <Text style={[styles.badgeText, { color: theme.textSecondary }]}>ÉPHÉMÉRIDES CÉLESTES</Text>
        </View>

        {ephem.dayLength && (
          <View style={[styles.dayLengthBadge, { backgroundColor: theme.goldMuted }]}>
            <Feather name="sun" size={11} color={theme.gold} />
            <Text style={[styles.dayLengthText, { color: isDark ? theme.goldText : theme.gold }]}>
              {ephem.dayLength}
            </Text>
          </View>
        )}
      </View>

      {/* Dual Column Tiles: Soleil & Lune */}
      <View style={styles.tilesRow}>
        {/* Soleil Summary Tile */}
        <TouchableOpacity
          style={[styles.tile, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}
          onPress={onPressSun}
          activeOpacity={0.75}
        >
          <View style={styles.tileHeader}>
            <View style={styles.tileTitleGroup}>
              <View style={[styles.iconCircle, { backgroundColor: theme.goldMuted }]}>
                <Feather name="sun" size={14} color={theme.gold} />
              </View>
              <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>Soleil</Text>
            </View>
            <Feather name="chevron-right" size={14} color={theme.gold} />
          </View>

          <View style={styles.tileDataBody}>
            <View style={styles.timeRow}>
              <View style={styles.timeItem}>
                <Text style={[styles.timeLabel, { color: theme.textMuted }]}>Lever</Text>
                <Text style={[styles.timeValue, { color: theme.textPrimary }]}>
                  {ephem.sunriseTime || '--:--'}
                </Text>
              </View>

              <View style={styles.timeDivider} />

              <View style={styles.timeItem}>
                <Text style={[styles.timeLabel, { color: theme.textMuted }]}>Coucher</Text>
                <Text style={[styles.timeValue, { color: theme.textPrimary }]}>
                  {ephem.sunsetTime || '--:--'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tileFooter}>
            <Text style={[styles.footerLink, { color: theme.gold }]}>
              Trajectoire & Crépuscules →
            </Text>
          </View>
        </TouchableOpacity>

        {/* Lune Summary Tile */}
        <TouchableOpacity
          style={[styles.tile, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}
          onPress={onPressMoon}
          activeOpacity={0.75}
        >
          <View style={styles.tileHeader}>
            <View style={styles.tileTitleGroup}>
              <View style={[styles.iconCircle, { backgroundColor: theme.emeraldMuted }]}>
                <MoonPhaseIcon
                  code={ephem.moonPhaseCode}
                  phaseAngle={ephem.phaseAngle}
                  moonFraction={ephem.moonFraction}
                  size={16}
                  isDark={isDark}
                />
              </View>
              <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>Lune</Text>
            </View>
            <Feather name="chevron-right" size={14} color={theme.emerald} />
          </View>

          <View style={styles.tileDataBody}>
            <Text style={[styles.moonPhaseName, { color: theme.emeraldLight }]} numberOfLines={1}>
              {ephem.moonPhase || 'Gibbeuse'}
            </Text>
            <Text style={[styles.moonFractionText, { color: theme.textSecondary }]}>
              {Math.round(ephem.moonFraction > 1 ? ephem.moonFraction : ephem.moonFraction * 100)}% illuminée
            </Text>
          </View>

          <View style={styles.tileFooter}>
            <Text style={[styles.footerLink, { color: theme.emerald }]}>
              Cycle & Éphémérides →
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 18,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dayLengthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  dayLengthText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  tileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tileTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  tileDataBody: {
    marginVertical: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeItem: {
    flex: 1,
    alignItems: 'center',
  },
  timeDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  timeLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 2,
  },
  timeValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  moonPhaseName: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 2,
  },
  moonFractionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  tileFooter: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  footerLink: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
