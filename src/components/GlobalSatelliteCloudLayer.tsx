import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const TILE_URL = 'https://realearth.ssec.wisc.edu/tiles/globalir/{z}/{x}/{y}.png';
const MERCATOR_LATITUDE_LIMIT = 85.05112878;
const POLAR_MARGIN_PERCENT = ((90 - MERCATOR_LATITUDE_LIMIT) / 180) * 100;
const MERCATOR_BAND_PERCENT = (MERCATOR_LATITUDE_LIMIT / 180) * 100;

const TILES = [
  { x: 0, y: 0, left: '0%', top: `${POLAR_MARGIN_PERCENT}%` },
  { x: 1, y: 0, left: '50%', top: `${POLAR_MARGIN_PERCENT}%` },
  { x: 0, y: 1, left: '0%', top: '50%' },
  { x: 1, y: 1, left: '50%', top: '50%' },
] as const;

export function GlobalSatelliteCloudLayer() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
      {TILES.map((tile) => (
        <Image
          key={`${tile.x}-${tile.y}`}
          source={{ uri: TILE_URL.replace('{z}', '1').replace('{x}', String(tile.x)).replace('{y}', String(tile.y)) }}
          style={[
            styles.tile,
            {
              left: tile.left,
              top: tile.top,
              width: '50%',
              height: `${MERCATOR_BAND_PERCENT}%`,
            },
          ]}
          resizeMode="stretch"
          onError={({ nativeEvent }) => {
            console.warn(
              `[GlobalSatelliteCloudLayer] RealEarth tile 1/${tile.x}/${tile.y} failed: ${nativeEvent.error}`
            );
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    position: 'absolute',
    opacity: 0.65,
  },
});
