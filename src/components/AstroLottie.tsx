import React from 'react';
import { View, Platform } from 'react-native';
import LottieView from 'lottie-react-native';

const ASTRO_LOTTIE = {
  sunrise: require('../../assets/weather-lottie/sunrise.json'),
  'sunrise-dark': require('../../assets/weather-lottie/sunrise-dark.json'),
  sunset: require('../../assets/weather-lottie/sunset.json'),
  'sunset-dark': require('../../assets/weather-lottie/sunset-dark.json'),
  moonrise: require('../../assets/weather-lottie/moonrise.json'),
  'moonrise-dark': require('../../assets/weather-lottie/moonrise-dark.json'),
  moonset: require('../../assets/weather-lottie/moonset.json'),
  'moonset-dark': require('../../assets/weather-lottie/moonset-dark.json'),
  'clear-day': require('../../assets/weather-lottie/clear-day.json'),
  'clear-night': require('../../assets/weather-lottie/clear-night.json'),
  'mostly-clear-day': require('../../assets/weather-lottie/mostly-clear-day.json'),
  'mostly-clear-day-dark': require('../../assets/weather-lottie/mostly-clear-day.json'),
} as const;

export type AstroLottieName = keyof typeof ASTRO_LOTTIE;

export interface AstroLottieProps {
  name: 'sunrise' | 'sunset' | 'moonrise' | 'moonset' | 'clear-day' | 'clear-night' | 'mostly-clear-day';
  size?: number;
  isDark?: boolean;
}

export function AstroLottie({ name, size = 24, isDark = false }: AstroLottieProps) {
  const darkKey = `${name}-dark` as keyof typeof ASTRO_LOTTIE;
  const assetKey = isDark && darkKey in ASTRO_LOTTIE ? darkKey : name;
  const source = ASTRO_LOTTIE[assetKey] || ASTRO_LOTTIE[name] || ASTRO_LOTTIE['clear-day'];

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <LottieView
        source={source}
        style={{ width: size, height: size }}
        autoPlay
        loop
        resizeMode="contain"
        renderMode={Platform.OS === 'android' ? 'HARDWARE' : 'AUTOMATIC'}
      />
    </View>
  );
}
