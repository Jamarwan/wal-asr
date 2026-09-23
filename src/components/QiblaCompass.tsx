import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';

export function QiblaCompass({ targetAngleDeg = 75 }: { targetAngleDeg?: number }) {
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

  const relativeHeading = (targetAngleDeg - heading + 360) % 360;
  const isAligned = Math.abs(relativeHeading) < 5 || Math.abs(relativeHeading - 360) < 5;

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>BOUSSOLE QIBLA (LA MECQUE)</Text>

      <View style={styles.compassBox}>
        {/* Cadran circulaire */}
        <View style={[styles.dialCircle, isAligned && styles.dialAligned]}>
          {/* Aiguille Nord */}
          <View style={[styles.needleWrap, { transform: [{ rotate: `${relativeHeading}deg` }] }]}>
            <View style={styles.needlePointer}>
              <Ionicons name="navigate" size={32} color={isAligned ? Colors.emerald : Colors.gold} />
            </View>
          </View>

          {/* Centre Kaaba icon */}
          <View style={styles.centerIcon}>
            <Ionicons name="cube" size={16} color={Colors.textPrimary} />
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.headingText}>Cap Qibla : {targetAngleDeg}°</Text>
          <Text style={[styles.statusText, isAligned && { color: Colors.emerald }]}>
            {isAligned ? '✓ Aligné vers la Kaaba' : 'Tournez votre téléphone'}
          </Text>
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
  compassBox: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  dialCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 2,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialAligned: {
    borderColor: Colors.emerald,
    backgroundColor: Colors.emeraldMuted,
  },
  needleWrap: {
    position: 'absolute',
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 8,
  },
  needlePointer: {
    alignItems: 'center',
  },
  centerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoRow: {
    alignItems: 'center',
    marginTop: 14,
    gap: 4,
  },
  headingText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  statusText: {
    color: Colors.textMuted,
    fontSize: 12,
  },
});
