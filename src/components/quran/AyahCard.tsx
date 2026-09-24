import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { AyahData, QuranTranslationLang } from '../../quran/types';

interface Props {
  ayah: AyahData;
  translationLang: QuranTranslationLang;
  arabicFontSize: number;
  translationFontSize: number;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayPress: () => void;
}

export const AyahCard: React.FC<Props> = ({
  ayah,
  translationLang,
  arabicFontSize,
  translationFontSize,
  isPlaying,
  isLoading,
  onPlayPress,
}) => {
  const { theme } = useTheme();

  const translationText =
    translationLang === 'fr'
      ? ayah.translationFr
      : translationLang === 'en'
      ? ayah.translationEn
      : null;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isPlaying ? theme.emerald + '14' : theme.card,
          borderColor: isPlaying ? theme.emerald : theme.border,
        },
      ]}
    >
      {/* Top action row: Ayah index and audio play button */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.ayahBadge,
            {
              backgroundColor: isPlaying ? theme.emerald : theme.badgeBg,
              borderColor: isPlaying ? theme.emeraldLight : theme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.ayahBadgeText,
              { color: isPlaying ? '#FFFFFF' : theme.emerald },
            ]}
          >
            {ayah.ayahNumber}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.audioBtn,
            {
              backgroundColor: isPlaying ? theme.emerald : theme.badgeBg,
              borderColor: isPlaying ? theme.emeraldLight : theme.border,
            },
          ]}
          onPress={onPlayPress}
          activeOpacity={0.7}
          accessibilityLabel={isPlaying ? 'Pause' : 'Écouter ce verset'}
        >
          {isLoading ? (
            <Ionicons name="reload" size={16} color={isPlaying ? '#FFFFFF' : theme.emerald} />
          ) : isPlaying ? (
            <Ionicons name="pause" size={16} color="#FFFFFF" />
          ) : (
            <Ionicons name="play" size={16} color={theme.emerald} />
          )}
        </TouchableOpacity>
      </View>

      {/* Arabic text with Uthmani script */}
      <View style={styles.arabicContainer}>
        <Text
          style={[
            styles.arabicText,
            {
              color: theme.textPrimary,
              fontSize: arabicFontSize,
              lineHeight: Math.round(arabicFontSize * 1.9),
            },
          ]}
        >
          {ayah.arabic}{' '}
          <Text style={[styles.ayahEndSymbol, { color: theme.gold }]}>
            ۝{toArabicIndic(ayah.ayahNumber)}
          </Text>
        </Text>
      </View>

      {/* Translation (Hamidullah French default or English) */}
      {translationText && (
        <View
          style={[
            styles.translationContainer,
            {
              borderTopColor: theme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.translationText,
              {
                color: theme.textPrimary,
                fontSize: translationFontSize,
                lineHeight: Math.round(translationFontSize * 1.55),
              },
            ]}
          >
            {translationText}
          </Text>
        </View>
      )}
    </View>
  );
};

function toArabicIndic(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((d) => digits[parseInt(d, 10)] || d)
    .join('');
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  ayahBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  ayahBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  audioBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  arabicContainer: {
    marginBottom: 12,
  },
  arabicText: {
    textAlign: 'right',
    writingDirection: 'rtl',
    fontWeight: '500',
    letterSpacing: 0,
  },
  ayahEndSymbol: {
    fontWeight: '700',
    fontSize: 20,
  },
  translationContainer: {
    borderTopWidth: 1,
    paddingTop: 10,
  },
  translationText: {
    fontWeight: '400',
    letterSpacing: 0.1,
  },
});
