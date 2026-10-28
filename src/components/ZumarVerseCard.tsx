import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { VerseShareModal } from './quran/VerseShareModal';
import { useQuranAudio } from '../quran/useQuranAudio';
import { formatQuranReference } from '../lib/i18n/translations';
import { SURAH_LOADERS } from '../quran/surahLoaders';

const SURAH_NUMBER = 39;
const AYAH_NUMBER = 5;

// Strictement extrait du Saint Coran embarqué (assets/quran/surahs/039.json)
const surah39Data = SURAH_LOADERS[SURAH_NUMBER] ? SURAH_LOADERS[SURAH_NUMBER]() : null;
const ARABIC_TEXT: string =
  surah39Data?.arabic?.[AYAH_NUMBER - 1] ??
  'خَلَقَ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ بِٱلْحَقِّ ۖ يُكَوِّرُ ٱلَّيْلَ عَلَى ٱلنَّهَارِ وَيُكَوِّرُ ٱلنَّهَارَ عَلَى ٱلَّيْلِ ۖ وَسَخَّرَ ٱلشَّمْسَ وَٱلْقَمَرَ ۖ كُلٌّۭ يَجْرِى لِأَجَلٍۢ مُّسَمًّى ۗ أَلَا هُوَ ٱلْعَزِيزُ ٱلْغَفَّٰرُ';

const TRANSLATION_FR: string =
  surah39Data?.translation?.[AYAH_NUMBER - 1] ??
  "Il a créé les cieux et la terre en toute vérité. Il enroule la nuit sur le jour et enroule le jour sur la nuit, et Il a assujetti le soleil et la lune à poursuivre chacun sa course pour un terme fixé. C'est bien Lui le Puissant, le Grand Pardonneur!";

const TRANSLATION_EN: string =
  surah39Data?.translationEn?.[AYAH_NUMBER - 1] ??
  'He created the heavens and earth in truth. He wraps the night over the day and wraps the day over the night and has subjected the sun and the moon, each running [its course] for a specified term. Unquestionably, He is the Exalted in Might, the Perpetual Forgiver.';

export interface ZumarVerseCardProps {
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
  isPlaying?: boolean;
  language?: string;
  style?: StyleProp<ViewStyle>;
}

export const ZumarVerseCard: React.FC<ZumarVerseCardProps> = ({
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

  const labelPlay =
    language === 'ar'
      ? isPlaying
        ? 'إيقاف مؤقت'
        : 'استمع إلى الآية'
      : language === 'en'
      ? isPlaying
        ? 'Pause'
        : 'Listen to ayah'
      : isPlaying
      ? 'Pause'
      : 'Écouter le verset';

  const labelRead =
    language === 'ar'
      ? 'قراءة في المصحف الشريف'
      : language === 'en'
      ? 'Read in Holy Quran'
      : 'Lire dans le Saint Coran';

  const labelShare =
    language === 'ar' ? 'مشاركة الآية' : language === 'en' ? 'Share ayah' : 'Partager le verset';

  return (
    <>
      <View style={[styles.card, style]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.tileContent}
        >
          {/* Verset Arabe Sacré (KFGQPCHafs) */}
          <View style={styles.arabicBox}>
            <Text style={[styles.arabicText, { color: theme.textPrimary }]}>
              ﴿ {ARABIC_TEXT} ﴾
            </Text>
          </View>

          {/* Traduction (masquée en arabe conformément au standard Wal-Asr) */}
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

          {/* Ligne de Pied : Référence & Actions */}
          <View style={[styles.footerRow, { borderTopColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.refGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.refSurah, { color: theme.gold }]}>
                {language === 'ar' ? 'سورة الزمر' : language === 'en' ? 'Surah Az-Zumar' : 'Sourate Az-Zumar'}
              </Text>
              <Text style={[styles.refAyah, { color: theme.textMuted }, isRTL && { writingDirection: 'ltr' }]}>
                {isRTL ? formatQuranReference(SURAH_NUMBER, AYAH_NUMBER, true) : `· ${formatQuranReference(SURAH_NUMBER, AYAH_NUMBER)}`}
              </Text>
            </View>

            <View style={styles.actionsGroup}>
              {/* Bouton 1 : Audio Signature Or Wal-Asr (7-stops) */}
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
                  accessibilityLabel={labelPlay}
                >
                  <Ionicons
                    name={isLoading ? 'reload' : isPlaying ? 'pause' : 'play'}
                    size={14}
                    color="#081c15"
                    style={!isPlaying && !isLoading ? { marginLeft: 1 } : undefined}
                  />
                </TouchableOpacity>
              </GoldBorderCard>

              {/* Bouton 2 : Consulter dans le Saint Coran */}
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
                    accessibilityLabel={labelRead}
                  >
                    <Ionicons name="book-outline" size={14} color={theme.textPrimary} />
                  </TouchableOpacity>
                </GoldBorderCard>
              )}

              {/* Bouton 3 : Partager le Verset */}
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
                  accessibilityLabel={labelShare}
                >
                  <Ionicons name="share-social-outline" size={14} color={theme.textPrimary} />
                </TouchableOpacity>
              </GoldBorderCard>
            </View>
          </View>
        </GoldBorderCard>
      </View>

      {/* Modal de Partage Officiel */}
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
    marginTop: 14,
    marginBottom: 0,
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
  arabicExegesisText: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 14.5,
    lineHeight: 25,
    fontStyle: 'normal',
    writingDirection: 'rtl',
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
