import React, { useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform, TouchableOpacity } from 'react-native';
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
  const { theme, isDark } = useTheme();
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
  const {
    heading,
    mode,
    signalStrength,
    signalQuality,
    isFlat,
    needsCalibration,
  } = useCompassSensor(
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
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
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
    } catch (_) { }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: isAligned ? theme.borderGold : theme.cardBorder,
        },
      ]}
    >
      {/* Header with Title and Bearing */}
      <View style={styles.headerBox}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.textSecondary }]} numberOfLines={2}>
            {t.qiblaCompassTitle}
          </Text>
        </View>

        <View style={styles.bearingHero}>
          <Text style={[styles.bearingValue, { color: isDark ? (isAligned ? theme.emerald : theme.textPrimary) : theme.emerald }]}>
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
                ? theme.emeraldMuted
                : theme.emeraldTint,
              borderColor: isAligned
                ? theme.borderGold
                : theme.emerald,
            },
          ]}
        >
          <Text
            style={[
              styles.alignmentText,
              {
                color: isAligned
                  ? (isDark ? theme.goldLight : theme.gold)
                  : (isDark ? theme.emeraldLight : theme.emerald),
              },
            ]}
          >
            {isAligned
              ? t.alignedMecca
              : `${t.turnDegree} ${isRTL ? toArabicDigits(Math.round(shortestDiff)) : Math.round(shortestDiff)}° ${turnDirection}`}
          </Text>
        </View>

        {needsCalibration && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleOpenSystemCompass}
            style={[styles.statusBanner, { backgroundColor: '#EF444415', borderColor: '#EF444460' }]}
          >
            <Text style={[styles.statusBannerText, { color: '#EF4444' }]}>
              ⚠️ {t.calibrateCompassMotion}
            </Text>
          </TouchableOpacity>
        )}
        {!needsCalibration && !isFlat && (
          <View style={[styles.statusBanner, { backgroundColor: isDark ? '#F59E0B18' : '#FEF3C7', borderColor: isDark ? '#F59E0B50' : '#FDE68A' }]}>
            <Text style={[styles.statusBannerText, { color: isDark ? '#FBBF24' : '#B45309' }]}>
              📱 {t.tiltPhoneFlat}
            </Text>
          </View>
        )}
      </View>

      {/* High-Precision Instrument Dial */}
      <View style={styles.dialContainer}>
        <CompassDial
          heading={heading}
          qiblaDeg={calculatedQiblaDeg}
          language={language}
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
          <Text style={[styles.footerLabel, { color: theme.textMuted }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
            {t.phoneHeading}
          </Text>
          <Text style={[styles.footerVal, { color: isDark ? theme.textPrimary : theme.emerald }]} numberOfLines={1}>
            {isRTL ? toArabicDigits(Math.round(heading)) : Math.round(heading)}°
          </Text>
        </View>

        <View style={[styles.footerDivider, { backgroundColor: theme.cardBorder }]} />

        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: theme.textMuted }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
            {t.kaabaDistance}
          </Text>
          <Text
            style={[
              styles.footerVal,
              {
                color: isDark
                  ? (isAligned ? theme.emerald : theme.textPrimary)
                  : theme.emerald,
              },
            ]}
            numberOfLines={1}
          >
            {isRTL ? toArabicDigits(formattedDistance) : formattedDistance} {isRTL ? 'كم' : 'km'}
          </Text>
        </View>

        <View style={[styles.footerDivider, { backgroundColor: theme.cardBorder }]} />

        <View style={styles.footerItem}>
          <Text style={[styles.footerLabel, { color: theme.textMuted }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
            {t.hardwareAccuracy}
          </Text>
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
                isRTL ? { marginLeft: 5 } : { marginRight: 5 },
              ]}
            />
            <Text
              style={[
                styles.footerVal,
                styles.signalText,
                {
                  color:
                    signalQuality === 'good'
                      ? (isDark ? theme.textPrimary : theme.emerald)
                      : signalQuality === 'weak'
                        ? '#E6A15C'
                        : '#E05D52',
                },
              ]}
              numberOfLines={2}
            >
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
    justifyContent: 'center',
    width: '100%',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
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
  statusBanner: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '92%',
  },
  statusBannerText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    textAlign: 'center',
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
    alignItems: 'flex-start',
  },
  // Trois colonnes de largeur égale : le texte ne déborde plus
  footerItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  footerDivider: {
    width: 1,
    height: 40,
    alignSelf: 'center',
  },
  footerLabel: {
    fontSize: 9.5,
    lineHeight: 12,
    minHeight: 24, // réserve deux lignes pour aligner les valeurs
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 4,
    textAlign: 'center',
  },
  footerVal: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    textAlign: 'center',
  },
  signalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  signalDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  signalText: {
    flexShrink: 1,
    fontSize: 13,
  },
});