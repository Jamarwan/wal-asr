import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { CurrentWeather } from '../lib/weatherService';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import { SupportedLanguage, toArabicDigits, getTranslation, getWeatherConditionDesc } from '../lib/i18n/translations';

export interface WeatherSummaryCardProps {
  weather: CurrentWeather;
  onPressDetails?: () => void;
  language?: SupportedLanguage;
}

export function WeatherSummaryCard({ weather, onPressDetails, language = 'fr' }: WeatherSummaryCardProps) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* Top Header Row */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.badge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="partly-sunny-outline" size={13} color={theme.cyan} />
          <Text style={[styles.badgeText, { color: theme.textSecondary }]}>
            {isRTL ? 'الطقس الحالي' : language === 'en' ? 'CURRENT WEATHER' : 'MÉTÉO ACTUELLE'}
          </Text>
        </View>

        {onPressDetails && (
          <TouchableOpacity
            style={[styles.moreBtn, isRTL && { flexDirection: 'row-reverse' }]}
            onPress={onPressDetails}
            activeOpacity={0.7}
          >
            <Text style={[styles.moreText, { color: theme.cyan }]}>
              {t.details24h}
            </Text>
            <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={14} color={theme.cyan} />
          </TouchableOpacity>
        )}
      </View>

      {/* Main Content Row */}
      <View style={[styles.heroMainRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.heroLeft, isRTL && { alignItems: 'flex-end' }]}>
          <View style={[styles.tempRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.heroTemp, { color: theme.textPrimary }]}>
              {'\u200E'}{isRTL ? toArabicDigits(weather.tempC) : weather.tempC}°
            </Text>
            <View style={[styles.descWrap, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.conditionText, { color: theme.cyan }]} numberOfLines={1}>
                {getWeatherConditionDesc(weather.description || weather.conditionCode, language, weather.isDay)}
              </Text>
              <Text style={[styles.feelsLikeText, { color: theme.textMuted }]}>
                {isRTL
                  ? `المحسوسة ${toArabicDigits(weather.feelsLikeC)}°\u200E`
                  : language === 'en'
                    ? `Feels like ${weather.feelsLikeC}°`
                    : `Ressenti ${weather.feelsLikeC}°`}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.heroIconContainer}>
          <WeatherLottieIcon
            conditionCode={weather.conditionCode}
            isDay={weather.isDay}
            size={84}
            loop={true}
            autoPlay={true}
          />
        </View>
      </View>

      {/* Badges: Humidité, Vent & Pression Barométrique sur une seule ligne */}
      <View style={[styles.metricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.metricPill, { backgroundColor: theme.cardAlt }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Feather name="droplet" size={11} color={theme.cyan} />
          <Text style={[styles.metricText, { color: theme.textSecondary }]}>
            {isRTL ? `${toArabicDigits(weather.humidity)}٪` : `${weather.humidity}% hum.`}
          </Text>
        </View>

        <View style={[styles.metricPill, { backgroundColor: theme.cardAlt }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Feather name="wind" size={11} color={theme.emerald} />
          <Text style={[styles.metricText, { color: theme.textSecondary }]}>
            {isRTL ? `${toArabicDigits(weather.windKph)} كم/س` : `${weather.windKph} km/h`}
          </Text>
        </View>

        {weather.surfacePressureHpa != null && (
          <View style={[styles.metricPill, { backgroundColor: theme.cardAlt }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="speedometer-outline" size={11} color={theme.gold} />
            <Text style={[styles.metricText, { color: theme.textSecondary }]}>
              {isRTL ? `${toArabicDigits(Math.round(weather.surfacePressureHpa))} هـ.ب` : `${Math.round(weather.surfacePressureHpa)} hPa`}
            </Text>
          </View>
        )}

        {weather.cloudCoverPct != null && (
          <View style={[styles.metricPill, { backgroundColor: theme.cardAlt }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="cloud-outline" size={11} color={theme.textMuted} />
            <Text style={[styles.metricText, { color: theme.textSecondary }]}>
              {isRTL ? `${toArabicDigits(weather.cloudCoverPct)}٪` : `${weather.cloudCoverPct}%`}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 18,
    marginHorizontal: 16,
    marginTop: 10,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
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
  heroMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 0,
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
    fontWeight: '900',
    letterSpacing: -1,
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
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: 5,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 6.5,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  metricText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
});
