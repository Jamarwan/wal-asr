import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  PanResponder,
  Animated,
  Easing,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GoldBorderCard, WALASR_GOLD_PALETTE } from './GoldBorderCard';
import { DarkColors } from '../theme/colors';
import { formatHighPrecisionCoordinates } from '../lib/astronomyMetrics';

interface WalAsrLocationMapProps {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  altitude?: number | null;
  locationName?: string;
  isDark?: boolean;
  height?: number;
  onCoordinatesChange?: (lat: number, lng: number) => void;
  isRTL?: boolean;
}

const TILE_SIZE = 256;

// Convert Latitude / Longitude to global Mercator pixel coordinates
function projectLatLngToPixels(lat: number, lng: number, zoom: number) {
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clampedSinLat = Math.max(-0.9999, Math.min(0.9999, sinLat));
  const scale = 256 * Math.pow(2, zoom);

  const x = scale * ((lng + 180) / 360);
  const y = scale * (0.5 - Math.log((1 + clampedSinLat) / (1 - clampedSinLat)) / (4 * Math.PI));
  return { x, y };
}

// Convert global Mercator pixel coordinates back to Lat/Lng
function unprojectPixelsToLatLng(px: number, py: number, zoom: number) {
  const scale = 256 * Math.pow(2, zoom);
  const lng = (px / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * py) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return {
    latitude: Math.max(-85.0511, Math.min(85.0511, lat)),
    longitude: Math.max(-180, Math.min(180, lng)),
  };
}

