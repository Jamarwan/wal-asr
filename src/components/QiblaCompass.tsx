import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import { Magnetometer } from 'expo-sensors';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';

const { width, height } = Dimensions.get('window');

interface Props {
  targetAngleDeg?: number;
}

export function QiblaCompass({ targetAngleDeg = 75 }: Props) {
  const { theme, isDark } = useTheme();
  const [heading, setHeading] = useState(0);
  const lastAlignedRef = useRef(false);

  useEffect(() => {
    let sub: any = null;
    Magnetometer.isAvailableAsync().then((avail) => {
      if (avail) {
        Magnetometer.setUpdateInterval(80);
        sub = Magnetometer.addListener((data) => {
          let angle = Math.atan2(data.y, data.x) * (180 / Math.PI);
          angle = (angle + 360) % 360;
          const rounded = Math.round(angle);
          setHeading(rounded);
        });
      }
    });
    return () => {
      if (sub) sub.remove();
    };
  }, []);

  const diff = (targetAngleDeg - heading + 360) % 360;
  const isAligned = diff < 5 || diff > 355;
  const shortestDiff = diff <= 180 ? diff : 360 - diff;
  const turnDirection = diff <= 180 ? 'droite' : 'gauche';

  // Haptic feedback when crossing into alignment
  useEffect(() => {
    if (isAligned && !lastAlignedRef.current) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }
    lastAlignedRef.current = isAligned;
  }, [isAligned]);

  const dialSize = Math.min(width * 0.72, 280);
  const dialRadius = dialSize / 2;

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: isAligned ? theme.emerald : theme.cardBorder }]}>
      {/* Header */}
      <View style={styles.headerBox}>
        <Text style={[styles.title, { color: theme.textSecondary }]}>BOUSSOLE SENSORIELLE DE LA QIBLA</Text>
        <Text style={[styles.subtitle, { color: isAligned ? theme.emerald : theme.textMuted }]}>
          {isAligned ? '✓ ALIGNÉ VERS LA MECCE' : 'Orientez l\'appareil à plat'}
        </Text>
      </View>

      {/* Compass Dial */}
      <View style={[styles.compassContainer, { width: dialSize, height: dialSize }]}>
        {/* Dial Background Ring */}
        <View
          style={[
            styles.dial,
            {
              width: dialSize,
              height: dialSize,
              borderRadius: dialRadius,
              backgroundColor: theme.cardAlt,
              borderColor: isAligned ? theme.emerald : theme.cardBorder,
              borderWidth: isAligned ? 3 : 2,
            },
          ]}
        >
          {/* Cardinal Directions */}
          <Text style={[styles.cardinal, styles.cardinalN]}>N</Text>
          <Text style={[styles.cardinal, styles.cardinalE, { color: theme.textMuted }]}>E</Text>
          <Text style={[styles.cardinal, styles.cardinalS, { color: theme.textMuted }]}>S</Text>
          <Text style={[styles.cardinal, styles.cardinalW, { color: theme.textMuted }]}>O</Text>

          {/* Compass Needle (points North) */}
          <View
            style={[
              styles.needleWrap,
              {
                width: dialSize - 30,
                height: dialSize - 30,
                transform: [{ rotate: `${-heading}deg` }],
              },
            ]}
          >
            <View style={styles.needleNorth} />
            <View style={styles.needleSouth} />
          </View>

          {/* Qibla Direction Pointer (Points towards Mecca) */}
          <View
            style={[
              styles.qiblaPointerWrap,
              {
                width: dialSize,
                height: dialSize,
                transform: [{ rotate: `${targetAngleDeg - heading}deg` }],
              },
            ]}
          >
            <View style={[styles.qiblaPin, { backgroundColor: isAligned ? theme.emerald : theme.emeraldMuted, borderColor: theme.emerald }]}>
              <MaterialCommunityIcons name="mosque" size={16} color={isAligned ? '#FFFFFF' : theme.emerald} />
            </View>
          </View>

          {/* Center Hub */}
          <View style={[styles.hub, { backgroundColor: theme.card, borderColor: isAligned ? theme.emerald : theme.cardBorder }]}>
            <Ionicons
              name={isAligned ? 'checkmark-circle' : 'compass'}
              size={24}
              color={isAligned ? theme.emerald : theme.textSecondary}
            />
          </View>
        </View>
      </View>

      {/* Guidance Banner */}
      <View
        style={[
          styles.guidanceBox,
          {
            backgroundColor: isAligned ? theme.emeraldMuted : theme.cardAlt,
            borderColor: isAligned ? theme.emerald : theme.cardBorder,
          },
        ]}
      >
        <Ionicons
          name={isAligned ? 'shield-checkmark' : 'arrow-forward-circle-outline'}
          size={20}
          color={isAligned ? theme.emerald : theme.gold}
        />
        <Text style={[styles.guidanceText, { color: isAligned ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textPrimary }]}>
          {isAligned
            ? 'Vous êtes face à la Sainte Kaaba (La Mecque)'
            : `Tournez de ${Math.round(shortestDiff)}° vers la ${turnDirection}`}
        </Text>
      </View>

      {/* Info Status Grid */}
      <View style={styles.statusRow}>
        <View style={[styles.statusBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Text style={[styles.statusLabel, { color: theme.textMuted }]}>Cap actuel</Text>
          <Text style={[styles.statusVal, { color: theme.textPrimary }]}>{heading}°</Text>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Text style={[styles.statusLabel, { color: theme.textMuted }]}>Qibla (La Mecque)</Text>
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
          <Text style={[styles.statusLabel, { color: theme.textMuted }]}>Écart</Text>
          <Text style={[styles.statusVal, { color: isAligned ? theme.emerald : theme.gold }]}>
            {isAligned ? '0° (Aligné)' : `${Math.round(shortestDiff)}°`}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 22,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 20,
    borderWidth: 1,
    alignItems: 'center',
    minHeight: height * 0.68,
    justifyContent: 'space-between',
  },
  headerBox: {
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  compassContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  dial: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardinal: {
    position: 'absolute',
    fontSize: 14,
    fontWeight: '800',
  },
  cardinalN: {
    top: 8,
    color: '#EF4444',
  },
  cardinalE: {
    right: 10,
  },
  cardinalS: {
    bottom: 8,
  },
  cardinalW: {
    left: 10,
  },
  needleWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  needleNorth: {
    width: 4,
    height: 90,
    backgroundColor: '#EF4444',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    marginBottom: 90,
  },
  needleSouth: {
    position: 'absolute',
    bottom: 10,
    width: 4,
    height: 90,
    backgroundColor: '#94A3B8',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  qiblaPointerWrap: {
    position: 'absolute',
    alignItems: 'center',
    top: 0,
  },
  qiblaPin: {
    marginTop: 6,
    padding: 6,
    borderRadius: 16,
    borderWidth: 1.5,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  hub: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidanceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    width: '100%',
    justifyContent: 'center',
  },
  guidanceText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  statusBadge: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statusVal: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
});
