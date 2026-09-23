import React from 'react';
import { View, StyleSheet } from 'react-native';
import LottieView from 'lottie-react-native';

/* eslint-disable @typescript-eslint/no-require-imports */
const ANIM = {
  'clear-day': require('../../assets/weather-lottie/clear-day.json'),
  'clear-night': require('../../assets/weather-lottie/clear-night.json'),
  'mostly-clear-day': require('../../assets/weather-lottie/mostly-clear-day.json'),
  'mostly-clear-night': require('../../assets/weather-lottie/mostly-clear-night.json'),
  'partly-cloudy-day': require('../../assets/weather-lottie/partly-cloudy-day.json'),
  'partly-cloudy-night': require('../../assets/weather-lottie/partly-cloudy-night.json'),
  'overcast': require('../../assets/weather-lottie/overcast.json'),
  'overcast-day': require('../../assets/weather-lottie/overcast-day.json'),
  'overcast-night': require('../../assets/weather-lottie/overcast-night.json'),
  'drizzle': require('../../assets/weather-lottie/drizzle.json'),
  'rain': require('../../assets/weather-lottie/rain.json'),
  'overcast-day-rain': require('../../assets/weather-lottie/overcast-day-rain.json'),
  'overcast-night-rain': require('../../assets/weather-lottie/overcast-night-rain.json'),
  'partly-cloudy-day-rain': require('../../assets/weather-lottie/partly-cloudy-day-rain.json'),
  'partly-cloudy-night-rain': require('../../assets/weather-lottie/partly-cloudy-night-rain.json'),
  'sleet': require('../../assets/weather-lottie/sleet.json'),
  'snow': require('../../assets/weather-lottie/snow.json'),
  'fog-day': require('../../assets/weather-lottie/fog-day.json'),
  'fog-night': require('../../assets/weather-lottie/fog-night.json'),
  'dust-day': require('../../assets/weather-lottie/dust-day.json'),
  'dust-night': require('../../assets/weather-lottie/dust-night.json'),
  'thunderstorms-day': require('../../assets/weather-lottie/thunderstorms-day.json'),
  'thunderstorms-night': require('../../assets/weather-lottie/thunderstorms-night.json'),
  'thunderstorms-day-rain': require('../../assets/weather-lottie/thunderstorms-day-rain.json'),
  'thunderstorms-night-rain': require('../../assets/weather-lottie/thunderstorms-night-rain.json'),
  'thunderstorms-extreme-day': require('../../assets/weather-lottie/thunderstorms-extreme-day.json'),
  'thunderstorms-extreme-night': require('../../assets/weather-lottie/thunderstorms-extreme-night.json'),
  'not-available': require('../../assets/weather-lottie/not-available.json'),
} as const;
/* eslint-enable @typescript-eslint/no-require-imports */

type AnimKey = keyof typeof ANIM;

function resolveAnimKey(code: number, isDay: boolean): AnimKey {
  if (code >= 200 && code <= 232) {
    if (code === 212) return isDay ? 'thunderstorms-extreme-day' : 'thunderstorms-extreme-night';
    if (code === 210) return isDay ? 'thunderstorms-day' : 'thunderstorms-night';
    return isDay ? 'thunderstorms-day-rain' : 'thunderstorms-night-rain';
  }
  if (code >= 300 && code <= 321) return 'drizzle';
  if (code >= 502 && code <= 504) return isDay ? 'overcast-day-rain' : 'overcast-night-rain';
  if (code === 520 || code === 521) return isDay ? 'partly-cloudy-day-rain' : 'partly-cloudy-night-rain';
  if (code >= 500 && code <= 531) return 'rain';
  if (code === 611 || code === 612 || code === 613) return 'sleet';
  if (code >= 600 && code <= 622) return 'snow';
  if (code === 741 || code === 701) return isDay ? 'fog-day' : 'fog-night';
  if (code === 751 || code === 761) return isDay ? 'dust-day' : 'dust-night';
  if (code === 800) return isDay ? 'clear-day' : 'clear-night';
  if (code === 801) return isDay ? 'mostly-clear-day' : 'mostly-clear-night';
  if (code === 802) return isDay ? 'partly-cloudy-day' : 'partly-cloudy-night';
  if (code === 803) return 'overcast';
  if (code === 804) return isDay ? 'overcast-day' : 'overcast-night';
  return isDay ? 'clear-day' : 'clear-night';
}

export function WeatherLottie({
  conditionCode,
  isDay,
  size = 48,
}: {
  conditionCode: number;
  isDay: boolean;
  size?: number;
}) {
  const key = resolveAnimKey(conditionCode, isDay);
  const source = ANIM[key] || (isDay ? ANIM['clear-day'] : ANIM['clear-night']);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <LottieView
        source={source}
        autoPlay
        loop
        style={{ width: size, height: size }}
      />
    </View>
  );
}
