import React, { useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { useCompassSensor } from '../lib/compass/useCompassSensor';
import { qiblaBearingFrom, normalizeHeadingDeg, distanceToKaabaKm } from '../lib/compass/qiblaMath';
import { CompassDial } from './compass/CompassDial';
import { NativeModules } from 'react-native';
import { getTranslation, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

const { width } = Dimensions.get('window');

interface Props {
  targetAngleDeg?: number;
  latitude?: number;
  longitude?: number;
  language?: SupportedLanguage;
  onClose?: () => void;
}

export function QiblaCompass({
  targetAngleDeg,
  latitude = 14.739, // Default to user coordinates or fallback
  longitude = -17.440,
  language = 'fr',
  onClose,
}: Props) {
  const { theme } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;

  // 1. Calculate true great-circle Qibla bearing and distance from coordinates
  const calculatedQiblaDeg = useMemo(() => {
    if (targetAngleDeg != null) return targetAngleDeg;
    return Math.round(qiblaBearingFrom(latitude, longitude));
  }, [targetAngleDeg, latitude, longitude]);

  const distanceKm = useMemo(() => {
    return distanceToKaabaKm(latitude, longitude);
  }, [latitude, longitude]);

  const formattedDistance = useMemo(() => {
    return distanceKm.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }, [distanceKm]);

  // 2. Stream hardware-fused, tilt-compensated heading
  const { heading, mode, signalStrength, signalQuality } = useCompassSensor(
    true,
    latitude,
    longitude
  );

  // 3. Compute needle angle: rotation relative to phone front
  const needleDeg = useMemo(
    () => normalizeHeadingDeg(calculatedQiblaDeg - heading),
    [calculatedQiblaDeg, heading]
  );

  // 4. Alignment detection (within +/- 3 degrees)
  const isAligned = needleDeg < 3 || needleDeg > 357;
  const shortestDiff = needleDeg <= 180 ? needleDeg : 360 - needleDeg;
  const turnDirection = needleDeg <= 180 ? t.turnRight : t.turnLeft;

  const lastAlignedRef = useRef(false);

  // Haptic feedback upon entering aligned state
  useEffect(() => {
    if (isAligned && !lastAlignedRef.current) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    }
    lastAlignedRef.current = isAligned;
  }, [isAligned]);

  const handleOpenSystemCompass = async () => {
    try {
      const Native = NativeModules.CompassModule;
      if (Native?.openSystemCompass) {
        await Native.openSystemCompass();
      }
    } catch (_) {}
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: isAligned ? theme.emerald : theme.cardBorder,
        },
      ]}
    >
      {/* Header with Title and Bearing */}
      <View style={styles.headerBox}>
        <View style={[styles.titleRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.titleLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="compass-outline" size={18} color={theme.emerald} style={{ marginHorizontal: 6 }} />
            <Text style={[styles.title, { color: theme.textSecondary }]}>
              {t.qiblaCompassTitle}
            </Text>
          </View>
          {onClose && (
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Fermer la boussole"
              style={[styles.closeBtn, { backgroundColor: theme.cardAlt }]}
            >
              <Ionicons name="close" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.bearingHero}>
          <Text style={[styles.bearingValue, { color: isAligned ? theme.emerald : theme.textPrimary }]}>
            {isRTL ? toArabicDigits(calculatedQiblaDeg) : calculatedQiblaDeg}°
          </Text>
          <Text style={[styles.bearingSub, { color: theme.textMuted }]}>
            {t.fromTrueNorth}
          </Text>
        </View>

        <View
          style={[
            styles.alignmentBadge,
            {
              backgroundColor: isAligned
                ? 'rgba(70, 160, 129, 0.16)'
                : 'rgba(255, 255, 255, 0.05)',
              borderColor: isAligned ? theme.emerald : theme.cardBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.alignmentText,
              { color: isAligned ? theme.emerald : theme.textMuted },
            ]}
          >
            {isAligned
              ? t.alignedMecca
              : `${t.turnDegree} ${isRTL ? toArabicDigits(Math.round(shortestDiff)) : Math.round(shortestDiff)}° ${turnDirection}`}
          </Text>
        </View>
      </View>

      {/* High-Precision Instrument Dial */}
      <View style={styles.dialContainer}>
        <CompassDial
          heading={heading}
          qiblaDeg={calculatedQiblaDeg}
          isAligned={isAligned}
          signalStrength={signalStrength >= 0 ? signalStrength : 85}
          isLoading={mode === 'checking'}
          theme={{
            emerald: theme.emerald,
            emeraldMuted: theme.emeraldMuted,
            textPrimary: theme.textPrimary,
            textSecondary: theme.textSecondary,
            textMuted: theme.textMuted,
            cardAlt: theme.cardAlt,
            cardBorder: theme.cardBorder,
          }}
        />
      </View>

      {/* Footer Info: Live Heading, Dynamic Distance & Signal Quality */}
      <View style={[styles.footerRow, { borderTopColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: theme.textMuted }]}>{t.phoneHeading}</Text>
          <Text style={[styles.footerVal, { color: theme.textPrimary }]}>
            {isRTL ? toArabicDigits(Math.round(heading)) : Math.round(heading)}°
          </Text>
        </View>

        <View style={styles.footerDivider} />

        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: theme.textMuted }]}>{t.kaabaDistance}</Text>
          <Text style={[styles.footerVal, { color: isAligned ? theme.emerald : theme.textPrimary }]}>
            {isRTL ? toArabicDigits(formattedDistance) : formattedDistance} {isRTL ? 'كم' : 'km'}
          </Text>
        </View>

        <View style={styles.footerDivider} />

        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: theme.textMuted }]}>{t.hardwareAccuracy}</Text>
          <View style={[styles.signalBadge, isRTL && { flexDirection: 'row-reverse' }]}>
            <View
              style={[
                styles.signalDot,
                {
                  backgroundColor:
                    signalQuality === 'good'
                      ? theme.emerald
                      : signalQuality === 'weak'
                      ? '#E6A15C'
                      : '#E05D52',
                },
                isRTL ? { marginLeft: 6 } : { marginRight: 6 },
              ]}
            />
            <Text style={[styles.footerVal, { color: theme.textPrimary }]}>
              {signalQuality === 'good'
                ? t.accuracyExcellent
                : signalQuality === 'weak'
                ? t.accuracyMedium
                : t.accuracyLow}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 18,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 0,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  headerBox: {
    alignItems: 'center',
    width: '100%',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  bearingHero: {
    alignItems: 'center',
    marginVertical: 4,
  },
  bearingValue: {
    fontSize: 38,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  bearingSub: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: -2,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  distanceText: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  alignmentBadge: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  alignmentText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dialContainer: {
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    width: '100%',
    paddingTop: 14,
    marginTop: 8,
    borderTopWidth: 1,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  footerItem: {
    alignItems: 'center',
  },
  footerDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  footerLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  footerVal: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  signalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signalDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
});
