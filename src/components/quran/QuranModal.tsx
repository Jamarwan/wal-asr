import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { AyahCard } from './AyahCard';
import { QuranMiniPlayer } from './QuranMiniPlayer';
import { ReciterPickerModal } from './ReciterPickerModal';
import { SurahPickerModal } from './SurahPickerModal';
import { loadSurah } from '../../quran/quranService';
import { getSurahMeta, SURAHS_CATALOG } from '../../quran/surahsCatalog';
import { AyahData, QuranTranslationLang, SurahDetail, SurahMeta } from '../../quran/types';
import { useQuranAudio } from '../../quran/useQuranAudio';

interface Props {
  visible: boolean;
  onClose: () => void;
  initialSurahNumber?: number;
}

export const QuranModal: React.FC<Props> = ({
  visible,
  onClose,
  initialSurahNumber = 1,
}) => {
  const { theme, isDark } = useTheme();
  const [currentSurahNumber, setCurrentSurahNumber] = useState<number>(initialSurahNumber);
  const [surahDetail, setSurahDetail] = useState<SurahDetail | null>(null);
  const [isLoadingSurah, setIsLoadingSurah] = useState<boolean>(true);

  // Translation display: 'fr' is strictly DEFAULT per user requirement
  const [translationLang, setTranslationLang] = useState<QuranTranslationLang>('fr');

  // Font sizing
  const [arabicFontSize, setArabicFontSize] = useState<number>(24);
  const [translationFontSize, setTranslationFontSize] = useState<number>(14);

  // Sub-modals
  const [isSurahPickerVisible, setIsSurahPickerVisible] = useState(false);
  const [isReciterPickerVisible, setIsReciterPickerVisible] = useState(false);

  // Audio hook
  const audio = useQuranAudio();
  const flatListRef = useRef<FlatList<AyahData>>(null);

  // Load surah data on mount or when surah number changes
  useEffect(() => {
    let isMounted = true;
    setIsLoadingSurah(true);

    loadSurah(currentSurahNumber).then((detail) => {
      if (isMounted) {
        setSurahDetail(detail);
        setIsLoadingSurah(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [currentSurahNumber]);

  // Auto-scroll to currently playing ayah when reciting
  useEffect(() => {
    if (
      audio.isPlaying &&
      audio.surahNumber === currentSurahNumber &&
      audio.ayahNumber &&
      surahDetail?.ayahs?.length
    ) {
      const targetIndex = audio.ayahNumber - 1;
      if (targetIndex >= 0 && targetIndex < surahDetail.ayahs.length) {
        try {
          flatListRef.current?.scrollToIndex({
            index: targetIndex,
            animated: true,
            viewPosition: 0.25,
          });
        } catch {
          // If out of measured bounds, ignore
        }
      }
    }
  }, [audio.ayahNumber, audio.isPlaying, audio.surahNumber, currentSurahNumber, surahDetail]);

  const surahMeta = surahDetail?.meta || getSurahMeta(currentSurahNumber) || SURAHS_CATALOG[0];

  const handleSelectSurah = (meta: SurahMeta) => {
    setCurrentSurahNumber(meta.number);
  };

  const handlePlayWholeSurah = async () => {
    await audio.playAyah(currentSurahNumber, 1, audio.reciterId);
  };

  const increaseFontSize = () => {
    setArabicFontSize((prev) => Math.min(prev + 2, 36));
    setTranslationFontSize((prev) => Math.min(prev + 1, 20));
  };

  const decreaseFontSize = () => {
    setArabicFontSize((prev) => Math.max(prev - 2, 18));
    setTranslationFontSize((prev) => Math.max(prev - 1, 12));
  };

  const toggleTranslationLang = () => {
    if (translationLang === 'fr') {
      setTranslationLang('en');
    } else if (translationLang === 'en') {
      setTranslationLang('ar_only');
    } else {
      setTranslationLang('fr');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.bg}
        />

        {/* Header navigation bar */}
        <View style={[styles.navBar, { borderBottomColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: theme.badgeBg }]}
            onPress={onClose}
            activeOpacity={0.7}
            accessibilityLabel="Fermer le Coran"
          >
            <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
          </TouchableOpacity>

          {/* Surah Picker Trigger Pill */}
          <TouchableOpacity
            style={[
              styles.surahSelectorPill,
              { backgroundColor: theme.badgeBg, borderColor: theme.border },
            ]}
            onPress={() => setIsSurahPickerVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={[styles.surahSelectorNum, { color: theme.emerald }]}>
              {surahMeta.number}.
            </Text>
            <Text style={[styles.surahSelectorTitle, { color: theme.textPrimary }]} numberOfLines={1}>
              {surahMeta.romanized}
            </Text>
            <Text style={[styles.surahSelectorArabic, { color: theme.textSecondary }]}>
              {surahMeta.arabic}
            </Text>
            <Ionicons name="chevron-down" size={14} color={theme.textSecondary} />
          </TouchableOpacity>

          {/* Right Action Buttons */}
          <View style={styles.rightActions}>
            {/* Translation Language Switcher (FR -> EN -> AR) */}
            <TouchableOpacity
              style={[
                styles.langBtn,
                {
                  backgroundColor: theme.badgeBg,
                  borderColor: theme.emerald,
                },
              ]}
              onPress={toggleTranslationLang}
              activeOpacity={0.7}
            >
              <Text style={[styles.langBtnText, { color: theme.emerald }]}>
                {translationLang === 'fr'
                  ? 'FR'
                  : translationLang === 'en'
                  ? 'EN'
                  : 'عربي'}
              </Text>
            </TouchableOpacity>

            {/* Font size stepper */}
            <View style={[styles.fontStepper, { backgroundColor: theme.badgeBg, borderColor: theme.border }]}>
              <TouchableOpacity onPress={decreaseFontSize} style={styles.stepperSubBtn}>
                <Text style={[styles.stepperText, { color: theme.textPrimary }]}>A-</Text>
              </TouchableOpacity>
              <View style={[styles.stepperDivider, { backgroundColor: theme.border }]} />
              <TouchableOpacity onPress={increaseFontSize} style={styles.stepperSubBtn}>
                <Text style={[styles.stepperText, { color: theme.textPrimary }]}>A+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Main Content */}
        {isLoadingSurah ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.emerald} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Chargement de la sourate...
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={surahDetail?.ayahs || []}
            keyExtractor={(item) => `${item.surahNumber}:${item.ayahNumber}`}
            contentContainerStyle={styles.listContent}
            initialNumToRender={12}
            maxToRenderPerBatch={15}
            windowSize={8}
            onScrollToIndexFailed={() => {}}
            ListHeaderComponent={
              <View style={styles.surahHeroContainer}>
                {/* Ornate Surah Card */}
                <View
                  style={[
                    styles.heroCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.heroBadgeRow}>
                    <View
                      style={[
                        styles.heroTypeBadge,
                        {
                          backgroundColor:
                            surahMeta.type === 'meccan'
                              ? theme.gold + '20'
                              : theme.emerald + '20',
                          borderColor:
                            surahMeta.type === 'meccan' ? theme.gold : theme.emerald,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.heroTypeBadgeText,
                          {
                            color:
                              surahMeta.type === 'meccan' ? theme.gold : theme.emerald,
                          },
                        ]}
                      >
                        {surahMeta.type === 'meccan' ? 'Mecquoise' : 'Médinoise'}
                      </Text>
                    </View>

                    <Text style={[styles.heroJuz, { color: theme.textSecondary }]}>
                      Juz {surahMeta.juz} · {surahMeta.ayahCount} versets
                    </Text>
                  </View>

                  <Text style={[styles.heroArabicTitle, { color: theme.textPrimary }]}>
                    {surahMeta.arabic}
                  </Text>

                  <Text style={[styles.heroFrenchTitle, { color: theme.emerald }]}>
                    {surahMeta.french}
                  </Text>

                  <Text style={[styles.heroEnglishSub, { color: theme.textSecondary }]}>
                    {surahMeta.romanized} — {surahMeta.english}
                  </Text>

                  {/* Play whole Surah button */}
                  <TouchableOpacity
                    style={[
                      styles.playSurahBtn,
                      { backgroundColor: theme.emerald },
                    ]}
                    onPress={handlePlayWholeSurah}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="play" size={16} color="#FFFFFF" />
                    <Text style={styles.playSurahBtnText}>
                      Écouter la sourate
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Basmalah (displayed for all surahs except At-Tawbah (9) and Al-Fatihah (1 where it is Ayah 1) */}
                {surahMeta.number !== 9 && surahMeta.number !== 1 && (
                  <View style={styles.basmalahContainer}>
                    <Text style={[styles.basmalahText, { color: theme.textPrimary }]}>
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                    </Text>
                    <Text style={[styles.basmalahTranslation, { color: theme.textSecondary }]}>
                      Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux
                    </Text>
                  </View>
                )}
              </View>
            }
            renderItem={({ item }) => {
              const isPlayingThisAyah =
                audio.isPlaying &&
                audio.surahNumber === item.surahNumber &&
                audio.ayahNumber === item.ayahNumber;

              const isLoadingThisAyah =
                audio.isLoading &&
                audio.surahNumber === item.surahNumber &&
                audio.ayahNumber === item.ayahNumber;

              return (
                <AyahCard
                  ayah={item}
                  translationLang={translationLang}
                  arabicFontSize={arabicFontSize}
                  translationFontSize={translationFontSize}
                  isPlaying={isPlayingThisAyah}
                  isLoading={isLoadingThisAyah}
                  onPlayPress={() =>
                    audio.togglePlayAyah(
                      item.surahNumber,
                      item.ayahNumber,
                      audio.reciterId
                    )
                  }
                />
              );
            }}
          />
        )}

        {/* Docked Mini Player when audio is active */}
        {audio.surahNumber !== null && audio.ayahNumber !== null && (
          <QuranMiniPlayer
            surahNumber={audio.surahNumber}
            ayahNumber={audio.ayahNumber}
            reciterId={audio.reciterId}
            isPlaying={audio.isPlaying}
            isLoading={audio.isLoading}
            onPlayPause={() => {
              if (audio.isPlaying) {
                audio.pauseQuranAudio();
              } else {
                audio.resumeQuranAudio();
              }
            }}
            onNext={audio.playNextAyah}
            onPrevious={audio.playPreviousAyah}
            onStop={audio.stopQuranAudio}
            onOpenReciterPicker={() => setIsReciterPickerVisible(true)}
          />
        )}

        {/* Sub Modals */}
        <SurahPickerModal
          visible={isSurahPickerVisible}
          selectedSurahNumber={currentSurahNumber}
          onSelectSurah={handleSelectSurah}
          onClose={() => setIsSurahPickerVisible(false)}
        />

        <ReciterPickerModal
          visible={isReciterPickerVisible}
          selectedReciterId={audio.reciterId}
          onSelect={(reciter) => audio.setReciter(reciter.id)}
          onClose={() => setIsReciterPickerVisible(false)}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surahSelectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: '48%',
  },
  surahSelectorNum: {
    fontSize: 13,
    fontWeight: '800',
  },
  surahSelectorTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  surahSelectorArabic: {
    fontSize: 12,
    fontWeight: '600',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
  fontStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stepperSubBtn: {
    paddingHorizontal: 7,
    paddingVertical: 6,
  },
  stepperDivider: {
    width: 1,
    height: '60%',
  },
  stepperText: {
    fontSize: 11,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
    paddingBottom: 36,
  },
  surahHeroContainer: {
    marginBottom: 20,
    alignItems: 'center',
  },
  heroCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  heroTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  heroTypeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroJuz: {
    fontSize: 12,
    fontWeight: '600',
  },
  heroArabicTitle: {
    fontSize: 34,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  heroFrenchTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 2,
    textAlign: 'center',
  },
  heroEnglishSub: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 16,
    textAlign: 'center',
  },
  playSurahBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
  },
  playSurahBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  basmalahContainer: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  basmalahText: {
    fontSize: 26,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 6,
  },
  basmalahTranslation: {
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
