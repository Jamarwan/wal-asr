import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { AyahData, QuranTranslationLang } from '../../quran/types';
import { toArabicDigits } from '../../lib/i18n/translations';
import { GoldBorderCard } from '../GoldBorderCard';

interface Props {
  ayah: AyahData;
  translationLang: QuranTranslationLang;
  isRTL: boolean;
  arabicFontSize: number;
  translationFontSize: number;
  isPlaying: boolean;
  isLoading: boolean;
  activeWordIndex?: number | null;
  onPlayPress: () => void;
  onWordPress?: (wordNumber: number) => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onOpenTafsir?: () => void;
  onShareAyah?: () => void;
  juzNumberStart?: number;
  hizbNumberStart?: number;
}

const AyahCardComponent: React.FC<Props> = ({
  ayah,
  translationLang,
  isRTL,
  arabicFontSize,
  translationFontSize,
  isPlaying,
  isLoading,
  activeWordIndex,
  onPlayPress,
  onWordPress,
  isFavorite = false,
  onToggleFavorite,
  onOpenTafsir,
  onShareAyah,
  juzNumberStart,
  hizbNumberStart,
}) => {
  const { theme, isDark } = useTheme();
  const accessibilityLabels = isRTL
    ? {
        tafsir: 'عرض التفسير',
        share: 'مشاركة الآية',
        removeFavorite: 'إزالة من المفضلة',
        addFavorite: 'إضافة إلى المفضلة',
        pause: 'إيقاف مؤقت',
        play: 'استماع إلى هذه الآية',
      }
    : translationLang === 'en'
      ? {
          tafsir: 'View tafsir',
          share: 'Share this verse',
          removeFavorite: 'Remove from favorites',
          addFavorite: 'Add to favorites',
          pause: 'Pause',
          play: 'Listen to this verse',
        }
      : {
          tafsir: 'Consulter le tafsir',
          share: 'Partager ce verset',
          removeFavorite: 'Retirer des favoris',
          addFavorite: 'Ajouter aux favoris',
          pause: 'Pause',
          play: 'Écouter ce verset',
        };

  const translationText =
    translationLang === 'fr'
      ? ayah.translationFr
      : translationLang === 'en'
        ? ayah.translationEn
        : null;

  const goldTintBg = isDark ? 'rgba(207, 174, 104, 0.14)' : 'rgba(207, 174, 104, 0.10)';

  return (
    <GoldBorderCard
      borderWidth={isPlaying ? 2 : 1.5}
      borderRadius={24}
      glow={isPlaying}
      angle="diagonal"
      innerBackgroundColor={theme.card}
      style={{ marginBottom: 12 }}
      contentStyle={{ padding: 16 }}
    >
      {/* Top action row: Ayah index, Juz badge, Sajda badge, Favorite & Audio play button */}
      <View style={[styles.topRow, isRTL && styles.topRowRTL]}>
        <View style={[styles.leftMeta, isRTL && styles.leftMetaRTL]}>
          <GoldBorderCard
            borderWidth={1}
            borderRadius={10}
            glow={isPlaying}
            innerGradient={isPlaying}
            innerBackgroundColor={isDark ? '#2b2416' : '#fef7e6'}
          >
            <View style={styles.ayahBadgeInner}>
              <Text
                style={[
                  styles.ayahBadgeText,
                  {
                    color: isPlaying ? '#081c15' : (isDark ? theme.goldLight : theme.goldDeep),
                    fontFamily: isPlaying ? 'Outfit_700Bold' : 'Outfit_600SemiBold',
                  },
                ]}
              >
                {translationLang === 'ar_only' ? toArabicDigits(ayah.ayahNumber) : ayah.ayahNumber}
              </Text>
            </View>
          </GoldBorderCard>

          {juzNumberStart && (
            <GoldBorderCard
              borderWidth={1}
              borderRadius={8}
              innerBackgroundColor={isDark ? '#2b2416' : '#fef7e6'}
            >
              <View style={styles.juzBadgeInner}>
                <Text style={[styles.juzText, { color: isDark ? '#f8e8ac' : '#835e24' }]}>
                  {translationLang === 'ar_only' ? `الجزء ${toArabicDigits(juzNumberStart)}` : `Juz ${juzNumberStart}`}
                </Text>
              </View>
            </GoldBorderCard>
          )}

          {hizbNumberStart && (
            <GoldBorderCard
              borderWidth={1}
              borderRadius={8}
              innerBackgroundColor={isDark ? '#2b2416' : '#fef7e6'}
            >
              <View style={styles.juzBadgeInner}>
                <Text style={[styles.juzText, { color: isDark ? '#f8e8ac' : '#835e24' }]}>
                  {translationLang === 'ar_only' ? `الحزب ${toArabicDigits(hizbNumberStart)}` : `Hizb ${hizbNumberStart}`}
                </Text>
              </View>
            </GoldBorderCard>
          )}

          {ayah.isSajda && (
            <GoldBorderCard
              borderWidth={1}
              borderRadius={8}
              innerBackgroundColor={isDark ? '#2b2416' : '#fef7e6'}
            >
              <View style={styles.sajdaBadgeInner}>
                <Text style={[styles.sajdaText, { color: isDark ? '#f8e8ac' : '#835e24' }]}>
                  ۩ سجدة
                </Text>
              </View>
            </GoldBorderCard>
          )}
        </View>

        <View style={[styles.rightActions, isRTL && styles.rightActionsRTL]}>
          {onOpenTafsir && (
            <GoldBorderCard
              borderWidth={1}
              borderRadius={16}
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity
                style={styles.actionBtnInner}
                onPress={onOpenTafsir}
                activeOpacity={0.7}
                accessibilityLabel={accessibilityLabels.tafsir}
              >
                <Ionicons
                  name="book-outline"
                  size={15}
                  color={theme.textPrimary}
                />
              </TouchableOpacity>
            </GoldBorderCard>
          )}

          {onShareAyah && (
            <GoldBorderCard
              borderWidth={1}
              borderRadius={16}
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity
                style={styles.actionBtnInner}
                onPress={onShareAyah}
                activeOpacity={0.7}
                accessibilityLabel={accessibilityLabels.share}
              >
                <Ionicons
                  name="share-social-outline"
                  size={15}
                  color={theme.textPrimary}
                />
              </TouchableOpacity>
            </GoldBorderCard>
          )}

          {onToggleFavorite && (
            <GoldBorderCard
              borderWidth={1}
              borderRadius={16}
              innerBackgroundColor={isFavorite ? (isDark ? '#2b2416' : '#fef7e6') : theme.cardAlt}
            >
              <TouchableOpacity
                style={styles.actionBtnInner}
                onPress={onToggleFavorite}
                activeOpacity={0.7}
                accessibilityLabel={isFavorite ? accessibilityLabels.removeFavorite : accessibilityLabels.addFavorite}
              >
                <Ionicons
                  name={isFavorite ? 'bookmark' : 'bookmark-outline'}
                  size={16}
                  color={isFavorite ? theme.goldLight : theme.textPrimary}
                />
              </TouchableOpacity>
            </GoldBorderCard>
          )}

          <GoldBorderCard
            borderWidth={1}
            borderRadius={16}
            glow={isPlaying}
            innerGradient={true}
          >
            <TouchableOpacity
              style={styles.actionBtnInner}
              onPress={onPlayPress}
              activeOpacity={0.7}
              accessibilityLabel={isPlaying ? accessibilityLabels.pause : accessibilityLabels.play}
            >
              {isLoading ? (
                <Ionicons name="reload" size={16} color="#081c15" />
              ) : isPlaying ? (
                <Ionicons name="pause" size={16} color="#081c15" />
              ) : (
                <Ionicons name="play" size={16} color="#081c15" style={{ marginLeft: 1 }} />
              )}
            </TouchableOpacity>
          </GoldBorderCard>
        </View>
      </View>

      {/* Arabic text with Uthmani script */}
      <View
        style={[
          styles.arabicContainer,
          isPlaying && {
            backgroundColor: theme.badgeBg,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
          },
        ]}
      >
        <Text
          style={[
            styles.arabicText,
            {
              color: isPlaying ? '#F2E7D2' : theme.textPrimary,
              fontSize: arabicFontSize,
              lineHeight: Math.round(arabicFontSize * 2.1),
            },
          ]}
        >
          {ayah.arabic}{' '}
          <Text style={[styles.ayahEndSymbol, { color: isPlaying ? '#F2E7D2' : theme.gold }]}>
            {toArabicIndic(ayah.ayahNumber)}
          </Text>
        </Text>
      </View>

      {/* Translation (Hamidullah French default or English) */}
      {translationText && (
        <View
          style={[
            styles.translationContainer,
            {
              borderTopColor: theme.borderGold,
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
    </GoldBorderCard>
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
  topRowRTL: {
    flexDirection: 'row-reverse',
  },
  leftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leftMetaRTL: {
    flexDirection: 'row-reverse',
  },
  ayahBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahBadgeInner: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahBadgeText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  juzBadgeInner: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  juzText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  sajdaBadgeInner: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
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
  rightActionsRTL: {
    flexDirection: 'row-reverse',
  },
  actionBtnInner: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabicContainer: {
    marginBottom: 12,
  },
  arabicText: {
    textAlign: 'right',
    writingDirection: 'rtl',
    fontFamily: 'KFGQPCHafs',
    letterSpacing: 0,
  },
  activeWordText: {
    fontFamily: 'KFGQPCHafs',
    borderRadius: 6,
    overflow: 'hidden',
  },
  ayahEndSymbol: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 22,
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
    prev.isRTL === next.isRTL &&
    prev.activeWordIndex === next.activeWordIndex &&
    prev.ayah.arabic === next.ayah.arabic &&
    prev.ayah.translationFr === next.ayah.translationFr &&
    prev.ayah.translationEn === next.ayah.translationEn
  );
});
