import React, { useRef, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { getReciter } from '../../quran/recitersCatalog';
import { getSurahMeta } from '../../quran/surahsCatalog';
import { toArabicDigits } from '../../lib/i18n/translations';
import { GoldBorderCard } from '../GoldBorderCard';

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
  onNextSurah?: () => void;
  onPreviousSurah?: () => void;
  onStop: () => void;
  onOpenReciterPicker?: () => void;
  onOpenSurahPicker?: () => void;
  onOpenQuran?: () => void;
  onCloseQuran?: () => void;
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
  onNextSurah,
  onPreviousSurah,
  onStop,
  onOpenReciterPicker,
  onOpenSurahPicker,
  onOpenQuran,
  onCloseQuran,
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
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={22}
      angle="diagonal"
      glow={true}
      innerBackgroundColor={isDark ? '#0f4d44' : (theme.card || '#FAF7F2')}
      style={[
        {
          marginHorizontal: 16,
          marginBottom: 10,
        },
        containerStyle,
      ]}
      contentStyle={{
        paddingHorizontal: 14,
        paddingVertical: 11,
      }}
    >
      {/* Line 1: Nom de la sourate + Bouton Choisir la sourate + Croix */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* Titre de la sourate (pressable si player externe) */}
        <TouchableOpacity
          style={[styles.titleCell, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={handleOpenTarget}
          disabled={!handleOpenTarget}
          activeOpacity={0.7}
          accessibilityLabel={
            language === 'ar'
              ? 'فتح المصحف الشريف عند الآية الحالية'
              : language === 'en'
              ? 'Open Holy Quran at current verse'
              : 'Ouvrir le Saint Coran au verset en cours'
          }
        >
          <Text style={[styles.surahTitle, { color: isDark ? '#f2e7d2' : theme.textPrimary }]} numberOfLines={1}>
            {isRTL && surahMeta
              ? `${surahMeta.arabic} · ${surahMeta.number}`
              : surahMeta
              ? `${surahMeta.number}. ${surahMeta.romanized}`
              : 'Coran'}
          </Text>
        </TouchableOpacity>

        {/* Bouton Choisir la sourate */}
        <TouchableOpacity
          style={[
            styles.reciterBtn,
            {
              backgroundColor: isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)',
              borderColor: theme.borderGold,
              borderWidth: 1,
            },
            isRTL && { flexDirection: 'row-reverse' },
            { marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0 },
          ]}
          onPress={onOpenSurahPicker || onOpenReciterPicker || onOpenQuran}
          activeOpacity={0.7}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Ionicons name="list-outline" size={14} color={theme.borderGold} />
          <Text style={[styles.reciterName, { color: isDark ? '#f2e7d2' : theme.textPrimary }]} numberOfLines={1}>
            {language === 'ar'
              ? 'اختيار السورة'
              : language === 'en'
              ? 'Select Surah'
              : 'Choisir la sourate'}
          </Text>
          <Ionicons name="chevron-down" size={13} color={theme.borderGold} />
        </TouchableOpacity>

        {/* Croix fermeture */}
        <TouchableOpacity
          style={[
            styles.closeCornerBtn,
            {
              backgroundColor: isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)',
              borderColor: theme.borderGold,
              borderWidth: 1,
            },
          ]}
          onPress={onStop}
          activeOpacity={0.65}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Arrêter et fermer le lecteur audio"
        >
          <Ionicons name="close" size={16} color={theme.borderGold} />
        </TouchableOpacity>
      </View>

      {/* Line 2: Pastille de verset seule */}
      <View style={[styles.subRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View
          style={[
            styles.ayahPill,
            {
              backgroundColor: isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)',
              borderColor: theme.borderGold,
              borderWidth: 1,
            },
          ]}
        >
          <Text style={[styles.ayahPillText, { color: theme.gold }]}>
            {isRTL
              ? `آية ${toArabicDigits(ayahNumber)}/${toArabicDigits(surahMeta?.ayahCount || 0)}`
              : `v. ${ayahNumber}/${surahMeta?.ayahCount || '-'}`}
          </Text>
        </View>
      </View>

      {/* Middle Section: Centered Playback Controls */}
      <View style={[styles.controlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* Bouton œil (Afficher le Coran depuis l'accueil) */}
        {Boolean(handleOpenTarget) && (
          <TouchableOpacity
            style={[
              styles.eyeCenterBtn,
              {
                backgroundColor: isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)',
                borderColor: theme.borderGold,
                borderWidth: 1,
              },
            ]}
            onPress={handleOpenTarget}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'عرض المصحف عند الآية الحالية'
                : language === 'en'
                ? 'View verse in Quran'
                : 'Voir le verset dans le Coran'
            }
          >
            <Ionicons
              name="eye-outline"
              size={18}
              color={theme.borderGold}
            />
          </TouchableOpacity>
        )}

        {/* Bouton œil barré (Retour à l'accueil depuis le Coran) */}
        {!handleOpenTarget && Boolean(onCloseQuran) && (
          <TouchableOpacity
            style={[
              styles.eyeCenterBtn,
              {
                backgroundColor: isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)',
                borderColor: theme.borderGold,
                borderWidth: 1,
              },
            ]}
            onPress={onCloseQuran}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'ar'
                ? 'الرجوع إلى الصفحة الرئيسية'
                : language === 'en'
                ? 'Return to Home'
                : 'Retour à l’accueil'
            }
          >
            <Ionicons
              name="eye-off-outline"
              size={18}
              color={theme.borderGold}
            />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.smallBtn,
            {
              backgroundColor: isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)',
              borderColor: theme.borderGold,
              borderWidth: 1,
            },
          ]}
          onPress={isRTL ? onNext : onPrevious}
          onLongPress={isRTL ? onNextSurah : onPreviousSurah}
          delayLongPress={350}
          activeOpacity={0.7}
          accessibilityLabel="Verset précédent (Appui long: sourate précédente)"
        >
          <Ionicons name={isRTL ? 'play-skip-forward' : 'play-skip-back'} size={15} color={theme.borderGold} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.playBtn,
            {
              backgroundColor: theme.gold,
              borderColor: theme.borderGold,
              borderWidth: 1.5,
            },
          ]}
          onPress={onPlayPause}
          activeOpacity={0.7}
          accessibilityLabel={isPlaying ? 'Pause' : 'Lecture'}
        >
          {isLoading ? (
            <Ionicons name="reload" size={18} color="#081c15" />
          ) : isPlaying ? (
            <Ionicons name="pause" size={18} color="#081c15" />
          ) : (
            <Ionicons name="play" size={18} color="#081c15" style={{ marginLeft: 2 }} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.smallBtn,
            {
              backgroundColor: isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)',
              borderColor: theme.borderGold,
              borderWidth: 1,
            },
          ]}
          onPress={isRTL ? onPrevious : onNext}
          onLongPress={isRTL ? onPreviousSurah : onNextSurah}
          delayLongPress={350}
          activeOpacity={0.7}
          accessibilityLabel="Verset suivant (Appui long: sourate suivante)"
        >
          <Ionicons name={isRTL ? 'play-skip-back' : 'play-skip-forward'} size={15} color={theme.borderGold} />
        </TouchableOpacity>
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
              color={displayMuted ? '#EF4444' : theme.borderGold}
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
              style={[styles.sliderTrackBg, { backgroundColor: isDark ? 'rgba(242,231,210,0.18)' : 'rgba(0,0,0,0.08)' }]}
            >
              <View
                style={[
                  styles.sliderTrackFill,
                  {
                    width: `${displayVol * 100}%`,
                    backgroundColor: displayMuted ? theme.textMuted : theme.gold,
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
                  backgroundColor: displayMuted ? theme.textMuted : theme.gold,
                  borderColor: isDark ? '#0f4d44' : theme.card,
                  transform: [{ scale: isDragging ? 1.25 : 1.0 }],
                },
              ]}
            />
          </View>

          <Text style={[styles.volumeText, { color: isDark ? '#f2e7d2' : theme.textSecondary }]}>
            {displayMuted ? (isRTL ? 'كتم' : 'Muet') : `${Math.round(displayVol * 100)}%`}
          </Text>
        </View>
      )}
    </GoldBorderCard>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 22,
    marginHorizontal: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  titleCell: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  surahTitle: {
    fontSize: 15.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    flexShrink: 1,
    letterSpacing: 0.2,
  },
  ayahPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    flexShrink: 0,
  },
  ayahPillText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  closeCornerBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  reciterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 10,
    borderWidth: 1,
    flexShrink: 1,
  },
  reciterName: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    flexShrink: 1,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 9,
    marginBottom: 4,
  },
  eyeCenterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  smallBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    width: 34,
    textAlign: 'center',
  },
});
