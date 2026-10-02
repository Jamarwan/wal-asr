import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { AyahData, QuranTranslationLang } from '../../quran/types';
import { toArabicDigits } from '../../lib/i18n/translations';

interface Props {
  ayah: AyahData;
  translationLang: QuranTranslationLang;
  arabicFontSize: number;
  translationFontSize: number;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayPress: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  juzNumberStart?: number;
  hizbNumberStart?: number;
}

const AyahCardComponent: React.FC<Props> = ({
  ayah,
  translationLang,
  arabicFontSize,
  translationFontSize,
  isPlaying,
  isLoading,
  onPlayPress,
  isFavorite = false,
  onToggleFavorite,
  juzNumberStart,
  hizbNumberStart,
}) => {
  const { theme, isDark } = useTheme();

  const translationText =
    translationLang === 'fr'
      ? ayah.translationFr
      : translationLang === 'en'
      ? ayah.translationEn
      : null;

  const goldTintBg = isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isPlaying
            ? (isDark ? 'rgba(70, 160, 129, 0.15)' : 'rgba(0, 121, 142, 0.08)')
            : theme.card,
          borderColor: isPlaying
            ? theme.borderGold
            : (isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(207, 174, 104, 0.35)'),
          borderWidth: isPlaying ? 1.5 : 1,
        },
      ]}
    >
      {/* Top action row: Ayah index, Juz badge, Sajda badge, Favorite & Audio play button */}
      <View style={styles.topRow}>
        <View style={styles.leftMeta}>
          <View
            style={[
              styles.ayahBadge,
              {
                backgroundColor: isPlaying ? theme.gold : goldTintBg,
                borderColor: theme.borderGold,
                borderWidth: 1,
              },
            ]}
          >
            <Text
              style={[
                styles.ayahBadgeText,
                { color: isPlaying ? '#081c15' : theme.gold },
              ]}
            >
              {translationLang === 'ar_only' ? toArabicDigits(ayah.ayahNumber) : ayah.ayahNumber}
            </Text>
          </View>

          {juzNumberStart && (
            <View
              style={[
                styles.juzBadge,
                {
                  backgroundColor: goldTintBg,
                  borderColor: theme.borderGold,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.juzText, { color: theme.gold }]}>
                {translationLang === 'ar_only' ? `الجزء ${toArabicDigits(juzNumberStart)}` : `Juz ${juzNumberStart}`}
              </Text>
            </View>
          )}

          {hizbNumberStart && (
            <View
              style={[
                styles.juzBadge,
                {
                  backgroundColor: goldTintBg,
                  borderColor: theme.borderGold,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.juzText, { color: theme.gold }]}>
                {translationLang === 'ar_only' ? `الحزب ${toArabicDigits(hizbNumberStart)}` : `Hizb ${hizbNumberStart}`}
              </Text>
            </View>
          )}

          {ayah.isSajda && (
            <View
              style={[
                styles.sajdaBadge,
                { backgroundColor: theme.gold + '20', borderColor: theme.borderGold },
              ]}
            >
              <Text style={[styles.sajdaText, { color: theme.gold }]}>
                ۩ سجدة
              </Text>
            </View>
          )}
        </View>

        <View style={styles.rightActions}>
          {onToggleFavorite && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  backgroundColor: isFavorite ? 'rgba(207, 174, 104, 0.28)' : goldTintBg,
                  borderColor: theme.borderGold,
                  borderWidth: 1,
                },
              ]}
              onPress={onToggleFavorite}
              activeOpacity={0.7}
              accessibilityLabel={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            >
              <Ionicons
                name={isFavorite ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={theme.gold}
              />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: isPlaying ? theme.gold : goldTintBg,
                borderColor: theme.borderGold,
                borderWidth: 1,
              },
            ]}
            onPress={onPlayPress}
            activeOpacity={0.7}
            accessibilityLabel={isPlaying ? 'Pause' : 'Écouter ce verset'}
          >
            {isLoading ? (
              <Ionicons name="reload" size={16} color={isPlaying ? '#081c15' : theme.gold} />
            ) : isPlaying ? (
              <Ionicons name="pause" size={16} color="#081c15" />
            ) : (
              <Ionicons name="play" size={16} color={theme.gold} style={{ marginLeft: 1 }} />
            )}
          </TouchableOpacity>
        </View>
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
              borderTopColor: isDark ? 'rgba(207, 174, 104, 0.16)' : 'rgba(207, 174, 104, 0.25)',
            },
          ]}
        >
          <Text
            style={[
              styles.translationText,
              {
                color: theme.textSecondary,
                fontSize: translationFontSize,
                lineHeight: Math.round(translationFontSize * 1.6),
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
    .map((d) => digits[parseInt(d, 10)] ?? d)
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
  leftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ayahBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  ayahBadgeText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  juzBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  juzText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  sajdaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  sajdaText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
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
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    letterSpacing: 0,
  },
  ayahEndSymbol: {
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontSize: 20,
  },
  translationContainer: {
    borderTopWidth: 1,
    paddingTop: 10,
  },
  translationText: {
    fontFamily: 'Outfit_400Regular',
    fontWeight: '400',
    letterSpacing: 0.1,
  },
});

export const AyahCard = React.memo(AyahCardComponent, (prev, next) => {
  return (
    prev.ayah.ayahNumber === next.ayah.ayahNumber &&
    prev.ayah.surahNumber === next.ayah.surahNumber &&
    prev.isPlaying === next.isPlaying &&
    prev.isLoading === next.isLoading &&
    prev.isFavorite === next.isFavorite &&
    prev.arabicFontSize === next.arabicFontSize &&
    prev.translationFontSize === next.translationFontSize &&
    prev.translationLang === next.translationLang &&
    prev.ayah.arabic === next.ayah.arabic &&
    prev.ayah.translationFr === next.ayah.translationFr &&
    prev.ayah.translationEn === next.ayah.translationEn
  );
});
