import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { CurrentWeather } from '../lib/weatherService';
import { EphemerisData, getSkyConditionRatingLabel, getSkyConditionSummary } from '../lib/ephemeris';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import { GoldBorderCard } from './GoldBorderCard';
import { SupportedLanguage, toArabicDigits, getTranslation, getWeatherConditionDesc } from '../lib/i18n/translations';

export interface WeatherSummaryCardProps {
  weather: CurrentWeather;
  ephem?: EphemerisData | null;
  onPressDetails?: () => void;
  language?: SupportedLanguage;
}

export function WeatherSummaryCard({
  weather,
  ephem,
  onPressDetails,
  language = 'fr',
}: WeatherSummaryCardProps) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;

  return (
    <View style={styles.card}>
      {/* Top Header Row */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={12}
          angle="diagonal"
          innerBackgroundColor={isDark ? '#0f4d44' : '#00798e'}
        >
          <View
            style={[
              styles.badge,
              {
                backgroundColor: 'transparent',
                borderWidth: 0,
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            <Ionicons name="partly-sunny-outline" size={13} color="#f2e7d2" />
            <Text style={[styles.badgeText, { color: '#f2e7d2' }]}>
              {isRTL ? 'الطقس الحالي' : language === 'en' ? 'CURRENT WEATHER' : 'MÉTÉO ACTUELLE'}
            </Text>
          </View>
        </GoldBorderCard>

        {onPressDetails && (
          <TouchableOpacity
            style={[styles.moreBtn, isRTL && { flexDirection: 'row-reverse' }]}
            onPress={onPressDetails}
            activeOpacity={0.7}
          >
            <Text style={[styles.moreText, { color: theme.cyan }]}>
              {t.details24h}
            </Text>
            <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={14} color={theme.gold} />
          </TouchableOpacity>
        )}
      </View>

      {/* Carte Unifiée Météo & Observation Céleste avec Contour Or Wal-Asr */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={18}
        angle="diagonal"
        innerBackgroundColor={theme.cardAlt}
        contentStyle={styles.weatherTileContent}
      >
        {/* ── A. Bloc Météo Temps Réel ── */}
        <View style={[styles.weatherHeroRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.weatherHeroLeft, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[styles.weatherTempRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.weatherHeroTemp, { color: theme.textPrimary }]}>
                {'\u200E'}{isRTL ? toArabicDigits(weather.tempC) : weather.tempC}°
              </Text>
              <View style={[styles.weatherDescWrap, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.weatherConditionText, { color: theme.cyan }]} numberOfLines={1}>
                  {getWeatherConditionDesc(weather.description || weather.conditionCode, language, weather.isDay)}
                </Text>
                <Text style={[styles.weatherFeelsLikeText, { color: theme.textMuted }]}>
                  {isRTL
                    ? `المحسوسة ${toArabicDigits(weather.feelsLikeC)}°\u200E`
                    : language === 'en'
                    ? `Feels like ${weather.feelsLikeC}°`
                    : `Ressenti ${weather.feelsLikeC}°`}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.weatherHeroIconContainer}>
            <WeatherLottieIcon
              conditionCode={weather.conditionCode}
              isDay={weather.isDay}
              size={76}
              loop={true}
              autoPlay={true}
            />
          </View>
        </View>

        {/* Badges météo accueil : Répartition propre et équilibrée à 100% de la largeur */}
        <View style={[styles.weatherMetricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Feather name="droplet" size={11} color={theme.cyan} />
            <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {isRTL ? `${toArabicDigits(weather.humidity)}٪` : `${weather.humidity}%`}
            </Text>
          </View>

          <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Feather name="wind" size={11} color={theme.emerald} />
            <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {isRTL ? `${toArabicDigits(weather.windKph)} كم/س` : `${weather.windKph} km/h`}
            </Text>
          </View>

          {((weather.visibilityM != null ? weather.visibilityM : 25000) > 0) && (
            <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Feather name="eye" size={11} color={theme.emeraldLight ?? theme.cyan} />
              <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {isRTL
                  ? `${toArabicDigits(Math.round((weather.visibilityM || 25000) / 1000))} كم`
                  : `${Math.round((weather.visibilityM || 25000) / 1000)} km`}
              </Text>
            </View>
          )}

          {weather.surfacePressureHpa != null && (
            <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="speedometer-outline" size={11} color={theme.gold} />
              <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {isRTL ? `${toArabicDigits(Math.round(weather.surfacePressureHpa))} هـ.ب` : `${Math.round(weather.surfacePressureHpa)} hPa`}
              </Text>
            </View>
          )}

          {weather.precipitationProbabilityPct != null && weather.precipitationProbabilityPct > 0 ? (
            <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="umbrella-outline" size={11} color={theme.cyan} />
              <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {isRTL ? `${toArabicDigits(weather.precipitationProbabilityPct)}٪` : `${weather.precipitationProbabilityPct}%`}
              </Text>
            </View>
          ) : weather.cloudCoverPct != null ? (
            <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="cloud-outline" size={11} color={theme.textMuted} />
              <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {isRTL ? `${toArabicDigits(weather.cloudCoverPct)}٪` : `${weather.cloudCoverPct}%`}
              </Text>
            </View>
          ) : null}
        </View>

        {/* ── B. Observation Céleste & Qualité Astronomique (Intégré avec séparateur) ── */}
        {ephem?.skyConditions && (
          <>
            <View style={[styles.cardDivider, { backgroundColor: theme.line }]} />

            <View style={[styles.skyConditionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.skyConditionTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View
                  style={[
                    styles.ratingDot,
                    {
                      backgroundColor:
                        ephem.skyConditions.rating === 'excellent'
                          ? '#10B981'
                          : ephem.skyConditions.rating === 'good'
                          ? '#06B6D4'
                          : ephem.skyConditions.rating === 'fair'
                          ? '#F59E0B'
                          : '#EF4444',
                    },
                  ]}
                />
                <Text style={[styles.skyConditionTitle, { color: theme.textPrimary }]}>
                  {isRTL
                    ? `الرصد الفلكي: ${getSkyConditionRatingLabel(ephem.skyConditions.rating, language)}`
                    : language === 'en'
                    ? `Sky observation: ${getSkyConditionRatingLabel(ephem.skyConditions.rating, language)}`
                    : `Observation céleste : ${getSkyConditionRatingLabel(ephem.skyConditions.rating, language)}`}
                </Text>
              </View>

              <Text style={[styles.skySummaryText, { color: theme.textSecondary }]}>
                {getSkyConditionSummary(ephem.skyConditions.score, language)}
              </Text>
            </View>

            {/* Métriques atmosphériques Saemundsson/Bennett & Seeing */}
            <View style={[styles.skyMetricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.skyMetricBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                <Feather name="activity" size={11} color={theme.emerald} />
                <Text style={[styles.skyMetricLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'انكسار الأفق:' : language === 'en' ? 'Horizon refr.:' : 'Réfraction horizon :'}
                </Text>
                <Text style={[styles.skyMetricValue, { color: theme.textPrimary }]}>
                  {isRTL ? `${toArabicDigits(ephem.horizonRefractionArcmin.toFixed(1))}'` : `${ephem.horizonRefractionArcmin.toFixed(1)}'`}
                </Text>
              </View>

              {ephem.moonAirmass != null && ephem.moonAirmass < 35 && (
                <View style={[styles.skyMetricBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Feather name="layers" size={11} color={theme.cyan} />
                  <Text style={[styles.skyMetricLabel, { color: theme.textMuted }]}>
                    {isRTL ? 'كتلة الهواء القمرية:' : language === 'en' ? 'Moon airmass:' : 'Masse d\'air Lune :'}
                  </Text>
                  <Text style={[styles.skyMetricValue, { color: theme.textPrimary }]}>
                    {isRTL ? `${toArabicDigits(ephem.moonAirmass.toFixed(1))}X` : `${ephem.moonAirmass.toFixed(1)}X`}
                  </Text>
                </View>
              )}

              <View style={[styles.skyMetricBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="sparkles-outline" size={11} color={theme.gold} />
                <Text style={[styles.skyMetricLabel, { color: theme.textMuted }]}>
                  Seeing:
                </Text>
                <Text style={[styles.skyMetricValue, { color: theme.textPrimary }]}>
                  ~{isRTL ? toArabicDigits(ephem.skyConditions.seeingArcsec.toFixed(1)) : ephem.skyConditions.seeingArcsec.toFixed(1)}"
                </Text>
              </View>
            </View>
          </>
        )}
      </GoldBorderCard>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 26,
    marginBottom: 0,
  },
  weatherTileContent: {
    padding: 16,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  moreText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  weatherHeroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  weatherHeroLeft: {
    flex: 1,
  },
  weatherTempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherHeroTemp: {
    fontSize: 38,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '900',
    letterSpacing: -1,
  },
  weatherDescWrap: {
    flex: 1,
    gap: 3,
    justifyContent: 'center',
  },
  weatherConditionText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  weatherFeelsLikeText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  weatherHeroIconContainer: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherMetricsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 8,
    marginBottom: 4,
  },
  weatherMetricPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 2,
    paddingVertical: 5,
    borderRadius: 8,
  },
  weatherMetricText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  cardDivider: {
    width: '100%',
    height: 1,
    marginVertical: 10,
  },
  skyConditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  skyConditionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  skyConditionTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  skySummaryText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  skyMetricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 2,
  },
  skyMetricBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  skyMetricLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  skyMetricValue: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
});

