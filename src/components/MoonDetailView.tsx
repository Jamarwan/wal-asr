import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Easing, TouchableOpacity } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme/ThemeContext';
import { getMoonAstronomicalData } from '../lib/astronomyMetrics';
import { EphemerisData, getPhaseTargetFraction } from '../lib/ephemeris';
import { calculateCrescentVisibility } from '../lib/crescentVisibility';
import { formatHijriUmmAlQura } from '../lib/hijri';
import { PrayerSummary } from '../lib/prayerService';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import { MoonNasaImage } from './MoonNasaImage';        // photo NASA temps réel (lune actuelle et phases majeures)
import { AstroLottie } from './AstroLottie';
import { SaudiUmmAlQuraCard } from './SaudiUmmAlQuraCard';
import {
  SupportedLanguage,
  toArabicDigits,
  getTranslation,
  getMoonPhaseName,
  getZodiacName,
  formatRelativeDay,
  formatArcLabel,
  formatArcCenterStatus,
  formatMoonAgeString,
  formatAstronomicalPeak,
  formatDmsString,
} from '../lib/i18n/translations';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  ephem?: EphemerisData;
  prayer?: PrayerSummary;
  language?: SupportedLanguage;
  hijriAdjustment?: number;
}

function MoonProgressBar({
  fraction,
  isDark,
  isRTL = false,
}: {
  fraction: number;
  isDark: boolean;
  isRTL?: boolean;
}) {
  const { theme } = useTheme();
  const rounded = Math.round(fraction * 10) / 10;
  const anim = useRef(new Animated.Value(rounded)).current;
  const lastVal = useRef(rounded);

  useEffect(() => {
    if (Math.abs(lastVal.current - rounded) > 0.05) {
      lastVal.current = rounded;
      Animated.timing(anim, {
        toValue: Math.min(100, Math.max(0, rounded)),
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [rounded, anim]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const posInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[
        styles.nextPhaseTrack,
        {
          backgroundColor: isDark
            ? 'rgba(255, 255, 255, 0.12)'
            : 'rgba(0, 0, 0, 0.08)',
        },
        isRTL && { alignItems: 'flex-end' },
      ]}
    >
      <Animated.View
        style={[
          styles.nextPhaseFill,
          {
            width: widthInterpolated,
            backgroundColor: theme.emerald,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.nextPhaseThumb,
          isRTL
            ? {
                right: posInterpolated,
                marginRight: -6,
                marginLeft: 0,
                backgroundColor: isDark ? theme.emeraldLight : theme.emerald,
              }
            : {
                left: posInterpolated,
                backgroundColor: isDark ? theme.emeraldLight : theme.emerald,
              },
        ]}
      />
    </View>
  );
}

export const MoonDetailView: React.FC<Props> = ({
  lat,
  lon,
  cityName,
  ephem,
  prayer,
  language = 'fr',
  hijriAdjustment = 0,
}) => {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;
  const [now, setNow] = useState(new Date());

  const effectiveCityName =
    cityName || (isRTL ? 'الموقع الحالي' : language === 'en' ? 'Current location' : 'Position actuelle');

  // Real-time ticking every second for celestial observatory precision
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const moon = getMoonAstronomicalData(lat, lon, now);
  const next = ephem?.nextMajorPhase;
  const targetFraction = next ? getPhaseTargetFraction(next.code) : 100;
  const currentFractionDisplay = moon.fractionPct
    ? moon.fractionPct.replace('%', '')
    : moon.illumFraction.toFixed(1).replace('.', ',');
  const currentFractionVal = currentFractionDisplay;

  // Progression angulaire exacte vers la prochaine phase majeure (0% à 100%)
  const quarterProgress = useMemo(() => {
    const angle = ((moon.phaseAngle % 360) + 360) % 360;
    const startAngle = Math.floor(angle / 90) * 90;
    const prog = ((angle - startAngle) / 90) * 100;
    return Math.min(100, Math.max(0, prog));
  }, [moon.phaseAngle]);

  // Calcul de la date hégirienne d'Oumm al-Qura
  const hijri = useMemo(() => {
    return formatHijriUmmAlQura(now, language, hijriAdjustment);
  }, [now, language, hijriAdjustment]);

  // Période d'observation du nouveau croissant : uniquement au 29e soir du mois hégirien
  const isObservationPeriod = hijri.day === 29;

  // Statut confirmé par l'utilisateur ou persistant
  const [isStatusConfirmed, setIsStatusConfirmed] = useState(false);
  const confirmationKey = `@crescent_confirmed_${hijri.year}_${hijri.monthIndex}`;

  useEffect(() => {
    AsyncStorage.getItem(confirmationKey)
      .then((val) => {
        setIsStatusConfirmed(val === 'true');
      })
      .catch(() => {});
  }, [confirmationKey]);

  const handleConfirmStatus = async () => {
    setIsStatusConfirmed(true);
    try {
      await AsyncStorage.setItem(confirmationKey, 'true');
    } catch (e) {}
  };

  // Affichage strictement conditionnel : uniquement pendant la période d'observation (29e soir) et non confirmé
  const showCrescentNotification = isObservationPeriod && !isStatusConfirmed;

  // Calcul en direct des données de visibilité du nouveau croissant (Odeh / Yallop)
  const crescent = useMemo(() => {
    return calculateCrescentVisibility(lat, lon, now, language);
  }, [lat, lon, now, language]);

  const countdownLabel = next
    ? next.daysRemaining === 0
      ? (isRTL ? 'اليوم' : language === 'en' ? 'Today' : "Aujourd'hui")
      : next.daysRemaining === 1
        ? (isRTL ? 'غداً' : language === 'en' ? 'Tomorrow' : 'Demain')
        : (isRTL ? `خلال ${toArabicDigits(next.daysRemaining)} يوماً` : language === 'en' ? `In ${next.daysRemaining} d` : `Dans ${next.daysRemaining} j`)
    : '';

  return (
    <View style={styles.container}>

      {/* Main Celestial Card */}
      <View style={[styles.mainCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        {/* Card Title: Lune */}
        <View style={[styles.cardHeader, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.cardHeaderTitle, { color: theme.textSecondary }]}>
            {language === 'ar' ? 'القمر' : language === 'en' ? 'MOON' : 'LUNE'}
          </Text>
        </View>

        {/* Section Nouveau croissant : uniquement affichée au 29e soir et masquée une fois confirmée */}
        {showCrescentNotification && (
          <View style={[styles.crescentCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <View style={[styles.crescentHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
                <MaterialCommunityIcons name="moon-waxing-crescent" size={16} color={theme.emerald} />
                <Text style={[styles.crescentTitle, { color: theme.textPrimary }]}>
                  {crescent.title}
                </Text>
              </View>

              <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
                <View
                  style={[
                    styles.crescentBadge,
                    {
                      backgroundColor: crescent.isVisible ? theme.emeraldMuted : (isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.10)'),
                      borderColor: crescent.isVisible ? theme.emerald : '#EF4444',
                    },
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  <Ionicons
                    name={crescent.isVisible ? 'checkmark-circle' : 'close-circle'}
                    size={12}
                    color={crescent.isVisible ? theme.emerald : '#EF4444'}
                  />
                  <Text
                    style={[
                      styles.crescentBadgeText,
                      { color: crescent.isVisible ? theme.emerald : '#EF4444' },
                    ]}
                  >
                    {crescent.statusText}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={handleConfirmStatus}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={[styles.dismissBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
                >
                  <Ionicons name="close" size={13} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Liste des données réelles sous forme de lignes épurées */}
            <View style={styles.crescentRowsList}>
              {/* 1. Hauteur */}
              <View style={[styles.crescentDataRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.crescentDataLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {isRTL ? 'الارتفاع' : language === 'en' ? 'Altitude' : 'Hauteur'}
                </Text>
                <Text style={[styles.crescentDataVal, { color: theme.textPrimary }]}>
                  {isRTL ? `${toArabicDigits(crescent.altitudeDeg)}°` : crescent.altitudeStr}
                </Text>
              </View>

              <View style={[styles.crescentDivider, { backgroundColor: theme.cardBorder }]} />

              {/* 2. Élongation par rapport au Soleil */}
              <View style={[styles.crescentDataRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.crescentDataLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {isRTL ? 'الاستطالة عن الشمس' : language === 'en' ? 'Elongation from Sun' : 'Élongation par rapport au Soleil'}
                </Text>
                <Text style={[styles.crescentDataVal, { color: theme.textPrimary }]}>
                  {isRTL ? `${toArabicDigits(crescent.elongationDeg)}°` : crescent.elongationStr}
                </Text>
              </View>

              <View style={[styles.crescentDivider, { backgroundColor: theme.cardBorder }]} />

              {/* 3. Délai après le coucher du soleil */}
              <View style={[styles.crescentDataRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.crescentDataLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {isRTL ? 'مكثه بعد الغروب' : language === 'en' ? 'Lag after sunset' : 'Délai après le coucher du soleil'}
                </Text>
                <Text style={[styles.crescentDataVal, { color: theme.textPrimary }]}>
                  {isRTL ? `${toArabicDigits(crescent.lagMinutes)} دقيقة` : `${crescent.lagMinutes} min`}
                </Text>
              </View>

              <View style={[styles.crescentDivider, { backgroundColor: theme.cardBorder }]} />

              {/* 4. Critère */}
              <View style={[styles.crescentDataRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.crescentDataLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                  {isRTL ? 'المعيار' : language === 'en' ? 'Criterion' : 'Critère'}
                </Text>
                <Text style={[styles.crescentDataVal, { color: theme.emerald, fontWeight: '700' }]}>
                  {crescent.criterionText}
                </Text>
              </View>
            </View>

            {/* Bouton de confirmation du statut */}
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}
              onPress={handleConfirmStatus}
              activeOpacity={0.7}
            >
              <Ionicons name="checkmark-done" size={14} color={isDark ? theme.emeraldLight : theme.emerald} />
              <Text style={[styles.confirmBtnText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {isRTL ? 'تأكيد ثبوت الهلال وإخفاء الإشعار' : language === 'en' ? 'Confirm status & dismiss' : 'Confirmer le statut · Masquer'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Photo NASA temps réel de la Lune avec halo spatial à large envergure (fondu pur sans arête) */}
        <View style={styles.moonIconWrap}>
          <View style={styles.moonHaloContainer}>
            <MoonNasaImage
              moonAgeDays={ephem?.moonAgeDays ?? moon.phaseAngle / 360 * 29.53}
              parallacticAngle={ephem?.parallacticAngle ?? 0}
              phaseAngle={moon.phaseAngle}
              moonFraction={moon.illumFraction * 100}
              size={190}
              isDark={isDark}
            />
            {/* Halo spatial dégradé : dégradé fin noir -> gris -> gris light en mode clair, et fondu fluide vers la carte en sombre */}
            <Svg
              width={270}
              height={270}
              viewBox="0 0 270 270"
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            >
              <Defs>
                {/* Dégradé Mode Clair : Noir -> Anthracite -> Gris -> Gris light s'estompant dans le blanc */}
                <RadialGradient
                  id="moonRadialHaloLight"
                  cx="50%"
                  cy="50%"
                  r="50%"
                >
                  <Stop offset="0%" stopColor="#000000" stopOpacity="0" />
                  <Stop offset="59%" stopColor="#000000" stopOpacity="0" />
                  <Stop offset="63%" stopColor="#000000" stopOpacity="0.8" />
                  <Stop offset="66%" stopColor="#000000" stopOpacity="1" />
                  <Stop offset="71%" stopColor="#000000" stopOpacity="1" />
                  <Stop offset="77%" stopColor="#2C2C2E" stopOpacity="1" />
                  <Stop offset="83%" stopColor="#636366" stopOpacity="1" />
                  <Stop offset="89%" stopColor="#AEAEB2" stopOpacity="1" />
                  <Stop offset="94%" stopColor="#E5E5EA" stopOpacity="1" />
                  <Stop offset="98%" stopColor="#F8F8FA" stopOpacity="1" />
                  <Stop offset="100%" stopColor={theme.card} stopOpacity="1" />
                </RadialGradient>

                {/* Dégradé Mode Sombre : Noir spatial pur -> Fondu naturel vers le fond ardoise */}
                <RadialGradient
                  id="moonRadialHaloDark"
                  cx="50%"
                  cy="50%"
                  r="50%"
                >
                  <Stop offset="0%" stopColor="#000000" stopOpacity="0" />
                  <Stop offset="59%" stopColor="#000000" stopOpacity="0" />
                  <Stop offset="63%" stopColor="#000000" stopOpacity="0.8" />
                  <Stop offset="66%" stopColor="#000000" stopOpacity="1" />
                  <Stop offset="74%" stopColor="#000000" stopOpacity="1" />
                  <Stop offset="81%" stopColor="#08090A" stopOpacity="1" />
                  <Stop offset="88%" stopColor="#0F1012" stopOpacity="1" />
                  <Stop offset="94%" stopColor="#16181B" stopOpacity="1" />
                  <Stop offset="98%" stopColor="#1A1C20" stopOpacity="1" />
                  <Stop offset="100%" stopColor={theme.card} stopOpacity="1" />
                </RadialGradient>
              </Defs>
              <Rect width={270} height={270} fill={isDark ? "url(#moonRadialHaloDark)" : "url(#moonRadialHaloLight)"} />
            </Svg>
          </View>
        </View>

        {/* State & Phase Badge */}
        <View style={[styles.stateBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.stateText, { color: theme.textPrimary }]}>
            {getMoonPhaseName(moon.phaseCode, language)}
          </Text>
          <View style={[styles.altTag, { backgroundColor: theme.emeraldMuted }]}>
            <Text style={[styles.altTagText, { color: theme.emerald }]}>
              {isRTL ? `${toArabicDigits(moon.fractionPct.replace('%', ''))}٪` : moon.fractionPct}
            </Text>
          </View>
        </View>

        {/* Dynamic Trajectory Arc: Follows Lever-Coucher logic & Sky arch / Under-horizon dip */}
        <CelestialTrajectoryArc
          type="moon"
          isUp={moon.arc.isUp}
          startLabel={formatArcLabel(moon.arc.startLabel, language)}
          startTime={isRTL ? toArabicDigits(moon.arc.startTimeStr) : moon.arc.startTimeStr}
          startSub={formatRelativeDay(moon.arc.startSub, language)}
          startIcon={
            <AstroLottie
              name={moon.arc.startLabel === 'Lev' ? 'moonrise' : 'moonset'}
              size={34}
              isDark={isDark}
            />
          }
          endLabel={formatArcLabel(moon.arc.endLabel, language)}
          endTime={isRTL ? toArabicDigits(moon.arc.endTimeStr) : moon.arc.endTimeStr}
          endSub={formatRelativeDay(moon.arc.endSub, language)}
          endIcon={
            <AstroLottie
              name={moon.arc.endLabel === 'Couch' ? 'moonset' : 'moonrise'}
              size={34}
              isDark={isDark}
            />
          }
          progressRatio={moon.arc.progressRatio}
          centerStatusText={formatArcCenterStatus(moon.arc.isUp, language)}
          centerStatusIcon={moon.arc.isUp ? 'eye' : 'eye-off'}
          accentColor={theme.cyan}
          isRTL={isRTL}
        />

        {/* 3 Quick Ephemeris Metrics Row with Animated Lotties (Lever, Culmination, Coucher) */}
        <View style={[styles.quickEphemerisRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Lever Lune */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الشروق' : language === 'en' ? 'Rise' : 'Lever'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.riseStr) : moon.riseStr}</Text>
          </View>

          {/* Culmination / Transit */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزوال' : language === 'en' ? 'Transit' : 'Transit'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.transitStr) : moon.transitStr}</Text>
          </View>

          {/* Coucher Lune */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الغروب' : language === 'en' ? 'Set' : 'Coucher'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.setStr) : moon.setStr}</Text>
          </View>
        </View>

        {/* 2-Column Astronomical Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'الارتفاع' : language === 'en' ? 'Altitude' : 'Altitude'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{isRTL ? formatDmsString(moon.altitudeDms, true) : moon.altitudeDms}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'السمت' : language === 'en' ? 'Azimuth' : 'Azimut'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{isRTL ? formatDmsString(moon.azimuthDms, true) : moon.azimuthDms}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزوال (المنتصف)' : language === 'en' ? 'Transit' : 'Transit (Culmination)'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.transitStr) : moon.transitStr}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'البرج' : language === 'en' ? 'Zodiac' : 'Zodiaque'}</Text>
              <Text style={[styles.metricVal, { color: theme.emeraldLight }]}>{getZodiacName(moon.zodiac, language)}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'العمر' : language === 'en' ? 'Age' : 'Âge'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatMoonAgeString(moon.ageStr, language)}
              </Text>
            </View>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'المسافة' : language === 'en' ? 'Distance' : 'Distance'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>
                {isRTL ? `${toArabicDigits(moon.distanceKmStr.replace(' km', ''))} كم` : moon.distanceKmStr}
              </Text>
            </View>
          </View>
        </View>

        {/* Librations Sélénographiques Réelles & Géométrie Apparente */}
        <View style={[styles.librationCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <View style={[styles.librationHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="telescope-outline" size={15} color={theme.emerald} />
              <Text style={[styles.librationTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'الميسان السيلينوغرافي (ترنح القمر)' : language === 'en' ? 'SELENOGRAPHIC LIBRATIONS' : 'LIBRATIONS SÉLÉNOGRAPHIQUES'}
              </Text>
            </View>
            <View style={[styles.librationBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
              <Text style={[styles.librationBadgeText, { color: theme.emerald }]}>
                {isRTL ? '٥٩٪ مساحة مرئية' : language === 'en' ? '59% observable' : '59% observable'}
              </Text>
            </View>
          </View>

          {/* 3 Metric Cells: Longitude, Latitude, Diamètre */}
          <View style={[styles.librationMetricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {/* Longitude l */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]}>
                {isRTL ? 'طول (l)' : 'Long. (l)'}
              </Text>
              <Text style={[styles.librationCellVal, { color: theme.emerald }]}>
                {isRTL ? toArabicDigits(moon.librationLonStr) : moon.librationLonStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]}>
                {moon.librationLonDir === 'W'
                  ? (isRTL ? 'غرباً' : language === 'en' ? 'West' : 'Ouest')
                  : (isRTL ? 'شرقاً' : language === 'en' ? 'East' : 'Est')}
              </Text>
            </View>

            {/* Latitude b */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]}>
                {isRTL ? 'عرض (b)' : 'Lat. (b)'}
              </Text>
              <Text style={[styles.librationCellVal, { color: theme.emerald }]}>
                {isRTL ? toArabicDigits(moon.librationLatStr) : moon.librationLatStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]}>
                {moon.librationLatDir === 'S'
                  ? (isRTL ? 'جنوباً' : language === 'en' ? 'South' : 'Sud')
                  : (isRTL ? 'شمالاً' : language === 'en' ? 'North' : 'Nord')}
              </Text>
            </View>

            {/* Diamètre Apparent */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]}>
                {isRTL ? 'القطر الظاهري' : language === 'en' ? 'Ang. Diam.' : 'Diamètre'}
              </Text>
              <Text style={[styles.librationCellVal, { color: theme.textPrimary }]}>
                {isRTL ? toArabicDigits(moon.angularDiameterStr) : moon.angularDiameterStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]}>
                {isRTL ? 'دقيقة قوسية' : 'arcmin'}
              </Text>
            </View>
          </View>
        </View>

        {/* Prochaine Phase Majeure — Rich Interactive & Animated Progression Card */}
        {next && (
          <View
            style={[
              styles.nextPhaseCard,
              {
                backgroundColor: isDark ? 'rgba(70, 160, 129, 0.10)' : 'rgba(31, 95, 74, 0.08)',
                borderColor: isDark ? 'rgba(70, 160, 129, 0.25)' : 'rgba(31, 95, 74, 0.20)',
              },
            ]}
          >
            {/* Ligne 1 : Bulle Icône Phase Suivante + Titre + Compte à rebours */}
            <View style={[styles.nextPhaseHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.nextPhaseHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                <View
                  style={[
                    styles.nextPhaseIconBubble,
                    {
                      backgroundColor: '#050D0A',
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <MoonNasaImage code={next.code} size={36} isDark={isDark} />
                </View>
                <View style={[styles.nextPhaseTitleGroup, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.nextPhaseSubtitle, { color: theme.textMuted }]}>
                    {isRTL ? 'الطور الرئيسي القادم' : language === 'en' ? 'Next major phase' : 'Prochaine phase'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.nextPhaseTitle, { color: theme.textPrimary }]}
                  >
                    {getMoonPhaseName(next.code, language)}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.nextPhaseCountdownBadge,
                  {
                    backgroundColor: theme.emeraldMuted,
                    borderColor: theme.emerald,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <Feather name="clock" size={11} color={theme.emerald} />
                <Text style={[styles.nextPhaseCountdownText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {countdownLabel}
                </Text>
              </View>
            </View>

            {/* Ligne 2 : Progression (actuel vs cible) + Animated MoonProgressBar */}
            <View style={styles.nextPhaseProgressSection}>
              <View style={[styles.nextPhaseProgressLabels, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.nextPhaseProgressCurrent, { color: theme.textPrimary }]}>
                  {isRTL ? `${toArabicDigits(currentFractionDisplay)}٪` : `${currentFractionDisplay}%`}
                  <Text style={[styles.nextPhaseProgressSubLabel, { color: theme.textMuted }]}>
                    {isRTL ? ' حالياً' : language === 'en' ? ' current' : ' actuel'}
                  </Text>
                </Text>
                <Text style={[styles.nextPhaseProgressTarget, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {isRTL ? `${toArabicDigits(targetFraction)}٪` : `${targetFraction}%`}
                  <Text style={[styles.nextPhaseProgressSubLabel, { color: theme.textMuted }]}>
                    {isRTL ? ` ${getMoonPhaseName(next.code, language)}` : ` ${next.label}`}
                  </Text>
                </Text>
              </View>

              <MoonProgressBar fraction={quarterProgress} isDark={isDark} isRTL={isRTL} />
            </View>

            {/* Ligne 3 : Date & Heure du pic céleste */}
            <View style={[styles.nextPhaseFooter, isRTL && { flexDirection: 'row-reverse' }]}>
              <Feather name="calendar" size={12} color={theme.emerald} />
              <Text style={[styles.nextPhaseDateText, { color: theme.textSecondary }]}>
                {isRTL
                  ? `الذروة الفلكية : ${formatAstronomicalPeak(next.dateIso, 'ar')}`
                  : language === 'en'
                  ? `Astronomical peak : ${formatAstronomicalPeak(next.dateIso, 'en')}`
                  : `Pic astronomique : ${next.formattedDate}`}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Carte 2 : Repères Nocturnes Islamiques (Tahajjud & Milieu de la nuit) */}
      {prayer && (
        <View style={[styles.sunnahCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.sunnahHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="moon" size={15} color={theme.emerald} />
            <Text style={[styles.sunnahTitle, { color: theme.textSecondary }]}>
              {isRTL ? 'المعالم الليلية الشرعية' : language === 'en' ? 'ISLAMIC NIGHT TIMINGS' : 'REPÈRES NOCTURNES ISLAMIQUES'}
            </Text>
          </View>
          <View style={[styles.sunnahRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.sunnahCell, { backgroundColor: theme.cardAlt }]}>
              <Text style={[styles.sunnahLabel, { color: theme.textMuted }]}>
                {isRTL ? 'منتصف الليل الشرعي' : language === 'en' ? 'Midnight' : 'Milieu de la nuit'}
              </Text>
              <Text style={[styles.sunnahVal, { color: theme.textPrimary }]}>
                {isRTL ? toArabicDigits(prayer.middleOfTheNight) : prayer.middleOfTheNight}
              </Text>
            </View>
            <View style={[styles.sunnahCell, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald, borderWidth: 1 }]}>
              <Text style={[styles.sunnahLabel, { color: theme.emerald }]}>
                {isRTL ? 'الثلث الأخير (التهجد)' : language === 'en' ? 'Last 1/3 (Tahajjud)' : 'Dernier 1/3 (Tahajjud)'}
              </Text>
              <Text style={[styles.sunnahVal, { color: theme.emerald }]}>
                {isRTL ? toArabicDigits(prayer.lastThirdOfTheNight) : prayer.lastThirdOfTheNight}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Carte 3 : Algorithme officiel d'Arabie Saoudite (Oumm al-Qura) */}
      <SaudiUmmAlQuraCard language={language} currentDate={now} hijriAdjustment={hijriAdjustment} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  cardHeader: {
    width: '100%',
    paddingHorizontal: 4,
    paddingTop: 0,
    paddingBottom: 6,
    alignItems: 'flex-start',
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  crescentCard: {
    width: '100%',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 10,
  },
  crescentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  crescentTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  crescentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  crescentBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  crescentRowsList: {
    gap: 6,
  },
  crescentDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  crescentDataLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  crescentDataVal: {
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  crescentDivider: {
    height: 1,
    width: '100%',
    opacity: 0.5,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  confirmBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  dismissBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 12,
  },
  moonIconWrap: {
    width: 270,
    height: 270,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  moonHaloContainer: {
    width: 270,
    height: 270,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: 'transparent',
  },
  stateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginVertical: 8,
  },
  stateText: {
    fontSize: 13,
    fontWeight: '700',
  },
  altTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  altTagText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  quickEphemerisRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 10,
    marginBottom: 12,
  },
  quickMetricCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  quickMetricLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  quickMetricValue: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricsGrid: {
    width: '100%',
    marginTop: 6,
    gap: 10,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricCell: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  nextPhaseCard: {
    width: '100%',
    marginTop: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  nextPhaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nextPhaseHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  nextPhaseIconBubble: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPhaseTitleGroup: {
    flex: 1,
  },
  nextPhaseSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nextPhaseTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  nextPhaseCountdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  nextPhaseCountdownText: {
    fontSize: 11,
    fontWeight: '700',
  },
  nextPhaseProgressSection: {
    marginTop: 12,
  },
  nextPhaseProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  nextPhaseProgressCurrent: {
    fontSize: 12,
    fontWeight: '800',
  },
  nextPhaseProgressTarget: {
    fontSize: 12,
    fontWeight: '800',
  },
  nextPhaseProgressSubLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  nextPhaseTrack: {
    height: 6,
    borderRadius: 3,
    position: 'relative',
    overflow: 'visible',
  },
  nextPhaseFill: {
    height: 6,
    borderRadius: 3,
  },
  nextPhaseThumb: {
    position: 'absolute',
    top: -3,
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  nextPhaseFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
  },
  nextPhaseDateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sunnahCard: {
    width: '100%',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    gap: 12,
    marginBottom: 12,
  },
  sunnahHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sunnahTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sunnahRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sunnahCell: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  sunnahLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  sunnahVal: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  librationCard: {
    width: '100%',
    marginTop: 14,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 10,
  },
  librationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  librationTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  librationBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  librationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  librationMetricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  librationCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    gap: 2,
  },
  librationCellLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  librationCellVal: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  librationCellDir: {
    fontSize: 10,
    fontWeight: '600',
  },
});
