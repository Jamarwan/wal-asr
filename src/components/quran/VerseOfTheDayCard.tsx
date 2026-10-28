import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { getVerseOfTheDay } from '../../quran/verseOfTheDayService';
import { VerseShareModal } from './VerseShareModal';
import { useQuranAudio } from '../../quran/useQuranAudio';
import { formatQuranReference } from '../../lib/i18n/translations';

interface VerseOfTheDayCardProps {
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
  isPlaying?: boolean;
  language?: string;
  date?: Date;
  style?: any;
}

export const VerseOfTheDayCard: React.FC<VerseOfTheDayCardProps> = ({
  onOpenQuranToAyah,
  onPlayAyah,
  isPlaying: isPlayingProp,
  language = 'fr',
  date,
  style,
}) => {
  const { theme, isDark } = useTheme();
  const referenceDate = date ?? new Date();
  const verse = useMemo(
    () => getVerseOfTheDay(referenceDate),
    [referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate()]
  );
  const [shareModalVisible, setShareModalVisible] = useState<boolean>(false);
  const quranAudio = useQuranAudio();

  const isRTL = language === 'ar';

  const isThisVerseCurrent =
    quranAudio.surahNumber === verse.surahNumber &&
    quranAudio.ayahNumber === verse.ayahNumber;

  const isPlaying =
    isPlayingProp !== undefined
      ? isPlayingProp
      : (quranAudio.isPlaying && isThisVerseCurrent);

  const isLoading = isThisVerseCurrent && quranAudio.isLoading;

  const handlePlayToggle = () => {
    if (onPlayAyah) {
      onPlayAyah(verse.surahNumber, verse.ayahNumber);
    } else {
      quranAudio.togglePlaySingleAyah(verse.surahNumber, verse.ayahNumber);
    }
  };

  return (
    <>
      <View style={[styles.card, style]}>
        {/* Top Header Row - exactly like WeatherSummaryCard and CalendarCard */}
        <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={12}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <View
              style={[
                styles.badge,
                { backgroundColor: 'transparent', borderWidth: 0 },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Ionicons name="sparkles" size={13} color={theme.sectionBadgeIcon} />
              <Text style={[styles.badgeText, { color: theme.sectionBadgeText }]}>
                {language === 'ar' ? 'آية اليوم' : language === 'en' ? 'VERSE OF THE DAY' : 'VERSET DU JOUR'}
              </Text>
            </View>
          </GoldBorderCard>

          <TouchableOpacity
            style={[styles.moreBtn, isRTL && { flexDirection: 'row-reverse' }]}
            onPress={() => onOpenQuranToAyah?.(verse.surahNumber, verse.ayahNumber)}
            activeOpacity={0.7}
          >
            <Text style={[styles.themeTagText, { color: theme.gold }]}>
              {language === 'ar' ? verse.themeAr : verse.themeFr}
            </Text>
            <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={13} color={theme.gold} />
          </TouchableOpacity>
        </View>

        {/* Main Card with Wal-Asr Gold Border & theme.card background */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.tileContent}
        >
          {/* Arabic Verse */}
          <View style={styles.arabicBox}>
            <Text
              style={[
                styles.arabicText,
                { color: theme.textPrimary },
              ]}
            >
              ﴿ {verse.arabic} ﴾
            </Text>
          </View>

          {/* Translation */}
          {language !== 'ar' && (
            <View style={styles.translationBox}>
              <Text
                style={[
                  styles.translationText,
                  { color: theme.textSecondary },
                ]}
              >
                « {language === 'en' ? verse.translationEn : verse.translationFr} »
              </Text>
            </View>
          )}

          {/* Reference & Actions */}
          <View style={[styles.footerRow, { borderTopColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.refGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.refSurah, { color: theme.gold }]}>
                {language === 'ar'
                  ? `سورة ${verse.surahArabic}`
                  : language === 'en'
                  ? `Surah ${verse.surahRomanized}`
                  : `Sourate ${verse.surahRomanized}`}
              </Text>
              <Text style={[styles.refAyah, { color: theme.textMuted }, isRTL && { writingDirection: 'ltr' }]}>
                {isRTL
                  ? formatQuranReference(verse.surahNumber, verse.ayahNumber, true)
                  : `· ${formatQuranReference(verse.surahNumber, verse.ayahNumber)}`}
              </Text>
            </View>

            <View style={styles.actionsGroup}>
              <GoldBorderCard
                borderWidth={1}
                borderRadius={16}
                angle="diagonal"
                glow={isPlaying}
                innerGradient={true}
              >
                <TouchableOpacity
                  style={styles.iconActionBtn}
                  onPress={handlePlayToggle}
                  activeOpacity={0.75}
                  accessibilityLabel={
                    isPlaying
                      ? language === 'ar' ? 'إيقاف مؤقت' : language === 'en' ? 'Pause' : 'Pause'
                      : language === 'ar' ? 'استماع إلى الآية' : language === 'en' ? 'Listen to verse' : 'Écouter le verset'
                  }
                >
                  <Ionicons
                    name={isLoading ? 'reload' : isPlaying ? 'pause' : 'play'}
                    size={14}
                    color="#081c15"
                    style={!isPlaying && !isLoading ? { marginLeft: 1 } : undefined}
                  />
                </TouchableOpacity>
              </GoldBorderCard>

              {onOpenQuranToAyah && (
                <GoldBorderCard
                  borderWidth={1}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={theme.cardAlt}
                >
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => onOpenQuranToAyah(verse.surahNumber, verse.ayahNumber)}
                    activeOpacity={0.75}
                    accessibilityLabel={
                      language === 'ar' ? 'قراءة في القرآن الكريم' : language === 'en' ? 'Read in the Holy Quran' : 'Lire dans le Saint Coran'
                    }
                  >
                    <Ionicons name="book-outline" size={14} color={theme.textPrimary} />
                  </TouchableOpacity>
                </GoldBorderCard>
              )}

              <GoldBorderCard
                borderWidth={1}
                borderRadius={16}
                angle="diagonal"
                innerBackgroundColor={theme.cardAlt}
              >
                <TouchableOpacity
                  style={styles.iconActionBtn}
                  onPress={() => setShareModalVisible(true)}
                  activeOpacity={0.75}
                  accessibilityLabel={
                    language === 'ar' ? 'مشاركة الآية' : language === 'en' ? 'Share verse' : 'Partager le verset'
                  }
                >
                  <Ionicons name="share-social-outline" size={14} color={theme.textPrimary} />
                </TouchableOpacity>
              </GoldBorderCard>
            </View>
          </View>
        </GoldBorderCard>
      </View>

      {/* Share Modal */}
      <VerseShareModal
        visible={shareModalVisible}
        surahNumber={verse.surahNumber}
        ayahNumber={verse.ayahNumber}
        arabicText={verse.arabic}
        translationFr={verse.translationFr}
        translationEn={verse.translationEn}
        language={language}
        onClose={() => setShareModalVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  badgeText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  themeTagText: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
  },
  tileContent: {
    padding: 16,
  },
  arabicBox: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  arabicText: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 21,
    lineHeight: 38,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  translationBox: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  translationText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  refGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refSurah: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
  },
  refAyah: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
