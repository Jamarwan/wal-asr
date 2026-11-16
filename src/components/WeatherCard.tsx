import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import LottieView from 'lottie-react-native';
import { useTheme } from '../theme/ThemeContext';
import { CurrentWeather, HourlyWeather, DailyWeather, TemperatureUnit, formatTemperature, getActive24hForecast, parseLocalIso, MIN_RAIN_RATE_MMH } from '../lib/weatherService';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import MoonPhaseIcon from './MoonPhaseIcon';

// Nuit 100% dégagée : on affiche la vraie phase lunaire à la place de l'animation Lottie
const CLEAR_NIGHT_CODES = [800];
import { formatCoordinates } from '../lib/astronomyMetrics';
import { calculateTides } from '../lib/tidesService';
import { XEphemEarthTerminatorCard } from './XEphemEarthTerminatorCard';
import { EphemerisData, getSkyConditionRatingLabel, getSkyConditionSummary } from '../lib/ephemeris';
import { GoldBorderCard } from './GoldBorderCard';
import { DEFAULT_LOCATION } from '../lib/defaultLocation';

// ── Assets Lottie Meteocons pour les détails de pression ───────────────────────
/* eslint-disable @typescript-eslint/no-require-imports */
const PRESSURE_LOTTIE = {
  'pressure-high': require('../../assets/weather-lottie/pressure-high.json'),
  'pressure-low': require('../../assets/weather-lottie/pressure-low.json'),
  'thermometer-sun': require('../../assets/weather-lottie/thermometer-sun.json'),
  'thermometer-moon': require('../../assets/weather-lottie/thermometer-moon.json'),
  'compass': require('../../assets/weather-lottie/compass.json'),
} as const;
/* eslint-enable @typescript-eslint/no-require-imports */

type PressureLottieKey = keyof typeof PRESSURE_LOTTIE;

interface MeteoLottieProps {
  name: PressureLottieKey;
  size?: number;
  loop?: boolean;
}

function MeteoLottie({ name, size = 32, loop = true }: MeteoLottieProps) {
  return (
    <View style={{ width: size, height: size }}>
      <LottieView
        source={PRESSURE_LOTTIE[name]}
        style={{ width: size, height: size }}
        autoPlay
        loop={loop}
        resizeMode="contain"
        renderMode={Platform.OS === 'android' ? 'HARDWARE' : 'AUTOMATIC'}
      />
    </View>
  );
}

function buildHumiditySpline(
  data: { x: number; y: number }[],
  height: number
): { lineD: string; areaD: string } {
  if (!data || data.length === 0) return { lineD: '', areaD: '' };
  const first = data[0]!;
  if (data.length === 1) {
    return {
      lineD: `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`,
      areaD: `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} L ${first.x.toFixed(1)} ${height} Z`,
    };
  }

  let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 0; i < data.length - 1; i++) {
    const p0 = i > 0 ? data[i - 1]! : data[i]!;
    const p1 = data[i]!;
    const p2 = data[i + 1]!;
    const p3 = i + 2 < data.length ? data[i + 2]! : p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6.0;
    const cp1y = p1.y + (p2.y - p0.y) / 6.0;
    const cp2x = p2.x - (p3.x - p1.x) / 6.0;
    const cp2y = p2.y - (p3.y - p1.y) / 6.0;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const last = data[data.length - 1]!;
  const areaD = `${d} L ${last.x.toFixed(1)} ${height} L ${first.x.toFixed(1)} ${height} Z`;
  return { lineD: d, areaD };
}

import {
  SupportedLanguage,
  toArabicDigits,
  getTranslation,
  getWeatherConditionDesc,
  getWeatherDayLabel,
  getWindDirectionLabel,
  formatDmsString,
} from '../lib/i18n/translations';

function getWindDirectionText(
  deg: number | null | undefined,
  format: 'short' | 'long' = 'short',
  lang: SupportedLanguage = 'fr'
): string {
  return getWindDirectionLabel(deg, format, lang);
}

export function getDewPointComfortText(
  dewC: number | undefined,
  lang: SupportedLanguage = 'fr',
  isRTL: boolean = false
): string {
  if (dewC == null) return '';
  if (dewC < 10) return isRTL ? 'جاف ومنعش (صفاء مثالي)' : lang === 'en' ? 'Dry & fresh (optimal clarity)' : 'Sec et frais (transparence opt.)';
  if (dewC <= 15) return isRTL ? 'مريح ومثالي' : lang === 'en' ? 'Ideal & pleasant' : 'Idéal et agréable';
  if (dewC <= 19) return isRTL ? 'رطوبة خفيفة' : lang === 'en' ? 'Noticeable moisture' : 'Légère moiteur';
  if (dewC <= 23) return isRTL ? 'رطب وثقيل' : lang === 'en' ? 'Humid & heavy' : 'Moite et lourd';
  return isRTL ? 'خانق جداً / استوائي' : lang === 'en' ? 'Oppressive / Tropical' : 'Étouffant / Tropical';
}

export interface WeatherCardProps {
  weather: CurrentWeather;
  ephem?: EphemerisData;
  scrollRef?: React.RefObject<ScrollView | null>;
  language?: SupportedLanguage;
  temperatureUnit?: TemperatureUnit;
  lat?: number;
  lon?: number;
  cityName?: string;
  hijriFormatted?: string;
  timeZone?: string;
  utcOffsetSeconds?: number;
}

