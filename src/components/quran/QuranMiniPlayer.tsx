import React, { useRef, useMemo } from 'react';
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
  onOpenReciterPicker: () => void;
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
  const trackWidthRef = useRef(140);
  const trackStartXRef = useRef(0);
  const trackRef = useRef<View>(null);

  const updateVolumeFromTouch = (pageX: number) => {
    if (!onVolumeChange || trackWidthRef.current <= 0) return;
    let ratio = (pageX - trackStartXRef.current) / trackWidthRef.current;
    if (isRTL) ratio = 1 - ratio;
    const clamped = Math.max(0, Math.min(1, ratio));
    onVolumeChange(clamped);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          updateVolumeFromTouch(evt.nativeEvent.pageX);
        },
        onPanResponderMove: (evt) => {
          updateVolumeFromTouch(evt.nativeEvent.pageX);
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
        {/* Left: Recitation details */}
        <TouchableOpacity
          style={styles.infoCol}
          onPress={handleOpenTarget}
          disabled={!handleOpenTarget}
          activeOpacity={0.7}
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

            {onOpenQuran && (
              <TouchableOpacity
                style={[
                  styles.ctaBadge,
                  { backgroundColor: theme.emerald + '22', borderColor: theme.emerald },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
                onPress={onOpenQuran}
                activeOpacity={0.75}
              >
                <Ionicons name="book-outline" size={11} color={theme.emerald} />
                <Text style={[styles.ctaBadgeText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {language === 'ar' ? 'المصحف' : language === 'en' ? 'Quran' : 'St Coran'}
                </Text>
                <Ionicons
                  name={isRTL ? 'arrow-back' : 'arrow-forward'}
                  size={10}
                  color={isDark ? theme.emeraldLight : theme.emerald}
                />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.reciterBtn, isRTL && { flexDirection: 'row-reverse' }]}
            onPress={onOpenReciterPicker}
            activeOpacity={0.7}
          >
            <Ionicons name="mic-outline" size={12} color={theme.emerald} />
            <Text style={[styles.reciterName, { color: theme.textSecondary }]} numberOfLines={1}>
              {reciter.name}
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
            <Ionicons name={isRTL ? 'play-skip-forward' : 'play-skip-back'} size={14} color={theme.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.playBtn, { backgroundColor: theme.emerald }]}
            onPress={onPlayPause}
            activeOpacity={0.7}
            accessibilityLabel={isPlaying ? 'Pause' : 'Lecture'}
          >
            {isLoading ? (
              <Ionicons name="reload" size={18} color="#FFFFFF" />
            ) : isPlaying ? (
              <Ionicons name="pause" size={18} color="#FFFFFF" />
            ) : (
              <Ionicons name="play" size={18} color="#FFFFFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: theme.badgeBg }]}
            onPress={isRTL ? onPrevious : onNext}
            activeOpacity={0.7}
            accessibilityLabel="Verset suivant"
          >
            <Ionicons name={isRTL ? 'play-skip-back' : 'play-skip-forward'} size={14} color={theme.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.stopBtn, { backgroundColor: theme.badgeBg }]}
            onPress={onStop}
            activeOpacity={0.65}
            hitSlop={{ top: 12, bottom: 12, left: 10, right: 12 }}
            accessibilityLabel="Arrêter et fermer le lecteur audio"
          >
            <Ionicons name="close" size={16} color={theme.textSecondary} />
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
            accessibilityLabel={isMuted ? 'Rétablir le son' : 'Couper le son'}
          >
            <Ionicons
              name={
                isMuted || effectiveVol === 0
                  ? 'volume-mute'
                  : effectiveVol < 0.5
                  ? 'volume-low'
                  : 'volume-high'
              }
              size={15}
              color={isMuted ? '#EF4444' : isDark ? theme.emeraldLight : theme.emerald}
            />
          </TouchableOpacity>

          <View
            ref={trackRef}
            style={styles.sliderTrackWrapper}
            onLayout={(e) => {
              trackWidthRef.current = e.nativeEvent.layout.width;
              trackRef.current?.measure((_x, _y, width, _height, pageX) => {
                if (pageX) trackStartXRef.current = pageX;
                if (width > 0) trackWidthRef.current = width;
              });
            }}
            {...panResponder.panHandlers}
          >
            <View style={[styles.sliderTrackBg, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }]}>
              <View
                style={[
                  styles.sliderTrackFill,
                  {
                    width: `${effectiveVol * 100}%`,
                    backgroundColor: isMuted ? theme.textMuted : theme.emerald,
                  },
                ]}
              />
            </View>
            <View
              style={[
                styles.sliderThumb,
                {
                  left: `${effectiveVol * 100}%`,
                  backgroundColor: isMuted ? theme.textMuted : isDark ? theme.emeraldLight : theme.emerald,
                  borderColor: theme.card,
                },
              ]}
            />
          </View>

          <Text style={[styles.volumeText, { color: theme.textSecondary }]}>
            {isMuted ? (isRTL ? 'كتم' : 'Muet') : `${Math.round(effectiveVol * 100)}%`}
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
    gap: 6,
    flexShrink: 0,
  },
  smallBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  ctaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 4,
    flexShrink: 0,
  },
  ctaBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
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
