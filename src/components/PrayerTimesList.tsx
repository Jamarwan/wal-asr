import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { PrayerItem } from '../lib/prayerService';

const PRAYER_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  fajr: 'cloudy-night-outline',
  sunrise: 'sunny-outline',
  dhuhr: 'sunny',
  asr: 'partly-sunny-outline',
  maghrib: 'partly-sunny-outline',
  isha: 'moon-outline',
};

export function PrayerTimesList({ prayers }: { prayers: PrayerItem[] }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>HORAIRES DE PRIÈRE</Text>
      <View style={styles.list}>
        {prayers.map((p) => {
          const icon = PRAYER_ICONS[p.id] || 'time-outline';
          return (
            <View
              key={p.id}
              style={[
                styles.itemRow,
                p.isNext && styles.itemRowActive,
                p.isCurrent && styles.itemRowCurrent,
              ]}
            >
              <View style={styles.leftCol}>
                <View
                  style={[
                    styles.iconBubble,
                    p.isNext && { backgroundColor: Colors.goldMuted },
                  ]}
                >
                  <Ionicons
                    name={icon}
                    size={16}
                    color={p.isNext ? Colors.gold : Colors.textSecondary}
                  />
                </View>
                <View>
                  <Text
                    style={[
                      styles.prayerName,
                      p.isNext && { color: Colors.goldLight, fontWeight: '700' },
                    ]}
                  >
                    {p.name}
                  </Text>
                  <Text style={styles.prayerNameAr}>{p.nameAr}</Text>
                </View>
              </View>

              <View style={styles.rightCol}>
                <Text
                  style={[
                    styles.prayerTime,
                    p.isNext && { color: Colors.goldLight, fontSize: 16, fontWeight: '800' },
                  ]}
                >
                  {p.time}
                </Text>
                {p.isNext && (
                  <View style={styles.nextBadge}>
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
  list: {
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.cardAlt,
  },
  itemRowActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: Colors.gold,
    borderWidth: 1,
  },
  itemRowCurrent: {
    borderColor: Colors.emerald,
    borderWidth: 1,
  },
  leftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerName: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  prayerNameAr: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prayerTime: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  nextBadge: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  nextBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '700',
  },
});