export function WeatherCard({
  weather,
  ephem,
  scrollRef,
  language = 'fr',
  temperatureUnit = 'C',
  lat,
  lon,
  cityName = 'Position actuelle',
  hijriFormatted,
  timeZone,
  utcOffsetSeconds = 0,
}: WeatherCardProps) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;
  const formatTemp = (valueC: number) => formatTemperature(valueC, temperatureUnit);
  const seaLevelPressureHpa = weather.seaLevelPressureHpa;

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const displayNow = timeZone ? now : new Date(now.getTime() + utcOffsetSeconds * 1000);
  const dateTimeZone = timeZone ?? 'UTC';
  const dateStr = displayNow.toLocaleDateString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
    timeZone: dateTimeZone,
  });
  const timeStr = displayNow.toLocaleTimeString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: dateTimeZone,
  });

  const coordStr = (lat != null && lon != null) ? formatCoordinates(lat, lon) : '';
  const displayCity = cityName || weather.cityName || 'Position actuelle';

  const hourlyScrollRef = useRef<ScrollView>(null);
  const dailyScrollRef = useRef<ScrollView>(null);
  const precipScrollRef = useRef<ScrollView>(null);
  const windScrollRef = useRef<ScrollView>(null);
  const humScrollRef = useRef<ScrollView>(null);

  // Accordions start collapsed (false) exactly like in YO WeatherDetailModal
  const [precipExpanded, setPrecipExpanded] = useState<boolean>(false);
  const [windExpanded, setWindExpanded] = useState<boolean>(false);
  const [humidityExpanded, setHumidityExpanded] = useState<boolean>(false);
  const [pressureExpanded, setPressureExpanded] = useState<boolean>(false);
  const [tidesExpanded, setTidesExpanded] = useState<boolean>(false);

  // Auto-scroll layout refs (exact YO implementation)
  const shouldScrollToHumidityRef = useRef(false);
  const shouldScrollToWindRef = useRef(false);
  const shouldScrollToPrecipRef = useRef(false);
  const shouldScrollToPressureRef = useRef(false);
  const shouldScrollToTidesRef = useRef(false);
  const humidityYRef = useRef<number>(0);
  const windYRef = useRef<number>(0);
  const precipYRef = useRef<number>(0);
  const pressureYRef = useRef<number>(0);
  const tidesYRef = useRef<number>(0);

  const handleTogglePrecip = useCallback(() => {
    setPrecipExpanded((prev) => {
      const willExpand = !prev;
      if (willExpand) {
        shouldScrollToPrecipRef.current = true;
        const doScroll = () => {
          if (!shouldScrollToPrecipRef.current) return;
          const y = precipYRef.current;
          if (y > 0) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, y - 16),
              animated: true,
            });
          }
        };
        setTimeout(doScroll, 80);
        setTimeout(doScroll, 220);
        setTimeout(() => {
          doScroll();
          shouldScrollToPrecipRef.current = false;
        }, 450);
      } else {
        shouldScrollToPrecipRef.current = false;
      }
      return willExpand;
    });
  }, [scrollRef]);

  const handleToggleWind = useCallback(() => {
    setWindExpanded((prev) => {
      const willExpand = !prev;
      if (willExpand) {
        shouldScrollToWindRef.current = true;
        const doScroll = () => {
          if (!shouldScrollToWindRef.current) return;
          const y = windYRef.current;
          if (y > 0) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, y - 16),
              animated: true,
            });
          }
        };
        setTimeout(doScroll, 80);
        setTimeout(doScroll, 220);
        setTimeout(() => {
          doScroll();
          shouldScrollToWindRef.current = false;
        }, 450);
      } else {
        shouldScrollToWindRef.current = false;
      }
      return willExpand;
    });
  }, [scrollRef]);

  const handleToggleHumidity = useCallback(() => {
    setHumidityExpanded((prev) => {
      const willExpand = !prev;
      if (willExpand) {
        shouldScrollToHumidityRef.current = true;
        const doScroll = () => {
          if (!shouldScrollToHumidityRef.current) return;
          const y = humidityYRef.current;
          if (y > 0) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, y - 16),
              animated: true,
            });
          }
        };
        setTimeout(doScroll, 80);
        setTimeout(doScroll, 220);
        setTimeout(() => {
          doScroll();
          shouldScrollToHumidityRef.current = false;
        }, 450);
      } else {
        shouldScrollToHumidityRef.current = false;
      }
      return willExpand;
    });
  }, [scrollRef]);

  const handleTogglePressure = useCallback(() => {
    setPressureExpanded((prev) => {
      const willExpand = !prev;
      if (willExpand) {
        shouldScrollToPressureRef.current = true;
        const doScroll = () => {
          if (!shouldScrollToPressureRef.current) return;
          const y = pressureYRef.current;
          if (y > 0) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, y - 16),
              animated: true,
            });
          }
        };
        setTimeout(doScroll, 80);
        setTimeout(doScroll, 220);
        setTimeout(() => {
          doScroll();
          shouldScrollToPressureRef.current = false;
        }, 450);
      } else {
        shouldScrollToPressureRef.current = false;
      }
      return willExpand;
    });
  }, [scrollRef]);

  const handleToggleTides = useCallback(() => {
    setTidesExpanded((prev) => {
      const willExpand = !prev;
      if (willExpand) {
        shouldScrollToTidesRef.current = true;
        const doScroll = () => {
          if (!shouldScrollToTidesRef.current) return;
          const y = tidesYRef.current;
          if (y > 0) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, y - 16),
              animated: true,
            });
          }
        };
        setTimeout(doScroll, 80);
        setTimeout(doScroll, 220);
        setTimeout(() => {
          doScroll();
          shouldScrollToTidesRef.current = false;
        }, 450);
      } else {
        shouldScrollToTidesRef.current = false;
      }
      return willExpand;
    });
  }, [scrollRef]);

  const tideMinuteMs = Math.floor(now.getTime() / 60000) * 60000;
  const tideCalculationDate = useMemo(() => new Date(tideMinuteMs), [tideMinuteMs]);
  const tides = useMemo(() => {
    const effectiveLat = lat ?? DEFAULT_LOCATION.lat;
    const effectiveLon = lon ?? DEFAULT_LOCATION.lon;
    return calculateTides(
      effectiveLat,
      effectiveLon,
      tideCalculationDate,
      language,
      timeZone ?? weather.timezone,
      weather.utcOffsetSeconds ?? utcOffsetSeconds
    );
  }, [lat, lon, tideCalculationDate, language, timeZone, weather.timezone, weather.utcOffsetSeconds, utcOffsetSeconds]);

  // La prévision horaire évolue à la minute : inutile de la reconstruire à chaque seconde.
  const displayHourly = useMemo(() => {
    if (!weather.hourly || weather.hourly.length === 0) return [];
    return getActive24hForecast(weather.hourly, tideCalculationDate, weather.utcOffsetSeconds ?? 0, {
      tempC: weather.tempC,
      conditionCode: weather.conditionCode,
      isDay: weather.isDay,
      rainingNow: (weather.precipitationRateMmH ?? 0) >= MIN_RAIN_RATE_MMH,
      humidity: weather.humidity,
      windKph: weather.windKph,
    }, weather.timezone);
  }, [
    weather.hourly,
    tideCalculationDate,
    weather.utcOffsetSeconds,
    weather.tempC,
    weather.conditionCode,
    weather.isDay,
    weather.precipitationRateMmH,
    weather.timezone,
    weather.humidity,
    weather.windKph,
  ]);

  // Prepare humidity spline curve data
  const { humidityPoints, humLineD, humAreaD } = useMemo(() => {
    if (!displayHourly || displayHourly.length === 0) {
      return { humidityPoints: [], humLineD: '', humAreaD: '' };
    }
    const stepX = 58;
    const height = 44;
    const pts = displayHourly.map((h, i) => {
      const hum = Math.min(100, Math.max(0, h.humidityPct));
      const y = height - (hum / 100.0) * (height - 8) - 4;
      return { x: i * stepX + 29, y };
    });
    const { lineD, areaD } = buildHumiditySpline(pts, height);
    return { humidityPoints: pts, humLineD: lineD, humAreaD: areaD };
  }, [displayHourly]);

  if (weather.isSimulated) {
    return (
      <View style={styles.container}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={24}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.unavailableContent}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.weatherUnavailable}
          </Text>
          <Text style={[styles.accordionSubtext, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {weather.isStale ? t.weatherStale : t.weatherEstimated}
          </Text>
        </GoldBorderCard>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {weather.isStale && (
        <Text style={[styles.statusText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {t.weatherStale}
        </Text>
      )}
      <Text style={[styles.statusText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
        {t.weatherEstimated}
      </Text>
      {/* ── 1. Current conditions hero block (avec heure et localisation intégrées) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={24}
        angle="diagonal"
        glow={true}
        innerBackgroundColor={theme.card}
        style={styles.heroCardContainer}
        contentStyle={styles.heroCardContent}
      >
        {/* Top Aligned Pills: Localisation, Heure */}
        <View style={[styles.heroPillsRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <View
              style={[
                styles.heroPill,
                {
                  backgroundColor: 'transparent',
                  borderWidth: 0,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Ionicons name="location-sharp" size={12} color="#f2e7d2" />
              <Text style={[styles.heroPillText, { color: '#f2e7d2' }]} numberOfLines={1}>
                {displayCity}
              </Text>
            </View>
          </GoldBorderCard>

          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <View
              style={[
                styles.heroPill,
                {
                  backgroundColor: 'transparent',
                  borderWidth: 0,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Ionicons name="time-outline" size={11} color="#f2e7d2" />
              <Text style={[styles.heroPillText, styles.heroPillTime, { color: '#f2e7d2' }]} numberOfLines={1}>
                {isRTL ? toArabicDigits(timeStr) : timeStr}
              </Text>
            </View>
          </GoldBorderCard>
        </View>

        <View style={[styles.heroDivider, { backgroundColor: theme.cardBorder }]} />

        {/* Main Weather Details */}
        <View style={[styles.heroMainRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.heroLeft, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.tempRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.heroTemp, { color: theme.textPrimary }]}>
                {'\u200E'}{isRTL ? toArabicDigits(formatTemp(weather.tempC)) : formatTemp(weather.tempC)}
              </Text>
              <View style={[styles.descWrap, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.conditionText, { color: theme.cyan }]} numberOfLines={1}>
                  {getWeatherConditionDesc(weather.description || weather.conditionCode, language, weather.isDay)}
                </Text>
                <Text style={[styles.feelsLikeText, { color: theme.textMuted }]}>
                  {isRTL
                    ? `المحسوسة ${toArabicDigits(formatTemp(weather.feelsLikeC))}\u200E`
                    : language === 'en'
                      ? `Feels like ${formatTemp(weather.feelsLikeC)}`
                      : `Ressenti  ${formatTemp(weather.feelsLikeC)}`}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.heroIconContainer}>
            {!weather.isDay && CLEAR_NIGHT_CODES.includes(weather.conditionCode) ? (
              <MoonPhaseIcon
                size={76}
                lat={lat ?? weather.lat}
                lon={lon ?? weather.lon}
                moonFraction={ephem?.moonFraction}
                phaseAngle={ephem?.phaseAngle}
                parallacticAngle={ephem?.parallacticAngle}
                zenithLimbAngle={ephem?.zenithLimbAngle}
                moonRotationDeg={ephem?.moonRotationDeg}
                colorTop="#86C3DB"
                colorBottom="#72B9D5"
              />
            ) : (
              <WeatherLottieIcon
                conditionCode={weather.conditionCode}
                isDay={weather.isDay}
                size={108}
                loop={true}
                autoPlay={true}
              />
            )}
          </View>
        </View>

        <View style={[styles.heroDivider, { backgroundColor: theme.cardBorder }]} />

        {/* ── Mini-cartes thermiques spécialisées : Point de Rosée & Température du Sol (0 cm) ── */}
        <View style={[styles.heroThermalRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Card 1: Point de rosée */}
          <View style={[styles.heroThermalCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <View style={[styles.heroThermalHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="water" size={13} color={isDark ? theme.gold : '#0284C7'} />
              <Text style={[styles.heroThermalTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'نقطة الندى' : language === 'en' ? 'Dew Point' : 'Point de rosée'}
              </Text>
            </View>
            <Text style={[styles.heroThermalVal, { color: theme.textPrimary }]}>
              {weather.dewPointC != null
                ? (isRTL ? toArabicDigits(formatTemp(weather.dewPointC)) : formatTemp(weather.dewPointC))
                : '—'}
            </Text>
            <Text style={[styles.heroThermalSub, { color: isDark ? theme.emeraldLight : theme.emerald }]} numberOfLines={1}>
              {getDewPointComfortText(weather.dewPointC, language, isRTL)}
            </Text>
          </View>

          {/* Card 2: Température de surface du sol (0 cm) */}
          <View style={[styles.heroThermalCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <View style={[styles.heroThermalHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="thermometer-outline" size={13} color={isDark ? theme.gold : '#EA580C'} />
              <Text style={[styles.heroThermalTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'حرارة سطح الأرض' : language === 'en' ? 'Soil Surface' : 'Température du sol'}
              </Text>
            </View>
            <Text style={[styles.heroThermalVal, { color: theme.textPrimary }]}>
              {weather.soilTemp0cmC != null
                ? (isRTL ? toArabicDigits(formatTemp(weather.soilTemp0cmC)) : formatTemp(weather.soilTemp0cmC))
                : '—'}
            </Text>
            <Text style={[styles.heroThermalSub, { color: theme.textMuted }]} numberOfLines={1}>
              {isRTL ? 'سطح التربة (0 سم)' : language === 'en' ? 'Soil surface (0 cm)' : 'Surface du sol (0 cm)'}
            </Text>
          </View>
        </View>
      </GoldBorderCard>

      {/* ── 2. 24h Hourly Forecast (Modale YO style) ── */}
      {displayHourly && displayHourly.length > 0 && (
        <View style={styles.sectionWrap}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {isRTL ? 'توقعات ٢٤ ساعة' : language === 'en' ? '24-HOUR FORECAST' : 'PRÉVISIONS 24 HEURES'}
          </Text>
          <ScrollView
            ref={hourlyScrollRef}
            horizontal
            nestedScrollEnabled={true}
            showsHorizontalScrollIndicator={false}
            style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
            contentContainerStyle={styles.hourlyList}
          >
            {displayHourly.map((item: HourlyWeather, idx: number) => {
              const hCode = idx === 0 ? weather.conditionCode : item.conditionCode;
              const hIsDay = idx === 0 ? weather.isDay : item.isDay;
              const hDate = item.timestampMs != null
                ? new Date(item.timestampMs)
                : parseLocalIso(item.time, weather.utcOffsetSeconds ?? utcOffsetSeconds, timeZone ?? weather.timezone);

              return (
                <View
                  key={`${item.time}-${idx}`}
                  style={[
                    styles.hourlyItem,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                    isRTL && { transform: [{ scaleX: -1 }] },
                  ]}
                >
                  <Text style={[styles.hourlyTemp, { color: theme.textPrimary }]}>
                    {'\u200E'}{isRTL ? toArabicDigits(formatTemp(item.tempC)) : formatTemp(item.tempC)}
                  </Text>

                  <View style={[styles.hourlyRainContainer, isRTL && { flexDirection: 'row-reverse' }]}>
                    {item.precipitationProbabilityPct >= 15 ? (
                      <View style={styles.hourlyRainRow}>
                        <Feather name="droplet" size={8.5} color={theme.cyan || '#38BDF8'} />
                        <Text style={[styles.hourlyRainBadge, { color: theme.cyan || '#38BDF8' }]}>
                          {isRTL ? `${toArabicDigits(item.precipitationProbabilityPct)}٪` : `${item.precipitationProbabilityPct}%`}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.hourlyIconContainer}>
                    {!hIsDay && CLEAR_NIGHT_CODES.includes(hCode) ? (
                      <MoonPhaseIcon
                        size={36}
                        lat={lat ?? weather.lat}
                        lon={lon ?? weather.lon}
                        date={idx === 0 ? undefined : hDate}
                        moonFraction={idx === 0 ? ephem?.moonFraction : undefined}
                        phaseAngle={idx === 0 ? ephem?.phaseAngle : undefined}
                        parallacticAngle={idx === 0 ? ephem?.parallacticAngle : undefined}
                        zenithLimbAngle={idx === 0 ? ephem?.zenithLimbAngle : undefined}
                        moonRotationDeg={idx === 0 ? ephem?.moonRotationDeg : undefined}
                        colorTop="#86C3DB"
                        colorBottom="#72B9D5"
                      />
                    ) : (
                      <WeatherLottieIcon
                        conditionCode={hCode}
                        isDay={hIsDay}
                        size={36}
                        loop={true}
                        autoPlay={true}
                      />
                    )}
                  </View>

                  <Text style={[styles.hourlyLabel, { color: idx === 0 ? theme.emerald : theme.textSecondary }]}>
                    {item.label === 'Maint.' ? (isRTL ? 'الآن' : language === 'en' ? 'Now' : 'Maint.') : (isRTL ? toArabicDigits(item.label) : item.label)}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ── 3. 7-Day Forecast Cards (Modale YO style) ── */}
      {weather.daily && weather.daily.length > 0 && (
        <View style={styles.sectionWrap}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {isRTL ? 'توقعات ٧ أيام' : language === 'en' ? '7-DAY FORECAST' : 'PRÉVISIONS 7 JOURS'}
          </Text>
          <ScrollView
            ref={dailyScrollRef}
            horizontal
            nestedScrollEnabled={true}
            showsHorizontalScrollIndicator={false}
            style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
            contentContainerStyle={styles.dailyList}
          >
            {weather.daily.map((item: DailyWeather, idx: number) => {
              const isTodayCard = idx === 0;
              const cardContent = (
                <>
                  <Text
                    style={[
                      styles.dailyDay,
                      { color: isTodayCard ? theme.emerald : theme.textSecondary },
                    ]}
                  >
                    {getWeatherDayLabel(item.dayLabel, language)}
                  </Text>

                  <View style={styles.dailyIconContainer}>
                    <WeatherLottieIcon
                      conditionCode={item.conditionCode}
                      isDay={true}
                      size={42}
                      loop={true}
                      autoPlay={true}
                    />
                  </View>

                  <Text style={[styles.dailyTempRange, { color: theme.textPrimary }]}>
                    {isRTL
                      ? `\u200E${toArabicDigits(formatTemp(item.maxTempC))} / \u200E${toArabicDigits(formatTemp(item.minTempC))}`
                      : `${formatTemp(item.maxTempC)} / ${formatTemp(item.minTempC)}`}
                  </Text>

                  {item.precipitationProbabilityPct > 0 ? (
                    <View style={[styles.dailyRainRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Feather name="droplet" size={10} color={theme.cyan} />
                      <Text style={[styles.dailyRainText, { color: theme.cyan }]}>
                        {isRTL ? `${toArabicDigits(item.precipitationProbabilityPct)}٪` : `${item.precipitationProbabilityPct}%`}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.dailyRainRowPlaceholder} />
                  )}
                </>
              );

              if (isTodayCard) {
                return (
                  <GoldBorderCard
                    key={`${item.date}-${idx}`}
                    borderWidth={1.5}
                    borderRadius={20}
                    angle="diagonal"
                    innerBackgroundColor={theme.card}
                    style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                    contentStyle={styles.dailyCardContent}
                  >
                    {cardContent}
                  </GoldBorderCard>
                );
              }

              return (
                <View
                  key={`${item.date}-${idx}`}
                  style={[
                    styles.dailyCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.cardBorder,
                    },
                    isRTL && { transform: [{ scaleX: -1 }] },
                  ]}
                >
                  {cardContent}
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ── Vue Terre & Terminateur Céleste XEphem (libastro) ── */}
      <XEphemEarthTerminatorCard
        lat={lat}
        lon={lon}
        cityName={displayCity}
        cloudCoverPct={weather.cloudCoverPct}
        temperatureC={weather.tempC}
        pressureHpa={weather.surfacePressureHpa}
        language={language}
      />

      {/* ── 4. Accordion 1: Précipitations (Auto-scroll YO) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={20}
        angle="diagonal"
        innerBackgroundColor={theme.card}
        style={styles.accordionCard}
        onLayout={(e) => {
          precipYRef.current = e.nativeEvent.layout.y;
          if (shouldScrollToPrecipRef.current) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, e.nativeEvent.layout.y - 16),
              animated: true,
            });
          }
        }}
      >
        <Pressable
          style={[styles.accordionHeader, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={handleTogglePrecip}
        >
          <View style={[styles.accordionHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : '#EFF6FF' }]}>
              <Ionicons name="rainy-outline" size={18} color={isDark ? theme.gold : '#3B82F6'} />
            </View>
            <Text style={[styles.accordionTitle, { color: isDark ? '#f2e7d2' : theme.textPrimary }]}>
              {isRTL ? 'الأمطار والهطول' : language === 'en' ? 'Precipitation' : 'Précipitations'}
            </Text>
            {weather.precipitationProbabilityPct != null && (
              <Text style={[styles.accordionValue, { color: isDark ? '#C5BEB3' : theme.textSecondary }]}>
                · {isRTL ? `${toArabicDigits(weather.precipitationProbabilityPct)}٪` : `${weather.precipitationProbabilityPct}%`}
              </Text>
            )}
          </View>
          <Ionicons
            name={precipExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.textMuted}
          />
        </Pressable>

        {precipExpanded && (
          <View style={styles.accordionBody}>
            <Text style={[styles.accordionSubtext, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {isRTL ? 'شدة الهطول الحالية :' : language === 'en' ? 'Current precipitation rate:' : 'Intensité actuelle :'} {isRTL ? `${toArabicDigits(weather.precipitationRateMmH.toFixed(1))} ملم/س` : `${weather.precipitationRateMmH.toFixed(1)} mm/h`}
            </Text>

            {displayHourly && displayHourly.length > 0 && (
              <ScrollView
                ref={precipScrollRef}
                horizontal
                nestedScrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                contentContainerStyle={styles.timelineList}
              >
                {displayHourly.map((h: HourlyWeather, i: number) => (
                  <View
                    key={`rain-${h.time}-${i}`}
                    style={[styles.timelineItem, isRTL && { transform: [{ scaleX: -1 }] }]}
                  >
                    <Text style={[styles.timelineTopText, { color: theme.textPrimary }]}>
                      {isRTL ? `${toArabicDigits(h.precipitationProbabilityPct)}٪` : `${h.precipitationProbabilityPct}%`}
                    </Text>

                    <View style={[styles.progressTrack, { backgroundColor: theme.cardAlt }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            height: `${Math.min(100, Math.max(8, h.precipitationProbabilityPct))}%`,
                            backgroundColor: '#3B82F6',
                          },
                        ]}
                      />
                    </View>

                    <Text style={[styles.hourlyLabel, { color: theme.textMuted }]}>
                      {h.label === 'Maint.' ? (isRTL ? 'الآن' : language === 'en' ? 'Now' : 'Maint.') : (isRTL ? toArabicDigits(h.label) : h.label)}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        )}
      </GoldBorderCard>

      {/* ── 5. Accordion 2: Vent (Auto-scroll YO) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={20}
        angle="diagonal"
        innerBackgroundColor={theme.card}
        style={styles.accordionCard}
        onLayout={(e) => {
          windYRef.current = e.nativeEvent.layout.y;
          if (shouldScrollToWindRef.current) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, e.nativeEvent.layout.y - 16),
              animated: true,
            });
          }
        }}
      >
        <Pressable
          style={[styles.accordionHeader, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={handleToggleWind}
        >
          <View style={[styles.accordionHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : '#EFF6FF' }]}>
              <Ionicons name="navigate-outline" size={18} color={isDark ? theme.gold : '#3B82F6'} />
            </View>
            <Text style={[styles.accordionTitle, { color: isDark ? '#f2e7d2' : theme.textPrimary }]}>
              {isRTL ? 'الرياح' : language === 'en' ? 'Wind' : 'Vent'}
            </Text>
            <Text style={[styles.accordionValue, { color: isDark ? '#C5BEB3' : theme.textSecondary }]}>
              · {isRTL ? `${toArabicDigits(weather.windKph)} كم/س` : `${weather.windKph} km/h`}
            </Text>
          </View>
          <Ionicons
            name={windExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.textMuted}
          />
        </Pressable>

        {windExpanded && (
          <View style={styles.accordionBody}>
            <Text style={[styles.accordionSubtext, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {isRTL ? 'سرعة الرياح المتوقعة :' : language === 'en' ? 'Forecast wind speed:' : 'Vitesse prévue :'} {isRTL ? `${toArabicDigits(weather.windKph)} كم/س` : `${weather.windKph} km/h`} {isRTL ? '–' : '·'} {getWindDirectionText(weather.windDirectionDeg, 'long', language)} ({getWindDirectionText(weather.windDirectionDeg, 'short', language)})
            </Text>

            {displayHourly && displayHourly.length > 0 && (
              <ScrollView
                ref={windScrollRef}
                horizontal
                nestedScrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                contentContainerStyle={styles.timelineList}
              >
                {displayHourly.map((h: HourlyWeather, i: number) => (
                  <View
                    key={`wind-${h.time}-${i}`}
                    style={[styles.timelineItem, isRTL && { transform: [{ scaleX: -1 }] }]}
                  >
                    <Text style={[styles.timelineTopText, { color: theme.textPrimary, fontWeight: '700' }]}>
                      {isRTL ? toArabicDigits(h.windSpeedKmh) : h.windSpeedKmh}
                    </Text>

                    <View
                      style={{
                        width: 28,
                        height: 28,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginVertical: 4,
                        transform: [
                          ...(isRTL ? [{ scaleX: -1 as const }] : []),
                          { rotate: `${(h.windDirectionDeg + 180) % 360}deg` },
                        ],
                      }}
                    >
                      <Ionicons name="navigate" size={18} color="#38BDF8" />
                    </View>

                    <Text style={[styles.timelineSubUnit, { color: theme.cyan, fontWeight: '700' }]}>
                      {getWindDirectionText(h.windDirectionDeg, 'short', language)}
                    </Text>

                    <Text style={[styles.hourlyLabel, { color: theme.textMuted }]}>
                      {h.label === 'Maint.' ? (isRTL ? 'الآن' : language === 'en' ? 'Now' : 'Maint.') : (isRTL ? toArabicDigits(h.label) : h.label)}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        )}
      </GoldBorderCard>

      {/* ── 6. Accordion 3: Humidité (Auto-scroll & Spline YO) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={20}
        angle="diagonal"
        innerBackgroundColor={theme.card}
        style={styles.accordionCard}
        onLayout={(e) => {
          humidityYRef.current = e.nativeEvent.layout.y;
          if (shouldScrollToHumidityRef.current) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, e.nativeEvent.layout.y - 16),
              animated: true,
            });
          }
        }}
      >
        <Pressable
          style={[styles.accordionHeader, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={handleToggleHumidity}
        >
          <View style={[styles.accordionHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : '#EFF6FF' }]}>
              <Ionicons name="water-outline" size={18} color={isDark ? theme.gold : '#3B82F6'} />
            </View>
            <Text style={[styles.accordionTitle, { color: isDark ? '#f2e7d2' : theme.textPrimary }]}>
              {isRTL ? 'الرطوبة النسبية' : language === 'en' ? 'Humidity' : 'Humidité'}
            </Text>
            <Text style={[styles.accordionValue, { color: isDark ? '#C5BEB3' : theme.textSecondary }]}>
              · {isRTL ? `${toArabicDigits(weather.humidity)}٪` : `${weather.humidity}%`}
            </Text>
          </View>
          <Ionicons
            name={humidityExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.textMuted}
          />
        </Pressable>

        {humidityExpanded && (
          <View style={styles.accordionBody}>
            <Text style={[styles.accordionSubtext, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {isRTL ? 'الرطوبة النسبية المقدّرة :' : language === 'en' ? 'Model-estimated relative humidity:' : 'Humidité relative estimée par le modèle :'} {isRTL ? `${toArabicDigits(weather.humidity)}٪` : `${weather.humidity}%`}
            </Text>

            {displayHourly && displayHourly.length > 0 && (
              <ScrollView
                ref={humScrollRef}
                horizontal
                nestedScrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 8 }}
              >
                <View>
                  <View style={{ flexDirection: 'row' }}>
                    {displayHourly.map((h: HourlyWeather, i: number) => (
                      <View
                        key={`hum-val-${i}`}
                        style={[{ width: 58, alignItems: 'center' }, isRTL && { transform: [{ scaleX: -1 }] }]}
                      >
                        <Text style={[styles.timelineTopText, { color: theme.textPrimary, fontWeight: '700' }]}>
                          {isRTL ? `${toArabicDigits(h.humidityPct)}٪` : `${h.humidityPct}%`}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <Svg
                    width={displayHourly.length * 58}
                    height={44}
                    style={{ marginVertical: 4 }}
                  >
                    <Defs>
                      <LinearGradient id="humidityGrad" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.45" />
                        <Stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                      </LinearGradient>
                    </Defs>
                    {humAreaD ? (
                      <Path d={humAreaD} fill="url(#humidityGrad)" />
                    ) : null}
                    {humLineD ? (
                      <Path
                        d={humLineD}
                        stroke="#3B82F6"
                        strokeWidth={2.5}
                        fill="none"
                      />
                    ) : null}
                    {humidityPoints.map((pt, i) => (
                      <Circle
                        key={`hum-dot-${i}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={3}
                        fill="#60A5FA"
                      />
                    ))}
                  </Svg>

                  <View style={{ flexDirection: 'row' }}>
                    {displayHourly.map((h: HourlyWeather, i: number) => (
                      <View
                        key={`hum-lbl-${i}`}
                        style={[{ width: 58, alignItems: 'center' }, isRTL && { transform: [{ scaleX: -1 }] }]}
                      >
                        <Text style={[styles.hourlyLabel, { color: theme.textMuted }]}>
                          {h.label === 'Maint.' ? (isRTL ? 'الآن' : language === 'en' ? 'Now' : 'Maint.') : (isRTL ? toArabicDigits(h.label) : h.label)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </ScrollView>
            )}

            {/* Mini-cartes thermiques spécialisées : Point de Rosée & Température du Sol */}
            <View style={[styles.humSpecialRow, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Card 1: Point de rosée (Dew Point) */}
              <View style={[styles.humSpecialCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                <View style={[styles.humSpecialHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="water" size={14} color={isDark ? theme.gold : '#0284C7'} />
                  <Text style={[styles.humSpecialTitle, { color: theme.textSecondary }]}>
                    {isRTL ? 'نقطة الندى' : language === 'en' ? 'Dew Point' : 'Point de rosée'}
                  </Text>
                </View>
                <Text style={[styles.humSpecialVal, { color: theme.textPrimary }]}>
                  {weather.dewPointC != null
                    ? (isRTL ? toArabicDigits(formatTemp(weather.dewPointC)) : formatTemp(weather.dewPointC))
                    : '—'}
                </Text>
                <Text style={[styles.humSpecialSub, { color: theme.textMuted }]}>
                  {getDewPointComfortText(weather.dewPointC, language, isRTL)}
                </Text>
              </View>

              {/* Card 2: Température de surface du sol (0 cm) */}
              <View style={[styles.humSpecialCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                <View style={[styles.humSpecialHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="thermometer-outline" size={14} color={isDark ? theme.gold : '#EA580C'} />
                  <Text style={[styles.humSpecialTitle, { color: theme.textSecondary }]}>
                    {isRTL ? 'حرارة الأرض' : language === 'en' ? 'Soil Surface Temp' : 'Température sol'}
                  </Text>
                </View>
                <Text style={[styles.humSpecialVal, { color: theme.textPrimary }]}>
                  {weather.soilTemp0cmC != null
                    ? (isRTL ? toArabicDigits(formatTemp(weather.soilTemp0cmC)) : formatTemp(weather.soilTemp0cmC))
                    : '—'}
                </Text>
                <Text style={[styles.humSpecialSub, { color: theme.textMuted }]}>
                  {isRTL ? 'السطح (0 سم)' : language === 'en' ? 'Ground (0 cm)' : 'Surface (0 cm)'}
                </Text>
              </View>
            </View>
          </View>
        )}
      </GoldBorderCard>

      {/* ── Accordion: Pression Barométrique & Atmosphère (Inspiré de XEphem) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={20}
        angle="diagonal"
        innerBackgroundColor={theme.card}
        style={styles.accordionCard}
        onLayout={(e) => {
          pressureYRef.current = e.nativeEvent.layout.y;
          if (shouldScrollToPressureRef.current) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, e.nativeEvent.layout.y - 16),
              animated: true,
            });
          }
        }}
      >
        <Pressable
          style={[styles.accordionHeader, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={handleTogglePressure}
        >
          <View style={[
            styles.accordionHeaderLeft,
            styles.pressureAccordionHeaderLeft,
            isRTL && { flexDirection: 'row-reverse' },
          ]}>
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : '#EFF6FF' }]}>
              <Ionicons name="speedometer-outline" size={18} color={isDark ? theme.gold : '#3B82F6'} />
            </View>
            <View style={styles.pressureAccordionText}>
              <Text
                style={[
                  styles.accordionTitle,
                  styles.pressureAccordionTitle,
                  { color: isDark ? '#f2e7d2' : theme.textPrimary, textAlign: isRTL ? 'right' : 'left' },
                ]}
                numberOfLines={2}
              >
                {isRTL ? 'تقدير الضغط الجوي' : language === 'en' ? 'Model-estimated pressure' : 'Pression estimée par le modèle'}
              </Text>
              {weather.surfacePressureHpa != null && (
                <Text style={[styles.accordionValue, { color: isDark ? '#C5BEB3' : theme.textSecondary }]}>
                  {isRTL ? `${toArabicDigits(Math.round(weather.surfacePressureHpa))} هـ.ب` : `${Math.round(weather.surfacePressureHpa)} hPa`}
                </Text>
              )}
            </View>
          </View>
          <Ionicons
            name={pressureExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.textMuted}
          />
        </Pressable>

        {pressureExpanded && (
          <View style={styles.accordionBody}>
            <Text style={[styles.accordionSubtext, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {isRTL ? 'ضغط السطح المقدّر:' : language === 'en' ? 'Estimated surface pressure:' : 'Pression de surface estimée :'} {isRTL ? `${toArabicDigits(weather.surfacePressureHpa.toFixed(1))} هـ.ب` : `${weather.surfacePressureHpa.toFixed(1)} hPa`}
              {seaLevelPressureHpa != null
                ? `${isRTL ? ' – ' : ' · '}${isRTL ? `ضغط مستوى البحر ${toArabicDigits(Math.round(seaLevelPressureHpa))} هـ.ب (مؤشر تقريبي)` : language === 'en' ? `Sea-level ${Math.round(seaLevelPressureHpa)} hPa (indicative)` : `Niveau mer ${Math.round(seaLevelPressureHpa)} hPa (indicatif)`}`
                : `${isRTL ? ' – ' : ' · '}${isRTL ? 'ضغط مستوى البحر غير متاح' : language === 'en' ? 'Sea-level pressure unavailable' : 'Pression niveau mer indisponible'}`}
            </Text>

            {/* Jauge barométrique visuelle (980 hPa -> 1040 hPa) */}
            <View style={styles.pressureGaugeWrap}>
              <View style={[styles.pressureBarTrack, { backgroundColor: theme.cardAlt }]}>
                {/* Repère standard 1013.25 */}
                <View style={[styles.standardPressureLine, { left: `${((1013.25 - 980) / 60) * 100}%` }]} />
                {/* Curseur de pression estimée ramenée au niveau de la mer */}
                {seaLevelPressureHpa != null && (
                  <View
                    style={[
                      styles.currentPressureCursor,
                      {
                        left: `${Math.max(2, Math.min(96, ((seaLevelPressureHpa - 980) / 60) * 100))}%`,
                        backgroundColor: '#F59E0B',
                      },
                    ]}
                  />
                )}
              </View>

              <View style={[styles.pressureScaleLabels, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.pressureScaleText, { color: theme.textMuted }]}>
                  {isRTL ? '٩٨٠ (منخفض)' : language === 'en' ? '980 (low)' : '980 (basse)'}
                </Text>
                <Text style={[styles.pressureScaleText, { color: theme.gold, fontWeight: '700' }]}>
                  {isRTL ? '١٠١٣ هـ.ب (مرجع)' : '1013 hPa (ref.)'}
                </Text>
                <Text style={[styles.pressureScaleText, { color: theme.textMuted }]}>
                  {isRTL ? '١٠٤٠ (مرتفع)' : language === 'en' ? '1040 (high)' : '1040 (élevée)'}
                </Text>
              </View>
            </View>

            {/* Cartouches télémétriques et physiques avec icônes Lottie Meteocons */}
            <View style={styles.pressureCardsGrid}>
              {/* Card 1: Pression H/B avec icône Lottie pressure-high / pressure-low */}
              <View style={[styles.pressureMiniCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                {seaLevelPressureHpa != null && seaLevelPressureHpa >= 1020 ? (
                  <MeteoLottie name="pressure-high" size={44} />
                ) : seaLevelPressureHpa != null && seaLevelPressureHpa <= 1005 ? (
                  <MeteoLottie name="pressure-low" size={44} />
                ) : (
                  <Ionicons name="speedometer-outline" size={36} color={theme.textMuted} style={{ marginVertical: 4 }} />
                )}
                <Text style={[styles.miniCardLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'ضغط مستوى البحر' : language === 'en' ? 'Sea-level pressure' : 'Pression niveau mer'}
                </Text>
                <Text style={[styles.miniCardVal, { color: seaLevelPressureHpa == null ? theme.textMuted : seaLevelPressureHpa >= 1020 ? theme.gold : seaLevelPressureHpa <= 1005 ? theme.cyan : theme.textPrimary }]}>
                  {seaLevelPressureHpa == null
                    ? (isRTL ? 'غير متاح' : language === 'en' ? 'Unavailable' : 'Indisponible')
                    : seaLevelPressureHpa >= 1020
                      ? (isRTL ? 'مرتفع (مؤشر)' : language === 'en' ? 'Elevated*' : 'Élevée*')
                      : seaLevelPressureHpa <= 1005
                        ? (isRTL ? 'منخفض (مؤشر)' : language === 'en' ? 'Low*' : 'Basse*')
                        : (isRTL ? 'قريب من المرجع' : language === 'en' ? 'Near reference' : 'Proche référence')}
                </Text>
                <Text style={[styles.miniCardSub, { color: theme.textMuted }]}>
                  {seaLevelPressureHpa == null
                    ? '—'
                    : isRTL
                      ? `${toArabicDigits(Math.round(seaLevelPressureHpa))} هـ.ب`
                      : `${Math.round(seaLevelPressureHpa)} hPa`}
                </Text>
              </View>

              {/* Card 2: Réfraction / Seeing avec icône Lottie compass */}
              {ephem?.skyConditions && (
                <View style={[styles.pressureMiniCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                  <MeteoLottie name="compass" size={44} />
                  <Text style={[styles.miniCardLabel, { color: theme.textMuted }]}>
                    Seeing & Ciel
                  </Text>
                  <Text style={[styles.miniCardVal, { color: theme.gold }]}>
                    ~{isRTL ? toArabicDigits(ephem.skyConditions.seeingArcsec.toFixed(1)) : ephem.skyConditions.seeingArcsec.toFixed(1)}"
                  </Text>
                  <Text style={[styles.miniCardSub, { color: theme.emerald }]} numberOfLines={1}>
                    {getSkyConditionRatingLabel(ephem.skyConditions.rating, language)}
                  </Text>
                </View>
              )}

              {/* Card 4: Réfraction atmosphérique avec icône thermometer */}
              {ephem && (
                <View style={[styles.pressureMiniCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                  <MeteoLottie
                    name={weather.isDay ? 'thermometer-sun' : 'thermometer-moon'}
                    size={44}
                  />
                  <Text style={[styles.miniCardLabel, { color: theme.textMuted }]}>
                    {isRTL ? 'انكسار ضوئي' : language === 'en' ? 'Atm. refraction' : 'Réfraction atm.'}
                  </Text>
                  <Text style={[styles.miniCardVal, { color: theme.emerald }]}>
                    {isRTL ? `${toArabicDigits(ephem.horizonRefractionArcmin.toFixed(1))}'` : `${ephem.horizonRefractionArcmin.toFixed(1)}'`}
                  </Text>
                  <Text style={[styles.miniCardSub, { color: theme.textMuted }]}>
                    Bennett 1982
                  </Text>
                </View>
              )}
            </View>

            {/* Row 2: Télémétrie CAMS & Rayonnement Solaire Direct */}
            <View style={[styles.pressureCardsGrid, { marginTop: 8 }]}>
              {/* Card A: AOD & Poussières CAMS */}
              <View style={[styles.pressureMiniCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                <Ionicons name="filter-outline" size={26} color={isDark ? theme.gold : '#8A5700'} style={{ marginVertical: 8 }} />
                <Text style={[styles.miniCardLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'الهباء والغبار' : language === 'en' ? 'Aerosols & dust' : 'Aérosols et poussières'}
                </Text>
                <Text style={[styles.miniCardVal, { color: isDark ? theme.gold : '#8A5700' }]}>
                  {weather.aodDataAvailable
                    ? `AOD ${weather.aerosolOpticalDepth.toFixed(2)}`
                    : (isRTL ? 'AOD غير متاح' : language === 'en' ? 'AOD unavailable' : 'AOD indisponible')}
                </Text>
                <Text style={[styles.miniCardSub, { color: theme.textMuted }]} numberOfLines={1}>
                  {weather.dustDataAvailable
                    ? `${isRTL ? toArabicDigits(Math.round(weather.dustUgM3)) : Math.round(weather.dustUgM3)} µg/m³ CAMS`
                    : (isRTL ? 'الغبار غير متاح' : language === 'en' ? 'Dust data unavailable' : 'Poussières indisponibles')}
                </Text>
              </View>

              {/* Card B: Visibilité Horizontale */}
              <View style={[styles.pressureMiniCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                <Ionicons name="eye-outline" size={26} color={theme.cyan} style={{ marginVertical: 8 }} />
                <Text style={[styles.miniCardLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'الرؤية المقدّرة' : language === 'en' ? 'Estimated visibility' : 'Visibilité estimée'}
                </Text>
                <Text style={[styles.miniCardVal, { color: theme.cyan }]}>
                  {((weather.visibilityM ?? 25000) / 1000).toFixed(0)} km
                </Text>
                <Text style={[styles.miniCardSub, { color: theme.textMuted }]}>
                  {(weather.visibilityM ?? 25000) >= 20000 ? (isRTL ? 'ممتازة' : 'Excellente') : (weather.visibilityM ?? 25000) >= 10000 ? (isRTL ? 'جيدة' : 'Bonne') : (isRTL ? 'ضبابي' : 'Brume')}
                </Text>
              </View>

              {/* Card C: Rayonnement Solaire Direct (DNI) */}
              <View style={[styles.pressureMiniCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                <Ionicons name="sunny-outline" size={26} color={theme.emerald} style={{ marginVertical: 8 }} />
                <Text style={[styles.miniCardLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'الإشعاع المباشر' : language === 'en' ? 'Direct Radiation' : 'Rayonnement (DNI)'}
                </Text>
                <Text style={[styles.miniCardVal, { color: theme.emerald }]}>
                  {weather.directNormalIrradianceWm2 > 0 ? `${Math.round(weather.directNormalIrradianceWm2)} W/m²` : (isRTL ? '٠ و/م²' : '0 W/m²')}
                </Text>
                <Text style={[styles.miniCardSub, { color: theme.textMuted }]} numberOfLines={1}>
                  Diffus: {Math.round(weather.diffuseRadiationWm2 ?? 0)} W/m²
                </Text>
              </View>
            </View>

            {/* Row 3: Strates Nuageuses & Températures par Altitude (ECMWF IFS) */}
            <View style={[styles.cloudLayersCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
              <Text style={[styles.cloudLayersTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'طبقات الغيوم ودرجات الحرارة بالارتفاع' : language === 'en' ? 'CLOUD LAYERS & ALTITUDE TEMPS (ECMWF IFS)' : 'COUVERTURE & TEMPÉRATURES PAR ÉTAGE (ECMWF IFS)'}
              </Text>
              <View style={[styles.cloudLayersRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={styles.cloudLayerItem}>
                  <Text style={[styles.cloudLayerLabel, { color: theme.textMuted }]}>
                    {isRTL ? 'منخفضة (Stratus)' : 'Bas (Stratus)'}
                  </Text>
                  <Text style={[styles.cloudLayerVal, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(weather.cloudCoverLowPct ?? 0)}٪` : `${weather.cloudCoverLowPct ?? 0}%`}
                  </Text>
                  {weather.temp850hPaC != null && (
                    <Text style={[styles.cloudLayerTemp, { color: theme.emerald }]}>
                      {isRTL ? toArabicDigits(formatTemp(weather.temp850hPaC)) : formatTemp(weather.temp850hPaC)}
                    </Text>
                  )}
                  <Text style={[styles.cloudLayerAlt, { color: theme.textMuted }]}>
                    ~1 500 m
                  </Text>
                </View>
                <View style={[styles.cloudLayerDivider, { backgroundColor: theme.cardBorder }]} />
                <View style={styles.cloudLayerItem}>
                  <Text style={[styles.cloudLayerLabel, { color: theme.textMuted }]}>
                    {isRTL ? 'متوسطة (Altocumulus)' : 'Moyens (Altocumulus)'}
                  </Text>
                  <Text style={[styles.cloudLayerVal, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(weather.cloudCoverMidPct ?? 0)}٪` : `${weather.cloudCoverMidPct ?? 0}%`}
                  </Text>
                  {weather.temp500hPaC != null && (
                    <Text style={[styles.cloudLayerTemp, { color: theme.emerald }]}>
                      {isRTL ? toArabicDigits(formatTemp(weather.temp500hPaC)) : formatTemp(weather.temp500hPaC)}
                    </Text>
                  )}
                  <Text style={[styles.cloudLayerAlt, { color: theme.textMuted }]}>
                    ~5 500 m
                  </Text>
                </View>
                <View style={[styles.cloudLayerDivider, { backgroundColor: theme.cardBorder }]} />
                <View style={styles.cloudLayerItem}>
                  <Text style={[styles.cloudLayerLabel, { color: theme.textMuted }]}>
                    {isRTL ? 'عالية (Cirrus)' : 'Hauts (Cirrus)'}
                  </Text>
                  <Text style={[styles.cloudLayerVal, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(weather.cloudCoverHighPct ?? 0)}٪` : `${weather.cloudCoverHighPct ?? 0}%`}
                  </Text>
                  {weather.temp200hPaC != null && (
                    <Text style={[styles.cloudLayerTemp, { color: theme.emerald }]}>
                      {isRTL ? toArabicDigits(formatTemp(weather.temp200hPaC)) : formatTemp(weather.temp200hPaC)}
                    </Text>
                  )}
                  <Text style={[styles.cloudLayerAlt, { color: theme.textMuted }]}>
                    ~12 000 m
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </GoldBorderCard>

      {/* ── 7. Accordion 4: Marées (Inspiré de Falak) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={20}
        angle="diagonal"
        innerBackgroundColor={theme.card}
        style={styles.accordionCard}
        onLayout={(e) => {
          tidesYRef.current = e.nativeEvent.layout.y;
          if (shouldScrollToTidesRef.current) {
            scrollRef?.current?.scrollTo({
              y: Math.max(0, e.nativeEvent.layout.y - 16),
              animated: true,
            });
          }
        }}
      >
        <Pressable
          style={[styles.accordionHeader, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={handleToggleTides}
        >
          <View style={[styles.accordionHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : '#EFF6FF' }]}>
              <MaterialCommunityIcons name="waves" size={18} color={isDark ? theme.gold : '#3B82F6'} />
            </View>
            <Text style={[styles.accordionTitle, { color: isDark ? '#f2e7d2' : theme.textPrimary }]}>
              {t.tidesTitle}
            </Text>
            <Text style={[styles.accordionValue, { color: isDark ? '#C5BEB3' : theme.textSecondary }]}>
              · {tides.stateLabel} · {t.tidalCoefficient} {isRTL ? toArabicDigits(tides.coefficient) : tides.coefficient}
            </Text>
          </View>
          <Ionicons
            name={tidesExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.textMuted}
          />
        </Pressable>

        {tidesExpanded && (
          <View style={styles.accordionBody}>
            {/* Falak-inspired tide header: type badge + state + relative index */}
            <View style={[styles.tideHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.tideBadge,
                  {
                    backgroundColor: isDark ? 'rgba(245,158,11,0.15)' : 'rgba(245,158,11,0.12)',
                    borderColor: 'rgba(245,158,11,0.3)',
                  },
                ]}
              >
                <View style={[styles.tideDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={[styles.tideBadgeText, { color: isDark ? '#FBBF24' : '#D97706' }]}>
                  {tides.typeLabel}
                </Text>
              </View>

              <View
                style={[
                  styles.tideStateBadge,
                  {
                    backgroundColor:
                      tides.state === 'rising'
                        ? isDark
                          ? 'rgba(16,185,129,0.15)'
                          : 'rgba(16,185,129,0.12)'
                        : isDark
                          ? 'rgba(56,189,248,0.15)'
                          : 'rgba(56,189,248,0.12)',
                    borderColor:
                      tides.state === 'rising'
                        ? 'rgba(16,185,129,0.3)'
                        : 'rgba(56,189,248,0.3)',
                  },
                ]}
              >
                <Feather
                  name={tides.state === 'rising' ? 'trending-up' : 'trending-down'}
                  size={12}
                  color={
                    tides.state === 'rising'
                      ? isDark
                        ? '#34D399'
                        : '#059669'
                      : isDark
                        ? '#38BDF8'
                        : '#0284C7'
                  }
                />
                <Text
                  style={[
                    styles.tideStateText,
                    {
                      color:
                        tides.state === 'rising'
                          ? isDark
                            ? '#34D399'
                            : '#059669'
                          : isDark
                            ? '#38BDF8'
                            : '#0284C7',
                    },
                  ]}
                >
                  {tides.stateLabel}
                </Text>
              </View>

              <View style={[styles.tideCoefWrap, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.tideCoefLabel, { color: theme.textMuted }]}>{t.tidalCoefficient}</Text>
                <Text style={[styles.tideCoefValue, { color: isDark ? '#FBBF24' : '#D97706' }]}>
                  {isRTL ? toArabicDigits(tides.coefficient) : tides.coefficient}
                </Text>
                <Text style={[styles.tideCoefScale, { color: theme.textMuted }]}>/120</Text>
              </View>
            </View>

            {/* Horizontal progress bar (Falak tidebar) */}
            <View
              style={[
                styles.tideBarTrack,
                { backgroundColor: isDark ? '#1E293B' : '#F1F5F9', borderColor: theme.cardBorder },
              ]}
            >
              <View
                style={[
                  styles.tideBarFill,
                  {
                    width: `${tides.fillPct}%`,
                    backgroundColor:
                      tides.coefficient >= 80
                        ? '#F59E0B'
                        : tides.coefficient >= 50
                          ? '#10B981'
                          : '#38BDF8',
                  },
                ]}
              />
            </View>

            {/* Next upcoming tide banner */}
            {tides.nextEvent && (
              <View
                style={[
                  styles.nextTideBanner,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                    borderColor: theme.cardBorder,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <View
                  style={[
                    styles.nextTideIconWrap,
                    {
                      backgroundColor:
                        tides.nextEvent.type === 'high'
                          ? isDark
                            ? 'rgba(16,185,129,0.2)'
                            : '#ECFDF5'
                          : isDark
                            ? 'rgba(56,189,248,0.2)'
                            : '#F0F9FF',
                    },
                  ]}
                >
                  <Ionicons
                    name={tides.nextEvent.type === 'high' ? 'arrow-up' : 'arrow-down'}
                    size={15}
                    color={tides.nextEvent.type === 'high' ? '#10B981' : '#0284C7'}
                  />
                </View>
                <View style={[styles.nextTideInfo, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.nextTideTitle, { color: theme.textPrimary }]}>
                    {tides.nextEvent.typeLabel} ({tides.nextEvent.dayLabel}) ·{' '}
                    <Text style={{ fontWeight: '800' }}>{tides.nextEvent.timeFormatted}</Text>
                  </Text>
                  <Text style={[styles.nextTideCountdown, { color: theme.emerald }]}>
                    {tides.nextEvent.countdownText}
                  </Text>
                </View>
              </View>
            )}

            {/* Two-column table: High Tides vs Low Tides */}
            <View style={[styles.tideColsGrid, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Column 1: Marées hautes */}
              <View
                style={[
                  styles.tideColCard,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
                    borderColor: theme.cardBorder,
                  },
                ]}
              >
                <View style={[styles.tideColHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="arrow-up" size={13} color="#10B981" />
                  <Text style={[styles.tideColTitle, { color: theme.textPrimary }]}>
                    {t.highTidesLabel}
                  </Text>
                </View>
                <View style={styles.tideList}>
                  {tides.highTides.length > 0 ? (
                    tides.highTides.map((ev, idx) => (
                      <View
                        key={`high-${idx}-${ev.time.getTime()}`}
                        style={[
                          styles.tideTimeRow,
                          idx > 0 && {
                            borderTopWidth: 1,
                            borderTopColor: isDark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(0,0,0,0.05)',
                          },
                          isRTL && { flexDirection: 'row-reverse' },
                        ]}
                      >
                        <Text style={[styles.tideDayTag, { color: theme.textMuted }]}>
                          {ev.dayLabel}
                        </Text>
                        <View
                          style={[
                            styles.tideTimePill,
                            ev.isNext && {
                              backgroundColor: isDark ? 'rgba(16,185,129,0.2)' : '#ECFDF5',
                              borderColor: '#10B981',
                              borderWidth: 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tideTimeText,
                              { color: ev.isNext ? '#10B981' : theme.textPrimary },
                            ]}
                          >
                            {ev.timeFormatted}
                          </Text>
                        </View>
                      </View>
                    ))
                  ) : (
                    <Text style={[styles.tideEmptyText, { color: theme.textMuted }]}>-</Text>
                  )}
                </View>
              </View>

              {/* Column 2: Marées basses */}
              <View
                style={[
                  styles.tideColCard,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
                    borderColor: theme.cardBorder,
                  },
                ]}
              >
                <View style={[styles.tideColHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="arrow-down" size={13} color="#0284C7" />
                  <Text style={[styles.tideColTitle, { color: theme.textPrimary }]}>
                    {t.lowTidesLabel}
                  </Text>
                </View>
                <View style={styles.tideList}>
                  {tides.lowTides.length > 0 ? (
                    tides.lowTides.map((ev, idx) => (
                      <View
                        key={`low-${idx}-${ev.time.getTime()}`}
                        style={[
                          styles.tideTimeRow,
                          idx > 0 && {
                            borderTopWidth: 1,
                            borderTopColor: isDark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(0,0,0,0.05)',
                          },
                          isRTL && { flexDirection: 'row-reverse' },
                        ]}
                      >
                        <Text style={[styles.tideDayTag, { color: theme.textMuted }]}>
                          {ev.dayLabel}
                        </Text>
                        <View
                          style={[
                            styles.tideTimePill,
                            ev.isNext && {
                              backgroundColor: isDark ? 'rgba(2,132,199,0.2)' : '#F0F9FF',
                              borderColor: '#0284C7',
                              borderWidth: 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tideTimeText,
                              { color: ev.isNext ? '#0284C7' : theme.textPrimary },
                            ]}
                          >
                            {ev.timeFormatted}
                          </Text>
                        </View>
                      </View>
                    ))
                  ) : (
                    <Text style={[styles.tideEmptyText, { color: theme.textMuted }]}>-</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Next spring tide date (Falak inspired) */}
            {tides.nextSpringFormatted && (
              <View
                style={[
                  styles.nextSpringRow,
                  { borderColor: theme.cardBorder },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <Ionicons name="sparkles-outline" size={14} color="#F59E0B" />
                <Text style={[styles.nextSpringLabel, { color: theme.textMuted }]}>
                  {t.nextSpringTide} :
                </Text>
                <Text style={[styles.nextSpringValue, { color: isDark ? '#FBBF24' : '#D97706' }]}>
                  {tides.nextSpringFormatted}{' '}
                  {tides.nextSpringTypeLabel ? `(${tides.nextSpringTypeLabel})` : ''}
                </Text>
              </View>
            )}

            {/* Honesty / Astronomical disclaimer note (Falak inspired) */}
            <View
              style={[
                styles.tideNoteRow,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                  borderColor: theme.cardBorder,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Ionicons
                name="information-circle-outline"
                size={15}
                color={theme.textMuted}
                style={{ marginTop: 1 }}
              />
              <Text
                style={[
                  styles.tideNoteText,
                  { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' },
                ]}
              >
                {t.tidesHonestyNote}
              </Text>
            </View>
          </View>
        )}
      </GoldBorderCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 0,
  },
  statusText: {
    marginHorizontal: 18,
    marginBottom: 5,
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
  },
  unavailableContent: {
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  heroPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    width: '100%',
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    flexShrink: 1,
  },
  heroPillText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  heroPillTime: {
    fontVariant: ['tabular-nums'],
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  heroCard: {
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    marginHorizontal: 16,
    marginTop: 0,
    borderWidth: 1,
    gap: 6,
  },
  heroCardContainer: {
    marginHorizontal: 16,
    marginTop: 0,
  },
  heroCardContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 6,
  },
  heroDivider: {
    height: 1,
    width: '100%',
    opacity: 0.6,
  },
  heroMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLeft: {
    flex: 1,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroTemp: {
    fontSize: 42,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingRight: 6,
  },
  descWrap: {
    flex: 1,
    gap: 3,
    justifyContent: 'center',
  },
  conditionText: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  feelsLikeText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  heroIconContainer: {
    width: 108,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroThermalRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 0,
  },
  heroThermalCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 10,
    gap: 2,
  },
  heroThermalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroThermalTitle: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  heroThermalVal: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  heroThermalSub: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  pressureGaugeWrap: {
    marginTop: 10,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  pressureBarTrack: {
    height: 8,
    borderRadius: 4,
    position: 'relative',
    overflow: 'visible',
    justifyContent: 'center',
  },
  standardPressureLine: {
    position: 'absolute',
    width: 2,
    height: 12,
    top: -2,
    backgroundColor: '#F59E0B',
    opacity: 0.8,
  },
  currentPressureCursor: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    top: -3,
    marginLeft: -7,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    zIndex: 3,
  },
  pressureScaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  pressureScaleText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  pressureCardsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  pressureMiniCard: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  miniCardLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    textAlign: 'center',
  },
  miniCardVal: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  miniCardSub: {
    fontSize: 8.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    textAlign: 'center',
  },
  cloudLayersCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginTop: 10,
    gap: 8,
  },
  cloudLayersTitle: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cloudLayersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cloudLayerItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  cloudLayerDivider: {
    width: 1,
    height: 38,
  },
  cloudLayerLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  cloudLayerVal: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  cloudLayerTemp: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    marginTop: 1,
  },
  cloudLayerAlt: {
    fontSize: 9,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 1,
  },
  humSpecialRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  humSpecialCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  humSpecialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  humSpecialTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  humSpecialVal: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  humSpecialSub: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  sectionWrap: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
    marginHorizontal: 18,
    marginBottom: 8,
  },
  hourlyList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  hourlyItem: {
    width: 68,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  hourlyTemp: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  hourlyRainContainer: {
    height: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hourlyRainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  hourlyRainBadge: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: '#38BDF8',
  },
  hourlyIconContainer: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourlyLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    marginTop: 2,
  },
  dailyList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dailyCard: {
    width: 90,
    minHeight: 142,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  dailyCardContent: {
    width: 90,
    minHeight: 142,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  dailyDay: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  dailyIconContainer: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyTempRange: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  dailyRainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 16,
    gap: 3,
  },
  dailyRainText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  dailyRainRowPlaceholder: {
    height: 16,
  },
  accordionCard: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  accordionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pressureAccordionHeaderLeft: {
    flex: 1,
    minWidth: 0,
  },
  pressureAccordionText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  pressureAccordionTitle: {
    flexShrink: 1,
  },
  accordionIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  accordionValue: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 10,
  },
  accordionSubtext: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  timelineList: {
    paddingVertical: 6,
    gap: 12,
  },
  timelineItem: {
    width: 52,
    alignItems: 'center',
    gap: 4,
  },
  timelineTopText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  timelineSubUnit: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 10.5,
  },
  progressTrack: {
    width: 6,
    height: 36,
    borderRadius: 3,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    marginVertical: 4,
  },
  progressFill: {
    width: '100%',
    borderRadius: 3,
  },
  tideHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  tideBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  tideDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tideBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tideStateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  tideStateText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tideCoefWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  tideCoefLabel: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  tideCoefValue: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  tideCoefScale: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  tideBarTrack: {
    height: 7,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 2,
    marginBottom: 8,
  },
  tideBarFill: {
    height: '100%',
    borderRadius: 999,
  },
  nextTideBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 2,
    marginBottom: 4,
  },
  nextTideIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextTideInfo: {
    flex: 1,
  },
  nextTideTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  nextTideCountdown: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginTop: 1,
  },
  tideColsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  tideColCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
  },
  tideColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  tideColTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  tideList: {
    gap: 2,
  },
  tideTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  tideDayTag: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  tideTimePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tideTimeText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  tideEmptyText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 8,
  },
  nextSpringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 1,
    flexWrap: 'wrap',
  },
  nextSpringLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  nextSpringValue: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tideNoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  tideNoteText: {
    flex: 1,
    fontFamily: 'Outfit_400Regular',
    fontSize: 10.5,
    lineHeight: 14,
    fontStyle: 'italic',
  },
});
