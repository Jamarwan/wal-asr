import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { VerseShareModal } from './quran/VerseShareModal';
import { useQuranAudio } from '../quran/useQuranAudio';
import { formatQuranReference } from '../lib/i18n/translations';

const SURAH_NUMBER = 2;
const AYAH_NUMBER = 144;

const ARABIC_TEXT =
  'قَدْ نَرَىٰ تَقَلُّبَ وَجْهِكَ فِى ٱلسَّمَآءِ ۖ فَلَنُوَلِّيَنَّكَ قِبْلَةًۭ تَرْضَىٰهَا ۚ فَوَلِّ وَجْهَكَ شَطْرَ ٱلْمَسْجِدِ ٱلْحَرَامِ ۚ وَحَيْثُ مَا كُنتُمْ فَوَلُّوا۟ وُجُوهَكُمْ شَطْرَهُۥ ۗ وَإِنَّ ٱلَّذِينَ أُوتُوا۟ ٱلْكِتَٰبَ لَيَعْلَمُونَ أَنَّهُ ٱلْحَقُّ مِن رَّبِّهِمْ ۗ وَمَا ٱللَّهُ بِغَٰفِلٍ عَمَّا يَعْمَلُونَ';

const TRANSLATION_FR =
  'Certes nous te voyons tourner le visage en tous sens dans le ciel. Nous te faisons donc orienter vers une direction qui te plaît. Tourne donc ton visage vers la Mosquée sacrée. Où que vous soyez, tournez-y vos visages. Certes, ceux à qui le Livre a été donné savent bien que c’est la vérité venue de leur Seigneur. Et Allah n’est pas inattentif à ce qu’ils font.';

const TRANSLATION_EN =
  'We have certainly seen the turning of your face, [O Muhammad], toward the heaven, and We will surely turn you to a qiblah with which you will be pleased. So turn your face toward al-Masjid al-Haram. And wherever you [believers] are, turn your faces toward it [in prayer]. Indeed, those who have been given the Scripture well know that it is the truth from their Lord. And Allah is not unaware of what they do.';

interface QiblaVerseCardProps {
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
  isPlaying?: boolean;
  language?: string;
  style?: any;
}

export const QiblaVerseCard: React.FC<QiblaVerseCardProps> = ({
  onOpenQuranToAyah,
  onPlayAyah,
  isPlaying: isPlayingProp,
  language = 'fr',
  style,
}) => {
  const { theme } = useTheme();
  const [shareModalVisible, setShareModalVisible] = useState<boolean>(false);
  const quranAudio = useQuranAudio();

  const isRTL = language === 'ar';

  const isThisVerseCurrent =
    quranAudio.surahNumber === SURAH_NUMBER &&
    quranAudio.ayahNumber === AYAH_NUMBER;

  const isPlaying =
    isPlayingProp !== undefined
      ? isPlayingProp
      : (quranAudio.isPlaying && isThisVerseCurrent);

  const isLoading = isThisVerseCurrent && quranAudio.isLoading;

  const handlePlayToggle = () => {
    if (onPlayAyah) {
      onPlayAyah(SURAH_NUMBER, AYAH_NUMBER);
    } else {
      quranAudio.togglePlaySingleAyah(SURAH_NUMBER, AYAH_NUMBER);
    }
  };

  return (
    <>
      <View style={[styles.card, style]}>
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
              ﴿ {ARABIC_TEXT} ﴾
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
                « {language === 'en' ? TRANSLATION_EN : TRANSLATION_FR} »
              </Text>
            </View>
          )}

          {/* Reference & Actions */}
          <View style={[styles.footerRow, { borderTopColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.refGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.refSurah, { color: theme.gold }]}>
                {language === 'ar' ? 'سورة البقرة' : 'Sourate Al-Baqarah'}
              </Text>
              <Text style={[styles.refAyah, { color: theme.textMuted }, isRTL && { writingDirection: 'ltr' }]}>
                {isRTL ? formatQuranReference(SURAH_NUMBER, AYAH_NUMBER, true) : `· ${formatQuranReference(SURAH_NUMBER, AYAH_NUMBER)}`}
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
                  accessibilityLabel={isPlaying ? (language === 'ar' ? 'إيقاف مؤقت' : language === 'en' ? 'Pause' : 'Mettre en pause') : (language === 'ar' ? 'استماع إلى الآية' : language === 'en' ? 'Listen to verse' : 'Écouter le verset')}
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
                    onPress={() => onOpenQuranToAyah(SURAH_NUMBER, AYAH_NUMBER)}
                    activeOpacity={0.75}
                    accessibilityLabel={language === 'ar' ? 'قراءة في القرآن الكريم' : language === 'en' ? 'Read in the Holy Quran' : 'Lire dans le Saint Coran'}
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
                  accessibilityLabel={language === 'ar' ? 'مشاركة الآية' : language === 'en' ? 'Share verse' : 'Partager le verset'}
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
        surahNumber={SURAH_NUMBER}
        ayahNumber={AYAH_NUMBER}
        arabicText={ARABIC_TEXT}
        translationFr={TRANSLATION_FR}
        translationEn={TRANSLATION_EN}
        language={language}
        onClose={() => setShareModalVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    marginVertical: 10,
  },
  tileContent: {
    paddingVertical: 14,
    paddingHorizontal: 16,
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
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  refGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refSurah: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    letterSpacing: 0.3,
  },
  refAyah: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
