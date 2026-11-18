import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
  ScrollView,
} from 'react-native';
import { scrollToSection } from '../lib/scrollToSection';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { Ionicons, MaterialCommunityIcons, Feather, FontAwesome5 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Astronomy from 'astronomy-engine';
import { useTheme } from '../theme/ThemeContext';
import { getMoonAstronomicalData } from '../lib/astronomyMetrics';
import { EphemerisData, getPhaseTargetFraction, calculateEphemeris } from '../lib/ephemeris';
import { calculateCrescentVisibility, calculateKaabaCrescentVisibility, assessKaabaWeather } from '../lib/crescentVisibility';
import { fetchCurrentWeather, CurrentWeather } from '../lib/weatherService';
import { formatHijriUmmAlQura } from '../lib/hijri';
import { getLocationDateParts, utcOffsetSecondsAt } from '../lib/timeZoneUtils';
import { PrayerSummary } from '../lib/prayerService';
import { TemperatureUnit } from '../lib/weatherService';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { MoonNasaImage } from './MoonNasaImage';        // photo NASA temps réel (lune actuelle et phases majeures)
import { AstroLottie } from './AstroLottie';
import { GoldBorderCard } from './GoldBorderCard';
import { SaudiUmmAlQuraCard } from './SaudiUmmAlQuraCard';
import { KaabaUniversalCalendarCard } from './KaabaUniversalCalendarCard';
import { QiblaVerseCard } from './QiblaVerseCard';
import {
  KAABA_LAT,
  KAABA_LNG,
  KAABA_COORDINATES,
  KAABA_ELEVATION,
} from '../lib/compass/qiblaMath';
import { CrescentReportModal } from './CrescentReportModal';
import { CelestialSphereModal } from './CelestialSphereModal';
import * as Haptics from 'expo-haptics';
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
  /** ScrollView principale de l'application (pour le défilement vers une section) */
  scrollRef?: React.RefObject<ScrollView | null>;
  /** Identifiant d'une demande de défilement vers la carte Phases du cycle (0 / absent = aucune) */
  focusPhasesRequest?: number;
  isActive?: boolean;
  lat: number;
  lon: number;
  cityName?: string;
  ephem?: EphemerisData;
  prayer?: PrayerSummary;
  language?: SupportedLanguage;
  temperatureUnit?: TemperatureUnit;
  hijriAdjustment?: number;
  timezone?: string;
  utcOffsetSeconds?: number;
  onOpenQuranToAyah?: (surah: number, ayah: number) => void;
  onPlayAyah?: (surah: number, ayah: number) => void;
}

function QuarterProgressBar({
  fraction,
  isDark = true,
  isRTL = false,
}: {
  fraction: number;
  isDark?: boolean;
  isRTL?: boolean;
}) {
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
          backgroundColor: 'rgba(255, 255, 255, 0.16)',
        },
        isRTL && { alignItems: 'flex-end' },
      ]}
    >
      <Animated.View
        style={[
          styles.quarterProgressFill,
          {
            width: widthInterpolated,
            backgroundColor: isDark ? '#46A081' : '#0284C7',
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
              backgroundColor: isDark ? '#62B89A' : '#38BDF8',
            }
            : {
              left: posInterpolated,
              marginLeft: -4,
              backgroundColor: isDark ? '#62B89A' : '#38BDF8',
            },
        ]}
      />
    </View>
  );
}

function formatLocationClockParts(
  now: Date,
  timeZone?: string,
  lon?: number,
  weatherUtcOffsetSec?: number
): { time: string; offset: string; full: string } {
  let formattedTime = '';
  let offsetStr = '';

  if (timeZone) {
    try {
      formattedTime = new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(now);

      try {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone,
          timeZoneName: 'shortOffset',
        }).formatToParts(now);
        const tzVal = parts.find((p) => p.type === 'timeZoneName')?.value;
        if (tzVal) {
          offsetStr = tzVal.replace('GMT', 'UTC');
          if (offsetStr === 'UTC') offsetStr = 'UTC+0';
        }
      } catch { }

      if (!offsetStr) {
        const localDateStr = new Intl.DateTimeFormat('en-US', {
          timeZone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        const [dPart, tPart] = localDateStr.split(', ');
        if (dPart && tPart) {
          const [m, d, y] = dPart.split('/').map(Number);
          const [h, mi, s] = tPart.split(':').map(Number);
          const localTimestamp = Date.UTC(y, m - 1, d, h, mi, s);
          const diffHours = Math.round((localTimestamp - now.getTime()) / 3600000);
          const sign = diffHours >= 0 ? '+' : '-';
          offsetStr = `UTC${sign}${Math.abs(diffHours)}`;
        }
      }
    } catch { }
  }

  if (!formattedTime) {
    const offsetSec =
      typeof weatherUtcOffsetSec === 'number'
        ? weatherUtcOffsetSec
        : lon != null
        ? Math.round(lon / 15) * 3600
        : -now.getTimezoneOffset() * 60;

    const offsetHours = Math.round(offsetSec / 3600);
    const sign = offsetHours >= 0 ? '+' : '-';
    offsetStr = `UTC${sign}${Math.abs(offsetHours)}`;
    const targetDate = new Date(now.getTime() + offsetSec * 1000);
    const hh = String(targetDate.getUTCHours()).padStart(2, '0');
    const mm = String(targetDate.getUTCMinutes()).padStart(2, '0');
    const ss = String(targetDate.getUTCSeconds()).padStart(2, '0');
    formattedTime = `${hh}:${mm}:${ss}`;
  }

  return {
    time: formattedTime,
    offset: offsetStr || 'UTC',
    full: `${formattedTime} ${offsetStr || 'UTC'}`.trim(),
  };
}

function formatLocationLocalTime(
  now: Date,
  timeZone?: string,
  lon?: number,
  weatherUtcOffsetSec?: number
): string {
  return formatLocationClockParts(now, timeZone, lon, weatherUtcOffsetSec).full;
}

const QUARTER_TO_CODE = ['NEW_MOON', 'FIRST_QUARTER', 'FULL_MOON', 'LAST_QUARTER'];

