import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Astronomy from 'astronomy-engine';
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

function QuarterProgressBar({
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
        styles.quarterProgressTrack,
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
          styles.quarterProgressFill,
          {
            width: widthInterpolated,
            backgroundColor: theme.emerald,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.quarterProgressThumb,
          isRTL
            ? {
                right: posInterpolated,
                marginRight: -4,
                backgroundColor: isDark ? theme.emeraldLight : theme.emerald,
              }
            : {
                left: posInterpolated,
                marginLeft: -4,
                backgroundColor: isDark ? theme.emeraldLight : theme.emerald,
              },
        ]}
      />
    </View>
  );
}

const QUARTER_TO_CODE = ['NEW_MOON', 'FIRST_QUARTER', 'FULL_MOON', 'LAST_QUARTER'];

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
  const currentFractionDisplay = moon.fractionPct
    ? moon.fractionPct.replace('%', '')
    : (moon.illumFraction * 100).toFixed(1).replace('.', ',');

  // Progression angulaire exacte vers la prochaine phase majeure (0% à 100%)
  const quarterProgress = useMemo(() => {
    const angle = ((moon.phaseAngle % 360) + 360) % 360;
    const startAngle = Math.floor(angle / 90) * 90;
    const prog = ((angle - startAngle) / 90) * 100;
    return Math.min(100, Math.max(0, prog));
  }, [moon.phaseAngle]);

  // 4 prochaines phases majeures du cycle lunaire avec date et heure précise
  const upcomingQuarters = useMemo(() => {
    try {
      const quarters = [];
      let mq = Astronomy.SearchMoonQuarter(now);
      for (let i = 0; i < 4; i++) {
        if (!mq || !mq.time?.date) break;
        const qCode = QUARTER_TO_CODE[mq.quarter] ?? 'FULL_MOON';
        quarters.push({
          quarter: mq.quarter,
          code: qCode,
          date: mq.time.date,
          dateIso: mq.time.date.toISOString(),
          isNext: i === 0,
        });
        mq = Astronomy.NextMoonQuarter(mq);
      }
      return quarters;
    } catch {
      return [];
    }
  }, [now]);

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
            {!!moon.riseSub && (
              <Text style={[styles.quickMetricSub, { color: theme.textMuted }]}>{formatRelativeDay(moon.riseSub, language)}</Text>
            )}
          </View>

          {/* Culmination / Transit */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزوال' : language === 'en' ? 'Transit' : 'Transit'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.transitStr) : moon.transitStr}</Text>
            {!!moon.transitSub && (
              <Text style={[styles.quickMetricSub, { color: theme.textMuted }]}>{formatRelativeDay(moon.transitSub, language)}</Text>
            )}
          </View>

          {/* Coucher Lune */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الغروب' : language === 'en' ? 'Set' : 'Coucher'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.setStr) : moon.setStr}</Text>
            {!!moon.setSub && (
              <Text style={[styles.quickMetricSub, { color: theme.textMuted }]}>{formatRelativeDay(moon.setSub, language)}</Text>
            )}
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
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزاوية الساعية' : language === 'en' ? 'Hour Angle' : 'Angle horaire'}</Text>
              <Text
                style={[styles.metricVal, { color: theme.emerald }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {isRTL ? formatDmsString(moon.hourAngleStr, true) : moon.hourAngleStr}
              </Text>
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

        {/* Calendrier des 4 prochaines phases majeures avec heures exactes */}
        {upcomingQuarters.length > 0 && (
          <View style={[styles.quartersCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <View style={[styles.quartersHeader, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.quartersTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'أطوار الدورة القمرية' : language === 'en' ? 'LUNAR PHASES' : 'PHASES DU CYCLE'}
              </Text>
            </View>

            <View style={styles.quartersList}>
              {upcomingQuarters.map((q, idx) => {
                const isNext = q.isNext;
                const targetPct = getPhaseTargetFraction(q.code);
                return (
                  <View key={q.code + '_' + idx}>
                    {idx > 0 && <View style={[styles.quarterDivider, { backgroundColor: theme.cardBorder }]} />}
                    <View style={[styles.quarterRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      {/* Photo NASA de la phase */}
                      <View style={styles.quarterIconWrap}>
                        <MoonNasaImage code={q.code} size={28} isDark={isDark} />
                      </View>

                      {/* Libellé de la phase & Heure exacte */}
                      <View style={[styles.quarterInfo, isRTL && { alignItems: 'flex-end' }]}>
                        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text style={[styles.quarterName, { color: theme.textPrimary, fontWeight: isNext ? '800' : '600' }]}>
                            {getMoonPhaseName(q.code, language)}
                          </Text>
                          {isNext && (
                            <View style={[styles.nextBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
                              <Text style={[styles.nextBadgeText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                                {isRTL ? 'القادم' : language === 'en' ? 'Next' : 'Prochain'}
                              </Text>
                            </View>
                          )}
                        </View>
                        {/* Date et Heure précise de la phase */}
                        <Text style={[styles.quarterDateText, { color: isNext ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textSecondary }]}>
                          {formatAstronomicalPeak(q.dateIso, language)}
                        </Text>
                      </View>

                      {/* Barre de progression avec les % pour la phase attendue */}
                      {isNext && (
                        <View style={[styles.quarterProgressBlock, isRTL && { alignItems: 'flex-start' }]}>
                          <View style={[styles.quarterProgressLabels, isRTL && { flexDirection: 'row-reverse' }]}>
                            <Text style={[styles.quarterProgressCurrent, { color: theme.textPrimary }]}>
                              {isRTL ? `${toArabicDigits(currentFractionDisplay)}٪` : `${currentFractionDisplay}%`}
                            </Text>
                            <Text style={[styles.quarterProgressTarget, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                              {isRTL ? `${toArabicDigits(targetPct)}٪` : `${targetPct}%`}
                            </Text>
                          </View>
                          <QuarterProgressBar fraction={quarterProgress} isDark={isDark} isRTL={isRTL} />
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </View>

      {/* Carte 2 : Algorithme officiel d'Arabie Saoudite (Oumm al-Qura) */}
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
  quickMetricSub: {
    fontSize: 9.5,
    fontWeight: '500',
    marginTop: -1,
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
  quartersCard: {
    width: '100%',
    marginTop: 12,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 10,
  },
  quartersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quartersTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  quartersList: {
    gap: 8,
  },
  quarterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  quarterDivider: {
    height: 1,
    width: '100%',
    marginVertical: 4,
    opacity: 0.35,
  },
  quarterIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#050D0A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  quarterInfo: {
    flex: 1,
    gap: 2,
  },
  quarterName: {
    fontSize: 12,
  },
  quarterDateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  nextBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  nextBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  quarterProgressBlock: {
    width: 95,
    justifyContent: 'center',
    gap: 4,
  },
  quarterProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  quarterProgressCurrent: {
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quarterProgressTarget: {
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quarterProgressTrack: {
    height: 4,
    borderRadius: 2,
    position: 'relative',
    overflow: 'visible',
    width: '100%',
  },
  quarterProgressFill: {
    height: 4,
    borderRadius: 2,
  },
  quarterProgressThumb: {
    position: 'absolute',
    top: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});
