import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { CurrentWeather } from '../lib/weatherService';
import { WeatherLottieIcon } from './WeatherLottieIcon';

export interface WeatherSummaryCardProps {
  weather: CurrentWeather;
  onPressDetails?: () => void;
}

export function WeatherSummaryCard({ weather, onPressDetails }: WeatherSummaryCardProps) {
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* Top Header Row */}
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Ionicons name="partly-sunny-outline" size={13} color={theme.cyan} />
          <Text style={[styles.badgeText, { color: theme.textSecondary }]}>MÉTÉO ACTUELLE</Text>
        </View>

        {onPressDetails && (
          <TouchableOpacity
            style={styles.moreBtn}
            onPress={onPressDetails}
            activeOpacity={0.7}
          >
            <Text style={[styles.moreText, { color: theme.cyan }]}>Détails 24h</Text>
            <Feather name="chevron-right" size={14} color={theme.cyan} />
          </TouchableOpacity>
        )}
      </View>

      {/* Main Content Row */}
      <View style={styles.mainRow}>
        {/* Left: Temp & Descriptions */}
        <View style={styles.leftCol}>
          <View style={styles.tempRow}>
            <Text style={[styles.tempNumber, { color: theme.textPrimary }]}>{weather.tempC}°</Text>
            <View style={styles.descWrap}>
              <Text style={[styles.descTitle, { color: theme.cyan }]} numberOfLines={1}>
                {weather.description}
              </Text>
              <Text style={[styles.feelsLike, { color: theme.textMuted }]}>
                Ressenti {weather.feelsLikeC}°
              </Text>
            </View>
          </View>

          {/* Badges: Humidité & Vent */}
          <View style={styles.metricsRow}>
            <View style={[styles.metricPill, { backgroundColor: theme.cardAlt }]}>
              <Feather name="droplet" size={12} color={theme.cyan} />
              <Text style={[styles.metricText, { color: theme.textSecondary }]}>
                {weather.humidity}% hum.
              </Text>
            </View>

            <View style={[styles.metricPill, { backgroundColor: theme.cardAlt }]}>
              <Feather name="wind" size={12} color={theme.emerald} />
              <Text style={[styles.metricText, { color: theme.textSecondary }]}>
                {weather.windKph} km/h
              </Text>
            </View>
          </View>
        </View>

        {/* Right: Dynamic Animated Lottie Icon */}
        <View style={styles.iconWrap}>
          <WeatherLottieIcon
            conditionCode={weather.conditionCode}
            isDay={weather.isDay}
            size={76}
            loop={true}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 18,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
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
    fontWeight: '700',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftCol: {
    flex: 1,
    gap: 10,
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tempNumber: {
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1,
  },
  descWrap: {
    flex: 1,
    gap: 2,
  },
  descTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  feelsLike: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  metricText: {
    fontSize: 11,
    fontWeight: '600',
  },
  iconWrap: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
