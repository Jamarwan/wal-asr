import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onStop: () => void;
  onOpenReciterPicker: () => void;
}

export const QuranMiniPlayer: React.FC<Props> = ({
  surahNumber,
  ayahNumber,
  reciterId,
  isPlaying,
  isLoading,
  onPlayPause,
  onNext,
  onPrevious,
  onStop,
  onOpenReciterPicker,
}) => {
  const { theme } = useTheme();
  const surahMeta = getSurahMeta(surahNumber);
  const reciter = getReciter(reciterId);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderColor: theme.emerald,
        },
      ]}
    >
      {/* Left: Recitation details */}
      <View style={styles.infoCol}>
        <View style={styles.titleRow}>
          <Text style={[styles.surahTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            {surahMeta ? `${surahMeta.number}. ${surahMeta.romanized}` : 'Coran'}
          </Text>
          <View style={[styles.ayahPill, { backgroundColor: theme.emerald + '20' }]}>
            <Text style={[styles.ayahPillText, { color: theme.emerald }]}>
              v. {ayahNumber}/{surahMeta?.ayahCount || '-'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.reciterBtn}
          onPress={onOpenReciterPicker}
          activeOpacity={0.7}
        >
          <Ionicons name="mic-outline" size={12} color={theme.emerald} />
          <Text style={[styles.reciterName, { color: theme.textSecondary }]} numberOfLines={1}>
            {reciter.name}
          </Text>
          <Ionicons name="chevron-down" size={11} color={theme.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Right: Audio playback controls */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={[styles.smallBtn, { backgroundColor: theme.badgeBg }]}
          onPress={onPrevious}
          activeOpacity={0.7}
          accessibilityLabel="Verset précédent"
        >
          <Ionicons name="play-skip-back" size={14} color={theme.textPrimary} />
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
          onPress={onNext}
          activeOpacity={0.7}
          accessibilityLabel="Verset suivant"
        >
          <Ionicons name="play-skip-forward" size={14} color={theme.textPrimary} />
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
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    marginHorizontal: 12,
    marginBottom: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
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
});
