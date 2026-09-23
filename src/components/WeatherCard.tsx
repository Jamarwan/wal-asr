import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { CurrentWeather } from '../lib/weatherService';
import { WeatherLottieIcon } from './WeatherLottieIcon';

function formatHourlyTime(raw: string, index: number): string {
  if (index === 0) return 'Maintenant';
  if (raw && raw.includes('T')) {
    const parts = raw.split('T')[1].split(':');
    return parts[0] + ':' + parts[1];
  }
  return raw;
}

export function WeatherCard({ weather }: { weather: CurrentWeather }) {
  const { theme, isDark } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* Top Section : Température & Meteocons Lottie */}
      <View style={styles.topRow}>
        <View style={styles.tempLeft}>
          <Text style={[styles.tempLarge, { color: theme.textPrimary }]}>{weather.tempC}°</Text>
          <Text style={[styles.descText, { color: theme.cyan }]}>{weather.description}</Text>
          <Text style={[styles.feelsLikeText, { color: theme.textMuted }]}>
            Ressenti {weather.feelsLikeC}°
          </Text>

          <View style={styles.badgesRow}>
            <View style={[styles.pillBadge, { backgroundColor: theme.cardAlt }]}>
              <Feather name="droplet" size={12} color={theme.cyan} />
              <Text style={[styles.pillText, { color: theme.textSecondary }]}>
                {weather.humidity}% hum.
              </Text>
            </View>
            <View style={[styles.pillBadge, { backgroundColor: theme.cardAlt }]}>
              <Feather name="wind" size={12} color={theme.emerald} />
              <Text style={[styles.pillText, { color: theme.textSecondary }]}>
                {weather.windKph} km/h
              </Text>
            </View>
          </View>
        </View>

        {/* Dynamic Meteocons Animated Icon (size 88) */}
        <View style={styles.lottieWrap}>
          <WeatherLottieIcon
            conditionCode={weather.conditionCode}
            isDay={weather.isDay}
            size={88}
            loop={true}
          />
        </View>
      </View>

      {/* Hourly forecast horizontal scroll */}
      {weather.hourly && weather.hourly.length > 0 && (
        <View style={styles.hourlySection}>
          <Text style={[styles.hourlyTitle, { color: theme.textMuted }]}>
            PRÉVISIONS 24 HEURES
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
            {weather.hourly.map((h, i) => (
              <View key={i} style={[styles.hourlyItem, { backgroundColor: theme.cardAlt }]}>
                <Text style={[styles.hourText, { color: i === 0 ? theme.emerald : theme.textSecondary }]}>
                  {formatHourlyTime(h.time, i)}
                </Text>
                <WeatherLottieIcon
                  conditionCode={h.conditionCode}
                  isDay={h.isDay}
                  size={36}
                  loop={true}
                />
                <Text style={[styles.hourTemp, { color: theme.textPrimary }]}>{h.tempC}°</Text>
                {h.pop != null && (
                  <Text style={[styles.hourPrecip, { color: theme.cyan }]}>{h.pop}%</Text>
                )}
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tempLeft: {
    flex: 1,
  },
  tempLarge: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
  },
  descText: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  feelsLikeText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  lottieWrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourlySection: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
  },
  hourlyTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  scroll: {
    flexDirection: 'row',
  },
  hourlyItem: {
    alignItems: 'center',
    marginRight: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    minWidth: 68,
  },
  hourText: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  hourTemp: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 6,
  },
  hourPrecip: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
});
