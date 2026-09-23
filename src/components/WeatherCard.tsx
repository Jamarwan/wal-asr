import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { CurrentWeather } from '../lib/weatherService';
import { WeatherLottieIcon } from './WeatherLottieIcon';

export function WeatherCard({ weather }: { weather: CurrentWeather }) {
  return (
    <View style={styles.card}>
      {/* Top Section : Température & Meteocons Lottie */}
      <View style={styles.topRow}>
        <View style={styles.tempLeft}>
          <Text style={styles.tempLarge}>{weather.tempC}°</Text>
          <Text style={styles.descText}>{weather.description}</Text>
          <Text style={styles.feelsLikeText}>Ressenti {weather.feelsLikeC}°</Text>

          <View style={styles.badgesRow}>
            <View style={styles.pillBadge}>
              <Feather name="droplet" size={12} color={Colors.cyan} />
              <Text style={styles.pillText}>{weather.humidity}% hum.</Text>
            </View>
            <View style={styles.pillBadge}>
              <Feather name="wind" size={12} color={Colors.emerald} />
              <Text style={styles.pillText}>{weather.windKph} km/h</Text>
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
          <Text style={styles.hourlyTitle}>PRÉVISIONS 24 HEURES</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
            {weather.hourly.map((h, i) => (
              <View key={i} style={styles.hourlyItem}>
                <Text style={styles.hourText}>{h.time}</Text>
                <WeatherLottieIcon
                  conditionCode={h.conditionCode}
                  isDay={h.isDay}
                  size={36}
                  loop={true}
                />
                <Text style={styles.hourTemp}>{h.tempC}°</Text>
                {h.pop != null && (
                  <Text style={styles.hourPrecip}>{h.pop}%</Text>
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
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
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
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
  },
  descText: {
    color: Colors.cyan,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  feelsLikeText: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardAlt,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 6,
  },
  pillText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  lottieWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 96,
    height: 96,
  },
  hourlySection: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  hourlyTitle: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  scroll: {
    flexDirection: 'row',
  },
  hourlyItem: {
    alignItems: 'center',
    marginRight: 16,
    minWidth: 44,
  },
  hourText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  hourTemp: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  hourPrecip: {
    color: Colors.cyan,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
});
