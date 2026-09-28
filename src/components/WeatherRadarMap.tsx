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

const MAP_HEIGHT = 230;
const TILE_SIZE = 256;
const ZOOM_MIN = 6;
const ZOOM_MAX = 11;
const ZOOM_DEFAULT = 8; // Dakar bien visible par défaut

type OverlayMode = 'radar' | 'clouds';
type BaseMap = 'dark' | 'light' | 'satellite';

function computeTileGrid(lat: number, lon: number, zoom: number, containerW: number, containerH: number) {
  const n = 2 ** zoom;
  const xFloat = ((lon + 180) / 360) * n;
  const sinLat = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  const yFloat = ((1 - Math.log((1 + sinLat) / (1 - sinLat)) / (2 * Math.PI)) / 2) * n;

  const centerTileX = Math.floor(xFloat);
  const centerTileY = Math.floor(yFloat);

  const offsetX = (xFloat - centerTileX) * TILE_SIZE;
  const offsetY = (yFloat - centerTileY) * TILE_SIZE;

  const originX = containerW / 2 - offsetX;
  const originY = containerH / 2 - offsetY;

  // Grille dynamique couvrant entièrement le conteneur
  const halfCols = Math.ceil((containerW / 2) / TILE_SIZE) + 1;
  const halfRows = Math.ceil((containerH / 2) / TILE_SIZE) + 1;

  const tiles: Array<{ tx: number; ty: number; posX: number; posY: number }> = [];
  for (let dx = -halfCols; dx <= halfCols; dx++) {
    for (let dy = -halfRows; dy <= halfRows; dy++) {
      const tx = ((centerTileX + dx) % n + n) % n;
      const ty = centerTileY + dy;
      if (ty >= 0 && ty < n) {
        tiles.push({ tx, ty, posX: originX + dx * TILE_SIZE, posY: originY + dy * TILE_SIZE });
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
  const [radarFrames, setRadarFrames] = useState<RadarFrame[]>([]);
  const [cloudFrames, setCloudFrames] = useState<RadarFrame[]>([]);
  const [activeFrameIdx, setActiveFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(ZOOM_DEFAULT);
  const [baseMap, setBaseMap] = useState<BaseMap>(isDark ? 'dark' : 'satellite');
  const [overlay, setOverlay] = useState<OverlayMode>('clouds');
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<boolean>(false);

  // Charger frames radar + satellite nuages depuis RainViewer
  useEffect(() => {
    let isMounted = true;
    async function fetchFrames() {
      try {
        setLoading(true);
        const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
        if (!res.ok) throw new Error('API RainViewer indisponible');
        const data = await res.json();
        if (!isMounted) return;
        setHost(data.host || 'https://tilecache.rainviewer.com');
        const pastRadar: RadarFrame[] = data?.radar?.past ?? [];
        const pastClouds: RadarFrame[] = data?.satellite?.infrared ?? [];
        setRadarFrames(pastRadar);
        setCloudFrames(pastClouds);
        setActiveFrameIdx((pastClouds.length > 0 ? pastClouds.length : pastRadar.length) - 1);
        setLoadError(false);
      } catch {
        if (isMounted) setLoadError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchFrames();
    const interval = setInterval(fetchFrames, 10 * 60 * 1000);
    return () => { isMounted = false; clearInterval(interval); };
  }, []);

  const frames = overlay === 'clouds' ? cloudFrames : radarFrames;

  // Animation automatique
  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const timer = setInterval(() => {
      setActiveFrameIdx(prev => (prev + 1) % frames.length);
    }, 700);
    return () => clearInterval(timer);
  }, [isPlaying, frames.length]);

  // Reset frame index lors du changement d'overlay
  useEffect(() => {
    setActiveFrameIdx(frames.length > 0 ? frames.length - 1 : 0);
  }, [overlay]);

  const [mapWidth, setMapWidth] = useState<number>(() => {
    const sw = Dimensions.get('window').width;
    return Math.max(300, sw - 60);
  });

  const currentFrame = frames[activeFrameIdx];

  const frameTimeStr = useMemo(() => {
    if (!currentFrame?.time) return '--:--';
    const d = new Date(currentFrame.time * 1000);
    return d.toLocaleTimeString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
      hour: '2-digit', minute: '2-digit',
    });
  }, [currentFrame, language]);

  const tileGrid = useMemo(() => computeTileGrid(lat, lon, zoom, mapWidth, MAP_HEIGHT), [lat, lon, zoom, mapWidth]);

  const handleZoomIn = useCallback(() => setZoom(z => Math.min(ZOOM_MAX, z + 1)), []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(ZOOM_MIN, z - 1)), []);
  const toggleOverlay = useCallback(() => { setOverlay(prev => prev === 'clouds' ? 'radar' : 'clouds'); setIsPlaying(false); }, []);
  const cycleBaseMap = useCallback(() => setBaseMap(prev => prev === 'satellite' ? 'dark' : prev === 'dark' ? 'light' : 'satellite'), []);

  // URL de fond : CartoDB (dark/light) ou ESRI satellite
  const getBaseUrl = useCallback((tx: number, ty: number) => {
    if (baseMap === 'satellite') return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${tx}`;
    if (baseMap === 'light') return `https://a.basemaps.cartocdn.com/light_all/${zoom}/${tx}/${ty}.png`;
    return `https://a.basemaps.cartocdn.com/dark_all/${zoom}/${tx}/${ty}.png`;
  }, [baseMap, zoom]);

  // URL overlay RainViewer (nuages infrarouge ou radar pluie)
  const getOverlayUrl = useCallback((frame: RadarFrame, tx: number, ty: number) => {
    if (overlay === 'clouds') return `${host}${frame.path}/256/${zoom}/${tx}/${ty}/0/0_0.png`;
    return `${host}${frame.path}/256/${zoom}/${tx}/${ty}/2/1_1.png`;
  }, [host, overlay, zoom]);

  const overlayLabel = overlay === 'clouds'
    ? (isRTL ? 'سحب' : language === 'en' ? 'Clouds' : 'Nuages')
    : (isRTL ? 'رادار' : language === 'en' ? 'Radar' : 'Radar');
  const baseMapIcon = baseMap === 'satellite' ? 'globe-outline' : baseMap === 'dark' ? 'moon-outline' : 'sunny-outline';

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

        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Bascule overlay nuages ⇄ radar */}
          <TouchableOpacity
            style={[styles.overlayToggleBtn, { backgroundColor: overlay === 'clouds' ? 'rgba(6,182,212,0.15)' : 'rgba(245,158,11,0.15)', borderColor: overlay === 'clouds' ? theme.cyan : theme.gold }]}
            onPress={toggleOverlay}
            activeOpacity={0.7}
          >
            <Ionicons name={overlay === 'clouds' ? 'cloudy-outline' : 'rainy-outline'} size={11} color={overlay === 'clouds' ? theme.cyan : theme.gold} />
            <Text style={[styles.overlayToggleText, { color: overlay === 'clouds' ? theme.cyan : theme.gold }]}>{overlayLabel}</Text>
          </TouchableOpacity>

          {cloudCoverPct != null && (
            <View style={[styles.cloudPill, { backgroundColor: theme.cardAlt }]}>
              <Ionicons name="cloud-outline" size={11} color={theme.emerald} />
              <Text style={[styles.cloudPillText, { color: theme.textPrimary }]}>
                {isRTL ? `${toArabicDigits(cloudCoverPct)}٪` : `${cloudCoverPct}%`}
              </Text>
            </View>
          )}
        </View>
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

        {/* 1. Fond de carte : CartoDB Dark/Light ou ESRI Satellite */}
        {tileGrid.map(tile => (
          <Image
            key={`base-${baseMap}-${zoom}-${tile.tx}-${tile.ty}`}
            source={{ uri: getBaseUrl(tile.tx, tile.ty) }}
            style={[styles.tileImage, { left: tile.posX, top: tile.posY }]}
          />
        ))}

        {/* 2. Couche overlay : nuages infrarouge satellite OU radar pluie */}
        {currentFrame && tileGrid.map(tile => (
          <Image
            key={`overlay-${overlay}-${currentFrame.path}-${zoom}-${tile.tx}-${tile.ty}`}
            source={{ uri: getOverlayUrl(currentFrame, tile.tx, tile.ty) }}
            style={[
              styles.tileImage,
              overlay === 'clouds' ? styles.cloudOverlay : styles.radarOverlay,
              { left: tile.posX, top: tile.posY },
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

        {/* 4. Boutons : fond de carte + zoom + indicateur niveau */}
        <View style={styles.zoomButtonsCol}>
          <TouchableOpacity
            style={[styles.zoomBtn, { backgroundColor: 'rgba(15, 23, 42, 0.88)', borderColor: theme.cardBorder }]}
            onPress={cycleBaseMap}
            activeOpacity={0.7}
          >
            <Ionicons name={baseMapIcon as any} size={13} color="#38BDF8" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.zoomBtn, { backgroundColor: 'rgba(15, 23, 42, 0.88)', borderColor: theme.cardBorder }]}
            onPress={handleZoomIn}
            activeOpacity={0.7}
          >
            <Feather name="plus" size={14} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.zoomBtn, { backgroundColor: 'rgba(15, 23, 42, 0.88)', borderColor: theme.cardBorder }]}
            onPress={handleZoomOut}
            activeOpacity={0.7}
          >
            <Feather name="minus" size={14} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={[styles.zoomLevelBadge, { backgroundColor: 'rgba(15,23,42,0.88)', borderColor: theme.cardBorder }]}>
            <Text style={styles.zoomLevelText}>{zoom}</Text>
          </View>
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

      {/* ── Légende ── */}
      <View style={[styles.legendRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <Text style={[styles.legendTitle, { color: theme.textMuted }]}>
          {overlay === 'clouds'
            ? (isRTL ? 'السحاب :' : language === 'en' ? 'Cloud cover :' : 'Couverture :')
            : (isRTL ? 'الكثافة :' : language === 'en' ? 'Intensity :' : 'Intensité :')}
        </Text>
        <View style={[styles.legendGradientBar, { backgroundColor: overlay === 'clouds' ? 'rgba(148,163,184,0.5)' : '#38BDF8' }]} />
        <View style={[styles.legendLabels, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.legendLabelText, { color: theme.textMuted }]}>
            {overlay === 'clouds' ? (isRTL ? 'صافٍ' : language === 'en' ? 'Clear' : 'Clair') : (isRTL ? 'خفيفة' : language === 'en' ? 'Light' : 'Faible')}
          </Text>
          <Text style={[styles.legendLabelText, { color: theme.textMuted }]}>
            {overlay === 'clouds' ? (isRTL ? 'متوسط' : language === 'en' ? 'Partial' : 'Partiel') : (isRTL ? 'متوسطة' : language === 'en' ? 'Moderate' : 'Modérée')}
          </Text>
          <Text style={[styles.legendLabelText, { color: theme.textMuted }]}>
            {overlay === 'clouds' ? (isRTL ? 'ملبّد' : language === 'en' ? 'Overcast' : 'Couvert') : (isRTL ? 'قوية' : language === 'en' ? 'Heavy' : 'Forte')}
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
    width: TILE_SIZE,
    height: TILE_SIZE,
  },
  radarOverlay: {
    opacity: 0.82,
  },
  cloudOverlay: {
    opacity: 0.72,
  },
  overlayToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  overlayToggleText: {
    fontSize: 10,
    fontWeight: '700',
  },
  zoomLevelBadge: {
    width: 28,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomLevelText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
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
    marginLeft: -60,
    marginTop: -12,
    width: 120,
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
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityLabelText: {
    fontSize: 10,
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
