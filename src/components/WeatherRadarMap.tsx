import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, Dimensions } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

export interface WeatherRadarMapProps {
  lat?: number;
  lon?: number;
  cityName?: string;
  cloudCoverPct?: number;
  language?: SupportedLanguage;
}

interface RadarFrame {
  time: number;
  path: string;
}

const MAP_WIDTH = 340;
const MAP_HEIGHT = 220;

function computeTileGrid(lat: number, lon: number, zoom: number, containerW: number, containerH: number) {
  const n = 2 ** zoom;
  const xFloat = ((lon + 180) / 360) * n;
  const latRad = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180;
  const yFloat = ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n;

  const centerTileX = Math.floor(xFloat);
  const centerTileY = Math.floor(yFloat);

  const offsetX = (xFloat - centerTileX) * 256;
  const offsetY = (yFloat - centerTileY) * 256;

  const originX = containerW / 2 - offsetX;
  const originY = containerH / 2 - offsetY;

  const tiles: Array<{ tx: number; ty: number; posX: number; posY: number }> = [];

  // Grille 3x3 pour couvrir 340x220 sans aucun trou
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const tx = (centerTileX + dx + n) % n;
      const ty = centerTileY + dy;
      if (ty >= 0 && ty < n) {
        tiles.push({
          tx,
          ty,
          posX: originX + dx * 256,
          posY: originY + dy * 256,
        });
      }
    }
  }

  return tiles;
}

