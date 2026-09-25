import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useTheme } from '../../theme/ThemeContext';
import { AyahCard } from './AyahCard';
import { QuranMiniPlayer } from './QuranMiniPlayer';
import { ReciterPickerModal } from './ReciterPickerModal';
import { SurahPickerModal } from './SurahPickerModal';
import { loadSurah } from '../../quran/quranService';
import { getSurahMeta, SURAHS_CATALOG } from '../../quran/surahsCatalog';
import { JUZ_CATALOG, JuzMeta, getJuzMeta } from '../../quran/juzCatalog';
import { HIZB_CATALOG, HizbMeta } from '../../quran/hizbCatalog';
import { SAJDA_CATALOG, SajdaItem } from '../../quran/sajdaCatalog';
import {
  QuranBookmark,
  getFavorites,
  removeFavorite,
  subscribeFavorites,
  toggleFavorite,
} from '../../quran/favoritesService';
import {
  AyahData,
  QuranTabKey,
  QuranTranslationLang,
  SurahDetail,
  SurahMeta,
} from '../../quran/types';
import { useQuranAudio } from '../../quran/useQuranAudio';
import { KeepAwakeMode } from '../../lib/settingsService';

interface Props {
  visible: boolean;
  onClose: () => void;
  initialSurahNumber?: number;
  keepAwakeMode?: KeepAwakeMode;
}

