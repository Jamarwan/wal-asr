import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { CurrentWeather } from '../lib/weatherService';
import { WeatherLottie } from './WeatherLottie';

export function WeatherCard({ weather }: { weather: CurrentWeather }) {
  return (
    <View style={styles.card}>
      {/* Top Section : Température & Lottie */}
      <View style={styles.topRow}>
        <View style={styles.tempLeft}>
          <Text style={styles.tempLarge}>{weather.tempC}°</Text>
          <Text style={styles.descText}>{weather.description}</Text>
          <Text style={styles.feelsLikeText}>Ressenti {weather.feelsLikeC}°</Text>
        </View>

        <View style={styles.lottieWrap}>
          <WeatherLottie
            conditionCode={weather.conditionCode}
            isDay={weather.isDay}
            size={76}
          />
        </View>
      </View>

      {/* Mini Stat Badges */}
      <View style={styles.metricsRow}>
        <View style={styles.metricPill}>
          <Feather name="droplet" size={12} color={Colors.cyan} />
          <Text style={styles.metricText}>{weather.humidity}% hum.</Text>
        </View>
        <View style={styles.metricPill}>
          <Feather name="wind" size={12} color={Colors.emerald} />
          <Text style={styles.metricText}>{weather.windKph} km/h</Text>
        </View>
      </View>

      {/* 24-Hour Forecast Scroll */}
      {weather.hourly && weather.hourly.length > 0 && (
        <View style={styles.forecastContainer}>
          <Text style={styles.forecastTitle}>PRÉVISIONS 24 HEURES</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyList}>
            {weather.hourly.map((h, i) => (
              <View key={i} style={styles.hourlyItem}>
                <Text style={styles.hourText}>{h.hourLabel}</Text>
                <View style={styles.hourlyIconBox}>
                  <WeatherLottie conditionCode={h.conditionCode} isDay={h.isDay} size={32} />
                </View>
                <Text style={styles.hourTemp}>{h.tempC}°</Text>
                {h.pop > 0 && (
                  <Text style={styles.hourRain}>{h.pop}%</Text>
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
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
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
    color: Colors.textPrimary,
    fontSize: 42,
    fontWeight: '800',
    lineHeight: 46,
  },
  descText: {
    color: Colors.cyan,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  feelsLikeText: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  lottieWrap: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.cardAlt,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  metricText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  forecastContainer: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    paddingTop: 12,
  },
  forecastTitle: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },
  hourlyList: {
    gap: 12,
  },
  hourlyItem: {
    alignItems: 'center',
    width: 48,
  },
  hourText: {
    color: Colors.textMuted,
    fontSize: 11,
    marginBottom: 6,
  },
  hourlyIconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  hourTemp: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  hourRain: {
    color: Colors.cyan,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
});
