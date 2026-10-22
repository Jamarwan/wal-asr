import React from 'react';
import { StyleSheet } from 'react-native';
import { BANNER_BG5_SVG_LIGHT } from '../assets/bannerBg5Svg';
import { KAABA_COORDINATES } from '../lib/compass/qiblaMath';
import { CurrentWeather } from '../lib/weatherService';
import DynamicBanner, { DYNAMIC_BANNER_HEIGHT } from './DynamicBanner';
import { GoldBorderCard } from './GoldBorderCard';

interface KaabaWeatherBannerProps {
  weather: CurrentWeather | null;
}

export function KaabaWeatherBanner({ weather }: KaabaWeatherBannerProps) {
  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={14}
      angle="horizontal"
      glow
      style={styles.frame}
      contentStyle={styles.frameContent}
    >
      <DynamicBanner
        lightXml={BANNER_BG5_SVG_LIGHT}
        lat={KAABA_COORDINATES.latitude}
        lon={KAABA_COORDINATES.longitude}
        weather={weather}
        style={styles.banner}
      />
    </GoldBorderCard>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'center',
    width: '100%',
    height: DYNAMIC_BANNER_HEIGHT + 3,
    marginTop: 10,
  },
  frameContent: {
    padding: 0,
  },
  banner: {
    width: '100%',
    height: DYNAMIC_BANNER_HEIGHT,
  },
});