export const WalAsrLocationMap: React.FC<WalAsrLocationMapProps> = ({
  latitude,
  longitude,
  accuracy,
  altitude,
  locationName,
  isDark = true,
  height = 290,
  isRTL = false,
}) => {
  const [zoom, setZoom] = useState<number>(14);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 340,
    height,
  });

  // Pan offset relative to the original center
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const panOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  panOffsetRef.current = panOffset;

  // Radar pulse animation
  const pulseAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulseAnim]);

  // Handle dimensions layout
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w > 0 && h > 0) {
      setDimensions({ width: w, height: h });
    }
  };

  // Center pixels given current lat/lng and panOffset
  const baseCenter = useMemo(
    () => projectLatLngToPixels(latitude, longitude, zoom),
    [latitude, longitude, zoom]
  );

  const effectiveCenterX = baseCenter.x - panOffset.x;
  const effectiveCenterY = baseCenter.y - panOffset.y;

  // Current center coordinates for readout
  const currentCenterCoords = useMemo(() => {
    if (panOffset.x === 0 && panOffset.y === 0) {
      return { latitude, longitude };
    }
    return unprojectPixelsToLatLng(effectiveCenterX, effectiveCenterY, zoom);
  }, [latitude, longitude, effectiveCenterX, effectiveCenterY, panOffset, zoom]);

  const [mapMode, setMapMode] = useState<'satellite' | 'streets'>('satellite');

  // Compute visible tiles
  const visibleTiles = useMemo(() => {
    const w = dimensions.width;
    const h = dimensions.height;
    const halfW = w / 2;
    const halfH = h / 2;

    const minPx = effectiveCenterX - halfW;
    const maxPx = effectiveCenterX + halfW;
    const minPy = effectiveCenterY - halfH;
    const maxPy = effectiveCenterY + halfH;

    const minTileX = Math.floor(minPx / TILE_SIZE);
    const maxTileX = Math.floor(maxPx / TILE_SIZE);
    const minTileY = Math.floor(minPy / TILE_SIZE);
    const maxTileY = Math.floor(maxPy / TILE_SIZE);

    const maxCoord = Math.pow(2, zoom);
    const tiles: Array<{ key: string; x: number; y: number; left: number; top: number; url: string }> = [];

    const isSatellite = mapMode === 'satellite';

    for (let ty = minTileY; ty <= maxTileY; ty++) {
      if (ty < 0 || ty >= maxCoord) continue;
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        // Wrap tileX horizontally
        const wrappedTx = ((tx % maxCoord) + maxCoord) % maxCoord;
        const left = tx * TILE_SIZE - (effectiveCenterX - halfW);
        const top = ty * TILE_SIZE - (effectiveCenterY - halfH);

        // ESRI World Imagery (Véritable satellite HD mondial, 100% libre sans clé API)
        // ESRI World Street Map (Plan mondial des rues officiel, 100% libre sans clé API)
        const url = isSatellite
          ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${wrappedTx}`
          : `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${zoom}/${ty}/${wrappedTx}`;

        tiles.push({
          key: `${mapMode}_${zoom}_${tx}_${ty}`,
          x: wrappedTx,
          y: ty,
          left,
          top,
          url,
        });
      }
    }
    return tiles;
  }, [dimensions, effectiveCenterX, effectiveCenterY, zoom, mapMode]);

  // Pan Responder for fluid dragging
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2,
      onPanResponderGrant: () => {
        panStartRef.current = { ...panOffsetRef.current };
      },
      onPanResponderMove: (_, gesture) => {
        setPanOffset({
          x: panStartRef.current.x + gesture.dx,
          y: panStartRef.current.y + gesture.dy,
        });
      },
    })
  ).current;

  // Zoom controls
  const handleZoomIn = () => setZoom((z) => Math.min(17, z + 1));
  const handleZoomOut = () => setZoom((z) => Math.max(4, z - 1));
  const handleRecenter = () => setPanOffset({ x: 0, y: 0 });

  const hasPanned = Math.abs(panOffset.x) > 5 || Math.abs(panOffset.y) > 5;

  // Animated styles for radar wave
  const radarScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.6],
  });
  const radarOpacity = pulseAnim.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0.7, 0.35, 0],
  });

  // Calculate target position on screen (if panned, the target moves relative to the view center)
  const targetScreenX = dimensions.width / 2 + panOffset.x;
  const targetScreenY = dimensions.height / 2 + panOffset.y;

  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={18}
      angle="diagonal"
      innerBackgroundColor={isDark ? '#0D1117' : '#FAF7F2'}
      style={styles.cardWrapper}
    >
      <View
        style={[styles.mapContainer, { height }]}
        onLayout={onLayout}
        {...panResponder.panHandlers}
      >
        {/* Tiles View */}
        {visibleTiles.map((tile) => (
          <Image
            key={tile.key}
            source={{ uri: tile.url }}
            style={[
              styles.tile,
              {
                left: tile.left,
                top: tile.top,
              },
            ]}
            fadeDuration={0}
          />
        ))}

        {/* Dynamic Mobile GPS Target Beacon */}
        <View
          pointerEvents="none"
          style={[
            styles.beaconContainer,
            {
              left: targetScreenX - 24,
              top: targetScreenY - 24,
            },
          ]}
        >
          {/* Pulsing Radar Ring */}
          <Animated.View
            style={[
              styles.radarPulse,
              {
                transform: [{ scale: radarScale }],
                opacity: radarOpacity,
              },
            ]}
          />
          {/* Static Satellite Accuracy Glow */}
          <View style={styles.accuracyRing} />
          {/* Core Target Pin */}
          <View style={styles.pinOuter}>
            <View style={styles.pinInner} />
          </View>
        </View>

        {/* Top Info Banner (Location name + coordinates) */}
        <View
          pointerEvents="box-none"
          style={[
            styles.topOverlay,
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <View style={styles.badgeInfo}>
            <View style={styles.badgeLiveDot} />
            <Text style={styles.badgeText} numberOfLines={1}>
              {locationName || 'Localisation active'}
            </Text>
          </View>

          <View style={styles.badgeCoords}>
            <Text style={styles.badgeCoordsText}>
              {formatHighPrecisionCoordinates(currentCenterCoords.latitude, currentCenterCoords.longitude)}
            </Text>
          </View>
        </View>

        {/* Right Floating Control Palette */}
        <View
          style={[
            styles.rightControlsStack,
            isRTL ? { left: 12 } : { right: 12 },
          ]}
        >
          {/* Layer Switcher (Satellite / Rues) */}
          <TouchableOpacity
            style={styles.floatingSquareBtn}
            onPress={() => setMapMode((m) => (m === 'satellite' ? 'streets' : 'satellite'))}
            activeOpacity={0.75}
          >
            <Ionicons
              name={mapMode === 'satellite' ? 'map-outline' : 'earth'}
              size={18}
              color="#F2E7D2"
            />
          </TouchableOpacity>

          {/* Recenter Button on Device GPS */}
          <TouchableOpacity
            style={[
              styles.floatingSquareBtn,
              hasPanned && styles.floatingSquareBtnActive,
            ]}
            onPress={handleRecenter}
            activeOpacity={0.75}
          >
            <Ionicons
              name={hasPanned ? 'locate' : 'locate-outline'}
              size={18}
              color={hasPanned ? '#CFAE68' : '#F2E7D2'}
            />
          </TouchableOpacity>

          {/* Zoom Controls (+ / -) */}
          <View style={styles.zoomCapsule}>
            <TouchableOpacity
              style={styles.zoomBtn}
              onPress={handleZoomIn}
              activeOpacity={0.7}
              disabled={zoom >= 17}
            >
              <Ionicons name="add" size={17} color="#F2E7D2" />
            </TouchableOpacity>
            <View style={styles.controlDivider} />
            <TouchableOpacity
              style={styles.zoomBtn}
              onPress={handleZoomOut}
              activeOpacity={0.7}
              disabled={zoom <= 4}
            >
              <Ionicons name="remove" size={17} color="#F2E7D2" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Metadata & Geodesy Status */}
        <View
          pointerEvents="none"
          style={[
            styles.bottomOverlay,
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <View style={styles.geodesyBadge}>
            <Ionicons name="navigate" size={11} color="#CFAE68" />
            <Text style={styles.geodesyText}>
              WGS 84 · Z{zoom} · {mapMode === 'satellite' ? 'Satellite HD' : 'Rues HD'}
              {accuracy != null ? ` · ±${Math.round(accuracy)}m` : ''}
              {altitude != null ? ` · ${Math.round(altitude)}m alt` : ''}
            </Text>
          </View>
        </View>
      </View>
    </GoldBorderCard>
  );
};

const styles = StyleSheet.create({
  cardWrapper: {
    marginBottom: 16,
    width: '100%',
  },
  mapContainer: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#0D1117',
  },
  tile: {
    position: 'absolute',
    width: TILE_SIZE,
    height: TILE_SIZE,
  },
  beaconContainer: {
    position: 'absolute',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  radarPulse: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 77, 68, 0.45)',
    borderWidth: 1.5,
    borderColor: DarkColors.borderGold,
  },
  accuracyRing: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(70, 160, 129, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.6)',
  },
  pinOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#0F4D44',
    borderWidth: 2,
    borderColor: DarkColors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 4,
  },
  pinInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#F2E7D2',
  },
  topOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
    gap: 8,
  },
  badgeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 77, 68, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
    maxWidth: '55%',
  },
  badgeLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  badgeText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10.5,
    color: '#F2E7D2',
    fontWeight: '700',
  },
  badgeCoords: {
    backgroundColor: 'rgba(18, 19, 22, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeCoordsText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 9.5,
    color: 'rgba(242, 231, 210, 0.85)',
    fontWeight: '600',
  },
  rightControlsStack: {
    position: 'absolute',
    bottom: 12,
    alignItems: 'center',
    gap: 7,
    zIndex: 25,
  },
  floatingSquareBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#0F4D44',
    borderWidth: 1,
    borderColor: DarkColors.borderGold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  floatingSquareBtnActive: {
    borderColor: '#F8E8AC',
    backgroundColor: 'rgba(15, 77, 68, 0.95)',
  },
  zoomCapsule: {
    backgroundColor: '#0F4D44',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DarkColors.borderGold,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  zoomBtn: {
    width: 36,
    height: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlDivider: {
    height: 1,
    backgroundColor: 'rgba(207, 174, 104, 0.4)',
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    flexDirection: 'row',
    zIndex: 20,
    maxWidth: '68%',
  },
  geodesyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 19, 22, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(207, 174, 104, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  geodesyText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 9.5,
    color: 'rgba(242, 231, 210, 0.85)',
    fontWeight: '600',
  },
});

export default WalAsrLocationMap;