export const QuranModal: React.FC<Props> = ({
  visible,
  onClose,
  initialSurahNumber = 1,
  keepAwakeMode = 'reading_and_listening',
}) => {
  const { theme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<QuranTabKey>('surah');
  const [currentSurahNumber, setCurrentSurahNumber] = useState<number>(initialSurahNumber);
  const [surahDetail, setSurahDetail] = useState<SurahDetail | null>(null);
  const [isLoadingSurah, setIsLoadingSurah] = useState<boolean>(true);
  const [targetScrollAyah, setTargetScrollAyah] = useState<number | null>(null);

  // Translation display: 'fr' is strictly DEFAULT per user requirement
  const [translationLang, setTranslationLang] = useState<QuranTranslationLang>('fr');

  // Font sizing
  const [arabicFontSize, setArabicFontSize] = useState<number>(24);
  const [translationFontSize, setTranslationFontSize] = useState<number>(14);

  // Sub-modals
  const [isSurahPickerVisible, setIsSurahPickerVisible] = useState(false);
  const [isReciterPickerVisible, setIsReciterPickerVisible] = useState(false);

  // Favorites
  const [favorites, setFavorites] = useState<QuranBookmark[]>([]);

  // Audio hook
  const audio = useQuranAudio();
  const flatListRef = useRef<FlatList<AyahData>>(null);
  const quranPagerRef = useRef<ScrollView>(null);
  const topTabsScrollRef = useRef<ScrollView>(null);
  const { width: modalWidth } = useWindowDimensions();

  // Keep screen awake according to settings
  useEffect(() => {
    const shouldKeepAwake =
      visible &&
      (keepAwakeMode === 'always' || keepAwakeMode === 'reading_and_listening');

    if (shouldKeepAwake) {
      activateKeepAwakeAsync('wal_asr_quran').catch(() => {});
    } else {
      deactivateKeepAwake('wal_asr_quran').catch(() => {});
    }

    return () => {
      deactivateKeepAwake('wal_asr_quran').catch(() => {});
    };
  }, [visible, keepAwakeMode]);

  useEffect(() => {
    if (
      audio.isPlaying &&
      (keepAwakeMode === 'always' || keepAwakeMode === 'reading_and_listening')
    ) {
      activateKeepAwakeAsync('wal_asr_quran_audio').catch(() => {});
    } else {
      deactivateKeepAwake('wal_asr_quran_audio').catch(() => {});
    }

    return () => {
      deactivateKeepAwake('wal_asr_quran_audio').catch(() => {});
    };
  }, [audio.isPlaying, keepAwakeMode]);

  // Subscribe to bookmarks updates
  useEffect(() => {
    const unsub = subscribeFavorites((favs) => setFavorites(favs));
    return unsub;
  }, []);

  // Continuous playback sync: when audio advances to next surah, update currentSurahNumber in UI!
  useEffect(() => {
    if (audio.isPlaying && audio.surahNumber && audio.surahNumber !== currentSurahNumber) {
      setCurrentSurahNumber(audio.surahNumber);
    }
  }, [audio.isPlaying, audio.surahNumber, currentSurahNumber]);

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

  // Scroll to target ayah when jumping from Juz, Hizb, Sajda or Bookmark
  useEffect(() => {
    if (targetScrollAyah && surahDetail?.ayahs?.length && !isLoadingSurah) {
      const idx = targetScrollAyah - 1;
      if (idx >= 0 && idx < surahDetail.ayahs.length) {
        const timer = setTimeout(() => {
          try {
            flatListRef.current?.scrollToIndex({
              index: idx,
              animated: true,
              viewPosition: 0.2,
            });
          } catch {
            flatListRef.current?.scrollToOffset({
              offset: idx * 160,
              animated: true,
            });
          }
          setTargetScrollAyah(null);
        }, 350);
        return () => clearTimeout(timer);
      }
    }
  }, [targetScrollAyah, surahDetail, isLoadingSurah]);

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
        } catch {}
      }
    }
  }, [audio.ayahNumber, audio.isPlaying, audio.surahNumber, currentSurahNumber, surahDetail]);

  const surahMeta = surahDetail?.meta || getSurahMeta(currentSurahNumber) || SURAHS_CATALOG[0];

  const handleSelectSurah = (meta: SurahMeta) => {
    setCurrentSurahNumber(meta.number);
    setActiveTab('surah');
    quranPagerRef.current?.scrollTo({ x: 0, animated: true });
    topTabsScrollRef.current?.scrollTo({ x: 0, animated: true });
  };

  const handleTabPress = (tabKey: QuranTabKey) => {
    setActiveTab(tabKey);
    const idx = TABS.findIndex((t) => t.key === tabKey);
    if (idx !== -1) {
      quranPagerRef.current?.scrollTo({ x: idx * modalWidth, animated: true });
      topTabsScrollRef.current?.scrollTo({ x: Math.max(0, idx * 80 - 40), animated: true });
    }
  };

  const handleJumpToAyah = (surahNumber: number, ayahNumber: number) => {
    setActiveTab('surah');
    quranPagerRef.current?.scrollTo({ x: 0, animated: true });
    topTabsScrollRef.current?.scrollTo({ x: 0, animated: true });
    setTargetScrollAyah(ayahNumber);
    if (surahNumber !== currentSurahNumber) {
      setCurrentSurahNumber(surahNumber);
    }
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

  const isRTL = translationLang === 'ar_only';

  const TABS: {
    key: QuranTabKey;
    label: string;
  }[] = [
    {
      key: 'surah',
      label: translationLang === 'ar_only' ? 'السور' : translationLang === 'en' ? 'Surahs' : 'Sourates',
    },
    {
      key: 'juz',
      label: translationLang === 'ar_only' ? 'الأجزاء (٣٠)' : translationLang === 'en' ? 'Juz (30)' : 'Juz (30)',
    },
    {
      key: 'hizb',
      label: translationLang === 'ar_only' ? 'الأحزاب (٦٠)' : translationLang === 'en' ? 'Hizb (60)' : 'Hizb (60)',
    },
    {
      key: 'sajda',
      label: translationLang === 'ar_only' ? 'السجدات (١٥)' : translationLang === 'en' ? 'Sajdah (15)' : 'Prosternations (15)',
    },
    {
      key: 'favorites',
      label: translationLang === 'ar_only'
        ? `المفضلة (${favorites.length})`
        : translationLang === 'en'
        ? `Bookmarks (${favorites.length})`
        : `Favoris (${favorites.length})`,
    },
  ];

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

        {/* 1. Header navigation bar */}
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

        {/* 2. Horizontal Pill Tab Bar (identique à Wal-asr Dashboard) */}
        <View style={[styles.tabBarWrapper, { borderBottomColor: theme.border }]}>
          <ScrollView
            ref={topTabsScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.tabRow, isRTL && { flexDirection: 'row-reverse' }]}
          >
            {TABS.map((tabItem) => {
              const isActive = activeTab === tabItem.key;
              return (
                <TouchableOpacity
                  key={tabItem.key}
                  style={[
                    styles.tabButton,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                    isActive && { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald },
                  ]}
                  onPress={() => handleTabPress(tabItem.key)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.tabButtonText,
                      { color: isActive ? theme.emerald : theme.textPrimary },
                      isActive && { fontWeight: '800' },
                    ]}
                  >
                    {tabItem.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 3. Horizontal Paging Container for all 5 Tabs */}
        <ScrollView
          ref={quranPagerRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const pageIdx = Math.round(e.nativeEvent.contentOffset.x / modalWidth);
            if (pageIdx >= 0 && pageIdx < TABS.length) {
              const target = TABS[pageIdx].key;
              if (target !== activeTab) {
                setActiveTab(target);
                topTabsScrollRef.current?.scrollTo({
                  x: Math.max(0, pageIdx * 80 - 40),
                  animated: true,
                });
              }
            }
          }}
          style={{ flex: 1 }}
          contentContainerStyle={{ width: modalWidth * TABS.length }}
        >
          {/* TAB 0: SURAH READER */}
          <View style={{ width: modalWidth, flex: 1 }}>
            {isLoadingSurah ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.emerald} />
                <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
                  {translationLang === 'ar_only'
                    ? 'جاري تحميل السورة...'
                    : translationLang === 'en'
                    ? 'Loading surah...'
                    : 'Chargement de la sourate...'}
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
                onScrollToIndexFailed={(info) => {
                  const offset = info.averageItemLength > 0 ? info.averageItemLength * info.index : info.index * 160;
                  flatListRef.current?.scrollToOffset({
                    offset,
                    animated: false,
                  });
                  setTimeout(() => {
                    try {
                      flatListRef.current?.scrollToIndex({
                        index: info.index,
                        animated: true,
                        viewPosition: 0.2,
                      });
                    } catch {}
                  }, 150);
                }}
                ListHeaderComponent={
                  <View style={styles.surahHeroContainer}>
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
                                surahMeta.type === 'meccan'
                                  ? theme.gold
                                  : theme.emerald,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.heroTypeBadgeText,
                              {
                                color:
                                  surahMeta.type === 'meccan'
                                    ? theme.gold
                                    : theme.emerald,
                              },
                            ]}
                          >
                            {translationLang === 'ar_only'
                              ? surahMeta.type === 'meccan' ? 'مكية' : 'مدنية'
                              : translationLang === 'en'
                              ? surahMeta.type === 'meccan' ? 'Meccan' : 'Medinan'
                              : surahMeta.type === 'meccan' ? 'Mecquoise' : 'Médinoise'}
                          </Text>
                        </View>

                        <Text style={[styles.heroJuz, { color: theme.textSecondary }]}>
                          {translationLang === 'ar_only'
                            ? `الجزء ${surahDetail?.ayahs[0]?.juzNumber || 1} · ${surahMeta.ayahCount} آيات`
                            : translationLang === 'en'
                            ? `Juz ${surahDetail?.ayahs[0]?.juzNumber || 1} · ${surahMeta.ayahCount} verses`
                            : `Juz ${surahDetail?.ayahs[0]?.juzNumber || 1} · ${surahMeta.ayahCount} versets`}
                        </Text>
                      </View>

                      <Text style={[styles.heroArabicTitle, { color: theme.textPrimary }]}>
                        {surahMeta.arabic}
                      </Text>

                      <Text style={[styles.heroFrenchTitle, { color: theme.emerald }]}>
                        {translationLang === 'en' ? surahMeta.english : surahMeta.french}
                      </Text>

                      <Text style={[styles.heroEnglishSub, { color: theme.textSecondary }]}>
                        {surahMeta.romanized} — {translationLang === 'en' ? surahMeta.french : surahMeta.english}
                      </Text>

                      {/* Button Play Surah */}
                      <TouchableOpacity
                        style={[styles.playSurahBtn, { backgroundColor: theme.emerald }]}
                        onPress={handlePlayWholeSurah}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={
                            audio.isPlaying && audio.surahNumber === currentSurahNumber
                              ? 'pause'
                              : 'play'
                          }
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.playSurahBtnText}>
                          {audio.isPlaying && audio.surahNumber === currentSurahNumber
                            ? translationLang === 'ar_only' ? 'إيقاف التلاوة' : translationLang === 'en' ? 'Pause recitation' : 'Pause récitation'
                            : translationLang === 'ar_only' ? 'استماع للسورة' : translationLang === 'en' ? 'Listen to surah' : 'Écouter la sourate'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Basmalah for all surahs except At-Tawbah (9) and Al-Fatihah (1 has it as verse 1) */}
                    {currentSurahNumber !== 9 && currentSurahNumber !== 1 && (
                      <View style={styles.basmalahContainer}>
                        <Text style={[styles.basmalahText, { color: theme.textPrimary }]}>
                          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                        </Text>
                        {translationLang !== 'ar_only' && (
                          <Text style={[styles.basmalahTranslation, { color: theme.textSecondary }]}>
                            {translationLang === 'en'
                              ? 'In the name of Allah, the Entirely Merciful, the Especially Merciful'
                              : "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux"}
                          </Text>
                        )}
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

                  const isFav = favorites.some(
                    (f) => f.surahNumber === item.surahNumber && f.ayahNumber === item.ayahNumber
                  );

                  return (
                    <AyahCard
                      ayah={item}
                      translationLang={translationLang}
                      arabicFontSize={arabicFontSize}
                      translationFontSize={translationFontSize}
                      isPlaying={isPlayingThisAyah}
                      isLoading={isLoadingThisAyah}
                      isFavorite={isFav}
                      onToggleFavorite={() =>
                        toggleFavorite({
                          surahNumber: item.surahNumber,
                          ayahNumber: item.ayahNumber,
                          surahName: surahMeta.romanized,
                          surahNameAr: surahMeta.arabic,
                          arabicText: item.arabic,
                          translationFr: item.translationFr,
                          translationEn: item.translationEn,
                        })
                      }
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
          </View>

          {/* TAB 1: JUZ LIST (30 JUZ) */}
          <View style={{ width: modalWidth, flex: 1 }}>
            <FlatList
              data={JUZ_CATALOG}
              keyExtractor={(item) => String(item.juzNumber)}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.structureCard,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                  onPress={() => handleJumpToAyah(item.start.surah, item.start.ayah)}
                  activeOpacity={0.75}
                >
                  <View style={styles.structureCardTop}>
                    <View style={[styles.structureBadge, { backgroundColor: theme.emerald + '15', borderColor: theme.emerald }]}>
                      <Text style={[styles.structureBadgeText, { color: theme.emerald }]}>
                        Juz {item.juzNumber}
                      </Text>
                    </View>
                    <Text style={[styles.structureArabicTitle, { color: theme.textPrimary }]}>
                      {item.nameArabic}
                    </Text>
                  </View>

                  <Text style={[styles.structureDesc, { color: theme.textSecondary }]}>
                    {translationLang === 'en' ? item.nameEn : item.nameFr}
                  </Text>

                  <View style={styles.structureFooter}>
                    <Text style={[styles.structureMetaText, { color: theme.textSecondary }]}>
                      {item.totalAyahs} {translationLang === 'ar_only' ? 'آية' : translationLang === 'en' ? 'verses' : 'versets'}
                    </Text>
                    <View style={styles.readPill}>
                      <Text style={[styles.readPillText, { color: theme.emerald }]}>
                        {translationLang === 'ar_only' ? 'قراءة الجزء ←' : translationLang === 'en' ? 'Read Juz →' : 'Lire ce Juz →'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>

          {/* TAB 2: HIZB LIST (60 HIZBS) */}
          <View style={{ width: modalWidth, flex: 1 }}>
            <FlatList
              data={HIZB_CATALOG}
              keyExtractor={(item) => String(item.hizbNumber)}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.structureCard,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                  onPress={() => handleJumpToAyah(item.start.surah, item.start.ayah)}
                  activeOpacity={0.75}
                >
                  <View style={styles.structureCardTop}>
                    <View style={[styles.structureBadge, { backgroundColor: theme.badgeBg, borderColor: theme.border }]}>
                      <Text style={[styles.structureBadgeText, { color: theme.textPrimary }]}>
                        Hizb {item.hizbNumber}
                      </Text>
                    </View>
                    <Text style={[styles.structureArabicTitle, { color: theme.textPrimary }]}>
                      {item.surahNameAr}
                    </Text>
                  </View>

                  <Text style={[styles.structureDesc, { color: theme.textSecondary }]}>
                    {item.surahName} — {translationLang === 'ar_only' ? `الآية ${item.start.ayah}` : `Verset ${item.start.ayah}`} · Juz {item.juzNumber}
                  </Text>

                  <View style={styles.structureFooter}>
                    <View style={styles.readPill}>
                      <Text style={[styles.readPillText, { color: theme.emerald }]}>
                        {translationLang === 'ar_only' ? 'فتح الحزب ←' : translationLang === 'en' ? 'Open Hizb →' : 'Ouvrir ce Hizb →'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>

          {/* TAB 3: PROSTERNATIONS / SAJDA (15 VERSES) */}
          <View style={{ width: modalWidth, flex: 1 }}>
            <FlatList
              data={SAJDA_CATALOG}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const isPlayingThis =
                  audio.isPlaying &&
                  audio.surahNumber === item.surahNumber &&
                  audio.ayahNumber === item.ayahNumber;

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.sajdaCard,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.structureCardTop}>
                      <View
                        style={[
                          styles.structureBadge,
                          {
                            backgroundColor: theme.gold + '20',
                            borderColor: theme.gold,
                          },
                        ]}
                      >
                        <Text style={[styles.structureBadgeText, { color: theme.gold }]}>
                          ۩ Sajda #{item.id}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.sajdaTypePill,
                          {
                            backgroundColor: item.isObligatory
                              ? theme.emerald + '20'
                              : theme.badgeBg,
                            borderColor: item.isObligatory
                              ? theme.emerald
                              : theme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.sajdaTypePillText,
                            {
                              color: item.isObligatory
                                ? theme.emerald
                                : theme.textSecondary,
                            },
                          ]}
                        >
                          {item.isObligatory
                            ? translationLang === 'ar_only'
                              ? 'واجبة'
                              : translationLang === 'en'
                              ? 'Obligatory'
                              : 'Obligatoire'
                            : translationLang === 'ar_only'
                            ? 'مستحبة'
                            : translationLang === 'en'
                            ? 'Recommended'
                            : 'Recommandée'}
                        </Text>
                      </View>

                      <Text
                        style={[styles.structureArabicTitle, { color: theme.textPrimary }]}
                      >
                        {item.surahNameAr} ({item.ayahNumber})
                      </Text>
                    </View>

                    <Text style={[styles.structureDesc, { color: theme.textSecondary }]}>
                      {item.surahName} ({item.surahNameFr}) —{' '}
                      {translationLang === 'ar_only'
                        ? `الآية ${item.ayahNumber}`
                        : `Verset ${item.ayahNumber}`}{' '}
                      · Juz {item.juzNumber}
                    </Text>

                    {/* Sacred Arabic Text */}
                    <Text
                      style={[
                        styles.sajdaArabicText,
                        {
                          color: theme.textPrimary,
                          fontSize: arabicFontSize,
                          lineHeight: arabicFontSize * 1.9,
                        },
                      ]}
                    >
                      {item.arabicText}
                    </Text>

                    {/* Translation (if not ar_only) */}
                    {translationLang !== 'ar_only' && (
                      <Text
                        style={[
                          styles.sajdaTranslationText,
                          {
                            color: theme.textSecondary,
                            fontSize: translationFontSize,
                            lineHeight: translationFontSize * 1.5,
                          },
                        ]}
                      >
                        {translationLang === 'en'
                          ? item.translationEn
                          : item.translationFr}
                      </Text>
                    )}

                    {/* Footer Row with Audio Listen button and Read in Surah button */}
                    <View style={styles.sajdaFooterRow}>
                      <TouchableOpacity
                        style={[
                          styles.sajdaAudioBtn,
                          {
                            backgroundColor: isPlayingThis
                              ? theme.emerald
                              : theme.badgeBg,
                            borderColor: theme.border,
                          },
                        ]}
                        onPress={() =>
                          audio.togglePlayAyah(
                            item.surahNumber,
                            item.ayahNumber,
                            audio.reciterId
                          )
                        }
                        activeOpacity={0.75}
                      >
                        <Ionicons
                          name={isPlayingThis ? 'pause' : 'play'}
                          size={15}
                          color={isPlayingThis ? '#FFFFFF' : theme.emerald}
                        />
                        <Text
                          style={[
                            styles.sajdaAudioBtnText,
                            {
                              color: isPlayingThis
                                ? '#FFFFFF'
                                : theme.textPrimary,
                            },
                          ]}
                        >
                          {isPlayingThis
                            ? translationLang === 'ar_only'
                              ? 'إيقاف'
                              : 'Pause'
                            : translationLang === 'ar_only'
                            ? 'استماع'
                            : translationLang === 'en'
                            ? 'Listen'
                            : 'Écouter'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.readPill,
                          {
                            backgroundColor: theme.emeraldMuted,
                            borderColor: theme.emerald,
                            borderWidth: 1,
                            borderRadius: 10,
                          },
                        ]}
                        onPress={() =>
                          handleJumpToAyah(item.surahNumber, item.ayahNumber)
                        }
                        activeOpacity={0.75}
                      >
                        <Text
                          style={[
                            styles.readPillText,
                            { color: theme.emerald },
                          ]}
                        >
                          {translationLang === 'ar_only'
                            ? 'قراءة في السورة ←'
                            : translationLang === 'en'
                            ? 'Read in surah →'
                            : 'Lire dans la sourate →'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }}
            />
          </View>

          {/* TAB 4: FAVORITES / BOOKMARKS */}
          <View style={{ width: modalWidth, flex: 1 }}>
            {favorites.length === 0 ? (
              <View style={styles.emptyFavoritesContainer}>
                <View style={[styles.emptyIconCircle, { backgroundColor: theme.badgeBg, borderColor: theme.border }]}>
                  <Ionicons name="bookmark-outline" size={36} color={theme.emerald} />
                </View>
                <Text style={[styles.emptyFavoritesTitle, { color: theme.textPrimary }]}>
                  {translationLang === 'ar_only'
                    ? 'لا توجد آيات في المفضلة'
                    : translationLang === 'en'
                    ? 'No bookmarked verses'
                    : 'Aucun verset dans vos favoris'}
                </Text>
                <Text style={[styles.emptyFavoritesDesc, { color: theme.textSecondary }]}>
                  {translationLang === 'ar_only'
                    ? 'اضغط على أيقونة الإشارة المرجعية بجانب أي آية أثناء القراءة لإضافتها هنا.'
                    : translationLang === 'en'
                    ? 'Tap the bookmark icon on any verse during reading to save it here for quick access.'
                    : "Appuyez sur l'icône de marque-page à côté de n'importe quel verset pour l'ajouter à vos favoris."}
                </Text>
              </View>
            ) : (
              <FlatList
                data={favorites}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                  <View
                    style={[
                      styles.structureCard,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.structureCardTop}>
                      <View style={[styles.structureBadge, { backgroundColor: theme.emerald + '15', borderColor: theme.emerald }]}>
                        <Text style={[styles.structureBadgeText, { color: theme.emerald }]}>
                          {item.surahName} {item.ayahNumber}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => removeFavorite(item.surahNumber, item.ayahNumber)}
                        activeOpacity={0.7}
                        style={[styles.removeFavBtn, { backgroundColor: theme.badgeBg }]}
                      >
                        <Ionicons name="trash-outline" size={16} color={theme.textSecondary} />
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.favArabicText, { color: theme.textPrimary }]}>
                      {item.arabicText}
                    </Text>

                    {translationLang !== 'ar_only' && (
                      <Text style={[styles.favTranslationText, { color: theme.textSecondary }]}>
                        {translationLang === 'en' ? item.translationEn : item.translationFr}
                      </Text>
                    )}

                    <View style={styles.structureFooter}>
                      <TouchableOpacity
                        style={[styles.favActionBtn, { backgroundColor: theme.badgeBg, borderColor: theme.border }]}
                        onPress={() => audio.togglePlayAyah(item.surahNumber, item.ayahNumber, audio.reciterId)}
                      >
                        <Ionicons name="play" size={14} color={theme.emerald} />
                        <Text style={[styles.favActionBtnText, { color: theme.textPrimary }]}>
                          {translationLang === 'ar_only' ? 'استماع' : translationLang === 'en' ? 'Play' : 'Écouter'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.favActionBtn, { backgroundColor: theme.emerald, borderColor: theme.emerald }]}
                        onPress={() => handleJumpToAyah(item.surahNumber, item.ayahNumber)}
                      >
                        <Text style={[styles.favActionBtnText, { color: '#FFFFFF' }]}>
                          {translationLang === 'ar_only' ? 'قراءة في السورة ←' : translationLang === 'en' ? 'Read in Surah →' : 'Lire dans la sourate →'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              />
            )}
          </View>
        </ScrollView>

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
  // Tab Bar styles (Pills matching Wal-asr)
  tabBarWrapper: {
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 8,
    alignItems: 'center',
  },
  tabButton: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '600',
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
    paddingBottom: 40,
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
  // Structure cards for Juz, Hizb, Sajda, Favorites
  structureCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  structureCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  structureBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  structureBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  structureArabicTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  structureDesc: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 10,
    lineHeight: 18,
  },
  structureFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  structureMetaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  readPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  readPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sajdaTypePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  sajdaTypePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sajdaCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  sajdaArabicText: {
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginVertical: 10,
  },
  sajdaTranslationText: {
    lineHeight: 20,
    marginBottom: 12,
  },
  sajdaFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  sajdaAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  sajdaAudioBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  // Favorites
  emptyFavoritesContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 80,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyFavoritesTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyFavoritesDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  removeFavBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favArabicText: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginVertical: 8,
    lineHeight: 32,
  },
  favTranslationText: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  favActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  favActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