export const MoonDetailView: React.FC<Props> = ({
  scrollRef,
  focusPhasesRequest,
  isActive = true,
  lat,
  lon,
  cityName,
  ephem,
  prayer,
  language = 'fr',
  temperatureUnit = 'C',
  hijriAdjustment = 0,
  timezone,
  utcOffsetSeconds,
  onOpenQuranToAyah,
  onPlayAyah,
}) => {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;
  const phasesSectionRef = useRef<View>(null);
  useEffect(() => {
    if (!focusPhasesRequest) return;
    return scrollToSection(scrollRef, phasesSectionRef);
  }, [focusPhasesRequest]);
  const [now, setNow] = useState(new Date());
  const [weatherCache, setWeatherCache] = useState<CurrentWeather | null>(null);
  // Météo La Mecque (jamais le cache de la position locale) ; null = indisponible → aucun ajustement
  const [kaabaWeather, setKaabaWeather] = useState<CurrentWeather | null>(null);

  // Bascule temps réel entre l'observatoire local et l'observatoire de la Sainte Kaaba
  const [viewMode, setViewMode] = useState<'local' | 'kaaba'>('local');

  useEffect(() => {
    if (viewMode !== 'kaaba') return;
    let alive = true;
    const load = () =>
      fetchCurrentWeather(KAABA_LAT, KAABA_LNG, 'Makkah', { isolatedCache: true })
        .then((w) => {
          if (alive) setKaabaWeather(w && !w.isSimulated ? w : null);
        })
        .catch(() => {
          // On conserve la dernière météo : sa péremption est évaluée par son âge
        });
    load();
    const id = setInterval(load, 15 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [viewMode]);
  const [showSphereModal, setShowSphereModal] = useState(false);
  const [showPerspectiveInfo, setShowPerspectiveInfo] = useState(false);

  const togglePerspectiveInfo = () => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    Haptics.selectionAsync().catch(() => {});
    setShowPerspectiveInfo((prev) => !prev);
  };

  useEffect(() => {
    AsyncStorage.getItem('WALASR_WEATHER_CACHE')
      .then((raw) => {
        if (raw) {
          try {
            setWeatherCache(JSON.parse(raw));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const effectiveCityName =
    cityName || (isRTL ? 'الموقع الحالي' : language === 'en' ? 'Current location' : 'Position actuelle');

  // Keep the live clock current only while this tab is visible.
  useEffect(() => {
    if (!isActive) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [isActive]);

  // Coordonnées actives selon le mode choisi (Position locale ou Sainte Kaaba)
  const activeLat = viewMode === 'kaaba' ? KAABA_COORDINATES.latitude : lat;
  const activeLon = viewMode === 'kaaba' ? KAABA_COORDINATES.longitude : lon;

  // Décalage horaire UTC actif en minutes
  const activeTimeZone = viewMode === 'kaaba' ? 'Asia/Riyadh' : timezone;
  const activeOffsetMinutes = useMemo(() => {
    const fallbackOffsetSeconds = typeof utcOffsetSeconds === 'number'
      ? utcOffsetSeconds
      : weatherCache?.utcOffsetSeconds ?? -now.getTimezoneOffset() * 60;
    return utcOffsetSecondsAt(activeTimeZone, now.getTime(), fallbackOffsetSeconds) / 60;
  }, [activeTimeZone, utcOffsetSeconds, weatherCache?.utcOffsetSeconds, now]);

  // Horloge temps réel position locale
  const localClock = useMemo(() => {
    return formatLocationClockParts(
      now,
      activeTimeZone,
      lon,
      utcOffsetSeconds ?? weatherCache?.utcOffsetSeconds
    );
  }, [now, activeTimeZone, lon, utcOffsetSeconds, weatherCache?.utcOffsetSeconds]);

  // Horloge temps réel Sainte Kaaba (La Mecque, UTC+3)
  const kaabaClock = useMemo(() => {
    return formatLocationClockParts(
      now,
      'Asia/Riyadh',
      KAABA_COORDINATES.longitude,
      10800
    );
  }, [now]);

  const localBadgeLabel = useMemo(() => {
    if (isRTL) {
      return viewMode === 'local'
        ? `محلي ${toArabicDigits(localClock.time)} (${localClock.offset})`
        : `محلي ${toArabicDigits(localClock.time)}`;
    }
    return viewMode === 'local'
      ? `Local ${localClock.time} ${localClock.offset}`
      : `Local ${localClock.time}`;
  }, [isRTL, viewMode, localClock]);

  const kaabaBadgeLabel = useMemo(() => {
    if (isRTL) {
      return viewMode === 'kaaba'
        ? `الكعبة المشرفة ${toArabicDigits(kaabaClock.time)} (UTC+3)`
        : `الكعبة المشرفة ${toArabicDigits(kaabaClock.time)}`;
    }
    const prefix = language === 'en' ? 'Holy Kaaba' : 'Ste Kaaba';
    return viewMode === 'kaaba'
      ? `${prefix} ${kaabaClock.time} UTC+3`
      : `${prefix} ${kaabaClock.time}`;
  }, [isRTL, language, viewMode, kaabaClock]);

  // Clés temporelles pour éviter de recalculer inutilement des fonctions astronomiques lourdes chaque seconde
  const minuteKey = Math.floor(now.getTime() / 60000);
  const hourKey = Math.floor(now.getTime() / 3600000);
  const dayParts = getLocationDateParts(now, activeTimeZone, activeOffsetMinutes * 60);
  const dayKey = `${dayParts.year}-${dayParts.month}-${dayParts.day}`;

  // Recalcul dynamique temps réel à la seconde de toutes les métriques astronomiques de la Lune pour la position sélectionnée
  const moon = useMemo(() => {
    return getMoonAstronomicalData(activeLat, activeLon, now, activeOffsetMinutes);
  }, [activeLat, activeLon, now, activeOffsetMinutes]);

  // Reuse app-level ephemerides locally; recalculate only for the Kaaba perspective.
  const activeEphem = useMemo(() => {
    if (viewMode === 'local' && ephem) return ephem;

    const wx = viewMode === 'kaaba' ? kaabaWeather : weatherCache;
    return calculateEphemeris(
      activeLat,
      activeLon,
      now,
      wx && !wx.isSimulated
        ? {
            aerosolOpticalDepth: wx.aerosolOpticalDepth,
            dustUgM3: wx.dustUgM3,
            visibilityM: wx.visibilityM,
            cloudCoverPct: wx.cloudCoverPct,
            humidityPct: wx.humidity,
            tempC: wx.tempC,
            pressureHpa: wx.surfacePressureHpa,
            isSimulated: wx.isSimulated,
            temp850hPaC: wx.temp850hPaC,
            temp500hPaC: wx.temp500hPaC,
            temp200hPaC: wx.temp200hPaC,
            windSpeed200hPaKmh: wx.windSpeed200hPaKmh,
            windKph: wx.windKph,
          }
        : undefined,
      activeOffsetMinutes,
      language,
      viewMode === 'kaaba' ? 'Asia/Riyadh' : timezone
    );
  }, [activeLat, activeLon, minuteKey, activeOffsetMinutes, weatherCache, kaabaWeather, language, viewMode, timezone, ephem]);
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

  // 4 prochaines phases majeures du cycle lunaire avec date et heure précise (rafraîchi chaque heure)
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
  }, [hourKey]);

  // Calcul de la date hégirienne d'Oumm al-Qura (rafraîchi chaque jour)
  const hijri = useMemo(() => {
    return formatHijriUmmAlQura(now, language, hijriAdjustment, activeTimeZone, activeOffsetMinutes * 60);
  }, [dayKey, language, hijriAdjustment, activeTimeZone, activeOffsetMinutes]);

  // Période d'observation du nouveau croissant : affiché de façon PERMANENTE tout au long du 29e jour hégirien
  const isObservationPeriod = hijri.day === 29;

  // Modal de prévisualisation et partage du rapport d'observation
  const [showReportModal, setShowReportModal] = useState(false);

  const activeLocationName = useMemo(() => {
    if (viewMode === 'kaaba') {
      return isRTL
        ? 'مكة المكرمة (الكعبة المشرفة)'
        : language === 'en'
        ? 'Holy Kaaba (Makkah al-Mukarramah)'
        : 'Ste Kaaba (La Mecque)';
    }
    return cityName || (isRTL ? 'الموقع الحالي' : language === 'en' ? 'Current Location' : 'Position locale');
  }, [viewMode, isRTL, language, cityName]);

  const activeTimezoneLabel = useMemo(() => {
    if (viewMode === 'kaaba') return 'UTC+3 (AST)';
    if (activeTimeZone) return activeTimeZone;
    const offsetH = activeOffsetMinutes / 60;
    const sign = offsetH >= 0 ? '+' : '';
    return `UTC${sign}${offsetH % 1 === 0 ? offsetH : offsetH.toFixed(1)}`;
  }, [viewMode, activeTimeZone, activeOffsetMinutes]);

  const kaabaWx = useMemo(
    () => assessKaabaWeather(kaabaWeather, Date.now()),
    [kaabaWeather, minuteKey]
  );

  // Calcul en direct des données de visibilité du nouveau croissant pour la position active (rafraîchi chaque jour)
  const crescent = useMemo(() => {
    if (viewMode === 'kaaba') {
      return calculateKaabaCrescentVisibility(now, language, kaabaWx.atmosphere);
    }
    return calculateCrescentVisibility(activeLat, activeLon, now, language, {
      aod550: weatherCache?.aerosolOpticalDepth,
      dustUgM3: weatherCache?.dustUgM3,
      visibilityM: weatherCache?.visibilityM,
    });
  }, [viewMode, activeLat, activeLon, dayKey, language, weatherCache, kaabaWx.status]);


  return (
    <View style={styles.container}>

      {/* Main Celestial Card */}
      <View style={styles.mainCard}>
        {/* Ligne 1 : Titre LUNE & CTA Déployable d'explication de la perspective céleste */}
        <View style={[styles.cardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.cardHeaderTitle, { color: theme.textSecondary }]}>
            {language === 'ar' ? 'القمر' : language === 'en' ? 'MOON' : 'LUNE'}
          </Text>

          <TouchableOpacity
            style={[
              styles.perspectiveCtaBtn,
              {
                backgroundColor: showPerspectiveInfo
                  ? (isDark ? 'rgba(212, 182, 114, 0.18)' : 'rgba(177, 131, 54, 0.15)')
                  : (isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)'),
                borderColor: showPerspectiveInfo
                  ? theme.borderGold
                  : (isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.10)'),
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            onPress={togglePerspectiveInfo}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'شرح الرؤية والمنظور'
                : language === 'en'
                ? 'Perspective explanation'
                : 'Explication de la perspective'
            }
          >
            <Ionicons
              name={showPerspectiveInfo ? 'information-circle' : 'information-circle-outline'}
              size={13}
              color={showPerspectiveInfo ? theme.gold : theme.textSecondary}
            />
            <Text
              style={[
                styles.perspectiveCtaText,
                { color: showPerspectiveInfo ? theme.gold : theme.textSecondary },
              ]}
            >
              {language === 'ar' ? 'المنظور والسطح' : language === 'en' ? 'Perspective & Surface' : 'Perspective & Surface'}
            </Text>
            <Ionicons
              name={showPerspectiveInfo ? 'chevron-up' : 'chevron-down'}
              size={12}
              color={showPerspectiveInfo ? theme.gold : theme.textMuted}
            />
          </TouchableOpacity>
        </View>

        {/* Ligne 2 : Badges de sélection Temps Local vs Temps Kaaba descendus d'une ligne */}
        <View style={[styles.selectorRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View
            style={[
              styles.doubleBadgeContainer,
              {
                borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)',
                backgroundColor: isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.04)',
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            {/* Segment 1 : Temps Local */}
            <TouchableOpacity
              style={[
                styles.badgeSegment,
                viewMode === 'local' && [
                  styles.badgeSegmentActive,
                  {
                    backgroundColor: isDark ? theme.emeraldTint : theme.emeraldMuted,
                    borderColor: theme.emerald,
                  },
                ],
              ]}
              onPress={() => setViewMode('local')}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Afficher les données en temps local"
            >
              <Feather
                name="clock"
                size={11}
                color={viewMode === 'local' ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textMuted}
              />
              <Text
                style={[
                  styles.badgeSegmentText,
                  {
                    color: viewMode === 'local' ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textMuted,
                    fontWeight: viewMode === 'local' ? '700' : '500',
                  },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {localBadgeLabel}
              </Text>
            </TouchableOpacity>

            {/* Segment 2 : Temps Sainte Kaaba */}
            <TouchableOpacity
              style={[
                styles.badgeSegment,
                viewMode === 'kaaba' && [
                  styles.badgeSegmentActive,
                  {
                    backgroundColor: isDark ? theme.emeraldTint : theme.goldMuted,
                    borderColor: theme.gold,
                  },
                ],
              ]}
              onPress={() => setViewMode('kaaba')}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Afficher les données selon l'observatoire de la Kaaba"
            >
              <FontAwesome5
                name="kaaba"
                size={11}
                solid
                color={viewMode === 'kaaba' ? (isDark ? '#FDE047' : '#B45309') : theme.textMuted}
              />
              <Text
                style={[
                  styles.badgeSegmentText,
                  {
                    color: viewMode === 'kaaba' ? (isDark ? '#FDE047' : '#B45309') : theme.textMuted,
                    fontWeight: viewMode === 'kaaba' ? '700' : '500',
                  },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {kaabaBadgeLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Panneau d'explication pédagogique déployable */}
        {showPerspectiveInfo && (
          <View
            style={[
              styles.perspectiveInfoCard,
              {
                backgroundColor: theme.cardAlt,
                borderColor: isDark ? 'rgba(212, 182, 114, 0.4)' : 'rgba(177, 131, 54, 0.35)',
              },
            ]}
          >
            {/* Bloc 1 : Ce qui est strictement identique */}
            <View style={styles.perspectiveSection}>
              <View style={[styles.perspectiveSectionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="checkmark-circle" size={13} color={theme.emerald} />
                <Text style={[styles.perspectiveSectionTitle, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? '١. ما هو متطابق تماماً في جميع أنحاء الأرض في نفس اللحظة :'
                    : language === 'en'
                    ? '1. Strictly identical worldwide at the exact same moment:'
                    : '1. Ce qui est strictement identique partout sur Terre au même instant :'}
                </Text>
              </View>

              <View style={styles.perspectiveBullets}>
                <View style={[styles.perspectiveBulletRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.perspectiveBulletDot, { color: theme.gold }]}>•</Text>
                  <Text style={[styles.perspectiveBulletText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                    <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                      {language === 'ar' ? '١.١. النسبة المضيئة : ' : language === 'en' ? '1.1. Illuminated fraction: ' : '1.1. La fraction éclairée : '}
                    </Text>
                    {language === 'ar'
                      ? 'نفس النسبة المئوية للسطح المضاء مرئية في آن واحد من أي نقطة على وجه الأرض.'
                      : language === 'en'
                      ? 'the exact same percentage of visible light simultaneously from anywhere on Earth.'
                      : 'le même pourcentage visible simultanément depuis n’importe quel point du globe.'}
                  </Text>
                </View>

                <View style={[styles.perspectiveBulletRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.perspectiveBulletDot, { color: theme.gold }]}>•</Text>
                  <Text style={[styles.perspectiveBulletText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                    <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                      {language === 'ar'
                        ? '١.٢. المناطق الجغرافية القمرية المضاءة : '
                        : language === 'en'
                        ? '1.2. Illuminated lunar regions: '
                        : '1.2. Les régions géographiques lunaires éclairées : '}
                    </Text>
                    {language === 'ar'
                      ? 'نظراً للدوران المتزامن للقمر مع الأرض، فإنه يقابلنا بالوجه نفسه دائماً. خط شروق الشمس وغروبها على سطحه يمر بالضبط فوق نفس الفوهات والبحار (مثل بحر الشدائد Mare Crisium) في نفس اللحظة.'
                      : language === 'en'
                      ? 'as the Moon is tidally locked (synchronous rotation), it always presents the same face to Earth. The solar terminator crosses the exact same craters and maria (e.g. Mare Crisium) simultaneously.'
                      : 'la Lune étant en rotation synchrone avec la Terre, elle nous présente toujours la même face. Le terminateur solaire (la frontière jour/nuit sur la Lune) passe donc exactement sur les mêmes cratères et les mêmes mers (ex. Mare Crisium) au même moment, où que vous soyez sur Terre.'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.perspectiveDivider, { backgroundColor: theme.cardBorder }]} />

            {/* Bloc 2 : Ce qui change selon le lieu d'observation */}
            <View style={styles.perspectiveSection}>
              <View style={[styles.perspectiveSectionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="compass-outline" size={13} color={theme.gold} />
                <Text style={[styles.perspectiveSectionTitle, { color: theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
                  {language === 'ar'
                    ? '٢. ما الذي يختلف حسب موقع الراصد (الموقع المحلي مقابل الكعبة المشرفة) :'
                    : language === 'en'
                    ? '2. What varies between observatories (Local vs Holy Kaaba):'
                    : '2. Ce qui varie selon l’observatoire (Local vs Ste Kaaba) :'}
                </Text>
              </View>

              <View style={styles.perspectiveBullets}>
                {/* 2.1 L'angle sous lequel on regarde le ciel (l'Angle Parallactique η) */}
                <View style={[styles.perspectiveBulletRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.perspectiveBulletDot, { color: theme.gold }]}>•</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.perspectiveBulletText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                      <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                        {language === 'ar'
                          ? '٢.١. زاوية النظر إلى السماء (زاوية اختلاف المنظر η) : '
                          : language === 'en'
                          ? '2.1. Viewing angle from Earth (Parallactic Angle η): '
                          : '2.1. L’angle sous lequel on regarde le ciel (l’Angle Parallactique η) : '}
                      </Text>
                      {language === 'ar'
                        ? 'الأرض كروية. راصدان في موقعين مختلفين خطاً وعرضاً لا يشتركان في نفس "الأعلى" (سمت الرأس يتجه بشكل مختلف في الفضاء).'
                        : language === 'en'
                        ? 'Earth is round. Two observers at different latitudes and longitudes do not share the same "Up" (their local zeniths point differently in space).'
                        : 'La Terre est ronde. Deux observateurs situés à des latitudes et longitudes différentes n’ont pas le même « Haut » (leur zénith est incliné différemment dans l’espace).'}
                    </Text>

                    {/* Exemples concrets des hémisphères et des tropiques */}
                    <Text style={[styles.perspectiveSubIntro, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                      {language === 'ar'
                        ? 'المثال الأوضح هو المقارنة بين نصفي الكرة الأرضية :'
                        : language === 'en'
                        ? 'The clearest example is the contrast between hemispheres:'
                        : 'L’exemple le plus parlant est celui des hémisphères :'}
                    </Text>

                    <View style={[styles.perspectiveSubBullets, isRTL && { paddingLeft: 0, paddingRight: 10 }]}>
                      {/* Nord */}
                      <View style={[styles.perspectiveSubBulletRow, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Text style={[styles.perspectiveSubBulletDot, { color: theme.emerald }]}>-</Text>
                        <Text style={[styles.perspectiveSubBulletText, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                          <Text style={{ fontWeight: '600', color: theme.textPrimary }}>
                            {language === 'ar'
                              ? 'في النصف الشمالي (مثل أوروبا) : '
                              : language === 'en'
                              ? 'Northern Hemisphere (e.g. Europe): '
                              : 'Dans l’Hémisphère Nord (ex. Europe) : '}
                          </Text>
                          {language === 'ar'
                            ? 'يظهر الهلال المتزايد مضاءً من اليمين على شكل حرف «D».'
                            : language === 'en'
                            ? 'the waxing crescent is lit on the right, shaped like a "D".'
                            : 'le premier croissant apparaît éclairé à droite en forme de « D ».'}
                        </Text>
                      </View>

                      {/* Sud */}
                      <View style={[styles.perspectiveSubBulletRow, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Text style={[styles.perspectiveSubBulletDot, { color: theme.emerald }]}>-</Text>
                        <Text style={[styles.perspectiveSubBulletText, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                          <Text style={{ fontWeight: '600', color: theme.textPrimary }}>
                            {language === 'ar'
                              ? 'في النصف الجنوبي (مثل جنوب إفريقيا وأستراليا) : '
                              : language === 'en'
                              ? 'Southern Hemisphere (e.g. South Africa, Australia): '
                              : 'Dans l’Hémisphère Sud (ex. Afrique du Sud, Australie) : '}
                          </Text>
                          {language === 'ar'
                            ? 'نظراً لانقلاب الرأس بالنسبة للقطب الشمالي، يظهر نفس الهلال في نفس اللحظة مضاءً من اليسار على شكل حرف «C»!'
                            : language === 'en'
                            ? 'standing inverted relative to the North Pole, the crescent appears lit on the left, shaped like a "C"!'
                            : 'comme l’observateur a la tête inversée par rapport au pôle Nord, le même croissant au même moment apparaît éclairé à gauche en forme de « C » !'}
                        </Text>
                      </View>

                      {/* Équateur et Tropiques */}
                      <View style={[styles.perspectiveSubBulletRow, isRTL && { flexDirection: 'row-reverse' }]}>
                        <Text style={[styles.perspectiveSubBulletDot, { color: theme.emerald }]}>-</Text>
                        <Text style={[styles.perspectiveSubBulletText, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                          <Text style={{ fontWeight: '600', color: theme.textPrimary }}>
                            {language === 'ar'
                              ? 'قرب خط الاستواء والمدارين (مثل دكار ومكة المكرمة) : '
                              : language === 'en'
                              ? 'Near Equator & Tropics (e.g. Dakar, Makkah): '
                              : 'Près de l’Équateur et des tropiques (ex. Dakar, La Mecque) : '}
                          </Text>
                          {language === 'ar'
                            ? 'يصعد القمر عمودياً ويبدو الهلال كـ«زورق» مستلقٍ فوق الأفق (مضاءً من الأسفل أو من الأعلى).'
                            : language === 'en'
                            ? 'the Moon climbs vertically and the crescent often rests like a "boat" cradled on the horizon (lit from below or above).'
                            : 'la Lune monte à la verticale et le croissant ressemble souvent à une « barque » posée sur l’horizon (éclairé par le bas ou par le haut).'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* 2.2 Réorientation automatique Meeus */}
                <View style={[styles.perspectiveBulletRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.perspectiveBulletDot, { color: theme.gold }]}>•</Text>
                  <Text style={[styles.perspectiveBulletText, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                    <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                      {language === 'ar' ? '٢.٢. المحاكاة البصرية الدقيقة : ' : language === 'en' ? '2.2. Exact optical rendering: ' : '2.2. Rendu optique exact : '}
                    </Text>
                    {language === 'ar'
                      ? 'بدمج زاوية اختلاف المنظر والاتجاه نحو الشمس (Meeus Ch. 48)، يدير تطبيق والعصر صورة ناسا ديناميكياً لتطابق تماماً ما تراه عينك المجردة أو تلسكوبك في السماء المحلية.'
                      : language === 'en'
                      ? 'fusing parallactic angle and solar direction (Meeus Ch. 48), Wal-Asr dynamically rotates the NASA view to faithfully mirror what your naked eye or telescope sees from the ground.'
                      : 'en combinant l’angle parallactique et la direction du Soleil (Meeus Ch. 48), Wal-Asr fait pivoter dynamiquement la photo NASA pour refléter avec une fidélité absolue ce que voient vos yeux ou un télescope au sol.'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Bouton de repli au bas de la carte d'explication */}
            <TouchableOpacity
              style={[
                styles.perspectiveCollapseBtn,
                {
                  backgroundColor: isDark ? 'rgba(212, 182, 114, 0.12)' : 'rgba(177, 131, 54, 0.10)',
                  borderColor: isDark ? 'rgba(212, 182, 114, 0.35)' : 'rgba(177, 131, 54, 0.30)',
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
              onPress={togglePerspectiveInfo}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                language === 'ar'
                  ? 'طي المنظور والسطح'
                  : language === 'en'
                  ? 'Collapse Perspective & Surface'
                  : 'Replier Perspective & Surface'
              }
            >
              <Ionicons name="chevron-up" size={13} color={theme.gold} />
              <Text style={[styles.perspectiveCollapseText, { color: theme.gold }]}>
                {language === 'ar'
                  ? 'طي المنظور والسطح'
                  : language === 'en'
                  ? 'Collapse Perspective & Surface'
                  : 'Replier Perspective & Surface'}
              </Text>
              <Ionicons name="chevron-up" size={13} color={theme.gold} />
            </TouchableOpacity>
          </View>
        )}

        {/* Section Nouveau croissant : affichée de façon PERMANENTE tout au long du 29e jour hégirien */}
        {isObservationPeriod && (
          <View style={[styles.crescentCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <View style={[styles.crescentHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }, isRTL && { flexDirection: 'row-reverse' }]}>
                <MaterialCommunityIcons name="moon-waxing-crescent" size={16} color={theme.emerald} />
                <Text style={[styles.crescentTitle, { color: theme.textPrimary }]}>
                  {crescent.title}
                </Text>
              </View>

              {/* Bouton Rapport bien aéré et distinct dans l'en-tête (AUCUNE croix de fermeture) */}
              <TouchableOpacity
                onPress={() => setShowReportModal(true)}
                hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
                style={[
                  styles.headerReportPill,
                  {
                    backgroundColor: isDark ? 'rgba(212, 182, 114, 0.16)' : 'rgba(177, 131, 54, 0.14)',
                    borderColor: theme.borderGold,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
                accessibilityLabel={isRTL ? 'تقرير الهلال' : 'Rapport Hilal'}
              >
                <Ionicons name="document-text-outline" size={13} color={theme.gold} />
                <Text style={[styles.headerReportPillText, { color: theme.gold }]}>
                  {isRTL ? 'التقرير' : language === 'en' ? 'Report' : 'Rapport'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Deuxième ligne : Badge de statut justifié à gauche */}
            <View style={[styles.crescentBadgeRow, isRTL && { alignItems: 'flex-end' }]}>
              <View
                style={[
                  styles.crescentBadge,
                  {
                    backgroundColor: crescent.isVisible ? theme.emeraldMuted : (isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(239, 68, 68, 0.10)'),
                    borderColor: crescent.isVisible ? theme.borderGold : '#EF4444',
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
                <Text style={[styles.crescentDataVal, { color: crescent.isVisible ? theme.emerald : (isDark ? '#F87171' : '#EF4444'), fontWeight: '700' }]}>
                  {crescent.criterionText}
                </Text>
              </View>

              {/* 5. Inclinaison des cornes (Limbe zénithal chi - XEphem moon.c) */}
              {crescent.crescentTiltStr ? (
                <>
                  <View style={[styles.crescentDivider, { backgroundColor: theme.cardBorder }]} />
                  <View style={[styles.crescentDataRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.crescentDataLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
                      {isRTL ? 'ميلان قرني الهلال' : language === 'en' ? 'Crescent tilt' : 'Inclinaison des cornes'}
                    </Text>
                    <Text style={[styles.crescentDataVal, { color: theme.textPrimary }]}>
                      {isRTL ? `${toArabicDigits(crescent.crescentTiltDeg)}°` : crescent.crescentTiltStr}
                    </Text>
                  </View>
                </>
              ) : null}

              {/* Note atmosphérique si brume / poussières en suspension */}
              {crescent.atmosphericExtinctionNote ? (
                <>
                  <View style={[styles.crescentDivider, { backgroundColor: theme.cardBorder }]} />
                  <View style={[{ paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="information-circle-outline" size={13} color={theme.gold} />
                    <Text style={{ fontSize: 11, color: theme.gold, flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                      {crescent.atmosphericExtinctionNote}
                    </Text>
                  </View>
                </>
              ) : null}

              {viewMode === 'kaaba' ? (
                <>
                  <View style={[styles.crescentDivider, { backgroundColor: theme.cardBorder }]} />
                  <Text style={{ fontSize: 10.5, color: theme.textMuted, paddingTop: 4, textAlign: isRTL ? 'right' : 'left' }}>
                    {(() => {
                      const v = crescent.odehV !== null ? ` · V=${crescent.odehV.toFixed(2)}` : '';
                      const age = kaabaWx.ageMinutes ?? 0;
                      const wxFr = kaabaWx.status === 'fresh' ? `météo Makkah (${age} min)` : kaabaWx.status === 'stale' ? 'météo périmée, non appliquée' : 'sans météo';
                      const wxEn = kaabaWx.status === 'fresh' ? `Makkah weather (${age} min)` : kaabaWx.status === 'stale' ? 'weather outdated, not applied' : 'no weather';
                      const wxAr = kaabaWx.status === 'fresh' ? `أرصاد مكة (${age} د)` : kaabaWx.status === 'stale' ? 'أرصاد قديمة غير مطبقة' : 'بدون أرصاد';
                      return isRTL
                        ? `عودة · ${KAABA_ELEVATION} م · ${wxAr}${v}`
                        : language === 'en'
                        ? `Odeh · ${KAABA_ELEVATION} m · ${wxEn}${v}`
                        : `Odeh · ${KAABA_ELEVATION} m · ${wxFr}${v}`;
                    })()}
                  </Text>
                </>
              ) : null}
            </View>

            {/* Bouton de génération et partage dynamique temps réel du rapport complet */}
            <TouchableOpacity
              style={[
                styles.reportActionBtn,
                {
                  backgroundColor: isDark ? 'rgba(212, 182, 114, 0.12)' : 'rgba(177, 131, 54, 0.10)',
                  borderColor: theme.borderGold,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
              onPress={() => setShowReportModal(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="document-text-outline" size={15} color={theme.gold} />
              <Text style={[styles.reportActionBtnText, { color: theme.gold }]}>
                {isRTL ? 'توليد ومشاركة التقرير الفلكي' : language === 'en' ? 'Generate & Share Full Report' : 'Générer & Partager le rapport'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Carte de la Lune : Fond noir spatial avec halo translucide discret révélant la silhouette */}
        <View
          style={[
            styles.moonSpaceCard,
            {
              borderColor: isDark ? theme.cardBorder : 'rgba(0, 0, 0, 0.12)',
            },
          ]}
        >
          <MoonNasaImage
            date={now}
            lat={activeLat}
            lon={activeLon}
            moonAgeDays={activeEphem.moonAgeDays}
            parallacticAngle={activeEphem.parallacticAngle}
            zenithLimbAngle={activeEphem.zenithLimbAngle}
            moonRotationDeg={activeEphem.moonRotationDeg}
            phaseAngle={moon.phaseAngle}
            moonFraction={activeEphem.moonFraction}
            size={210}
            isDark={true}
            circle={true}
            showHalo={true}
          />

          {/* Bouton d'accès direct à la Vue Observateur 3D (pointée vers la Lune) */}
          <TouchableOpacity
            style={[
              styles.observerFloatingBtn,
              isRTL ? { left: 14 } : { right: 14 },
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(243, 239, 234, 0.92)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)',
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              setShowSphereModal(true);
            }}
            activeOpacity={0.7}
            accessibilityLabel={isRTL ? 'الرؤية المباشرة من منظور الراصد' : language === 'en' ? 'Observer Sky View' : 'Vue Observateur du ciel'}
          >
            <Ionicons
              name="body-outline"
              size={18}
              color={isDark ? '#F2E7D2' : theme.textPrimary}
            />
          </TouchableOpacity>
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
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.cardAlt}
            style={{ flex: 1 }}
            contentStyle={styles.quickMetricCardContent}
          >
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الشروق' : language === 'en' ? 'Rise' : 'Lever'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.riseStr) : moon.riseStr}</Text>
            {!!moon.riseSub && (
              <Text style={[styles.quickMetricSub, { color: theme.textMuted }]}>{formatRelativeDay(moon.riseSub, language)}</Text>
            )}
          </GoldBorderCard>

          {/* Culmination / Transit */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.cardAlt}
            style={{ flex: 1 }}
            contentStyle={styles.quickMetricCardContent}
          >
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزوال' : language === 'en' ? 'Transit' : 'Transit'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.transitStr) : moon.transitStr}</Text>
            {!!moon.transitSub && (
              <Text style={[styles.quickMetricSub, { color: theme.textMuted }]}>{formatRelativeDay(moon.transitSub, language)}</Text>
            )}
          </GoldBorderCard>

          {/* Coucher Lune */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.cardAlt}
            style={{ flex: 1 }}
            contentStyle={styles.quickMetricCardContent}
          >
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الغروب' : language === 'en' ? 'Set' : 'Coucher'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(moon.setStr) : moon.setStr}</Text>
            {!!moon.setSub && (
              <Text style={[styles.quickMetricSub, { color: theme.textMuted }]}>{formatRelativeDay(moon.setSub, language)}</Text>
            )}
          </GoldBorderCard>
        </View>

        {/* 2-Column Astronomical Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'الارتفاع' : language === 'en' ? 'Altitude' : 'Altitude'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{isRTL ? formatDmsString(moon.altitudeDms, true) : moon.altitudeDms}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'السمت' : language === 'en' ? 'Azimuth' : 'Azimut'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{isRTL ? formatDmsString(moon.azimuthDms, true) : moon.azimuthDms}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'الزاوية الساعية' : language === 'en' ? 'Hour Angle' : 'Angle horaire'}</Text>
              <Text
                style={[styles.metricVal, { color: theme.emerald }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {isRTL ? formatDmsString(moon.hourAngleStr, true) : moon.hourAngleStr}
              </Text>
            </View>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'البرج' : language === 'en' ? 'Zodiac' : 'Zodiaque'}</Text>
              <Text style={[styles.metricVal, { color: theme.emeraldLight }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{getZodiacName(moon.zodiac, language)}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'العمر' : language === 'en' ? 'Age' : 'Âge'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {formatMoonAgeString(moon.ageStr, language)}
              </Text>
            </View>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'المسافة' : language === 'en' ? 'Distance' : 'Distance'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {isRTL ? `${toArabicDigits(moon.distanceKmStr.replace(' km', ''))} كم` : moon.distanceKmStr}
              </Text>
            </View>
          </View>

        </View>

        {/* Librations Sélénographiques Réelles & Géométrie Apparente */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={{ width: '100%', marginTop: 14 }}
          contentStyle={styles.librationCardContent}
        >
          <View style={styles.librationHeader}>
            <View style={[styles.librationTitleGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="telescope-outline" size={15} color={theme.emerald} />
              <Text style={[styles.librationTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'الميسان السيلينوغرافي والفيزياء الفلكية' : language === 'en' ? 'SELENOGRAPHIC LIBRATIONS & GEOMETRY' : 'LIBRATIONS SÉLÉNOGRAPHIQUES & GÉOMÉTRIE'}
              </Text>
            </View>
            <View style={[
              styles.librationBadge,
              { backgroundColor: isDark ? theme.emeraldTint : theme.emeraldMuted, borderColor: theme.emerald },
              isRTL ? { alignSelf: 'flex-start' } : { alignSelf: 'flex-end' },
            ]}>
              <Text style={[styles.librationBadgeText, { color: isDark ? theme.emeraldLight : theme.emerald }]} numberOfLines={1}>
                {isRTL
                  ? 'حتى ٥٩٪ من السطح عبر الزمن'
                  : language === 'en'
                  ? 'Up to 59% of the surface over time'
                  : 'Jusqu’à 59 % de la surface au fil du temps'}
              </Text>
            </View>
          </View>

          {/* Ligne 1 : Librations Longitude, Latitude & Diamètre Apparent (unifié) */}
          <View style={[styles.librationMetricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {/* Longitude l */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'طول (l)' : 'Long. (l)'}
              </Text>
              <Text style={[styles.librationCellVal, { color: theme.emerald }]} numberOfLines={1}>
                {isRTL ? toArabicDigits(moon.librationLonStr) : moon.librationLonStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]} numberOfLines={1}>
                {moon.librationLonDir === 'W'
                  ? (isRTL ? 'غرباً' : language === 'en' ? 'West' : 'Ouest')
                  : (isRTL ? 'شرقاً' : language === 'en' ? 'East' : 'Est')}
              </Text>
            </View>

            {/* Latitude b */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'عرض (b)' : 'Lat. (b)'}
              </Text>
              <Text style={[styles.librationCellVal, { color: theme.emerald }]} numberOfLines={1}>
                {isRTL ? toArabicDigits(moon.librationLatStr) : moon.librationLatStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]} numberOfLines={1}>
                {moon.librationLatDir === 'S'
                  ? (isRTL ? 'جنوباً' : language === 'en' ? 'South' : 'Sud')
                  : (isRTL ? 'شمالاً' : language === 'en' ? 'North' : 'Nord')}
              </Text>
            </View>

            {/* Diamètre Apparent Unifié (minutes d'arc & degrés décimaux) */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'القطر الظاهري' : language === 'en' ? 'Ang. Diam.' : 'Diamètre'}
              </Text>
              <Text style={[styles.librationCellVal, { color: theme.textPrimary }]} numberOfLines={1}>
                {isRTL ? toArabicDigits(moon.angularDiameterStr) : moon.angularDiameterStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? `${toArabicDigits(moon.diamDeg.toFixed(3))}°` : `${moon.diamDeg.toFixed(3)}°`}
              </Text>
            </View>
          </View>

          {/* Ligne 2 : Angles astrophysiques & Limbe (Phase ψ, Limbe zénithal χ, Parallactique η) */}
          <View style={[styles.librationMetricsRow, { marginTop: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
            {/* Angle de phase ψ */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'طور (ψ)' : language === 'en' ? 'Phase (ψ)' : 'Phase (ψ)'}
              </Text>
              <Text style={[styles.librationCellVal, { color: '#38BDF8' }]} numberOfLines={1}>
                {isRTL ? toArabicDigits(moon.phaseAnglePsiStr) : moon.phaseAnglePsiStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'زاوية فيزيائية' : language === 'en' ? 'phase angle' : 'angle de phase'}
              </Text>
            </View>

            {/* Limbe zénithal χ */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'حافي (χ)' : language === 'en' ? 'Zenith (χ)' : 'Limbe (χ)'}
              </Text>
              <Text style={[styles.librationCellVal, { color: '#38BDF8' }]} numberOfLines={1}>
                {isRTL ? toArabicDigits(moon.zenithLimbStr) : moon.zenithLimbStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'سمت حافي' : language === 'en' ? 'zenith limb' : 'limbe zénithal'}
              </Text>
            </View>

            {/* Angle parallactique η */}
            <View style={[styles.librationCell, { backgroundColor: 'rgba(0,0,0,0.16)' }]}>
              <Text style={[styles.librationCellLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'تباعدي (η)' : language === 'en' ? 'Parallactic (η)' : 'Parallact. (η)'}
              </Text>
              <Text style={[styles.librationCellVal, { color: theme.textPrimary }]} numberOfLines={1}>
                {isRTL ? toArabicDigits(moon.parallacticStr) : moon.parallacticStr}
              </Text>
              <Text style={[styles.librationCellDir, { color: theme.textMuted }]} numberOfLines={1}>
                {isRTL ? 'دوران ظاهري' : language === 'en' ? 'sky roll' : 'roulement ciel'}
              </Text>
            </View>
          </View>
        </GoldBorderCard>

        {/* Calendrier des 4 prochaines phases majeures avec heures exactes (Fond noir spatial pur #000000 natif NASA) */}
        {upcomingQuarters.length > 0 && (
          <View
            ref={phasesSectionRef}
            collapsable={false}
            style={[
              styles.quartersCard,
              {
                backgroundColor: '#000000',
                borderColor: isDark ? theme.cardBorder : 'rgba(255, 255, 255, 0.12)',
              },
            ]}
          >
            <View style={[styles.quartersHeader, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.quartersTitle, { color: 'rgba(255, 255, 255, 0.75)' }]}>
                {isRTL ? 'أطوار الدورة القمرية' : language === 'en' ? 'LUNAR PHASES' : 'PHASES DU CYCLE'}
              </Text>
            </View>

            <View style={styles.quartersList}>
              {upcomingQuarters.map((q, idx) => {
                const isNext = q.isNext;
                const targetPct = getPhaseTargetFraction(q.code);
                return (
                  <View key={q.code + '_' + idx}>
                    {idx > 0 && <View style={[styles.quarterDivider, { backgroundColor: 'rgba(255, 255, 255, 0.10)' }]} />}

                    {/* Ligne 1 : icône + nom + badge « Prochain » (à droite) + date */}
                    <View style={[styles.quarterRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      {/* Photo NASA de la phase */}
                      <View style={styles.quarterIconWrap}>
                        <MoonNasaImage code={q.code} size={34} isDark={true} circle={false} />
                      </View>

                      {/* Libellé de la phase & Heure exacte */}
                      <View style={[styles.quarterInfo, isRTL && { alignItems: 'flex-end' }]}>
                        <View style={[styles.quarterNameRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.quarterName,
                              { color: isNext ? '#FFFFFF' : 'rgba(255, 255, 255, 0.90)', fontWeight: isNext ? '800' : '600' },
                            ]}
                          >
                            {getMoonPhaseName(q.code, language)}
                          </Text>
                          {isNext && (
                            <View
                              style={[
                                styles.nextBadge,
                                {
                                  backgroundColor: isDark ? theme.emeraldTint : theme.cyanMuted,
                                  borderColor: isDark ? theme.emerald : theme.cyan,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.nextBadgeText,
                                  { color: isDark ? theme.emeraldLight : theme.cyan },
                                ]}
                                numberOfLines={1}
                              >
                                {isRTL ? 'القادم' : language === 'en' ? 'Next' : 'Prochain'}
                              </Text>
                            </View>
                          )}
                        </View>
                        {/* Date et Heure précise de la phase */}
                        <Text style={[styles.quarterDateText, { color: isNext ? (isDark ? '#62B89A' : '#38BDF8') : 'rgba(255, 255, 255, 0.65)' }]}>
                          {formatAstronomicalPeak(q.dateIso, language, activeOffsetMinutes)}
                        </Text>
                      </View>
                    </View>

                    {/* Ligne 2 (phase suivante uniquement) : barre de progression pleine largeur, alignée sur le texte */}
                    {isNext && (
                      <View
                        style={[
                          styles.quarterProgressBlock,
                          isRTL ? { paddingRight: 46 } : { paddingLeft: 46 },
                        ]}
                      >
                        <View style={[styles.quarterProgressLabels, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text style={[styles.quarterProgressCurrent, { color: '#FFFFFF' }]}>
                            {isRTL ? `${toArabicDigits(currentFractionDisplay)}٪` : `${currentFractionDisplay}%`}
                          </Text>
                          <Text style={[styles.quarterProgressTarget, { color: isDark ? '#62B89A' : '#38BDF8' }]}>
                            {isRTL ? `${toArabicDigits(targetPct)}٪` : `${targetPct}%`}
                          </Text>
                        </View>
                        <QuarterProgressBar fraction={quarterProgress} isDark={isDark} isRTL={isRTL} />
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </View>

      {/* Verset 2:144 complet — L'injonction de la Qibla vers la Sainte Mosquée */}
      <QiblaVerseCard
        language={language}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />

      {/* Carte 2 : Algorithme officiel d'Arabie Saoudite (Oumm al-Qura) */}
      <SaudiUmmAlQuraCard
        language={language}
        temperatureUnit={temperatureUnit}
        currentDate={now}
        hijriAdjustment={hijriAdjustment}
      />

      {/* Carte 3 : La Kaaba · Point de référence universel du calendrier hégirien */}
      <KaabaUniversalCalendarCard language={language} />

      {/* Modal de prévisualisation et partage dynamique temps réel du rapport du Hilal */}
      <CrescentReportModal
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
        locationName={activeLocationName}
        lat={activeLat}
        lon={activeLon}
        elevationM={viewMode === 'kaaba' ? KAABA_ELEVATION : (weatherCache?.elevationM ?? 10)}
        timezoneLabel={activeTimezoneLabel}
        offsetMinutes={activeOffsetMinutes}
        timeZone={activeTimeZone}
        date={now}
        hijriDay={hijri.day}
        hijriMonthName={hijri.monthName}
        hijriYear={hijri.year}
        crescent={crescent}
        language={language}
        mode={viewMode}
        weatherSource={viewMode === 'kaaba' ? (kaabaWx.status === 'fresh' ? 'makkah' : kaabaWx.status === 'stale' ? 'stale' : 'none') : 'none'}
      />

      {/* Modale de la Sphère Céleste 3D en Vue Observateur direct pointée sur la Lune */}
      {showSphereModal && (
        <CelestialSphereModal
          visible={showSphereModal}
          onClose={() => setShowSphereModal(false)}
          lat={lat}
          lon={lon}
          timeZone={timezone}
          utcOffsetSeconds={activeOffsetMinutes * 60}
          language={language}
          initialCameraMode="observer"
          activeEventTarget="moon"
          initialIsLive={true}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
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
    marginBottom: 8,
  },
  crescentBadgeRow: {
    width: '100%',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  crescentTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  crescentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  crescentBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  headerReportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  headerReportPillText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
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
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  crescentDataVal: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  reportActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 7.5,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  reportActionBtnText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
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
    width: '100%',
    alignItems: 'stretch',
    marginTop: 26,
    marginBottom: 0,
  },
  cardHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  cardHeaderTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  perspectiveCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 10,
    borderWidth: 1,
  },
  perspectiveCtaText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    letterSpacing: 0.2,
  },
  selectorRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  doubleBadgeContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  badgeSegment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  badgeSegmentActive: {
    // Pas d'ombre/elevation : sur Android, l'ombre transparaît à travers
    // le fond semi-transparent du segment et crée une tache grise parasite.
  },
  badgeSegmentText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.2,
  },
  perspectiveInfoCard: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  perspectiveSection: {
    width: '100%',
  },
  perspectiveSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  perspectiveSectionTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.2,
    flex: 1,
  },
  perspectiveBullets: {
    gap: 6,
    paddingHorizontal: 2,
  },
  perspectiveBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  perspectiveBulletDot: {
    fontSize: 13,
    lineHeight: 16,
  },
  perspectiveBulletText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 15,
    flex: 1,
  },
  perspectiveSubIntro: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    marginTop: 5,
    marginBottom: 2,
    letterSpacing: 0.1,
  },
  perspectiveSubBullets: {
    gap: 4,
    paddingLeft: 10,
    marginTop: 3,
  },
  perspectiveSubBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
  },
  perspectiveSubBulletDot: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
  },
  perspectiveSubBulletText: {
    fontSize: 10,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 14,
    flex: 1,
  },
  perspectiveDivider: {
    height: 1,
    width: '100%',
    marginVertical: 10,
  },
  perspectiveCollapseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
    alignSelf: 'center',
  },
  perspectiveCollapseText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    letterSpacing: 0.2,
  },
  moonSpaceCard: {
    width: '100%',
    backgroundColor: '#000000',
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginVertical: 6,
    position: 'relative',
  },
  observerFloatingBtn: {
    position: 'absolute',
    bottom: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 5,
  },
  stateBadge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginVertical: 8,
  },
  stateText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  altTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  altTagText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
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
  quickMetricCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    gap: 4,
  },
  quickMetricLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  quickMetricValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quickMetricSub: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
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
    flexDirection: 'column',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.15)',
    gap: 3,
  },
  metricLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  metricVal: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  librationCardContent: {
    padding: 14,
    gap: 10,
  },
  librationHeader: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  librationTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  librationTitle: {
    flex: 1,
    flexShrink: 1,
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  librationBadge: {
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  librationBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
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
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  librationCellVal: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  librationCellDir: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  quartersCard: {
    width: '100%',
    marginTop: 12,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 10,
    backgroundColor: '#000000',
  },
  quartersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quartersTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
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
  },
  quarterIconWrap: {
    width: 34,
    height: 34,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quarterInfo: {
    flex: 1,
    gap: 2,
  },
  quarterNameRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  quarterName: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    flexShrink: 1,
  },
  quarterDateText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  nextBadge: {
    flexShrink: 0,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  nextBadgeText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  quarterProgressBlock: {
    width: '100%',
    marginTop: 4,
    paddingBottom: 4,
    gap: 4,
  },
  quarterProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  quarterProgressCurrent: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  quarterProgressTarget: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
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