import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SupportedLanguage } from '../lib/i18n/translations';

// Opacité commune aux tuiles IR et aux calottes polaires pour garder les continents lisibles
const LAYER_OPACITY = 0.5;
const TILE_URL = 'https://realearth.ssec.wisc.edu/tiles/{product}/1/{x}/{y}.png';
const MERCATOR_LATITUDE_LIMIT = 85.05112878;
const POLAR_MARGIN_PERCENT = ((90 - MERCATOR_LATITUDE_LIMIT) / 180) * 100;
const MERCATOR_BAND_PERCENT = (MERCATOR_LATITUDE_LIMIT / 180) * 100;

const TILES = [
  { x: 0, y: 0, left: '0%', top: `${POLAR_MARGIN_PERCENT}%` },
  { x: 1, y: 0, left: '50%', top: `${POLAR_MARGIN_PERCENT}%` },
  { x: 0, y: 1, left: '0%', top: '50%' },
  { x: 1, y: 1, left: '50%', top: '50%' },
] as const;

type TileId = `${number}-${number}`;

export function GlobalSatelliteCloudLayer({ language = 'fr' }: { language?: SupportedLanguage }) {
  const [fallbackTiles, setFallbackTiles] = useState<Partial<Record<TileId, boolean>>>({});
  const [failedTiles, setFailedTiles] = useState<Partial<Record<TileId, boolean>>>({});
  const failedCount = TILES.filter((tile) => failedTiles[`${tile.x}-${tile.y}`]).length;

  return (
    <>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, styles.layer]}
      >
        {(['top', 'bottom'] as const).map((edge) => (
          <View
            key={`cap-${edge}`}
            style={[styles.polarCap, edge === 'top' ? { top: 0 } : { bottom: 0 }]}
          />
        ))}
        {TILES.map((tile) => {
          const tileId: TileId = `${tile.x}-${tile.y}`;
          const useFallback = fallbackTiles[tileId] === true;
          const product = useFallback ? 'globalir-avn' : 'globalir';

          return (
            <Image
              key={`${tileId}-${product}`}
              source={{
                uri: TILE_URL
                  .replace('{product}', product)
                  .replace('{x}', String(tile.x))
                  .replace('{y}', String(tile.y)),
              }}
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
              onLoad={() => {
                setFailedTiles((current) => {
                  if (!current[tileId]) return current;
                  const next = { ...current };
                  delete next[tileId];
                  return next;
                });
              }}
              onError={({ nativeEvent }) => {
                if (!useFallback) {
                  console.warn(
                    `[GlobalSatelliteCloudLayer] globalir 1/${tile.x}/${tile.y} failed: ${nativeEvent.error}; retrying globalir-avn`
                  );
                  setFallbackTiles((current) => ({ ...current, [tileId]: true }));
                  return;
                }

                console.warn(
                  `[GlobalSatelliteCloudLayer] globalir-avn 1/${tile.x}/${tile.y} failed: ${nativeEvent.error}`
                );
                setFailedTiles((current) => ({ ...current, [tileId]: true }));
              }}
            />
          );
        })}
      </View>
      {failedCount > 0 && (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFillObject, styles.statusLayer]}
        >
          <View style={styles.errorBadge}>
            <Text style={styles.errorText}>
              {language === 'ar'
                ? `تعذّر تحميل صور الأقمار الصناعية (${failedCount}/4)`
                : language === 'en'
                  ? `Satellite tiles unavailable (${failedCount}/4)`
                  : `Tuiles satellite indisponibles (${failedCount}/4)`}
            </Text>
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  layer: {
    zIndex: 1,
    elevation: 1,
  },
  statusLayer: {
    zIndex: 3,
    elevation: 3,
  },
  tile: {
    position: 'absolute',
    opacity: LAYER_OPACITY,
  },
  polarCap: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: `${POLAR_MARGIN_PERCENT}%`,
    backgroundColor: '#1E2538',
    opacity: LAYER_OPACITY,
  },
  errorBadge: {
    alignSelf: 'flex-start',
    top: 8,
    left: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#F2E7D2',
    backgroundColor: '#020617',
  },
  errorText: {
    color: '#F2E7D2',
    fontSize: 11,
    fontWeight: '700',
    includeFontPadding: false,
  },
});
