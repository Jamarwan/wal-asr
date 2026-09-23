import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { PrayerItem } from '../lib/prayerService';

export function PrayerTimesList({ prayers }: { prayers: PrayerItem[] }) {
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>HORAIRES DE PRIÈRE</Text>
      <View style={styles.list}>
        {prayers.map((p) => {
          const isNext = p.isNext;
          const isPassed = p.passed;

          return (
            <View
              key={p.id}
              style={[
                styles.itemRow,
                { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                isNext && { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald },
              ]}
            >
              <View style={styles.itemLeft}>
                <View
                  style={[
                    styles.iconBubble,
                    { backgroundColor: theme.card },
                    isNext && { backgroundColor: theme.emerald },
                  ]}
                >
                  <Feather
                    name={
                      p.id === 'fajr'
                        ? 'sunrise'
                        : p.id === 'sunrise'
                        ? 'sun'
                        : p.id === 'dhuhr'
                        ? 'sun'
                        : p.id === 'asr'
                        ? 'sunset'
                        : p.id === 'maghrib'
                        ? 'sunset'
                        : 'moon'
                    }
                    size={16}
                    color={isNext ? '#FFFFFF' : isPassed ? theme.textMuted : theme.emerald}
                  />
                </View>
                <View>
                  <Text
                    style={[
                      styles.nameEn,
                      { color: theme.textPrimary },
                      isPassed && { color: theme.textMuted },
                      isNext && { color: isDark ? theme.emeraldLight : theme.emerald, fontWeight: '800' },
                    ]}
                  >
                    {p.name}
                  </Text>
                  <Text style={[styles.nameAr, { color: theme.textMuted }, isNext && { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                    {p.nameAr}
                  </Text>
                </View>
              </View>

              <View style={styles.itemRight}>
                <Text
                  style={[
                    styles.timeText,
                    { color: theme.textPrimary },
                    isPassed && { color: theme.textMuted },
                    isNext && { color: isDark ? theme.emeraldLight : theme.emerald, fontWeight: '900', fontSize: 18 },
                  ]}
                >
                  {p.time}
                </Text>
                {isNext && (
                  <View style={[styles.nextBadge, { backgroundColor: theme.emerald }]}>
                    <Text style={styles.nextBadgeText}>Bientôt</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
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
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  list: {
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameEn: {
    fontSize: 14,
    fontWeight: '700',
  },
  nameAr: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  nextBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  nextBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
});