export function WeatherRadarMap({
  lat = 14.6937,
  lon = -17.4441,
  cityName = 'Dakar',
  cloudCoverPct,
  language = 'fr',
}: WeatherRadarMapProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  const [host, setHost] = useState<string>('https://tilecache.rainviewer.com');
  const [frames, setFrames] = useState<RadarFrame[]>([]);
  const [activeFrameIdx, setActiveFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(6);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<boolean>(false);

  // Charger les images radar en direct depuis RainViewer
  useEffect(() => {
    let isMounted = true;
    async function fetchRadarFrames() {
      try {
        setLoading(true);
        const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
        if (!res.ok) throw new Error('API RainViewer indisponible');
        const data = await res.json();
        if (isMounted && data?.radar?.past && Array.isArray(data.radar.past)) {
          setHost(data.host || 'https://tilecache.rainviewer.com');
          const pastFrames: RadarFrame[] = data.radar.past;
          setFrames(pastFrames);
          setActiveFrameIdx(pastFrames.length - 1);
          setLoadError(false);
        }
      } catch (err) {
        if (isMounted) setLoadError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchRadarFrames();
    const interval = setInterval(fetchRadarFrames, 10 * 60 * 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Animation automatique boucle temporelle
  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const timer = setInterval(() => {
      setActiveFrameIdx((prev) => (prev + 1) % frames.length);
    }, 850);
    return () => clearInterval(timer);
  }, [isPlaying, frames.length]);

  const [mapWidth, setMapWidth] = useState<number>(() => {
    const sw = Dimensions.get('window').width;
    return Math.max(300, sw - 60);
  });

  const currentFrame = frames[activeFrameIdx];
  const frameTimeStr = useMemo(() => {
    if (!currentFrame?.time) return '--:--';
    const d = new Date(currentFrame.time * 1000);
    return d.toLocaleTimeString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [currentFrame, language]);

  const tileGrid = useMemo(() => {
    return computeTileGrid(lat, lon, zoom, mapWidth, MAP_HEIGHT);
  }, [lat, lon, zoom, mapWidth]);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(8, z + 1));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(5, z - 1));
  }, []);

  const handleStepPrev = useCallback(() => {
    setIsPlaying(false);
    setActiveFrameIdx((idx) => (idx > 0 ? idx - 1 : frames.length - 1));
  }, [frames.length]);

  const handleStepNext = useCallback(() => {
    setIsPlaying(false);
    setActiveFrameIdx((idx) => (idx < frames.length - 1 ? idx + 1 : 0));
  }, [frames.length]);

  const togglePlay = useCallback(() => {
    setIsPlaying((p) => !p);
  }, []);

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* ── Header Row ── */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.badge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="map-outline" size={13} color={theme.cyan} />
          <Text style={[styles.badgeText, { color: theme.textSecondary }]}>
            {isRTL ? 'رادار السحب والأمطار' : language === 'en' ? 'RADAR & CLOUD COVER' : 'RADAR & MASSES NUAGEUSES'}
          </Text>
        </View>

        {cloudCoverPct != null && (
          <View style={[styles.cloudPill, { backgroundColor: theme.cardAlt }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="cloud-outline" size={12} color={theme.emerald} />
            <Text style={[styles.cloudPillText, { color: theme.textPrimary }]}>
              {isRTL ? `${toArabicDigits(cloudCoverPct)}٪ غيوم` : `${cloudCoverPct}% nuages`}
            </Text>
          </View>
        )}
      </View>

      {/* ── Viewport Carte & Radar ── */}
      <View
        style={[styles.mapContainer, { backgroundColor: '#0A0F1D' }]}
        onLayout={(e) => {
          const w = Math.round(e.nativeEvent.layout.width);
          if (w > 0 && Math.abs(w - mapWidth) > 2) {
            setMapWidth(w);
          }
        }}
      >
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color={theme.cyan} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              {isRTL ? 'جاري تحميل الرادار...' : language === 'en' ? 'Loading radar...' : 'Chargement du radar...'}
            </Text>
          </View>
        )}

        {/* 1. Couche tuiles de fond de carte sombre CartoDB */}
        {tileGrid.map((tile) => (
          <Image
            key={`base-${zoom}-${tile.tx}-${tile.ty}`}
            source={{ uri: `https://a.basemaps.cartocdn.com/rastertiles/dark_all/${zoom}/${tile.tx}/${tile.ty}.png` }}
            style={[
              styles.tileImage,
              {
                left: tile.posX,
                top: tile.posY,
              },
            ]}
          />
        ))}

        {/* 2. Couche dynamique tuiles radar météo RainViewer */}
        {currentFrame &&
          tileGrid.map((tile) => (
            <Image
              key={`radar-${currentFrame.path}-${zoom}-${tile.tx}-${tile.ty}`}
              source={{
                uri: `${host}${currentFrame.path}/256/${zoom}/${tile.tx}/${tile.ty}/2/1_1.png`,
              }}
              style={[
                styles.tileImage,
                styles.radarOverlay,
                {
                  left: tile.posX,
                  top: tile.posY,
                },
              ]}
            />
          ))}

        {/* 3. Repère de la ville de l'utilisateur au centre */}
        <View style={styles.centerMarkerWrap} pointerEvents="none">
          <View style={[styles.pulseCircle, { borderColor: theme.emerald }]} />
          <View style={[styles.pinDot, { backgroundColor: theme.emerald }]} />
          <View style={[styles.cityLabelBubble, { backgroundColor: 'rgba(5, 13, 10, 0.85)', borderColor: theme.cardBorder }]}>
            <Text style={[styles.cityLabelText, { color: theme.textPrimary }]} numberOfLines={1}>
              {cityName}
            </Text>
          </View>
        </View>

        {/* 4. Boutons de zoom superposés sur la carte */}
        <View style={styles.zoomButtonsCol}>
          <TouchableOpacity
            style={[styles.zoomBtn, { backgroundColor: 'rgba(15, 23, 42, 0.85)', borderColor: theme.cardBorder }]}
            onPress={handleZoomIn}
            activeOpacity={0.7}
          >
            <Feather name="plus" size={14} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.zoomBtn, { backgroundColor: 'rgba(15, 23, 42, 0.85)', borderColor: theme.cardBorder }]}
            onPress={handleZoomOut}
            activeOpacity={0.7}
          >
            <Feather name="minus" size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* 5. Badge d'heure en direct de l'écho radar */}
        <View style={[styles.timeBadge, { backgroundColor: 'rgba(5, 13, 10, 0.85)', borderColor: theme.cardBorder }]}>
          <View style={styles.liveDot} />
          <Text style={styles.timeBadgeText}>
            {isRTL ? toArabicDigits(frameTimeStr) : frameTimeStr}
          </Text>
        </View>
      </View>

      {/* ── Contrôles de lecture temporelle ── */}
      <View style={[styles.playerControlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity
          style={[styles.controlBtn, { backgroundColor: theme.cardAlt }]}
          onPress={handleStepPrev}
          activeOpacity={0.7}
        >
          <Feather name={isRTL ? "chevron-right" : "chevron-left"} size={16} color={theme.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.playBtn, { backgroundColor: theme.emerald }]}
          onPress={togglePlay}
          activeOpacity={0.8}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={16}
            color="#FFFFFF"
            style={!isPlaying && { marginLeft: 2 }}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlBtn, { backgroundColor: theme.cardAlt }]}
          onPress={handleStepNext}
          activeOpacity={0.7}
        >
          <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={16} color={theme.textPrimary} />
        </TouchableOpacity>

        {/* Timeline mini-pills */}
        <View style={[styles.timelineTrack, isRTL && { flexDirection: 'row-reverse' }]}>
          {frames.map((f, idx) => {
            const isActive = idx === activeFrameIdx;
            return (
              <TouchableOpacity
                key={`dot-${f.time}`}
                style={[
                  styles.timelineDot,
                  {
                    backgroundColor: isActive ? theme.emerald : isDark ? '#334155' : '#CBD5E1',
                    transform: [{ scale: isActive ? 1.3 : 1 }],
                  },
                ]}
                onPress={() => {
                  setIsPlaying(false);
                  setActiveFrameIdx(idx);
                }}
              />
            );
          })}
        </View>
      </View>

      {/* ── Légende des intensités radar ── */}
      <View style={[styles.legendRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <Text style={[styles.legendTitle, { color: theme.textMuted }]}>
          {isRTL ? 'الكثافة :' : language === 'en' ? 'Intensity :' : 'Intensité :'}
        </Text>
        <View style={styles.legendGradientBar} />
        <View style={[styles.legendLabels, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.legendLabelText, { color: theme.textMuted }]}>
            {isRTL ? 'خفيفة' : language === 'en' ? 'Light' : 'Faible'}
          </Text>
          <Text style={[styles.legendLabelText, { color: theme.textMuted }]}>
            {isRTL ? 'متوسطة' : language === 'en' ? 'Moderate' : 'Modérée'}
          </Text>
          <Text style={[styles.legendLabelText, { color: theme.textMuted }]}>
            {isRTL ? 'قوية' : language === 'en' ? 'Heavy' : 'Forte'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 14,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cloudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  cloudPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  mapContainer: {
    width: '100%',
    height: MAP_HEIGHT,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  tileImage: {
    position: 'absolute',
    width: 256,
    height: 256,
  },
  radarOverlay: {
    opacity: 0.78,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 15, 29, 0.75)',
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  loadingText: {
    fontSize: 11,
    fontWeight: '600',
  },
  centerMarkerWrap: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -12,
    marginTop: -12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  pulseCircle: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    opacity: 0.6,
  },
  pinDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cityLabelBubble: {
    position: 'absolute',
    top: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  cityLabelText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  zoomButtonsCol: {
    position: 'absolute',
    right: 8,
    top: 8,
    gap: 6,
    zIndex: 6,
  },
  zoomBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeBadge: {
    position: 'absolute',
    left: 8,
    top: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    zIndex: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  timeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  playerControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  controlBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineTrack: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    height: 24,
  },
  timelineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  legendTitle: {
    fontSize: 10,
    fontWeight: '600',
  },
  legendGradientBar: {
    width: 60,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#38BDF8',
  },
  legendLabels: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendLabelText: {
    fontSize: 9.5,
    fontWeight: '600',
  },
});
