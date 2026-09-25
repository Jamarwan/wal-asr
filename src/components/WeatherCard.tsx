import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { CurrentWeather, HourlyWeather, DailyWeather } from '../lib/weatherService';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import { formatCoordinates } from '../lib/astronomyMetrics';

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

export interface WeatherCardProps {
  weather: CurrentWeather;
  scrollRef?: React.RefObject<ScrollView | null>;
  language?: SupportedLanguage;
  lat?: number;
  lon?: number;
  cityName?: string;
}

export function WeatherCard({
  weather,
  scrollRef,
  language = 'fr',
  lat,
  lon,
  cityName = 'Position actuelle',
}: WeatherCardProps) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dateStr = now.toLocaleDateString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
  });
  const timeStr = now.toLocaleTimeString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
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

  // Auto-scroll layout refs (exact YO implementation)
  const shouldScrollToHumidityRef = useRef(false);
  const shouldScrollToWindRef = useRef(false);
  const shouldScrollToPrecipRef = useRef(false);
  const humidityYRef = useRef<number>(0);
  const windYRef = useRef<number>(0);
  const precipYRef = useRef<number>(0);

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

  // Prepare humidity spline curve data
  const { humidityPoints, humLineD, humAreaD } = useMemo(() => {
    if (!weather.hourly || weather.hourly.length === 0) {
      return { humidityPoints: [], humLineD: '', humAreaD: '' };
    }
    const stepX = 58;
    const height = 44;
    const pts = weather.hourly.map((h, i) => {
      const hum = Math.min(100, Math.max(0, h.humidityPct));
      const y = height - (hum / 100.0) * (height - 8) - 4;
      return { x: i * stepX + 29, y };
    });
    const { lineD, areaD } = buildHumiditySpline(pts, height);
    return { humidityPoints: pts, humLineD: lineD, humAreaD: areaD };
  }, [weather.hourly]);

  return (
    <View style={styles.container}>
      {/* Top Observatory Time & Coordinates Bar */}
      <View style={[styles.observatoryBar, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={[styles.timeRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.obsDate, { color: theme.emerald }]}>{isRTL ? toArabicDigits(dateStr) : dateStr}</Text>
          <Text style={[styles.obsTime, { color: theme.emerald }]}>{isRTL ? toArabicDigits(timeStr) : timeStr}</Text>
        </View>
        <View style={[styles.coordRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="location-outline" size={13} color={theme.emerald} />
          <Text style={[styles.obsCoord, { color: theme.emeraldLight }]}>
            {displayCity} {coordStr ? `· ${isRTL ? formatDmsString(coordStr, true) : coordStr}` : ''}
          </Text>
        </View>
      </View>

      {/* ── 1. Current conditions hero block (Modale YO style) ── */}
      <View style={[styles.heroCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.heroLeft, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.heroMaintLabel, { color: theme.textMuted }]}>{isRTL ? 'الآن' : language === 'en' ? 'Now' : 'Maint.'}</Text>
          <View style={[styles.tempRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.heroTemp, { color: theme.textPrimary }]}>{'\u200E'}{isRTL ? toArabicDigits(weather.tempC) : weather.tempC}°</Text>
            <View style={styles.heroIconContainer}>
              <WeatherLottieIcon
                conditionCode={weather.conditionCode}
                isDay={weather.isDay}
                size={58}
                loop={true}
                autoPlay={true}
              />
            </View>
          </View>
        </View>

        <View style={[styles.heroRight, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.conditionText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {getWeatherConditionDesc(weather.description || weather.conditionCode, language, weather.isDay)}
          </Text>
          <Text style={[styles.feelsLikeText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {isRTL ? 'الحرارة المحسوسة :' : language === 'en' ? 'Feels like :' : 'Température ressentie :'} {'\u200E'}{isRTL ? toArabicDigits(weather.feelsLikeC) : weather.feelsLikeC}°
          </Text>
        </View>
      </View>

      {/* ── 2. 24h Hourly Forecast (Modale YO style) ── */}
      {weather.hourly && weather.hourly.length > 0 && (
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
            {weather.hourly.map((item: HourlyWeather, idx: number) => (
              <View
                key={`${item.time}-${idx}`}
                style={[
                  styles.hourlyItem,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  isRTL && { transform: [{ scaleX: -1 }] },
                ]}
              >
                <Text style={[styles.hourlyTemp, { color: theme.textPrimary }]}>
                  {'\u200E'}{isRTL ? toArabicDigits(item.tempC) : item.tempC}°
                </Text>

                <View style={styles.hourlyRainContainer}>
                  {item.precipitationProbabilityPct > 0 ? (
                    <Text style={styles.hourlyRainBadge}>
                      {isRTL ? `${toArabicDigits(item.precipitationProbabilityPct)}٪` : `${item.precipitationProbabilityPct}%`}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.hourlyIconContainer}>
                  <WeatherLottieIcon
                    conditionCode={item.conditionCode}
                    isDay={item.isDay}
                    size={36}
                    loop={true}
                    autoPlay={true}
                  />
                </View>

                <Text style={[styles.hourlyLabel, { color: idx === 0 ? theme.emerald : theme.textSecondary }]}>
                  {item.label === 'Maint.' ? (isRTL ? 'الآن' : language === 'en' ? 'Now' : 'Maint.') : (isRTL ? toArabicDigits(item.label) : item.label)}
                </Text>
              </View>
            ))}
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
            {weather.daily.map((item: DailyWeather, idx: number) => (
              <View
                key={`${item.date}-${idx}`}
                style={[
                  styles.dailyCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: idx === 0 ? theme.emerald : theme.cardBorder,
                  },
                  isRTL && { transform: [{ scaleX: -1 }] },
                ]}
              >
                <Text
                  style={[
                    styles.dailyDay,
                    { color: idx === 0 ? theme.emerald : theme.textSecondary },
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
                  {isRTL ? `\u200E${toArabicDigits(item.maxTempC)}° / \u200E${toArabicDigits(item.minTempC)}°` : `${item.maxTempC}° / ${item.minTempC}°`}
                </Text>

                {item.precipitationProbabilityPct > 0 && (
                  <View style={[styles.dailyRainRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Feather name="droplet" size={10} color={theme.cyan} />
                    <Text style={[styles.dailyRainText, { color: theme.cyan }]}>
                      {isRTL ? `${toArabicDigits(item.precipitationProbabilityPct)}٪` : `${item.precipitationProbabilityPct}%`}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── 4. Accordion 1: Précipitations (Auto-scroll YO) ── */}
      <View
        style={[styles.accordionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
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
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }]}>
              <Ionicons name="rainy-outline" size={18} color="#3B82F6" />
            </View>
            <Text style={[styles.accordionTitle, { color: theme.textPrimary }]}>
              {isRTL ? 'الأمطار والهطول' : language === 'en' ? 'Precipitation' : 'Précipitations'}
            </Text>
            {weather.precipitationProbabilityPct != null && (
              <Text style={[styles.accordionValue, { color: theme.textSecondary }]}>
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
              {isRTL ? 'الكمية المتوقعة :' : language === 'en' ? 'Expected level :' : 'Niveau prévu :'} {weather.precipitationMm > 0 ? `${isRTL ? toArabicDigits(weather.precipitationMm.toFixed(1)) : weather.precipitationMm.toFixed(1)} ${isRTL ? 'ملم' : 'mm'}` : isRTL ? '٠٫٠ ملم' : '0,0 mm'}
            </Text>

            {weather.hourly && weather.hourly.length > 0 && (
              <ScrollView
                ref={precipScrollRef}
                horizontal
                nestedScrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                contentContainerStyle={styles.timelineList}
              >
                {weather.hourly.map((h: HourlyWeather, i: number) => (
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
      </View>

      {/* ── 5. Accordion 2: Vent (Auto-scroll YO) ── */}
      <View
        style={[styles.accordionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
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
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? '#1E293B' : '#F0FDF4' }]}>
              <Ionicons name="navigate-outline" size={18} color="#38BDF8" />
            </View>
            <Text style={[styles.accordionTitle, { color: theme.textPrimary }]}>
              {isRTL ? 'الرياح' : language === 'en' ? 'Wind' : 'Vent'}
            </Text>
            <Text style={[styles.accordionValue, { color: theme.textSecondary }]}>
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
              {isRTL ? 'السرعة المقاسة :' : language === 'en' ? 'Measured speed :' : 'Vitesse mesurée :'} {isRTL ? `${toArabicDigits(weather.windKph)} كم/س` : `${weather.windKph} km/h`} · {getWindDirectionText(weather.windDirectionDeg, 'long', language)} ({getWindDirectionText(weather.windDirectionDeg, 'short', language)})
            </Text>

            {weather.hourly && weather.hourly.length > 0 && (
              <ScrollView
                ref={windScrollRef}
                horizontal
                nestedScrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                style={isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                contentContainerStyle={styles.timelineList}
              >
                {weather.hourly.map((h: HourlyWeather, i: number) => (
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
      </View>

      {/* ── 6. Accordion 3: Humidité (Auto-scroll & Spline YO) ── */}
      <View
        style={[styles.accordionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder, marginBottom: 20 }]}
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
            <View style={[styles.accordionIconCircle, { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }]}>
              <Ionicons name="water-outline" size={18} color="#3B82F6" />
            </View>
            <Text style={[styles.accordionTitle, { color: theme.textPrimary }]}>
              {isRTL ? 'الرطوبة النسبية' : language === 'en' ? 'Humidity' : 'Humidité'}
            </Text>
            <Text style={[styles.accordionValue, { color: theme.textSecondary }]}>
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
              {isRTL ? 'الرطوبة المقاسة :' : language === 'en' ? 'Measured relative humidity :' : 'Humidité relative mesurée :'} {isRTL ? `${toArabicDigits(weather.humidity)}٪` : `${weather.humidity}%`}
            </Text>

            {weather.hourly && weather.hourly.length > 0 && (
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
                    {weather.hourly.map((h: HourlyWeather, i: number) => (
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
                    width={weather.hourly.length * 58}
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
                    {weather.hourly.map((h: HourlyWeather, i: number) => (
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
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 24,
  },
  observatoryBar: {
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    marginHorizontal: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  obsDate: {
    fontSize: 14,
    fontWeight: '700',
  },
  obsTime: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  coordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  obsCoord: {
    fontSize: 11,
    fontWeight: '600',
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLeft: {
    flex: 1,
  },
  heroMaintLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroTemp: {
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
  },
  heroIconContainer: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRight: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 4,
  },
  conditionText: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'right',
  },
  feelsLikeText: {
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'right',
  },
  sectionWrap: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 11,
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
    fontWeight: '800',
  },
  hourlyRainContainer: {
    height: 14,
    justifyContent: 'center',
  },
  hourlyRainBadge: {
    fontSize: 10,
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
    fontWeight: '600',
    marginTop: 2,
  },
  dailyList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dailyCard: {
    width: 90,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  dailyDay: {
    fontSize: 12,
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
    fontWeight: '700',
  },
  dailyRainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dailyRainText: {
    fontSize: 10,
    fontWeight: '700',
  },
  accordionCard: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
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
  accordionIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  accordionValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  accordionBody: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 10,
  },
  accordionSubtext: {
    fontSize: 12,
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
    fontWeight: '600',
  },
  timelineSubUnit: {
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
});
