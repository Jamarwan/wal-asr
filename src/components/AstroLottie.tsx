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
} as const;

export interface AstroLottieProps {
  name: 'sunrise' | 'sunset' | 'moonrise' | 'moonset' | 'clear-day';
  size?: number;
  isDark?: boolean;
}

export function AstroLottie({ name, size = 24, isDark = false }: AstroLottieProps) {
  const darkKey = `${name}-dark` as keyof typeof ASTRO_LOTTIE;
  const assetKey = isDark && darkKey in ASTRO_LOTTIE ? darkKey : name;

  return (
    <View style={{ width: size, height: size }}>
      <LottieView
        source={ASTRO_LOTTIE[assetKey]}
        style={{ width: size, height: size }}
        autoPlay
        loop
        resizeMode="cover"
        renderMode={Platform.OS === 'android' ? 'HARDWARE' : 'AUTOMATIC'}
      />
    </View>
  );
}
