import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { CurrentWeather, TemperatureUnit, convertTemperature, formatTemperature } from '../lib/weatherService';
import { EphemerisData, getSkyConditionRatingLabel, getSkyConditionSummary, getTransparencyLabel } from '../lib/ephemeris';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import MoonPhaseIcon from './MoonPhaseIcon';
import { GoldBorderCard } from './GoldBorderCard';
import { SupportedLanguage, toArabicDigits, getTranslation, getWeatherConditionDesc } from '../lib/i18n/translations';
import { getDewPointComfortText } from './WeatherCard';

// Code pour lequel la nuit est 100% dégagée : on affiche la vraie phase de la Lune (800).
// Les nuits peu nuageuses (801) ou couvertes (802+) affichent l'animation Lottie correspondante.
const CLEAR_NIGHT_CODES = [800];

export interface WeatherSummaryCardProps {
  weather: CurrentWeather;
  ephem?: EphemerisData | null;
  lat?: number;
  lon?: number;
  onPressDetails?: () => void;
  language?: SupportedLanguage;
  temperatureUnit?: TemperatureUnit;
}

export function WeatherSummaryCard({
  weather,
  ephem,
  lat,
  lon,
  onPressDetails,
  language = 'fr',
  temperatureUnit = 'C',
}: WeatherSummaryCardProps) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;
  const formatTemp = (valueC: number) => formatTemperature(valueC, temperatureUnit);
  const showMoonPhase = !weather.isDay && CLEAR_NIGHT_CODES.includes(weather.conditionCode);

  if (weather.isSimulated) {
    return (
      <View style={styles.card}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          contentStyle={styles.unavailableContent}
        >
          <Text style={[styles.weatherConditionText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.weatherUnavailable}
          </Text>
          {weather.isStale && (
            <Text style={[styles.weatherFeelsLikeText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.weatherStale}
            </Text>
          )}
        </GoldBorderCard>
      </View>
    );
  }

  const todayForecast = weather.daily?.[0];
  const hasDailyRange = todayForecast
    && Number.isFinite(todayForecast.minTempC)
    && Number.isFinite(todayForecast.maxTempC);
  const actualMin = hasDailyRange
    ? Math.round(Math.min(todayForecast.minTempC, todayForecast.maxTempC))
    : undefined;
  const actualMax = hasDailyRange
    ? Math.round(Math.max(todayForecast.minTempC, todayForecast.maxTempC))
    : undefined;

  const todayMinMaxText = actualMin != null && actualMax != null
    ? isRTL
      ? `اليوم \u200E${toArabicDigits(formatTemp(actualMin))}\u200E / \u200E${toArabicDigits(formatTemp(actualMax))}\u200E`
      : language === 'en'
      ? `Today ${formatTemp(actualMin)} / ${formatTemp(actualMax)}`
      : `Auj. ${formatTemp(actualMin)} / ${formatTemp(actualMax)}`
    : null;

  return (
    <View style={styles.card}>
      {/* Top Header Row */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={12}
          angle="diagonal"
          innerBackgroundColor={theme.badgeBg}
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
            <Ionicons name="partly-sunny-outline" size={13} color={theme.sectionBadgeIcon} />
            <Text style={[styles.badgeText, { color: theme.sectionBadgeText }]}>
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
      {weather.isStale && (
        <Text style={[styles.statusText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {t.weatherStale}
        </Text>
      )}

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
                {'\u200E'}{isRTL ? toArabicDigits(formatTemp(weather.tempC)) : formatTemp(weather.tempC)}
              </Text>
              <View style={[styles.weatherDescWrap, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.weatherConditionText, { color: theme.cyan }]} numberOfLines={1}>
                  {getWeatherConditionDesc(weather.description || weather.conditionCode, language, weather.isDay)}
                </Text>
                <Text style={[styles.weatherFeelsLikeText, { color: theme.textMuted }]}>
                  {isRTL
                    ? `المحسوسة ${toArabicDigits(Math.round(convertTemperature(weather.feelsLikeC, temperatureUnit)))}°\u200E`
                    : language === 'en'
                      ? `Feels like ${formatTemp(weather.feelsLikeC)}`
                      : `Ressenti ${formatTemp(weather.feelsLikeC)}`}
                </Text>
                {todayMinMaxText ? (
                  <Text style={[styles.weatherMinMaxText, { color: theme.textMuted }]}>
                    {todayMinMaxText}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.weatherHeroIconContainer}>
            {showMoonPhase ? (
              // Nuit dégagée : Lune dessinée avec sa vraie phase et son inclinaison exacte dans le ciel local
              <MoonPhaseIcon
                size={76}
                lat={weather.lat ?? lat}
                lon={weather.lon ?? lon}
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
          ) : weather.cloudCoverPct != null && weather.cloudCoverPct >= 0 ? (
            <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="cloud-outline" size={11} color={theme.textMuted} />
              <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {isRTL ? `${toArabicDigits(weather.cloudCoverPct)}٪` : `${weather.cloudCoverPct}%`}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Ligne thermique spécialisée accueil : Point de rosée & Température du sol */}
        {(weather.dewPointC != null || weather.soilTemp0cmC != null) && (
          <View style={[styles.thermalMetricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {weather.dewPointC != null && (
              <View style={[styles.thermalMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                <View style={[styles.thermalMetricHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="water" size={12} color={isDark ? theme.gold : '#0284C7'} />
                  <Text style={[styles.thermalMetricTitle, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {isRTL ? 'نقطة الندى' : language === 'en' ? 'Dew Point' : 'Point de rosée'}
                  </Text>
                </View>
                <Text style={[styles.thermalMetricVal, { color: theme.textPrimary }]} numberOfLines={1}>
                  {isRTL ? toArabicDigits(formatTemp(weather.dewPointC)) : formatTemp(weather.dewPointC)}
                </Text>
                <Text style={[styles.thermalMetricSub, { color: isDark ? theme.emeraldLight : theme.emerald, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={2}>
                  {getDewPointComfortText(weather.dewPointC, language, isRTL)}
                </Text>
              </View>
            )}

            {weather.soilTemp0cmC != null && (
              <View style={[styles.thermalMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                <View style={[styles.thermalMetricHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="thermometer-outline" size={12} color={isDark ? theme.gold : '#EA580C'} />
                  <Text style={[styles.thermalMetricTitle, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {isRTL ? 'حرارة سطح الأرض' : language === 'en' ? 'Soil Surface' : 'Surface du sol'}
                  </Text>
                </View>
                <Text style={[styles.thermalMetricVal, { color: theme.textPrimary }]} numberOfLines={1}>
                  {isRTL ? toArabicDigits(formatTemp(weather.soilTemp0cmC)) : formatTemp(weather.soilTemp0cmC)}
                </Text>
                <Text style={[styles.thermalMetricSub, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={2}>
                  {isRTL ? 'على عمق ٠ سم' : language === 'en' ? 'At 0 cm depth' : 'À 0 cm de profondeur'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ── B. Observation Céleste & Qualité Astronomique (Intégré avec séparateur) ── */}
        {ephem?.skyConditions && (() => {
          const rating = ephem.skyConditions.rating;
          const ratingColor =
            rating === 'excellent'
              ? '#10B981'
              : rating === 'good'
                ? '#06B6D4'
                : rating === 'fair'
                  ? '#F59E0B'
                  : '#EF4444';

          const isMoonVisible = ephem.moonAirmass != null && ephem.moonAirmass < 35;

          return (
            <>
              <View style={[styles.cardDivider, { backgroundColor: theme.line }]} />

              {/* En-tête Observation : Titre & résumé à gauche, Badge de qualité à droite */}
              <View style={[styles.skyConditionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.skyTitleBlock, isRTL && { alignItems: 'flex-end' }]}>
                  <View style={[styles.skyConditionTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={[styles.ratingDot, { backgroundColor: ratingColor }]} />
                    <Text style={[styles.skyConditionTitle, { color: theme.textPrimary }]}>
                      {isRTL
                        ? 'ظروف الرصد'
                        : language === 'en'
                          ? 'Observing conditions'
                          : 'Conditions d’observation'}
                    </Text>
                  </View>
                  <Text style={[styles.skySummaryText, { color: theme.textSecondary }]}>
                    {getSkyConditionSummary(ephem.skyConditions.score, language, ephem.skyConditions)}
                  </Text>
                </View>

                {/* Badge pastille info harmonisée selon le mode clair / sombre */}
                <View
                  style={[
                    styles.ratingBadge,
                    {
                      backgroundColor: isDark ? theme.emeraldTint : theme.emeraldMuted,
                      borderColor: theme.emerald,
                    },
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  <Text style={[styles.ratingBadgeText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                    {getSkyConditionRatingLabel(rating, language)}
                  </Text>
                </View>
              </View>

              {/* Grille équilibrée à 3 cartes atmosphériques (100% de la largeur, flex: 1) */}
              <View style={[styles.skyMetricsGrid, isRTL && { flexDirection: 'row-reverse' }]}>
                {/* Carte 1 : Réfraction atmosphérique à l'horizon */}
                <View style={[styles.skyMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.skyMetricCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Feather name="activity" size={11} color={theme.emerald} />
                    <Text style={[styles.skyMetricCardLabel, { color: theme.textMuted }]} numberOfLines={1}>
                      {isRTL ? 'الانكسار' : language === 'en' ? 'Refraction' : 'Réfraction'}
                    </Text>
                  </View>
                  <Text style={[styles.skyMetricCardValue, { color: theme.textPrimary }]} numberOfLines={1}>
                    {isRTL ? `${toArabicDigits(ephem.horizonRefractionArcmin.toFixed(1))}'` : `${ephem.horizonRefractionArcmin.toFixed(1)}'`}
                  </Text>
                </View>

                {/* Carte 2 : Masse d'air lunaire ou Transparence */}
                <View style={[styles.skyMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.skyMetricCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Feather name={isMoonVisible ? "layers" : "eye"} size={11} color={theme.cyan} />
                    <Text style={[styles.skyMetricCardLabel, { color: theme.textMuted }]} numberOfLines={1}>
                      {isMoonVisible
                        ? (isRTL ? 'كتلة القمر' : language === 'en' ? 'Moon airmass' : 'Masse Lune')
                        : (isRTL ? 'الشفافية' : language === 'en' ? 'Transparency' : 'Transparence')}
                    </Text>
                  </View>
                  <Text style={[styles.skyMetricCardValue, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                    {isMoonVisible
                      ? (isRTL ? `${toArabicDigits(ephem.moonAirmass.toFixed(1))}X` : `${ephem.moonAirmass.toFixed(1)}X`)
                      : getTransparencyLabel(ephem.skyConditions.transparency || '', language)}
                  </Text>
                </View>

                {/* Carte 3 : Seeing / Turbulence atmosphérique */}
                <View style={[styles.skyMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.skyMetricCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="sparkles-outline" size={11} color={theme.gold} />
                    <Text style={[styles.skyMetricCardLabel, { color: theme.textMuted }]} numberOfLines={1}>
                      Seeing
                    </Text>
                  </View>
                  <Text style={[styles.skyMetricCardValue, { color: theme.textPrimary }]} numberOfLines={1}>
                    ~{isRTL ? toArabicDigits(ephem.skyConditions.seeingArcsec.toFixed(1)) : ephem.skyConditions.seeingArcsec.toFixed(1)}"
                  </Text>
                </View>
              </View>
              <Text
                style={{
                  color: theme.textMuted,
                  fontSize: 9,
                  lineHeight: 13,
                  marginTop: 6,
                  textAlign: isRTL ? 'right' : 'left',
                }}
              >
                {isRTL
                  ? 'تقدير يستند إلى بيانات الطقس ونموذج، وليس قياسًا مباشرًا للسماء.'
                  : language === 'en'
                    ? 'Estimate based on weather data and a model, not a direct measurement of the sky.'
                    : 'Estimation basée sur les données météo et un modèle, pas une mesure directe du ciel.'}
              </Text>
            </>
          );
        })()}
      </GoldBorderCard>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 0,
  },
  statusText: {
    marginHorizontal: 4,
    marginBottom: 5,
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
  },
  unavailableContent: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  weatherTileContent: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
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
    justifyContent: 'center',
  },
  weatherTempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherHeroTemp: {
    fontSize: 38,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingRight: 6,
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
  weatherMinMaxText: {
    fontSize: 11.5,
    lineHeight: 15,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  weatherHeroIconContainer: {
    width: 108,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherMetricsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 4,
    marginBottom: 2,
  },
  weatherMetricPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 2,
    paddingVertical: 4.5,
    borderRadius: 8,
  },
  weatherMetricText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  thermalMetricsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
    marginBottom: 2,
  },
  thermalMetricCard: {
    flex: 1,
    minWidth: 0,
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  thermalMetricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 0,
  },
  thermalMetricTitle: {
    flexShrink: 1,
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  thermalMetricVal: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0,
  },
  thermalMetricSub: {
    fontSize: 9,
    lineHeight: 12,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  cardDivider: {
    width: '100%',
    height: 1,
    marginVertical: 4,
  },
  skyConditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    marginTop: 0,
  },
  skyTitleBlock: {
    flex: 1,
    gap: 2,
  },
  skyConditionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  skyConditionTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  skySummaryText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginLeft: 13,
  },
  ratingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  skyMetricsGrid: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 3,
  },
  skyMetricCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1,
    gap: 2,
  },
  skyMetricCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  skyMetricCardLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  skyMetricCardValue: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
});
