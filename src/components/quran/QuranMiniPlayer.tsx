import React, { useRef, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { getReciter } from '../../quran/recitersCatalog';
import { getSurahMeta } from '../../quran/surahsCatalog';

interface Props {
  surahNumber: number;
  ayahNumber: number;
  reciterId: string;
  isPlaying: boolean;
  isLoading: boolean;
  volume?: number;
  isMuted?: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onStop: () => void;
  onOpenReciterPicker?: () => void;
  onOpenSurahPicker?: () => void;
  onOpenQuran?: () => void;
  onPress?: () => void;
  onVolumeChange?: (vol: number) => void;
  onToggleMute?: () => void;
  containerStyle?: any;
  isRTL?: boolean;
  language?: 'fr' | 'en' | 'ar';
}

export const QuranMiniPlayer: React.FC<Props> = ({
  surahNumber,
  ayahNumber,
  reciterId,
  isPlaying,
  isLoading,
  volume = 1,
  isMuted = false,
  onPlayPause,
  onNext,
  onPrevious,
  onStop,
  onOpenReciterPicker,
  onOpenSurahPicker,
  onOpenQuran,
  onPress,
  onVolumeChange,
  onToggleMute,
  containerStyle,
  isRTL,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const surahMeta = getSurahMeta(surahNumber);
  const reciter = getReciter(reciterId);

  const effectiveVol = isMuted ? 0 : volume;
  const [isDragging, setIsDragging] = useState(false);
  const [dragVol, setDragVol] = useState<number>(effectiveVol);

  const displayVol = isDragging ? dragVol : effectiveVol;
  const displayMuted = isDragging ? dragVol === 0 : isMuted;

  const trackWidthRef = useRef(140);
  const grantXRef = useRef(0);
  const trackRef = useRef<View>(null);

  const lastVolumeCallRef = useRef<number>(0);
  const pendingVolumeRef = useRef<number | null>(null);
  const volumeTimeoutRef = useRef<any>(null);

  const emitVolume = (vol: number, force: boolean = false) => {
    if (!onVolumeChange) return;
    const now = Date.now();
    if (force || now - lastVolumeCallRef.current >= 35) {
      lastVolumeCallRef.current = now;
      if (volumeTimeoutRef.current) {
        clearTimeout(volumeTimeoutRef.current);
        volumeTimeoutRef.current = null;
      }
      pendingVolumeRef.current = null;
      onVolumeChange(vol);
    } else {
      pendingVolumeRef.current = vol;
      if (!volumeTimeoutRef.current) {
        volumeTimeoutRef.current = setTimeout(() => {
          volumeTimeoutRef.current = null;
          if (pendingVolumeRef.current !== null && onVolumeChange) {
            lastVolumeCallRef.current = Date.now();
            onVolumeChange(pendingVolumeRef.current);
            pendingVolumeRef.current = null;
          }
        }, 35);
      }
    }
  };

  const getRatioFromLocalX = (x: number) => {
    if (trackWidthRef.current <= 0) return 0.5;
    let ratio = x / trackWidthRef.current;
    if (isRTL) ratio = 1 - ratio;
    return Math.max(0, Math.min(1, ratio));
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          setIsDragging(true);
          const localX = evt.nativeEvent.locationX;
          grantXRef.current = localX;
          const clamped = getRatioFromLocalX(localX);
          setDragVol(clamped);
          emitVolume(clamped, false);
        },
        onPanResponderMove: (_evt, gestureState) => {
          const currentX = grantXRef.current + gestureState.dx;
          const clamped = getRatioFromLocalX(currentX);
          setDragVol(clamped);
          emitVolume(clamped, false);
        },
        onPanResponderRelease: (_evt, gestureState) => {
          const currentX = grantXRef.current + gestureState.dx;
          const clamped = getRatioFromLocalX(currentX);
          emitVolume(clamped, true);
          setIsDragging(false);
        },
        onPanResponderTerminate: () => {
          setIsDragging(false);
        },
      }),
    [isRTL, onVolumeChange]
  );

  const handleOpenTarget = onOpenQuran || onPress;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderColor: theme.emerald,
        },
        containerStyle,
      ]}
    >
      {/* Top Section: Info + Playback controls */}
      <View style={[styles.mainRow, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* Left: Recitation details — touching opens the Holy Quran on the reciting ayah */}
        <TouchableOpacity
          style={styles.infoCol}
          onPress={handleOpenTarget}
          disabled={!handleOpenTarget}
          activeOpacity={0.65}
          accessibilityLabel={
            language === 'ar'
              ? 'فتح المصحف الشريف عند الآية الحالية'
              : language === 'en'
              ? 'Open Holy Quran at current verse'
              : 'Ouvrir le Saint Coran au verset en cours'
          }
        >
          <View style={[styles.titleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.surahTitle, { color: theme.textPrimary }]} numberOfLines={1}>
              {isRTL && surahMeta
                ? `${surahMeta.arabic} · ${surahMeta.number}`
                : surahMeta
                ? `${surahMeta.number}. ${surahMeta.romanized}`
                : 'Coran'}
            </Text>
            <View style={[styles.ayahPill, { backgroundColor: theme.emerald + '20' }]}>
              <Text style={[styles.ayahPillText, { color: theme.emerald }]}>
                v. {ayahNumber}/{surahMeta?.ayahCount || '-'}
              </Text>
            </View>

            {/* Puce interactive Solution 2 : [ 📖 Lire le verset ↗ ] — uniquement si on est hors de la modale de lecture */}
            {Boolean(handleOpenTarget) && (
              <TouchableOpacity
                style={[
                  styles.readPill,
                  {
                    backgroundColor: isDark ? 'rgba(70, 160, 129, 0.22)' : 'rgba(31, 95, 74, 0.12)',
                    borderColor: isDark ? theme.emeraldLight : theme.emerald,
                  },
                ]}
                onPress={handleOpenTarget}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              >
                <Ionicons name="book-outline" size={11} color={isDark ? theme.emeraldLight : theme.emerald} />
                <Text style={[styles.readPillText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {language === 'ar' ? 'قراءة ↗' : language === 'en' ? 'Read ↗' : 'Lire le verset ↗'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.reciterBtn, isRTL && { flexDirection: 'row-reverse' }]}
            onPress={onOpenSurahPicker || onOpenReciterPicker || onOpenQuran}
            activeOpacity={0.7}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Ionicons name="list-outline" size={12} color={theme.emerald} />
            <Text style={[styles.reciterName, { color: theme.textSecondary }]} numberOfLines={1}>
              {language === 'ar'
                ? 'اختيار السورة'
                : language === 'en'
                ? 'Select Surah'
                : 'Choisir la sourate'}
            </Text>
            <Ionicons name="chevron-down" size={11} color={theme.textSecondary} />
          </TouchableOpacity>
        </TouchableOpacity>

        {/* Right: Audio playback controls */}
        <View style={[styles.controlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: theme.badgeBg }]}
            onPress={isRTL ? onNext : onPrevious}
            activeOpacity={0.7}
            accessibilityLabel="Verset précédent"
          >
            <Ionicons name={isRTL ? 'play-skip-forward' : 'play-skip-back'} size={13} color={theme.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.playBtn, { backgroundColor: theme.emerald }]}
            onPress={onPlayPause}
            activeOpacity={0.7}
            accessibilityLabel={isPlaying ? 'Pause' : 'Lecture'}
          >
            {isLoading ? (
              <Ionicons name="reload" size={16} color="#FFFFFF" />
            ) : isPlaying ? (
              <Ionicons name="pause" size={16} color="#FFFFFF" />
            ) : (
              <Ionicons name="play" size={16} color="#FFFFFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: theme.badgeBg }]}
            onPress={isRTL ? onPrevious : onNext}
            activeOpacity={0.7}
            accessibilityLabel="Verset suivant"
          >
            <Ionicons name={isRTL ? 'play-skip-back' : 'play-skip-forward'} size={13} color={theme.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.stopBtn, { backgroundColor: theme.badgeBg }]}
            onPress={onStop}
            activeOpacity={0.65}
            hitSlop={{ top: 12, bottom: 12, left: 10, right: 12 }}
            accessibilityLabel="Arrêter et fermer le lecteur audio"
          >
            <Ionicons name="close" size={15} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Section: Volume slider + Mute button */}
      {onVolumeChange && onToggleMute && (
        <View style={[styles.volumeRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={styles.muteBtn}
            onPress={onToggleMute}
            activeOpacity={0.7}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityLabel={displayMuted ? 'Rétablir le son' : 'Couper le son'}
          >
            <Ionicons
              name={
                displayMuted || displayVol === 0
                  ? 'volume-mute'
                  : displayVol < 0.5
                  ? 'volume-low'
                  : 'volume-high'
              }
              size={15}
              color={displayMuted ? '#EF4444' : isDark ? theme.emeraldLight : theme.emerald}
            />
          </TouchableOpacity>

          <View
            ref={trackRef}
            style={styles.sliderTrackWrapper}
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0) trackWidthRef.current = w;
            }}
            {...panResponder.panHandlers}
          >
            <View
              pointerEvents="none"
              style={[styles.sliderTrackBg, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }]}
            >
              <View
                style={[
                  styles.sliderTrackFill,
                  {
                    width: `${displayVol * 100}%`,
                    backgroundColor: displayMuted ? theme.textMuted : theme.emerald,
                  },
                ]}
              />
            </View>
            <View
              pointerEvents="none"
              style={[
                styles.sliderThumb,
                {
                  left: `${displayVol * 100}%`,
                  backgroundColor: displayMuted ? theme.textMuted : isDark ? theme.emeraldLight : theme.emerald,
                  borderColor: theme.card,
                  transform: [{ scale: isDragging ? 1.25 : 1.0 }],
                },
              ]}
            />
          </View>

          <Text style={[styles.volumeText, { color: theme.textSecondary }]}>
            {displayMuted ? (isRTL ? 'كتم' : 'Muet') : `${Math.round(displayVol * 100)}%`}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    marginHorizontal: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  infoCol: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  surahTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  ayahPill: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    flexShrink: 0,
  },
  ayahPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  readPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
  },
  readPillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  reciterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    flexShrink: 1,
  },
  reciterName: {
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  smallBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 1,
  },

  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  muteBtn: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderTrackWrapper: {
    flex: 1,
    maxWidth: 240,
    height: 22,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrackBg: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
  },
  sliderTrackFill: {
    height: '100%',
    borderRadius: 2,
  },
  sliderThumb: {
    position: 'absolute',
    top: 4,
    marginLeft: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
  volumeText: {
    fontSize: 10.5,
    fontWeight: '700',
    width: 34,
    textAlign: 'center',
  },
});
