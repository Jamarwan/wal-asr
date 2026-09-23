import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export function QiblaCompass({ targetAngleDeg = 75 }: { targetAngleDeg?: number }) {
  const { theme, isDark } = useTheme();
  const [heading, setHeading] = useState(0);

  useEffect(() => {
    let sub: any = null;
    Magnetometer.isAvailableAsync().then((avail) => {
      if (avail) {
        Magnetometer.setUpdateInterval(100);
        sub = Magnetometer.addListener((data) => {
          let angle = Math.atan2(data.y, data.x) * (180 / Math.PI);
          angle = (angle + 360) % 360;
          setHeading(Math.round(angle));
        });
      }
    });
    return () => {
      if (sub) sub.remove();
    };
  }, []);

  const diff = (targetAngleDeg - heading + 360) % 360;
  const isAligned = diff < 5 || diff > 355;

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      <Text style={[styles.title, { color: theme.textSecondary }]}>DIRECTION DE LA QIBLA (MECCA)</Text>

      <View style={styles.compassContainer}>
        {/* Outer Dial */}
        <View style={[styles.dial, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          {/* Compass Needle */}
          <View style={[styles.needleWrap, { transform: [{ rotate: (-heading) + 'deg' }] }]}>
            <View style={styles.needleNorth} />
            <View style={styles.needleSouth} />
          </View>

          {/* Qibla Direction Pointer */}
          <View
            style={[
              styles.qiblaPointerWrap,
              { transform: [{ rotate: (targetAngleDeg - heading) + 'deg' }] },
            ]}
          >
            <Ionicons name="location" size={28} color={theme.emerald} />
          </View>

          {/* Center Hub */}
          <View style={[styles.hub, { backgroundColor: theme.card, borderColor: theme.emerald }]}>
            <Ionicons name="compass" size={22} color={isAligned ? theme.emerald : theme.emerald} />
          </View>
        </View>
      </View>

      {/* Info Status */}
      <View style={styles.statusRow}>
        <View style={[styles.statusBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Text style={[styles.statusLabel, { color: theme.textMuted }]}>Cap actuel</Text>
          <Text style={[styles.statusVal, { color: theme.textPrimary }]}>{heading}°</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Text style={[styles.statusLabel, { color: theme.textMuted }]}>Qibla</Text>
          <Text style={[styles.statusVal, { color: theme.emerald }]}>{targetAngleDeg}°</Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isAligned ? theme.emeraldMuted : theme.cardAlt,
              borderColor: isAligned ? theme.emerald : theme.cardBorder,
            },
          ]}
        >
          <Text style={[styles.statusLabel, { color: theme.textMuted }]}>Statut</Text>
          <Text style={[styles.statusVal, { color: isAligned ? theme.emerald : theme.textSecondary }]}>
            {isAligned ? 'Aligné !' : Math.round(diff) + '°'}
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
    alignItems: 'center',
  },
  title: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 20,
  },
  compassContainer: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dial: {
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  needleWrap: {
    position: 'absolute',
    width: 190,
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
  },
  needleNorth: {
    width: 4,
    height: 80,
    backgroundColor: '#EF4444',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    marginBottom: 80,
  },
  needleSouth: {
    position: 'absolute',
    bottom: 15,
    width: 4,
    height: 80,
    backgroundColor: '#94A3B8',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  qiblaPointerWrap: {
    position: 'absolute',
    width: 190,
    height: 190,
    alignItems: 'center',
    top: 5,
  },
  hub: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    width: '100%',
  },
  statusBadge: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statusVal: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
});
