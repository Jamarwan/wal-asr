import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  GestureResponderEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import type { FlatListProps } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useTheme } from '../../theme/ThemeContext';
import { GoldBorderCard } from '../GoldBorderCard';
import { AyahCard } from './AyahCard';
import { MushafReader, MushafReaderRef } from './mushaf/MushafReader';
import { findPageForAyah, getPageMeta } from '../../quran/mushafPagesCatalog';
import { QuranMiniPlayer } from './QuranMiniPlayer';
import { ReciterPickerModal } from './ReciterPickerModal';
import { normalizeReciterId } from '../../quran/recitersCatalog';
import { SurahPickerModal } from './SurahPickerModal';
import { TafsirModal } from './TafsirModal';
import { VerseShareModal } from './VerseShareModal';
import { KhatmahModal } from './KhatmahModal';
import { updateKhatmahProgress } from '../../quran/khatmahService';
import { loadSurah, loadLastQuranPosition, saveLastQuranPosition } from '../../quran/quranService';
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
import { KeepAwakeMode, QuranSettings, AppSettings } from '../../lib/settingsService';
import { toArabicDigits, SupportedLanguage } from '../../lib/i18n/translations';

// Arabic and Latin search normalizers for dynamic search across tabs
const normalizeArabic = (text: string): string => {
  if (!text) return '';
  return text
    // Replace dagger alif (\u0670) with standard alif so modern spelling matches Quranic script
    .replace(/\u0670/g, 'ا')
    // Remove diacritics / tashkeel / Quranic annotation marks
    .replace(/[\u064B-\u065F\u06D6-\u06ED]/g, '')
    // Normalize Alefs (أ, إ, آ, ٱ -> ا)
    .replace(/[إأآٱ]/g, 'ا')
    // Normalize Ta Marbuta (ة -> ه)
    .replace(/ة/g, 'ه')
    // Normalize Alef Maksura (ى -> ي)
    .replace(/ى/g, 'ي')
    .trim();
};

const normalizeLatin = (text: string): string => {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
};

const matchArabic = (text: string, query: string): boolean => {
  if (!text || !query) return false;
  const normText = normalizeArabic(text);
  const normQuery = normalizeArabic(query);
  if (!normQuery) return false;
  if (normText.includes(normQuery)) return true;
  // Also match ignoring alifs (handles modern vs Uthmani differences like الرحمن vs الرحمان, سماوات vs سموات)
  const noAlefText = normText.replace(/ا/g, '');
  const noAlefQuery = normQuery.replace(/ا/g, '');
  if (noAlefQuery.length >= 2 && noAlefText.includes(noAlefQuery)) return true;
  return false;
};

const matchLatin = (text: string, query: string): boolean => {
  if (!text || !query) return false;
  const normText = normalizeLatin(text);
  const normQuery = normalizeLatin(query);
  return normQuery.length > 0 && normText.includes(normQuery);
};

interface Props {
  visible: boolean;
  onClose: () => void;
  initialSurahNumber?: number;
  initialAyahNumber?: number;
  keepAwakeMode?: KeepAwakeMode;
  quranSettings?: QuranSettings;
  onSaveSettings?: (newPartial: Partial<AppSettings>) => void;
  language?: SupportedLanguage;
}

interface JuzCardRowProps {
  item: JuzMeta;
  theme: any;
  appLang: SupportedLanguage;
  onPress: (surah: number, ayah: number) => void;
}

const JuzCardRow = React.memo<JuzCardRowProps>(
  ({ item, theme, appLang, onPress }) => {
    const isRTL = appLang === 'ar';
    const startSurah = getSurahMeta(item.start.surah);
    const endSurah = getSurahMeta(item.end.surah);

    return (
      <TouchableOpacity
        onPress={() => onPress(item.start.surah, item.start.ayah)}
        activeOpacity={0.75}
        style={{ marginBottom: 12 }}
      >
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          innerBackgroundColor={theme.card}
          contentStyle={styles.structureCardInner}
        >
          <View style={[styles.structureCardTop, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={10}
              innerBackgroundColor={theme.isDark ? '#2b2416' : '#fdf8ee'}
            >
              <View style={styles.structureBadgeInner}>
                <Text style={[styles.structureBadgeText, { color: theme.isDark ? theme.goldLight : '#835e24' }]}>
                  {isRTL ? `الجزء ${toArabicDigits(item.juzNumber)}` : `Juz ${item.juzNumber}`}
                </Text>
              </View>
            </GoldBorderCard>
            <Text style={[styles.structureArabicTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right', writingDirection: 'rtl' }]}>
              {item.nameArabic}
            </Text>
          </View>

          <Text style={[styles.structureDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right', writingDirection: 'rtl' }]}>
            {isRTL
              ? `من سورة ${startSurah?.arabic ?? ''} (${toArabicDigits(item.start.surah)}:${toArabicDigits(item.start.ayah)}) إلى سورة ${endSurah?.arabic ?? ''} (${toArabicDigits(item.end.surah)}:${toArabicDigits(item.end.ayah)})`
              : appLang === 'en' ? item.nameEn : item.nameFr}
          </Text>

          <View style={[styles.structureFooter, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.structureMetaText, { color: theme.textSecondary }]}>
              {isRTL
                ? `${toArabicDigits(item.totalAyahs)} آية`
                : `${item.totalAyahs} ${appLang === 'en' ? 'verses' : 'versets'}`}
            </Text>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={10}
              innerBackgroundColor={theme.badgeBg}
            >
              <View style={styles.readPillInner}>
                <Text style={[styles.readPillText, { color: '#f2e7d2' }, isRTL && { writingDirection: 'rtl' }]}>
                  {isRTL ? 'قراءة الجزء' : appLang === 'en' ? 'Read Juz →' : 'Lire ce Juz →'}
                </Text>
              </View>
            </GoldBorderCard>
          </View>
        </GoldBorderCard>
      </TouchableOpacity>
    );
  },
  (prev, next) =>
    prev.item.juzNumber === next.item.juzNumber &&
    prev.theme.bg === next.theme.bg &&
    prev.appLang === next.appLang
);

interface HizbCardRowProps {
  item: HizbMeta;
  theme: any;
  appLang: SupportedLanguage;
  onPress: (surah: number, ayah: number) => void;
}

const HizbCardRow = React.memo<HizbCardRowProps>(
  ({ item, theme, appLang, onPress }) => {
    const isRTL = appLang === 'ar';
    const surahMeta = getSurahMeta(item.start.surah);
    const surahName = isRTL
      ? item.surahNameAr
      : appLang === 'en'
        ? surahMeta?.english ?? item.surahName
        : surahMeta?.french ?? item.surahName;

    return (
      <TouchableOpacity
        onPress={() => onPress(item.start.surah, item.start.ayah)}
        activeOpacity={0.75}
        style={{ marginBottom: 12 }}
      >
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          innerBackgroundColor={theme.card}
          contentStyle={styles.structureCardInner}
        >
          <View style={[styles.structureCardTop, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={10}
              innerBackgroundColor={theme.isDark ? '#2b2416' : '#fdf8ee'}
            >
              <View style={styles.structureBadgeInner}>
                <Text style={[styles.structureBadgeText, { color: theme.isDark ? theme.goldLight : '#835e24' }]}>
                  {isRTL ? `الحزب ${toArabicDigits(item.hizbNumber)}` : `Hizb ${item.hizbNumber}`}
                </Text>
              </View>
            </GoldBorderCard>
            <Text style={[styles.structureArabicTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right', writingDirection: 'rtl' }]}>
              {item.surahNameAr}
            </Text>
          </View>

          <Text style={[styles.structureDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right', writingDirection: 'rtl' }]}>
            {isRTL
              ? `سورة ${surahName} · الآية ${toArabicDigits(item.start.ayah)} · الجزء ${toArabicDigits(item.juzNumber)}`
              : `${surahName} — ${appLang === 'en' ? `Verse ${item.start.ayah}` : `Verset ${item.start.ayah}`} · Juz ${item.juzNumber}`}
          </Text>

          <View style={[styles.structureFooter, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={10}
              innerBackgroundColor={theme.badgeBg}
            >
              <View style={styles.readPillInner}>
                <Text style={[styles.readPillText, { color: '#f2e7d2' }, isRTL && { writingDirection: 'rtl' }]}>
                  {isRTL ? 'فتح الحزب' : appLang === 'en' ? 'Open Hizb →' : 'Ouvrir ce Hizb →'}
                </Text>
              </View>
            </GoldBorderCard>
          </View>
        </GoldBorderCard>
      </TouchableOpacity>
    );
  },
  (prev, next) =>
    prev.item.hizbNumber === next.item.hizbNumber &&
    prev.theme.bg === next.theme.bg &&
    prev.appLang === next.appLang
);

interface SajdaCardRowProps {
  item: SajdaItem;
  theme: any;
  appLang: SupportedLanguage;
  translationLang: QuranTranslationLang;
  arabicFontSize: number;
  translationFontSize: number;
  isPlayingThis: boolean;
  onTogglePlay: (surahNumber: number, ayahNumber: number) => void;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
}

const SajdaCardRow = React.memo<SajdaCardRowProps>(
  ({
    item,
    theme,
    appLang,
    translationLang,
    arabicFontSize,
    translationFontSize,
    isPlayingThis,
    onTogglePlay,
    onJumpToAyah,
  }) => {
    const isRTL = appLang === 'ar';
    const surahName = isRTL
      ? item.surahNameAr
      : appLang === 'en'
        ? getSurahMeta(item.surahNumber)?.english ?? item.surahName
        : item.surahNameFr;

    return (
        <View style={{ marginBottom: 12 }}>
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={16}
            innerBackgroundColor={theme.card}
            contentStyle={styles.structureCardInner}
          >
            <View style={[styles.structureCardTop, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={10}
              innerBackgroundColor={theme.isDark ? '#2b2416' : '#fef7e6'}
            >
              <View style={styles.structureBadgeInner}>
                <Text style={[styles.structureBadgeText, { color: theme.isDark ? '#f8e8ac' : '#835e24' }]}>
                  {isRTL ? `۩ سجدة ${toArabicDigits(item.id)}` : `۩ Sajda #${item.id}`}
                </Text>
              </View>
            </GoldBorderCard>

            <GoldBorderCard
              borderWidth={1}
              borderRadius={8}
              innerBackgroundColor={
                item.isObligatory
                  ? (theme.isDark ? '#1a362a' : '#e0f2ee')
                  : (theme.isDark ? '#18242a' : '#f1f5f9')
              }
            >
              <View style={styles.sajdaTypePillInner}>
                <Text
                  style={[
                    styles.sajdaTypePillText,
                    {
                      color: item.isObligatory
                        ? (theme.isDark ? theme.emeraldLight : theme.emerald)
                        : (theme.isDark ? '#cbd5e1' : '#475569'),
                    },
                  ]}
                >
                  {item.isObligatory
                    ? isRTL
                      ? 'واجبة'
                      : appLang === 'en'
                      ? 'Obligatory'
                      : 'Obligatoire'
                    : isRTL
                    ? 'مستحبة'
                    : appLang === 'en'
                    ? 'Recommended'
                    : 'Recommandée'}
                </Text>
              </View>
            </GoldBorderCard>

            <Text
              style={[styles.structureArabicTitle, { color: theme.textPrimary }, isRTL && { textAlign: 'right', writingDirection: 'rtl' }]}
            >
              {item.surahNameAr} ({isRTL ? toArabicDigits(item.ayahNumber) : item.ayahNumber})
            </Text>
          </View>

          <Text style={[styles.structureDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right', writingDirection: 'rtl' }]}>
            {isRTL
              ? `سورة ${surahName} · الآية ${toArabicDigits(item.ayahNumber)} · الجزء ${toArabicDigits(item.juzNumber)}`
              : `${surahName} — ${appLang === 'en' ? `Verse ${item.ayahNumber}` : `Verset ${item.ayahNumber}`} · Juz ${item.juzNumber}`}
          </Text>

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

          <View style={[styles.sajdaFooterRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1}
              borderRadius={10}
              innerBackgroundColor={
                isPlayingThis
                  ? (theme.isDark ? theme.emeraldLight : theme.emerald)
                  : theme.badgeBg
              }
            >
              <TouchableOpacity
                style={styles.sajdaAudioBtnInner}
                onPress={() => onTogglePlay(item.surahNumber, item.ayahNumber)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={isPlayingThis ? 'pause' : 'play'}
                  size={15}
                  color="#f2e7d2"
                />
                <Text
                  style={[
                    styles.sajdaAudioBtnText,
                    {
                      color: '#f2e7d2',
                    },
                  ]}
                >
                  {isPlayingThis
                    ? isRTL
                      ? 'إيقاف'
                      : 'Pause'
                    : isRTL
                    ? 'استماع'
                    : appLang === 'en'
                    ? 'Listen'
                    : 'Écouter'}
                </Text>
              </TouchableOpacity>
            </GoldBorderCard>

            <GoldBorderCard
              borderWidth={1}
              borderRadius={10}
              innerBackgroundColor={theme.isDark ? theme.emeraldTint : theme.badgeBg}
            >
              <TouchableOpacity
                style={styles.readPillInner}
                onPress={() => onJumpToAyah(item.surahNumber, item.ayahNumber)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.readPillText,
                    { color: '#f2e7d2' },
                  ]}
                >
                  {isRTL
                    ? 'قراءة في السورة'
                    : appLang === 'en'
                    ? 'Read in surah →'
                    : 'Lire dans la sourate →'}
                </Text>
              </TouchableOpacity>
            </GoldBorderCard>
          </View>
        </GoldBorderCard>
      </View>
    );
  },
  (prev, next) =>
    prev.item.id === next.item.id &&
    prev.isPlayingThis === next.isPlayingThis &&
    prev.arabicFontSize === next.arabicFontSize &&
    prev.translationFontSize === next.translationFontSize &&
    prev.translationLang === next.translationLang &&
    prev.appLang === next.appLang &&
    prev.theme.bg === next.theme.bg
);

interface FavoriteCardRowProps {
  item: QuranBookmark;
  theme: any;
  appLang: SupportedLanguage;
  translationLang: QuranTranslationLang;
  onRemove: (surahNumber: number, ayahNumber: number) => void;
  onPlay: (surahNumber: number, ayahNumber: number) => void;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
}

const FavoriteCardRow = React.memo<FavoriteCardRowProps>(
  ({ item, theme, appLang, translationLang, onRemove, onPlay, onJumpToAyah }) => {
    const isRTL = appLang === 'ar';
    const surahName = isRTL
      ? getSurahMeta(item.surahNumber)?.arabic ?? item.surahNameAr
      : appLang === 'en'
        ? getSurahMeta(item.surahNumber)?.english ?? item.surahName
        : getSurahMeta(item.surahNumber)?.french ?? item.surahName;

    return (
    <View style={{ marginBottom: 12 }}>
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={16}
        innerBackgroundColor={theme.card}
        contentStyle={styles.structureCardInner}
      >
        <View style={[styles.structureCardTop, isRTL && { flexDirection: 'row-reverse' }]}>
          <GoldBorderCard
            borderWidth={1}
            borderRadius={10}
            innerBackgroundColor={theme.badgeBg}
          >
            <View style={styles.structureBadgeInner}>
              <Text style={[styles.structureBadgeText, { color: '#F2E7D2' }]}>
                {isRTL
                  ? `سورة ${surahName} · ${toArabicDigits(item.ayahNumber)}`
                  : `${surahName} ${item.ayahNumber}`}
              </Text>
            </View>
          </GoldBorderCard>
          <GoldBorderCard
            borderWidth={1}
            borderRadius={14}
            innerBackgroundColor={theme.isDark ? '#2a1a1a' : '#fee2e2'}
          >
            <TouchableOpacity
              onPress={() => onRemove(item.surahNumber, item.ayahNumber)}
              activeOpacity={0.7}
              style={styles.removeFavBtnInner}
            >
              <Ionicons name="trash-outline" size={15} color="#ef4444" />
            </TouchableOpacity>
          </GoldBorderCard>
        </View>

        <Text style={[styles.favArabicText, { color: theme.textPrimary }]}>
          {item.arabicText}
        </Text>

        {translationLang !== 'ar_only' && (
          <Text style={[styles.favTranslationText, { color: theme.textSecondary }]}>
            {translationLang === 'en' ? item.translationEn : item.translationFr}
          </Text>
        )}

        <View style={[styles.structureFooter, isRTL && { flexDirection: 'row-reverse' }]}>
          <GoldBorderCard
            borderWidth={1}
            borderRadius={10}
            innerBackgroundColor={theme.badgeBg}
          >
            <TouchableOpacity
              style={styles.favActionBtnInner}
              onPress={() => onPlay(item.surahNumber, item.ayahNumber)}
            >
              <Ionicons name="play" size={14} color="#f2e7d2" />
              <Text style={[styles.favActionBtnText, { color: '#f2e7d2' }]}>
                {isRTL ? 'استماع' : appLang === 'en' ? 'Play' : 'Écouter'}
              </Text>
            </TouchableOpacity>
          </GoldBorderCard>

          <GoldBorderCard
            borderWidth={1}
            borderRadius={10}
            innerBackgroundColor={theme.isDark ? theme.emeraldTint : theme.badgeBg}
          >
            <TouchableOpacity
              style={styles.favActionBtnInner}
              onPress={() => onJumpToAyah(item.surahNumber, item.ayahNumber)}
            >
              <Text style={[styles.favActionBtnText, { color: '#f2e7d2' }]}>
                {isRTL ? 'قراءة في السورة' : appLang === 'en' ? 'Read in Surah →' : 'Lire dans la sourate →'}
              </Text>
            </TouchableOpacity>
          </GoldBorderCard>
        </View>
        </GoldBorderCard>
      </View>
    );
  },
  (prev, next) =>
    prev.item.id === next.item.id &&
    prev.theme.bg === next.theme.bg &&
    prev.appLang === next.appLang &&
    prev.translationLang === next.translationLang
);

export const QuranModal: React.FC<Props> = ({
  visible,
  onClose,
  initialSurahNumber = 1,
  initialAyahNumber = 1,
  keepAwakeMode = 'reading_and_listening',
  quranSettings,
  onSaveSettings,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<QuranTabKey>('surah');
  const [currentSurahNumber, setCurrentSurahNumber] = useState<number>(initialSurahNumber);
  const initialPositionRef = useRef({
    surahNumber: initialSurahNumber,
    ayahNumber: initialAyahNumber,
  });
  const [surahDetail, setSurahDetail] = useState<SurahDetail | null>(null);
  const [isLoadingSurah, setIsLoadingSurah] = useState<boolean>(true);
  const [targetScrollAyah, setTargetScrollAyah] = useState<number | null>(
    initialAyahNumber > 1 ? initialAyahNumber : null
  );

  const appLang = language || 'fr';
  const isRTL = appLang === 'ar';

  // Synchronisation intelligente de la traduction selon la langue de l'app
  const translationLang: QuranTranslationLang = (() => {
    const saved = quranSettings?.translationLang;
    if (appLang === 'en') {
      return (saved === 'fr' || saved === 'ar_only' || !saved) ? 'en' : saved;
    }
    if (appLang === 'ar') {
      return (saved === 'en' || saved === 'fr') ? saved : 'ar_only';
    }
    // appLang === 'fr'
    return (saved === 'ar_only' || !saved) ? 'fr' : saved;
  })();

  // Font sizing
  const arabicFontSize = quranSettings?.arabicFontSize || 24;
  const translationFontSize = quranSettings?.translationFontSize || 14;

  // Sub-modals
  const [isSurahPickerVisible, setIsSurahPickerVisible] = useState(false);
  const [isReciterPickerVisible, setIsReciterPickerVisible] = useState(false);

  // Favorites
  const [favorites, setFavorites] = useState<QuranBookmark[]>([]);
  // Double Mode: 'mushaf' (authentique 604 pages) ou 'translation' (verset par verset)
  const [readingMode, setReadingMode] = useState<'mushaf' | 'translation'>('translation');
  const [isPlayerMinimized, setIsPlayerMinimized] = useState<boolean>(false);
  const mushafReaderRef = useRef<MushafReaderRef>(null);
  const [mushafPage, setMushafPage] = useState<number>(
    () => findPageForAyah(currentSurahNumber, initialAyahNumber) || 1
  );
  const [floatingHeaderHeight, setFloatingHeaderHeight] = useState<number>(105);

  // New features modals state
  const [isKhatmahModalVisible, setIsKhatmahModalVisible] = useState<boolean>(false);
  const [tafsirTarget, setTafsirTarget] = useState<{ surah: number; ayah: number; arabic: string } | null>(null);
  const [shareTarget, setShareTarget] = useState<{ surah: number; ayah: number; arabic: string; translationFr?: string; translationEn?: string } | null>(null);

  // Synchronisation de la page Mushaf lors du changement de sourate
  useEffect(() => {
    const ayahNumber =
      currentSurahNumber === initialPositionRef.current.surahNumber
        ? initialPositionRef.current.ayahNumber
        : 1;
    const p = findPageForAyah(currentSurahNumber, ayahNumber);
    if (p) setMushafPage(p);
  }, [currentSurahNumber]);

  // Audio hook
  const audio = useQuranAudio();

  const handleMushafPageChange = useCallback((page: number) => {
    setMushafPage(page);
    updateKhatmahProgress(page).catch(() => {});
    const pageStart = getPageMeta(page)?.start;
    if (!pageStart) return;
    const position = audio.isPlaying && audio.surahNumber && audio.ayahNumber
      ? { surahNumber: audio.surahNumber, ayahNumber: audio.ayahNumber }
      : { surahNumber: pageStart.surah, ayahNumber: pageStart.ayah };
    saveLastQuranPosition(position.surahNumber, position.ayahNumber).catch((err) => {
      console.warn('[QuranModal] Failed to save the Mushaf reading position:', err);
    });
  }, [audio.ayahNumber, audio.isPlaying, audio.surahNumber]);

  // Synchronise le récitateur de l'audio dès l'ouverture ou modification des réglages
  useEffect(() => {
    if (quranSettings?.reciterId) {
      audio.setReciter(normalizeReciterId(quranSettings.reciterId));
    }
  }, [quranSettings?.reciterId]);

  const flatListRef = useRef<FlatList<AyahData>>(null);
  const isAyahListUserScrolling = useRef(false);
  const firstVisibleAyahRef = useRef<AyahData | null>(null);
  const onAyahViewableItemsChanged = useRef<
    NonNullable<FlatListProps<AyahData>['onViewableItemsChanged']>
  >(({ viewableItems }) => {
    if (!isAyahListUserScrolling.current) return;
    const firstVisibleAyah = viewableItems.find((token) => token.isViewable)?.item;
    if (firstVisibleAyah) {
      firstVisibleAyahRef.current = firstVisibleAyah;
    }
  }).current;
  const saveVisibleReadingPosition = useCallback((finishScroll: boolean) => {
    if (isAyahListUserScrolling.current && firstVisibleAyahRef.current) {
      const { surahNumber, ayahNumber } = firstVisibleAyahRef.current;
      saveLastQuranPosition(surahNumber, ayahNumber).catch((err) => {
        console.warn('[QuranModal] Failed to save the reading position:', err);
      });
    }
    if (finishScroll) {
      isAyahListUserScrolling.current = false;
    }
  }, []);
  
  const quranPagerRef = useRef<ScrollView>(null);
  const topTabsScrollRef = useRef<ScrollView>(null);
  const { width: modalWidth } = useWindowDimensions();

  // Floating header auto-hide during recitation (Approche B : masquage auto + rappel camembert / tap)
  const isHeaderTemporarilyVisibleRef = useRef<boolean>(false);
  const [isHeaderTemporarilyVisible, setIsHeaderTemporarilyVisible] = useState<boolean>(false);
  const headerAnim = useRef(new Animated.Value(0)).current; // 0 = visible, 1 = masqué
  const camembertAnim = useRef(new Animated.Value(0)).current; // 0 = invisible, 1 = visible
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSearchFocusedRef = useRef<boolean>(false);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const setHeaderVisibleState = useCallback((visible: boolean) => {
    isHeaderTemporarilyVisibleRef.current = visible;
    setIsHeaderTemporarilyVisible(visible);
  }, []);

  const hideHeaderNow = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setHeaderVisibleState(false);
    Animated.spring(headerAnim, {
      toValue: 1,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, [headerAnim, setHeaderVisibleState]);

  const resetHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (audio.isPlaying && readingMode === 'translation') {
      hideTimerRef.current = setTimeout(() => {
        if (!isSearchFocusedRef.current) {
          hideHeaderNow();
        }
      }, 5000);
    }
  }, [audio.isPlaying, readingMode, hideHeaderNow]);

  const showHeaderTemporarily = useCallback(() => {
    setHeaderVisibleState(true);
    Animated.spring(headerAnim, {
      toValue: 0,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
    resetHideTimer();
  }, [headerAnim, setHeaderVisibleState, resetHideTimer]);

  const toggleHeaderTemporarily = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!audio.isPlaying || readingMode !== 'translation') return;

    if (isHeaderTemporarilyVisibleRef.current) {
      hideHeaderNow();
    } else {
      showHeaderTemporarily();
    }
  }, [audio.isPlaying, readingMode, hideHeaderNow, showHeaderTemporarily]);

  // Transition play/pause de la récitation audio
  useEffect(() => {
    if (audio.isPlaying && readingMode === 'translation') {
      setHeaderVisibleState(false);
      Animated.parallel([
        Animated.spring(headerAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.spring(camembertAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!audio.isPlaying) {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      setHeaderVisibleState(false);
      Animated.parallel([
        Animated.spring(headerAnim, {
          toValue: 0,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.spring(camembertAnim, {
          toValue: 0,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [audio.isPlaying, readingMode, headerAnim, camembertAnim, setHeaderVisibleState]);

  // Nettoyage sécurisé du timer à l'unmount
  useEffect(() => {
    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, []);

  const handleScreenTouchStart = (e: GestureResponderEvent) => {
    // Si l'utilisateur touche la zone supérieure de l'îlot flottant, ignorer complètement pour laisser interagir les menus et la recherche
    if (e.nativeEvent.pageY < floatingHeaderHeight + 60) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = {
      x: e.nativeEvent.pageX,
      y: e.nativeEvent.pageY,
      time: Date.now(),
    };
  };

  const handleScreenTouchEnd = (e: GestureResponderEvent) => {
    if (!touchStartRef.current) return;
    if (e.nativeEvent.pageY < floatingHeaderHeight + 60) {
      touchStartRef.current = null;
      return;
    }
    const dx = Math.abs(e.nativeEvent.pageX - touchStartRef.current.x);
    const dy = Math.abs(e.nativeEvent.pageY - touchStartRef.current.y);
    const dt = Date.now() - touchStartRef.current.time;
    touchStartRef.current = null;

    if (dx < 12 && dy < 12 && dt < 280) {
      if (isSearchFocusedRef.current) return;
      if (audio.isPlaying && readingMode === 'translation') {
        toggleHeaderTemporarily();
      }
    }
  };

  const headerTranslateY = headerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -floatingHeaderHeight - 35],
  });

  const headerOpacity = headerAnim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [1, 0.3, 0],
  });

  const isHeaderInteractable = !audio.isPlaying || isHeaderTemporarilyVisible;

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

  // When modal is opened while audio is active, synchronize directly to playing surah, tab & ayah!
  // When audio is stopped, restore the last listened/read position from persistent storage.
  useEffect(() => {
    if (visible) {
      if (audio.isPlaying || audio.surahNumber) {
        if (activeTab !== 'surah') {
          setActiveTab('surah');
          quranPagerRef.current?.scrollTo({ x: 0, animated: false });
          topTabsScrollRef.current?.scrollTo({ x: 0, animated: false });
        }
        const targetSurah = audio.surahNumber || currentSurahNumber;
        if (targetSurah !== currentSurahNumber) {
          setCurrentSurahNumber(targetSurah);
        }
        if (audio.ayahNumber) {
          setTargetScrollAyah(audio.ayahNumber);
        }
      } else {
        loadLastQuranPosition().then((pos) => {
          if (pos && pos.surahNumber && pos.surahNumber >= 1 && pos.surahNumber <= 114) {
            if (pos.surahNumber !== currentSurahNumber) {
              setCurrentSurahNumber(pos.surahNumber);
            }
            if (pos.ayahNumber && pos.ayahNumber > 1) {
              setTargetScrollAyah(pos.ayahNumber);
            }
          }
        }).catch(() => {});
      }
    }
  }, [visible]);

  // Continuous playback sync: ONLY auto-switch when the audio player naturally advances to a new surah during playback
  const lastAudioSurahRef = useRef<number | null>(audio.surahNumber);
  useEffect(() => {
    if (
      audio.isPlaying &&
      audio.surahNumber &&
      lastAudioSurahRef.current !== null &&
      audio.surahNumber !== lastAudioSurahRef.current
    ) {
      setCurrentSurahNumber(audio.surahNumber);
      setTargetScrollAyah(audio.ayahNumber || 1);
    }
    lastAudioSurahRef.current = audio.surahNumber;
  }, [audio.isPlaying, audio.surahNumber, audio.ayahNumber]);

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

  // Jump to target ayah if requested
  useEffect(() => {
    if (isLoadingSurah || !surahDetail?.ayahs?.length) return;
    if (surahDetail.meta.number !== currentSurahNumber) return;

    if (targetScrollAyah) {
      const idx = targetScrollAyah - 1;
      if (idx >= 0 && idx < surahDetail.ayahs.length) {
        setTimeout(() => {
          try {
            flatListRef.current?.scrollToIndex({
              index: idx,
              animated: true,
              viewPosition: 0.1,
            });
          } catch {
            flatListRef.current?.scrollToOffset({
              offset: Math.max(0, idx * 180),
              animated: true,
            });
          }
        }, 100);
      }
      setTargetScrollAyah(null);
    }
  }, [targetScrollAyah, surahDetail, isLoadingSurah, currentSurahNumber]);

  // Auto-scroll to currently playing or stepped ayah
  useEffect(() => {
    if (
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
            viewPosition: 0.2,
          });
        } catch {}
      }
    }
  }, [audio.ayahNumber, audio.surahNumber, currentSurahNumber, surahDetail]);
  // Dynamic Search State for each tab
  const [searchQueries, setSearchQueries] = useState<Record<QuranTabKey, string>>({
    surah: '',
    juz: '',
    hizb: '',
    sajda: '',
    favorites: '',
  });

  const currentTabQuery = searchQueries[activeTab] || '';

  const handleSearchChange = (text: string) => {
    if (!isSearchFocusedRef.current) {
      resetHideTimer();
    }
    setSearchQueries((prev) => ({
      ...prev,
      [activeTab]: text,
    }));
  };

  const handleClearSearch = () => {
    resetHideTimer();
    setSearchQueries((prev) => ({
      ...prev,
      [activeTab]: '',
    }));
  };

  const surahMeta = surahDetail?.meta || getSurahMeta(currentSurahNumber) || SURAHS_CATALOG[0];

  // 1. Filtered Ayahs for active Surah tab
  const filteredAyahs = useMemo(() => {
    const ayahs = surahDetail?.ayahs || [];
    const q = searchQueries.surah.trim();
    if (!q) return ayahs;
    const isNum = !isNaN(Number(q));
    const num = Number(q);
    return ayahs.filter((ayah) => {
      if (isNum && ayah.ayahNumber === num) return true;
      if (matchArabic(ayah.arabic, q)) return true;
      if (matchLatin(ayah.translationFr, q)) return true;
      if (matchLatin(ayah.translationEn, q)) return true;
      return false;
    });
  }, [surahDetail?.ayahs, searchQueries.surah]);




  // Cross-surah suggestion chips when searching by name or number in Surah tab
  const crossSurahMatches = useMemo(() => {
    const q = searchQueries.surah.trim();
    if (!q || q.length < 2) return [];
    const isNum = !isNaN(Number(q));
    const num = Number(q);
    return SURAHS_CATALOG.filter((s) => {
      if (s.number === currentSurahNumber) return false;
      if (isNum && s.number === num) return true;
      if (matchLatin(s.romanized, q)) return true;
      if (matchLatin(s.french, q)) return true;
      if (matchLatin(s.english, q)) return true;
      if (matchArabic(s.arabic, q)) return true;
      return false;
    }).slice(0, 4);
  }, [searchQueries.surah, currentSurahNumber]);

  // 2. Filtered Juz (30 items)
  const filteredJuz = useMemo(() => {
    const q = searchQueries.juz.trim();
    if (!q) return JUZ_CATALOG;
    const isNum = !isNaN(Number(q));
    const num = Number(q);
    return JUZ_CATALOG.filter((item) => {
      if (isNum && (item.juzNumber === num || String(item.juzNumber).includes(q))) return true;
      if (matchArabic(item.nameArabic, q)) return true;
      if (matchLatin(item.nameRoman, q)) return true;
      if (matchLatin(item.nameFr, q)) return true;
      if (matchLatin(item.nameEn, q)) return true;
      return false;
    });
  }, [searchQueries.juz]);

  // 3. Filtered Hizb (60 items)
  const filteredHizb = useMemo(() => {
    const q = searchQueries.hizb.trim();
    if (!q) return HIZB_CATALOG;
    const isNum = !isNaN(Number(q));
    const num = Number(q);
    return HIZB_CATALOG.filter((item) => {
      if (isNum && (item.hizbNumber === num || String(item.hizbNumber).includes(q) || item.juzNumber === num)) return true;
      if (matchArabic(item.surahNameAr, q)) return true;
      if (matchLatin(item.surahName, q)) return true;
      if (String(item.start.ayah) === q) return true;
      return false;
    });
  }, [searchQueries.hizb]);

  // 4. Filtered Sajda / Prosternations (15 items)
  const filteredSajda = useMemo(() => {
    const q = searchQueries.sajda.trim();
    if (!q) return SAJDA_CATALOG;
    const isNum = !isNaN(Number(q));
    const num = Number(q);
    return SAJDA_CATALOG.filter((item) => {
      if (isNum && (item.id === num || item.ayahNumber === num || item.surahNumber === num)) return true;
      if (matchArabic(item.surahNameAr, q)) return true;
      if (matchLatin(item.surahName, q)) return true;
      if (matchLatin(item.surahNameFr, q)) return true;
      if (matchArabic(item.arabicText, q)) return true;
      if (matchLatin(item.translationFr, q)) return true;
      if (matchLatin(item.translationEn, q)) return true;
      if (matchLatin('obligatoire', q) && item.isObligatory) return true;
      if (matchLatin('recommandee', q) && !item.isObligatory) return true;
      return false;
    });
  }, [searchQueries.sajda]);

  // 5. Filtered Favorites / Bookmarks
  const filteredFavorites = useMemo(() => {
    const q = searchQueries.favorites.trim();
    if (!q) return favorites;
    const isNum = !isNaN(Number(q));
    const num = Number(q);
    return favorites.filter((item) => {
      if (isNum && (item.ayahNumber === num || item.surahNumber === num)) return true;
      if (matchArabic(item.surahNameAr || '', q)) return true;
      if (matchLatin(item.surahName || '', q)) return true;
      if (matchArabic(item.arabicText || '', q)) return true;
      if (matchLatin(item.translationFr || '', q)) return true;
      if (matchLatin(item.translationEn || '', q)) return true;
      return false;
    });
  }, [searchQueries.favorites, favorites]);

  // Dynamic Placeholder adapted to active tab and language
  const getSearchPlaceholder = (tab: QuranTabKey): string => {
    if (isRTL) {
      switch (tab) {
        case 'surah':
          return 'بحث في هذه السورة (نص، رقم الآية)...';
        case 'juz':
          return 'بحث في الأجزاء (٣٠-١، السورة)...';
        case 'hizb':
          return 'بحث في الأحزاب (٦٠-١، السورة)...';
        case 'sajda':
          return 'بحث في مواضع السجود...';
        case 'favorites':
          return 'بحث في الآيات المفضلة...';
      }
    }
    if (appLang === 'en' || translationLang === 'en') {
      switch (tab) {
        case 'surah':
          return 'Search in this surah (verse #, text)...';
        case 'juz':
          return 'Search Juz (1-30, name, surah)...';
        case 'hizb':
          return 'Search Hizb (1-60, surah)...';
        case 'sajda':
          return 'Search Sajdah (surah, verse #)...';
        case 'favorites':
          return 'Search in bookmarks...';
      }
    }
    switch (tab) {
      case 'surah':
        return 'Rechercher dans cette sourate (texte, n°)...';
      case 'juz':
        return 'Rechercher un Juz (1-30, nom, sourate)...';
      case 'hizb':
        return 'Rechercher un Hizb (1-60, sourate)...';
      case 'sajda':
        return 'Rechercher une prosternation (sourate, n°)...';
      case 'favorites':
        return 'Rechercher dans vos favoris...';
    }
  };

  // Result summary text for active tab query
  const getActiveTabResultSummary = (): string => {
    if (activeTab === 'surah') {
      const count = filteredAyahs.length;
      if (isRTL) {
        return count === 0 ? 'لا توجد نتائج' : `${toArabicDigits(count)} آية مطابقة`;
      }
      if (appLang === 'en' || translationLang === 'en') {
        return count === 0 ? 'No verses found' : `${count} verse${count > 1 ? 's' : ''} found`;
      }
      return count === 0 ? 'Aucun verset trouvé' : `${count} verset${count > 1 ? 's' : ''} trouvé${count > 1 ? 's' : ''}`;
    }
    if (activeTab === 'juz') {
      const count = filteredJuz.length;
      if (isRTL) {
        return count === 0 ? 'لا توجد نتائج' : `${toArabicDigits(count)} جزء`;
      }
      if (appLang === 'en' || translationLang === 'en') {
        return count === 0 ? 'No Juz found' : `${count} Juz found`;
      }
      return count === 0 ? 'Aucun Juz trouvé' : `${count} Juz trouvé${count > 1 ? 's' : ''}`;
    }
    if (activeTab === 'hizb') {
      const count = filteredHizb.length;
      if (isRTL) {
        return count === 0 ? 'لا توجد نتائج' : `${toArabicDigits(count)} حزب`;
      }
      if (appLang === 'en' || translationLang === 'en') {
        return count === 0 ? 'No Hizb found' : `${count} Hizb found`;
      }
      return count === 0 ? 'Aucun Hizb trouvé' : `${count} Hizb trouvé${count > 1 ? 's' : ''}`;
    }
    if (activeTab === 'sajda') {
      const count = filteredSajda.length;
      if (isRTL) {
        return count === 0 ? 'لا توجد نتائج' : `${toArabicDigits(count)} سجدة`;
      }
      if (appLang === 'en' || translationLang === 'en') {
        return count === 0 ? 'No Sajdah found' : `${count} Sajdah found`;
      }
      return count === 0 ? 'Aucune prosternation trouvée' : `${count} prosternation${count > 1 ? 's' : ''} trouvée${count > 1 ? 's' : ''}`;
    }
    if (activeTab === 'favorites') {
      const count = filteredFavorites.length;
      if (isRTL) {
        return count === 0 ? 'لا توجد نتائج' : `${toArabicDigits(count)} في المفضلة`;
      }
      if (appLang === 'en' || translationLang === 'en') {
        return count === 0 ? 'No bookmarks found' : `${count} bookmark${count > 1 ? 's' : ''} found`;
      }
      return count === 0 ? 'Aucun favori trouvé' : `${count} favori${count > 1 ? 's' : ''} trouvé${count > 1 ? 's' : ''}`;
    }
    return '';
  };

  // Lazy tab mounting to prevent all 5 FlatLists from mounting/rendering simultaneously
  const [visitedTabs, setVisitedTabs] = useState<Set<QuranTabKey>>(() => new Set(['surah']));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  const handleSelectSurah = useCallback(
    (meta: SurahMeta) => {
      setIsSurahPickerVisible(false);
      setSearchQueries((prev) => ({ ...prev, surah: '' }));
      setTargetScrollAyah(null);
      setCurrentSurahNumber(meta.number);
      saveLastQuranPosition(meta.number, 1).catch((err) => {
        console.warn('[QuranModal] Failed to save the selected surah position:', err);
      });
      setActiveTab('surah');
      quranPagerRef.current?.scrollTo({ x: 0, animated: true });
      topTabsScrollRef.current?.scrollTo({ x: 0, animated: true });
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });

      // When audio player is active (either playing or docked in stop/pause mode)
      if (audio.surahNumber !== null) {
        const activeReciter = normalizeReciterId(quranSettings?.reciterId || audio.reciterId);
        if (audio.isPlaying) {
          audio.playAyah(meta.number, 1, activeReciter);
        } else {
          audio.setCurrentAyah(meta.number, 1, activeReciter);
        }
      }
    },
    [audio.surahNumber, audio.isPlaying, audio.playAyah, audio.setCurrentAyah, audio.reciterId, quranSettings?.reciterId]
  );

  const handleTabPress = useCallback((tabKey: QuranTabKey) => {
    resetHideTimer();
    setActiveTab(tabKey);
    setVisitedTabs((prev) => {
      if (prev.has(tabKey)) return prev;
      const next = new Set(prev);
      next.add(tabKey);
      return next;
    });
    const idx = TABS.findIndex((t) => t.key === tabKey);
    if (idx !== -1) {
      quranPagerRef.current?.scrollTo({ x: idx * modalWidth, animated: true });
      topTabsScrollRef.current?.scrollTo({ x: Math.max(0, idx * 80 - 40), animated: true });
    }
    if (tabKey === 'surah') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setIsSurahPickerVisible(true);
    }
  }, [modalWidth, resetHideTimer]);

  const handleJumpToAyah = useCallback((surahNumber: number, ayahNumber: number) => {
    setSearchQueries((prev) => ({ ...prev, surah: '' }));
    setActiveTab('surah');
    quranPagerRef.current?.scrollTo({ x: 0, animated: true });
    topTabsScrollRef.current?.scrollTo({ x: 0, animated: true });
    setTargetScrollAyah(ayahNumber);
    setCurrentSurahNumber((prev) => (prev !== surahNumber ? surahNumber : prev));
    saveLastQuranPosition(surahNumber, ayahNumber).catch(() => {});
  }, []);

  const handlePlayWholeSurah = async () => {
    if (audio.isPlaying && audio.surahNumber === currentSurahNumber) {
      await audio.pauseQuranAudio();
    } else if (!audio.isPlaying && audio.surahNumber === currentSurahNumber && audio.ayahNumber && audio.ayahNumber > 1) {
      await audio.resumeQuranAudio();
    } else {
      const activeReciter = normalizeReciterId(quranSettings?.reciterId || audio.reciterId);
      await audio.playAyah(currentSurahNumber, 1, activeReciter);
    }
  };

  const increaseFontSize = () => {
    resetHideTimer();
    if (onSaveSettings) {
      onSaveSettings({
        quranSettings: {
          ...(quranSettings as any),
          arabicFontSize: Math.min(arabicFontSize + 2, 36),
          translationFontSize: Math.min(translationFontSize + 1, 20),
        }
      });
    }
  };

  const decreaseFontSize = () => {
    resetHideTimer();
    if (onSaveSettings) {
      onSaveSettings({
        quranSettings: {
          ...(quranSettings as any),
          arabicFontSize: Math.max(arabicFontSize - 2, 18),
          translationFontSize: Math.max(translationFontSize - 1, 12),
        }
      });
    }
  };

  const toggleTranslationLang = () => {
    resetHideTimer();
    if (onSaveSettings) {
      let nextLang: QuranTranslationLang = 'en';
      if (appLang === 'en') {
        nextLang = translationLang === 'en' ? 'ar_only' : translationLang === 'ar_only' ? 'fr' : 'en';
      } else if (appLang === 'ar') {
        nextLang = translationLang === 'ar_only' ? 'en' : translationLang === 'en' ? 'fr' : 'ar_only';
      } else {
        nextLang = translationLang === 'fr' ? 'en' : translationLang === 'en' ? 'ar_only' : 'fr';
      }
      onSaveSettings({
        quranSettings: {
          ...(quranSettings as any),
          translationLang: nextLang,
        }
      });
    }
  };

  const TABS: {
    key: QuranTabKey;
    label: string;
  }[] = [
    {
      key: 'surah',
      label: isRTL ? 'السور (١١٤)' : appLang === 'en' ? 'Surahs (114)' : 'Sourates (114)',
    },
    {
      key: 'juz',
      label: isRTL ? 'الأجزاء (٣٠)' : 'Juz (30)',
    },
    {
      key: 'hizb',
      label: isRTL ? 'الأحزاب (٦٠)' : 'Hizb (60)',
    },
    {
      key: 'sajda',
      label: isRTL ? 'السجدات (١٥)' : appLang === 'en' ? 'Sajdah (15)' : 'Prosternations (15)',
    },
    {
      key: 'favorites',
      label: isRTL
        ? `المفضلة (${toArabicDigits(favorites.length)})`
        : appLang === 'en'
        ? `Bookmarks (${favorites.length})`
        : `Favoris (${favorites.length})`,
    },
  ];

  const favoriteKeys = useMemo(
    () => new Set(favorites.map((f) => `${f.surahNumber}:${f.ayahNumber}`)),
    [favorites]
  );

  const handleToggleFavoriteAyah = useCallback(
    (ayah: AyahData) => {
      toggleFavorite({
        surahNumber: ayah.surahNumber,
        ayahNumber: ayah.ayahNumber,
        surahName: surahMeta.romanized,
        surahNameAr: surahMeta.arabic,
        arabicText: ayah.arabic,
        translationFr: ayah.translationFr,
        translationEn: ayah.translationEn,
      });
    },
    [surahMeta.romanized, surahMeta.arabic]
  );

  const handlePlayAyah = useCallback(
    (surahNum: number, ayahNum: number) => {
      const activeReciterId = normalizeReciterId(quranSettings?.reciterId || audio.reciterId);
      audio.togglePlayAyah(surahNum, ayahNum, activeReciterId);
    },
    [audio.togglePlayAyah, audio.reciterId, quranSettings?.reciterId]
  );

  const renderAyahItem = useCallback(
    ({ item }: { item: AyahData }) => {
      const isPlayingThisAyah =
        audio.isPlaying &&
        audio.surahNumber === item.surahNumber &&
        audio.ayahNumber === item.ayahNumber;

      const isLoadingThisAyah =
        audio.isLoading &&
        audio.surahNumber === item.surahNumber &&
        audio.ayahNumber === item.ayahNumber;

      const isFav = favoriteKeys.has(`${item.surahNumber}:${item.ayahNumber}`);

      const juzStart = JUZ_CATALOG.find(
        (j) => j.start.surah === item.surahNumber && j.start.ayah === item.ayahNumber
      );

      const hizbStart = HIZB_CATALOG.find(
        (h) => h.start.surah === item.surahNumber && h.start.ayah === item.ayahNumber
      );

      return (
        <AyahCard
          ayah={item}
          translationLang={translationLang}
          isRTL={isRTL}
          arabicFontSize={arabicFontSize}
          translationFontSize={translationFontSize}
          isPlaying={isPlayingThisAyah}
          isLoading={isLoadingThisAyah}
          isFavorite={isFav}
          onToggleFavorite={() => handleToggleFavoriteAyah(item)}
          onPlayPress={() => handlePlayAyah(item.surahNumber, item.ayahNumber)}
          onOpenTafsir={() =>
            setTafsirTarget({
              surah: item.surahNumber,
              ayah: item.ayahNumber,
              arabic: item.arabic,
            })
          }
          onShareAyah={() =>
            setShareTarget({
              surah: item.surahNumber,
              ayah: item.ayahNumber,
              arabic: item.arabic,
              translationFr: item.translationFr,
              translationEn: item.translationEn,
            })
          }
          juzNumberStart={juzStart?.juzNumber}
          hizbNumberStart={hizbStart?.hizbNumber}
        />
      );
    },
    [
      audio.isPlaying,
      audio.isLoading,
      audio.surahNumber,
      audio.ayahNumber,
      favoriteKeys,
      translationLang,
      arabicFontSize,
      translationFontSize,
      handleToggleFavoriteAyah,
      handlePlayAyah,
    ]
  );

  const keyExtractorAyah = useCallback(
    (item: AyahData) => `${item.surahNumber}:${item.ayahNumber}`,
    []
  );

  // Memoized renderers & layouts for Tab 1 (Juz 30)
  const renderJuzItem = useCallback(
    ({ item }: { item: JuzMeta }) => (
      <JuzCardRow
        item={item}
        theme={theme}
        appLang={appLang}
        onPress={handleJumpToAyah}
      />
    ),
    [theme, appLang, handleJumpToAyah]
  );

  const keyExtractorJuz = useCallback((item: JuzMeta) => String(item.juzNumber), []);

  // Memoized renderers & layouts for Tab 2 (Hizb 60)
  const renderHizbItem = useCallback(
    ({ item }: { item: HizbMeta }) => (
      <HizbCardRow
        item={item}
        theme={theme}
        appLang={appLang}
        onPress={handleJumpToAyah}
      />
    ),
    [theme, appLang, handleJumpToAyah]
  );

  const keyExtractorHizb = useCallback((item: HizbMeta) => String(item.hizbNumber), []);

  // Memoized renderers & layouts for Tab 3 (Sajda 15)
  const renderSajdaItem = useCallback(
    ({ item }: { item: SajdaItem }) => {
      const isPlayingThis =
        audio.isPlaying &&
        audio.surahNumber === item.surahNumber &&
        audio.ayahNumber === item.ayahNumber;

      return (
        <SajdaCardRow
          item={item}
          theme={theme}
          appLang={appLang}
          translationLang={translationLang}
          arabicFontSize={arabicFontSize}
          translationFontSize={translationFontSize}
          isPlayingThis={isPlayingThis}
          onTogglePlay={handlePlayAyah}
          onJumpToAyah={handleJumpToAyah}
        />
      );
    },
    [
      audio.isPlaying,
      audio.surahNumber,
      audio.ayahNumber,
      theme,
      appLang,
      translationLang,
      arabicFontSize,
      translationFontSize,
      handlePlayAyah,
      handleJumpToAyah,
    ]
  );

  const keyExtractorSajda = useCallback((item: SajdaItem) => String(item.id), []);

  // Memoized renderers & layouts for Tab 4 (Favorites)
  const handleRemoveFavorite = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      removeFavorite(surahNumber, ayahNumber);
    },
    []
  );

  const renderFavoriteItem = useCallback(
    ({ item }: { item: QuranBookmark }) => (
      <FavoriteCardRow
        item={item}
        theme={theme}
        appLang={appLang}
        translationLang={translationLang}
        onRemove={handleRemoveFavorite}
        onPlay={handlePlayAyah}
        onJumpToAyah={handleJumpToAyah}
      />
    ),
    [theme, appLang, translationLang, handleRemoveFavorite, handlePlayAyah, handleJumpToAyah]
  );

  const keyExtractorFavorite = useCallback((item: QuranBookmark) => item.id, []);

  // Handlers et métadonnées pour la barre linéaire du mode Mushaf
  const handleToggleMushafAudio = useCallback(() => {
    if (audio.isPlaying) {
      audio.pauseQuranAudio();
    } else if (audio.surahNumber !== null && audio.ayahNumber !== null) {
      audio.resumeQuranAudio();
    } else {
      const pageMeta = getPageMeta(mushafPage);
      const targetSurah = pageMeta?.start?.surah || currentSurahNumber || 1;
      const targetAyah = pageMeta?.start?.ayah || 1;
      audio.playAyah(targetSurah, targetAyah);
    }
  }, [audio, mushafPage, currentSurahNumber]);

  const mushafPageMeta = useMemo(() => getPageMeta(mushafPage), [mushafPage]);
  const mushafPrimarySurah = useMemo(() => {
    const sNum = mushafPageMeta?.surahNumbers[0] || mushafPageMeta?.start?.surah;
    return sNum ? getSurahMeta(sNum) : null;
  }, [mushafPageMeta]);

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

        {/* 1. Header navigation bar unifiée */}
        <View style={[styles.navBar, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Bouton retour */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={18}
            innerBackgroundColor={theme.badgeBg}
            glow={true}
          >
            <TouchableOpacity
              style={styles.navBtn}
              onPress={onClose}
              activeOpacity={0.7}
              accessibilityLabel={isRTL ? 'إغلاق القرآن الكريم' : appLang === 'en' ? 'Close the Quran' : 'Fermer le Coran'}
            >
              <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={20} color="#F2E7D2" />
            </TouchableOpacity>
          </GoldBorderCard>

          {/* CTA Mode de lecture (Mushaf Madinah vs Verset par verset) */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={18}
            innerBackgroundColor={theme.card}
            glow={true}
            style={[styles.headerModeToggleCard, isRTL ? { marginRight: 10 } : { marginLeft: 10 }]}
            contentStyle={styles.headerModeToggleContent}
          >
            <View style={[styles.modeToggleInner, isRTL && { flexDirection: 'row-reverse' }]}>
              <TouchableOpacity
                style={[
                  styles.modeToggleTab,
                  readingMode === 'mushaf' && styles.modeToggleTabActive,
                  readingMode === 'mushaf' && { backgroundColor: theme.badgeBg },
                ]}
                onPress={() => setReadingMode('mushaf')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="book"
                  size={14}
                  color={readingMode === 'mushaf' ? '#F2E7D2' : theme.textSecondary}
                  style={isRTL ? { marginLeft: 5 } : { marginRight: 5 }}
                />
                <Text
                  style={[
                    styles.modeToggleLabel,
                    {
                      color: readingMode === 'mushaf' ? '#F2E7D2' : theme.textSecondary,
                      fontWeight: readingMode === 'mushaf' ? '700' : '500',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {isRTL ? 'مصحف المدينة' : 'Mushaf Madinah'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeToggleTab,
                  readingMode === 'translation' && styles.modeToggleTabActive,
                  readingMode === 'translation' && { backgroundColor: theme.badgeBg },
                ]}
                onPress={() => setReadingMode('translation')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="list"
                  size={14}
                  color={readingMode === 'translation' ? '#F2E7D2' : theme.textSecondary}
                  style={isRTL ? { marginLeft: 5 } : { marginRight: 5 }}
                />
                <Text
                  style={[
                    styles.modeToggleLabel,
                    {
                      color: readingMode === 'translation' ? '#F2E7D2' : theme.textSecondary,
                      fontWeight: readingMode === 'translation' ? '700' : '500',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {isRTL ? 'آية بآية' : appLang === 'en' ? 'Verse by verse' : 'Verset par verset'}
                </Text>
              </TouchableOpacity>
            </View>
          </GoldBorderCard>
        </View>

        {/* Mode Mushaf: Barre linéaire fixe (Récitateur + [ ‹ Badge Page/Sourate › ] + Khatmah + Play/Pause) */}
        {readingMode === 'mushaf' && (
          <View style={[styles.mushafLinearBar, isRTL && { flexDirection: 'row-reverse' }]}>
            {/* Récitateur (Bouton doré plein avec GoldBorderCard identique au lecteur) */}
            <View style={[styles.mushafSideActions, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={2}
                borderRadius={20}
                glow={true}
                innerBackgroundColor={theme.gold}
              >
                <TouchableOpacity
                  style={styles.mushafCircleBtnInner}
                  onPress={() => setIsReciterPickerVisible(true)}
                  activeOpacity={0.7}
                  accessibilityLabel={isRTL ? 'تغيير القارئ' : appLang === 'en' ? 'Change reciter' : 'Changer de récitateur'}
                >
                  <Ionicons name="mic-outline" size={18} color="#081c15" />
                </TouchableOpacity>
              </GoldBorderCard>

              <GoldBorderCard
                borderWidth={1.5}
                borderRadius={18}
                innerBackgroundColor={theme.badgeBg}
                glow={true}
              >
                <TouchableOpacity
                  style={styles.mushafCircleBtnInner}
                  onPress={() => setIsKhatmahModalVisible(true)}
                  activeOpacity={0.7}
                  accessibilityLabel={isRTL ? 'هدف ختم القرآن' : appLang === 'en' ? 'Khatmah goal' : 'Objectif Khatmah'}
                >
                  <Ionicons name="flag" size={16} color="#F2E7D2" />
                </TouchableOpacity>
              </GoldBorderCard>
            </View>

            {/* Groupe central: Bouton pagination précédent ‹ + Badge interactif + Bouton pagination suivant › */}
            <View style={[styles.mushafPageNavGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Bouton de pagination précédent ‹ */}
              <TouchableOpacity
                style={styles.mushafPaginationBtn}
                onPress={() => mushafReaderRef.current?.prevPage()}
                disabled={mushafPage <= 1}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel={isRTL ? 'الصفحة السابقة' : appLang === 'en' ? 'Previous page' : 'Page précédente'}
              >
                <Ionicons
                  name={isRTL ? "chevron-forward" : "chevron-back"}
                  size={22}
                  color={mushafPage <= 1 ? (isDark ? '#4B5563' : '#B0B0B0') : theme.gold}
                />
              </TouchableOpacity>

              {/* Badge Page Jump & Nom de la sourate */}
              <TouchableOpacity
                style={styles.mushafPageJumpBadge}
                onPress={() => mushafReaderRef.current?.openJumpModal()}
                activeOpacity={0.8}
                accessibilityLabel={isRTL ? 'الانتقال إلى صفحة في المصحف' : appLang === 'en' ? 'Go to a Mushaf page' : 'Aller à une page du Mushaf'}
              >
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={12}
                  innerBackgroundColor={theme.badgeBg}
                  glow={true}
                  contentStyle={styles.mushafBadgeContent}
                >
                  <Text style={[styles.mushafBadgeText, { color: '#F2E7D2' }]}>
                    {mushafPrimarySurah ? `سورة ${mushafPrimarySurah.arabic}` : isRTL ? `صفحة ${toArabicDigits(mushafPage)}` : appLang === 'en' ? `Page ${mushafPage}` : `Page ${mushafPage}`}
                  </Text>
                  <Text style={[styles.mushafBadgeSubText, { color: '#F2E7D2' }, isRTL && { writingDirection: 'ltr' }]}>
                    {isRTL
                      ? `صفحة ${toArabicDigits(mushafPage)} / ${toArabicDigits(604)} ▾`
                      : appLang === 'en'
                      ? `Page ${mushafPage} / 604 ▾`
                      : `Page ${mushafPage} / 604 ▾`}
                  </Text>
                </GoldBorderCard>
              </TouchableOpacity>

              {/* Bouton de pagination suivant › */}
              <TouchableOpacity
                style={styles.mushafPaginationBtn}
                onPress={() => mushafReaderRef.current?.nextPage()}
                disabled={mushafPage >= 604}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel={isRTL ? 'الصفحة التالية' : appLang === 'en' ? 'Next page' : 'Page suivante'}
              >
                <Ionicons
                  name={isRTL ? "chevron-back" : "chevron-forward"}
                  size={22}
                  color={mushafPage >= 604 ? (isDark ? '#4B5563' : '#B0B0B0') : theme.gold}
                />
              </TouchableOpacity>
            </View>

            {/* Lecture / Pause / Stop (Bouton doré plein avec GoldBorderCard identique au lecteur) */}
            <GoldBorderCard
              borderWidth={2}
              borderRadius={20}
              glow={true}
              innerGradient={true}
            >
              <TouchableOpacity
                style={styles.mushafCircleBtnInner}
                onPress={handleToggleMushafAudio}
                activeOpacity={0.7}
                accessibilityLabel={audio.isPlaying ? 'Pause' : 'Lecture'}
              >
                {audio.isLoading ? (
                  <ActivityIndicator size="small" color="#081c15" />
                ) : audio.isPlaying ? (
                  <Ionicons name="pause" size={18} color="#081c15" />
                ) : (
                  <Ionicons name="play" size={18} color="#081c15" style={{ marginLeft: 2 }} />
                )}
              </TouchableOpacity>
            </GoldBorderCard>
          </View>
        )}

        {/* 2. Container: Plein écran pour Mushaf 604 pages OU ScrollView paginé pour les 5 onglets avec Îlot Flottant */}
        {readingMode === 'mushaf' ? (
          <View style={{ flex: 1 }}>
            <MushafReader
              ref={mushafReaderRef}
              initialPage={mushafPage}
              language={appLang}
              hideQuickBar={true}
              onPageChange={handleMushafPageChange}
              activeSurah={audio.surahNumber ?? undefined}
              activeAyah={audio.ayahNumber ?? undefined}
              activeWordIndex={audio.activeWordIndex}
              onPlayAyah={handlePlayAyah}
              onSeekToWord={audio.seekToWord}
            />
          </View>
        ) : (
          <View
            style={{ flex: 1 }}
            onTouchStart={handleScreenTouchStart}
            onTouchEnd={handleScreenTouchEnd}
          >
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
                data={filteredAyahs}
                keyExtractor={keyExtractorAyah}
                contentContainerStyle={[
                  styles.listContent,
                  {
                    paddingTop:
                      audio.isPlaying && readingMode === 'translation'
                        ? 8
                        : floatingHeaderHeight + 14,
                  },
                  audio.surahNumber !== null && !isPlayerMinimized && { paddingBottom: 220 },
                ]}
                removeClippedSubviews={Platform.OS === 'android'}
                initialNumToRender={10}
                maxToRenderPerBatch={10}
                updateCellsBatchingPeriod={50}
                windowSize={5}
                onScrollBeginDrag={() => {
                  isAyahListUserScrolling.current = true;
                }}
                onScrollEndDrag={() => saveVisibleReadingPosition(false)}
                onMomentumScrollEnd={() => saveVisibleReadingPosition(true)}
                onViewableItemsChanged={onAyahViewableItemsChanged}
                onScrollToIndexFailed={(info) => {
                  flatListRef.current?.scrollToOffset({
                    offset: info.averageItemLength > 0 ? info.averageItemLength * info.index : info.index * 200,
                    animated: false,
                  });
                  setTimeout(() => {
                    try {
                      flatListRef.current?.scrollToIndex({
                        index: info.index,
                        animated: true,
                        viewPosition: 0.1,
                      });
                    } catch {}
                  }, 100);
                }}
                ListEmptyComponent={
                  currentTabQuery.trim().length > 0 ? (
                    <View style={styles.emptySearchContainer}>
                      <Ionicons name="search-outline" size={38} color={theme.textSecondary} />
                      <Text style={[styles.emptySearchTitle, { color: theme.textPrimary }]}>
                        {translationLang === 'ar_only'
                          ? 'لا توجد آيات مطابقة'
                          : translationLang === 'en'
                          ? 'No matching verses'
                          : 'Aucun verset correspondant'}
                      </Text>
                      <Text style={[styles.emptySearchSubtitle, { color: theme.textSecondary }]}>
                        {translationLang === 'ar_only'
                          ? `لم يتم العثور على نتائج لـ "${currentTabQuery}" في ${surahMeta.arabic}.`
                          : translationLang === 'en'
                          ? `No verses match "${currentTabQuery}" in ${surahMeta.romanized}.`
                          : `Aucun verset ne correspond à « ${currentTabQuery} » dans ${surahMeta.french || surahMeta.romanized}.`}
                      </Text>
                      <TouchableOpacity
                        style={[styles.clearFilterBtn, { backgroundColor: theme.emerald }]}
                        onPress={handleClearSearch}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.clearFilterBtnText}>
                          {translationLang === 'ar_only' ? 'إلغاء البحث' : translationLang === 'en' ? 'Clear search' : 'Effacer la recherche'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null
                }
                ListHeaderComponent={
                  currentTabQuery.trim().length === 0 ? (
                    <View style={styles.surahHeroContainer}>
                      <GoldBorderCard
                        borderRadius={22}
                        borderWidth={1.5}
                        innerBackgroundColor={theme.card}
                        style={{ width: '100%', marginBottom: 16 }}
                        contentStyle={styles.heroCardInner}
                      >
                        {/* Top meta row with symmetrical badges */}
                        <View style={[styles.heroBadgeRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          <View style={[styles.heroBadgeGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                            {/* Revelation Type Badge */}
                            <GoldBorderCard
                              borderWidth={1}
                              borderRadius={8}
                              innerBackgroundColor={isDark ? '#2b2416' : '#fdf8ee'}
                            >
                              <View style={styles.heroTypeBadgeInner}>
                                <Text
                                  style={[
                                    styles.heroTypeBadgeText,
                                    {
                                      color: isDark ? theme.goldLight : '#835E24',
                                    },
                                  ]}
                                >
                                  {isRTL
                                    ? surahMeta.type === 'meccan' ? 'مكية' : 'مدنية'
                                    : translationLang === 'en'
                                    ? surahMeta.type === 'meccan' ? 'Meccan' : 'Medinan'
                                    : surahMeta.type === 'meccan' ? 'Mecquoise' : 'Médinoise'}
                                </Text>
                              </View>
                            </GoldBorderCard>

                            {/* Surah Number Badge (tap to pick surah) */}
                            <TouchableOpacity
                              onPress={() => setIsSurahPickerVisible(true)}
                              activeOpacity={0.7}
                            >
                              <GoldBorderCard
                                borderWidth={1}
                                borderRadius={8}
                                innerBackgroundColor={theme.badgeBg}
                              >
                                <View style={[styles.heroTypeBadgeInner, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                                  <Text style={[styles.heroTypeBadgeText, { color: '#f2e7d2' }]}>
                                    {isRTL
                                      ? `سورة ${toArabicDigits(surahMeta.number)}`
                                      : (translationLang === 'en' || appLang === 'en')
                                      ? `Surah ${surahMeta.number}`
                                      : `Sourate ${surahMeta.number}`}
                                  </Text>
                                  <Ionicons name="chevron-down" size={11} color="#f2e7d2" />
                                </View>
                              </GoldBorderCard>
                            </TouchableOpacity>
                          </View>

                          <View style={[styles.heroBadgeGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                            {/* Ayah Count Badge */}
                            <GoldBorderCard
                              borderWidth={1}
                              borderRadius={8}
                              innerBackgroundColor={isDark ? '#2b2416' : '#fdf8ee'}
                            >
                              <View style={styles.heroTypeBadgeInner}>
                                <Text style={[styles.heroTypeBadgeText, { color: isDark ? theme.goldLight : '#835E24' }]}>
                                  {isRTL
                                    ? `${toArabicDigits(surahMeta.ayahCount)} آيات`
                                    : translationLang === 'en'
                                    ? `${surahMeta.ayahCount} verses`
                                    : `${surahMeta.ayahCount} versets`}
                                </Text>
                              </View>
                            </GoldBorderCard>

                            {/* Juz Badge */}
                            <GoldBorderCard
                              borderWidth={1}
                              borderRadius={8}
                              innerBackgroundColor={theme.badgeBg}
                            >
                              <View style={styles.heroTypeBadgeInner}>
                                <Text style={[styles.heroTypeBadgeText, { color: '#f2e7d2' }]}>
                                  {isRTL
                                    ? `الجزء ${toArabicDigits(surahDetail?.ayahs[0]?.juzNumber || surahMeta.juz || 1)}`
                                    : `Juz ${surahDetail?.ayahs[0]?.juzNumber || surahMeta.juz || 1}`}
                                </Text>
                              </View>
                            </GoldBorderCard>
                          </View>
                        </View>

                        <Text style={[styles.heroArabicTitle, { color: isDark ? '#f2e7d2' : theme.textPrimary }]}>
                          {surahMeta.arabic}
                        </Text>

                        {!isRTL && (
                          <>
                            <Text style={[styles.heroFrenchTitle, { color: isDark ? '#f2e7d2' : theme.badgeBg }]}>
                              {translationLang === 'en' ? surahMeta.english : surahMeta.french}
                            </Text>

                            <Text style={[styles.heroEnglishSub, { color: isDark ? '#C5BEB3' : theme.textSecondary }]}>
                              {surahMeta.romanized}
                            </Text>
                          </>
                        )}

                        {/* Button Play Surah */}
                        <GoldBorderCard
                          borderWidth={1.5}
                          borderRadius={14}
                          glow={true}
                          innerBackgroundColor={theme.badgeBg}
                        >
                          <TouchableOpacity
                            style={[
                              styles.playSurahBtnInner,
                              isRTL && { flexDirection: 'row-reverse' },
                            ]}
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
                              color={theme.borderGold}
                              style={isRTL ? { marginLeft: 6 } : { marginRight: 6 }}
                            />
                            <Text style={[styles.playSurahBtnText, { color: '#f2e7d2' }]}>
                              {audio.isPlaying && audio.surahNumber === currentSurahNumber
                                ? isRTL ? 'إيقاف التلاوة' : translationLang === 'en' ? 'Pause recitation' : 'Pause récitation'
                                : (!audio.isPlaying && audio.surahNumber === currentSurahNumber && audio.ayahNumber && audio.ayahNumber > 1)
                                ? isRTL ? 'استئناف التلاوة' : translationLang === 'en' ? 'Resume recitation' : 'Reprendre la récitation'
                                : isRTL ? 'استمع إلى السورة' : translationLang === 'en' ? 'Listen to surah' : 'Écouter la sourate'}
                            </Text>
                          </TouchableOpacity>
                        </GoldBorderCard>
                      </GoldBorderCard>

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
                  ) : null
                }
                renderItem={renderAyahItem}
              />
            )}
          </View>

          {/* TAB 1: JUZ LIST (30 JUZ) */}
          <View style={{ width: modalWidth, flex: 1 }}>
            {visitedTabs.has('juz') ? (
              <FlatList
                data={filteredJuz}
                keyExtractor={keyExtractorJuz}
                renderItem={renderJuzItem}
                contentContainerStyle={[
                  styles.listContent,
                  { paddingTop: floatingHeaderHeight + 14 },
                  audio.surahNumber !== null && !isPlayerMinimized && { paddingBottom: 220 },
                ]}
                removeClippedSubviews={Platform.OS === 'android'}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={50}
                windowSize={5}
                ListEmptyComponent={
                  currentTabQuery.trim().length > 0 ? (
                    <View style={styles.emptySearchContainer}>
                      <Ionicons name="search-outline" size={38} color={theme.textSecondary} />
                      <Text style={[styles.emptySearchTitle, { color: theme.textPrimary }]}>
                        {isRTL ? 'لا توجد أجزاء مطابقة' : appLang === 'en' ? 'No matching Juz' : 'Aucun Juz correspondant'}
                      </Text>
                      <Text style={[styles.emptySearchSubtitle, { color: theme.textSecondary }]}>
                        {isRTL
                          ? `لا يوجد جزء يطابق "${currentTabQuery}"`
                          : appLang === 'en'
                          ? `No Juz matches "${currentTabQuery}"`
                          : `Aucun Juz ne correspond à « ${currentTabQuery} »`}
                      </Text>
                      <TouchableOpacity
                        style={[styles.clearFilterBtn, { backgroundColor: theme.emerald }]}
                        onPress={handleClearSearch}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.clearFilterBtnText}>
                          {isRTL ? 'إلغاء البحث' : appLang === 'en' ? 'Clear search' : 'Effacer la recherche'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null
                }
              />
            ) : null}
          </View>

          {/* TAB 2: HIZB LIST (60 HIZBS) */}
          <View style={{ width: modalWidth, flex: 1 }}>
            {visitedTabs.has('hizb') ? (
              <FlatList
                data={filteredHizb}
                keyExtractor={keyExtractorHizb}
                renderItem={renderHizbItem}
                contentContainerStyle={[
                  styles.listContent,
                  { paddingTop: floatingHeaderHeight + 14 },
                  audio.surahNumber !== null && !isPlayerMinimized && { paddingBottom: 220 },
                ]}
                removeClippedSubviews={Platform.OS === 'android'}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={50}
                windowSize={5}
                ListEmptyComponent={
                  currentTabQuery.trim().length > 0 ? (
                    <View style={styles.emptySearchContainer}>
                      <Ionicons name="search-outline" size={38} color={theme.textSecondary} />
                      <Text style={[styles.emptySearchTitle, { color: theme.textPrimary }]}>
                        {isRTL ? 'لا توجد أحزاب مطابقة' : appLang === 'en' ? 'No matching Hizb' : 'Aucun Hizb correspondant'}
                      </Text>
                      <Text style={[styles.emptySearchSubtitle, { color: theme.textSecondary }]}>
                        {isRTL
                          ? `لا يوجد حزب يطابق "${currentTabQuery}"`
                          : appLang === 'en'
                          ? `No Hizb matches "${currentTabQuery}"`
                          : `Aucun Hizb ne correspond à « ${currentTabQuery} »`}
                      </Text>
                      <TouchableOpacity
                        style={[styles.clearFilterBtn, { backgroundColor: theme.emerald }]}
                        onPress={handleClearSearch}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.clearFilterBtnText}>
                          {isRTL ? 'إلغاء البحث' : appLang === 'en' ? 'Clear search' : 'Effacer la recherche'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null
                }
              />
            ) : null}
          </View>

          {/* TAB 3: PROSTERNATIONS / SAJDA (15 VERSES) */}
          <View style={{ width: modalWidth, flex: 1 }}>
            {visitedTabs.has('sajda') ? (
              <FlatList
                data={filteredSajda}
                keyExtractor={keyExtractorSajda}
                renderItem={renderSajdaItem}
                contentContainerStyle={[
                  styles.listContent,
                  { paddingTop: floatingHeaderHeight + 14 },
                  audio.surahNumber !== null && !isPlayerMinimized && { paddingBottom: 220 },
                ]}
                removeClippedSubviews={Platform.OS === 'android'}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                updateCellsBatchingPeriod={50}
                windowSize={5}
                ListEmptyComponent={
                  currentTabQuery.trim().length > 0 ? (
                    <View style={styles.emptySearchContainer}>
                      <Ionicons name="search-outline" size={38} color={theme.textSecondary} />
                      <Text style={[styles.emptySearchTitle, { color: theme.textPrimary }]}>
                        {isRTL ? 'لا توجد سجدات مطابقة' : appLang === 'en' ? 'No matching Sajdah' : 'Aucune prosternation correspondante'}
                      </Text>
                      <Text style={[styles.emptySearchSubtitle, { color: theme.textSecondary }]}>
                        {isRTL
                          ? `لم يتم العثور على سجدة مطابقة لـ "${currentTabQuery}"`
                          : appLang === 'en'
                          ? `No Sajdah found for "${currentTabQuery}"`
                          : `Aucune prosternation trouvée pour « ${currentTabQuery} »`}
                      </Text>
                      <TouchableOpacity
                        style={[styles.clearFilterBtn, { backgroundColor: theme.emerald }]}
                        onPress={handleClearSearch}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.clearFilterBtnText}>
                          {isRTL ? 'إلغاء البحث' : appLang === 'en' ? 'Clear search' : 'Effacer la recherche'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null
                }
              />
            ) : null}
          </View>

          {/* TAB 4: FAVORITES / BOOKMARKS */}
          <View style={{ width: modalWidth, flex: 1 }}>
            {visitedTabs.has('favorites') ? (
              favorites.length === 0 ? (
                <View style={styles.emptyFavoritesContainer}>
                  <GoldBorderCard
                    borderWidth={1.5}
                    borderRadius={36}
                    angle="diagonal"
                    innerBackgroundColor={theme.badgeBg}
                    style={{ width: 71, height: 71, alignSelf: 'center', marginBottom: 16 }}
                  >
                    <View style={styles.emptyIconCircle}>
                      <Ionicons name="bookmark-outline" size={32} color={theme.sectionBadgeIcon} />
                    </View>
                  </GoldBorderCard>
                  <Text style={[styles.emptyFavoritesTitle, { color: theme.textPrimary }]}>
                    {isRTL
                      ? 'لا توجد آيات في المفضلة'
                      : appLang === 'en'
                      ? 'No bookmarked verses'
                      : 'Aucun verset dans vos favoris'}
                  </Text>
                  <Text style={[styles.emptyFavoritesDesc, { color: theme.textSecondary }]}>
                    {isRTL
                      ? 'اضغط على أيقونة الإشارة المرجعية بجانب أي آية أثناء القراءة لإضافتها هنا.'
                      : appLang === 'en'
                      ? 'Tap the bookmark icon on any verse during reading to save it here for quick access.'
                      : "Appuyez sur l'icône de marque-page à côté de n'importe quel verset pour l'ajouter à vos favoris."}
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={filteredFavorites}
                  keyExtractor={keyExtractorFavorite}
                  renderItem={renderFavoriteItem}
                  contentContainerStyle={[
                    styles.listContent,
                    { paddingTop: floatingHeaderHeight + 14 },
                    audio.surahNumber !== null && !isPlayerMinimized && { paddingBottom: 220 },
                  ]}
                  removeClippedSubviews={Platform.OS === 'android'}
                  initialNumToRender={8}
                  maxToRenderPerBatch={8}
                  updateCellsBatchingPeriod={50}
                  windowSize={5}
                  ListEmptyComponent={
                    currentTabQuery.trim().length > 0 ? (
                      <View style={styles.emptySearchContainer}>
                        <Ionicons name="search-outline" size={38} color={theme.textSecondary} />
                        <Text style={[styles.emptySearchTitle, { color: theme.textPrimary }]}>
                          {isRTL ? 'لا توجد نتائج في المفضلة' : appLang === 'en' ? 'No matching bookmarks' : 'Aucun favori correspondant'}
                        </Text>
                        <Text style={[styles.emptySearchSubtitle, { color: theme.textSecondary }]}>
                          {isRTL
                            ? `لا يوجد في المفضلة ما يطابق "${currentTabQuery}"`
                            : appLang === 'en'
                            ? `No bookmarks match "${currentTabQuery}"`
                            : `Aucun de vos favoris ne correspond à « ${currentTabQuery} »`}
                        </Text>
                        <TouchableOpacity
                          style={[styles.clearFilterBtn, { backgroundColor: theme.emerald }]}
                          onPress={handleClearSearch}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.clearFilterBtnText}>
                            {isRTL ? 'إلغاء البحث' : appLang === 'en' ? 'Clear search' : 'Effacer la recherche'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : null
                  }
                />
              )
            ) : null}
          </View>
        </ScrollView>

        {/* Îlot Flottant Fixe des Menus (Onglets + Barre de recherche / Lang / Taille) */}
        <Animated.View
          pointerEvents={isHeaderInteractable ? 'box-none' : 'none'}
          style={[
            styles.floatingHeaderContainer,
            isRTL && { direction: 'rtl' },
            {
              transform: [{ translateY: headerTranslateY }],
              opacity: headerOpacity,
            },
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - floatingHeaderHeight) > 3) {
              setFloatingHeaderHeight(h);
            }
          }}
        >
          <GoldBorderCard
            borderWidth={1.2}
            borderRadius={18}
            glow={false}
            innerBackgroundColor={isDark ? '#1C1E22' : '#FAF8F5'}
            style={styles.floatingHeaderCard}
            contentStyle={styles.floatingHeaderContent}
          >
            {/* Ligne 1: Onglets horizontaux */}
            <ScrollView
              ref={topTabsScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabRow}
            >
              {TABS.map((tabItem) => {
                const isActive = activeTab === tabItem.key;
                return (
                  <GoldBorderCard
                    key={tabItem.key}
                    borderWidth={isActive ? 1.5 : 1}
                    borderRadius={16}
                    glow={isActive}
                    innerBackgroundColor={
                      isActive
                        ? theme.badgeBg
                        : (isDark ? '#25282F' : '#E5DFD5')
                    }
                  >
                    <TouchableOpacity
                      style={styles.tabButton}
                      onPress={() => handleTabPress(tabItem.key)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.tabButtonText,
                          {
                            color: isActive
                              ? '#F2E7D2'
                              : (isDark ? '#C5BEB3' : '#64748B'),
                            fontWeight: isActive ? '700' : '500',
                          },
                        ]}
                      >
                        {tabItem.label}
                      </Text>
                    </TouchableOpacity>
                  </GoldBorderCard>
                );
              })}
            </ScrollView>

            {/* Séparateur subtil entre onglets et recherche */}
            <View style={[styles.floatingHeaderDivider, { backgroundColor: theme.borderGold + '40' }]} />

            {/* Ligne 2: Barre de recherche dynamique + Langue + Stepper A-/A+ */}
            <View style={[styles.searchRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={12}
                innerBackgroundColor={isDark ? '#25282F' : '#EAE5DC'}
                style={{ flex: 1 }}
              >
                <View
                  style={[
                    styles.searchInner,
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  <Ionicons
                    name="search"
                    size={17}
                    color={currentTabQuery.length > 0 ? theme.emerald : theme.textSecondary}
                    style={styles.searchIcon}
                  />
                  <TextInput
                    style={[
                      styles.searchInput,
                      { color: theme.textPrimary },
                      isRTL && { textAlign: 'right' },
                    ]}
                    value={currentTabQuery}
                    onChangeText={handleSearchChange}
                    onFocus={() => {
                      isSearchFocusedRef.current = true;
                      if (hideTimerRef.current) {
                        clearTimeout(hideTimerRef.current);
                        hideTimerRef.current = null;
                      }
                      setHeaderVisibleState(true);
                      Animated.spring(headerAnim, {
                        toValue: 0,
                        friction: 8,
                        tension: 40,
                        useNativeDriver: true,
                      }).start();
                    }}
                    onBlur={() => {
                      isSearchFocusedRef.current = false;
                      if (audio.isPlaying && readingMode === 'translation') {
                        resetHideTimer();
                      }
                    }}
                    placeholder={getSearchPlaceholder(activeTab)}
                    placeholderTextColor={theme.textSecondary}
                    returnKeyType="search"
                    autoCorrect={false}
                    autoCapitalize="none"
                    clearButtonMode="never"
                  />
                  {currentTabQuery.length > 0 && (
                    <TouchableOpacity
                      onPress={handleClearSearch}
                      style={styles.clearSearchBtn}
                      activeOpacity={0.7}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityLabel="Effacer la recherche"
                    >
                      <Ionicons name="close-circle" size={17} color={theme.textSecondary} />
                    </TouchableOpacity>
                  )}
                </View>
              </GoldBorderCard>

              {/* Bouton de langue (FR / EN / عربي) */}
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={10}
                innerBackgroundColor={isDark ? '#25282F' : '#EAE5DC'}
              >
                <TouchableOpacity
                  style={styles.langBtn}
                  onPress={toggleTranslationLang}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.langBtnText, { color: theme.gold }]}>
                    {translationLang === 'fr'
                      ? 'FR'
                      : translationLang === 'en'
                      ? 'EN'
                      : 'عربي'}
                  </Text>
                </TouchableOpacity>
              </GoldBorderCard>

              {/* Sélecteur de taille de police A- / A+ */}
              <GoldBorderCard
                borderWidth={1.2}
                borderRadius={10}
                innerBackgroundColor={isDark ? '#25282F' : '#EAE5DC'}
              >
                <View
                  style={[
                    styles.fontStepper,
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  <TouchableOpacity onPress={decreaseFontSize} style={styles.stepperSubBtn}>
                    <Text style={[styles.stepperText, { color: theme.gold }]}>{isRTL ? 'أ-' : 'A-'}</Text>
                  </TouchableOpacity>
                  <View style={[styles.stepperDivider, { backgroundColor: theme.borderGold }]} />
                  <TouchableOpacity onPress={increaseFontSize} style={styles.stepperSubBtn}>
                    <Text style={[styles.stepperText, { color: theme.gold }]}>{isRTL ? 'أ+' : 'A+'}</Text>
                  </TouchableOpacity>
                </View>
              </GoldBorderCard>
            </View>

            {/* Feedback résultat recherche */}
            {currentTabQuery.trim().length > 0 && (
              <View style={styles.searchFeedbackContainer}>
                <View style={[styles.searchCountBadge, { backgroundColor: theme.emerald + '15', borderColor: theme.borderGold, borderWidth: 1 }]}>
                  <Text style={[styles.searchCountText, { color: theme.emerald }]}>
                    {getActiveTabResultSummary()}
                  </Text>
                </View>

                {activeTab === 'surah' && crossSurahMatches.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.crossSurahRow}
                  >
                    <Text style={[styles.crossSurahLabel, { color: theme.textSecondary }]}>
                      {translationLang === 'ar_only' ? 'الانتقال إلى:' : translationLang === 'en' ? 'Go to:' : 'Aller à :'}
                    </Text>
                    {crossSurahMatches.map((s) => (
                      <GoldBorderCard
                        key={s.number}
                        borderWidth={1}
                        borderRadius={10}
                        innerBackgroundColor={theme.card}
                        style={{ marginRight: 6 }}
                      >
                        <TouchableOpacity
                          style={styles.crossSurahChipInner}
                          onPress={() => handleSelectSurah(s)}
                          activeOpacity={0.7}
                        >
                          <Text style={[styles.crossSurahChipText, { color: theme.textPrimary }]}>
                            {s.number}. {s.romanized} ({s.arabic})
                          </Text>
                        </TouchableOpacity>
                      </GoldBorderCard>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}
          </GoldBorderCard>
        </Animated.View>
      </View>
    )}

        {/* Floating Mini Player when audio is active (uniquement en mode verset par verset car le mode mushaf a sa barre fixe dédiée) */}
        {readingMode !== 'mushaf' && audio.surahNumber !== null && audio.ayahNumber !== null && (
          <View
            pointerEvents="box-none"
            style={[
              styles.floatingPlayerContainer,
              { bottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <QuranMiniPlayer
              surahNumber={audio.surahNumber}
              ayahNumber={audio.ayahNumber}
              reciterId={normalizeReciterId(quranSettings?.reciterId || audio.reciterId)}
              isPlaying={audio.isPlaying}
              isLoading={audio.isLoading}
              volume={audio.volume}
              isMuted={audio.isMuted}
              playbackRate={audio.playbackRate}
              onPlaybackRateChange={audio.setPlaybackRate}
              sleepTimerMode={audio.sleepTimerMode}
              sleepTimerRemainingSec={audio.sleepTimerRemainingSec}
              onSetSleepTimer={audio.setSleepTimer}
              language={appLang}
              isRTL={isRTL}
              minimized={isPlayerMinimized}
              onMinimizeChange={setIsPlayerMinimized}
              onPlayPause={() => {
                if (audio.isPlaying) {
                  audio.pauseQuranAudio();
                } else {
                  audio.resumeQuranAudio();
                }
              }}
              onNext={audio.playNextAyah}
              onPrevious={audio.playPreviousAyah}
              onStartSurah={() => {
                audio.playStartOfSurah(audio.surahNumber || currentSurahNumber);
              }}
              onEndSurah={() => {
                audio.playEndOfSurah(audio.surahNumber || currentSurahNumber);
              }}
              onSelectAyah={(selectedAyah) => {
                const targetSurah = audio.surahNumber || currentSurahNumber;
                const activeReciter = normalizeReciterId(quranSettings?.reciterId || audio.reciterId);
                audio.playAyah(targetSurah, selectedAyah, activeReciter);
                handleJumpToAyah(targetSurah, selectedAyah);
              }}
              onNextSurah={audio.playNextSurah}
              onPreviousSurah={audio.playPreviousSurah}
              onStop={audio.stopQuranAudio}
              onCloseQuran={onClose}
              onOpenSurahPicker={() => setIsSurahPickerVisible(true)}
              onOpenReciterPicker={() => setIsReciterPickerVisible(true)}
              onVolumeChange={audio.setAudioVolume}
              onToggleMute={audio.toggleAudioMute}
            />
          </View>
        )}

        {/* Bouton doré camembert pour rappeler l'îlot masqué pendant la récitation */}
        {readingMode !== 'mushaf' && (
          <Animated.View
            pointerEvents={audio.isPlaying ? 'auto' : 'none'}
            style={[
              styles.camembertFloatingBtnContainer,
              isRTL ? { left: 16 } : { right: 16 },
              {
                bottom: isPlayerMinimized
                  ? Math.max(insets.bottom, 16) + 12 + 58
                  : Math.max(insets.bottom, 16) + 12 + 152,
                opacity: camembertAnim,
                transform: [
                  {
                    scale: camembertAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <TouchableOpacity
              onPress={toggleHeaderTemporarily}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                isRTL
                  ? 'إظهار / إخفاء قائمة السور والبحث'
                  : appLang === 'en'
                  ? 'Show / hide navigation and search menu'
                  : 'Afficher / masquer le menu de navigation et de recherche'
              }
            >
              <GoldBorderCard
                borderWidth={1.5}
                borderRadius={24}
                glow={true}
                innerGradient={true}
                style={styles.camembertGoldCard}
              >
                <View style={styles.camembertBtnInner}>
                  <Ionicons name="pie-chart" size={21} color="#081c15" />
                </View>
              </GoldBorderCard>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Sub Modals */}
        <SurahPickerModal
          visible={isSurahPickerVisible}
          selectedSurahNumber={currentSurahNumber}
          onSelectSurah={handleSelectSurah}
          onClose={() => setIsSurahPickerVisible(false)}
          language={appLang}
        />

        <ReciterPickerModal
          visible={isReciterPickerVisible}
          selectedReciterId={normalizeReciterId(quranSettings?.reciterId || audio.reciterId)}
          onSelect={(reciter) => {
            audio.setReciter(reciter.id);
            if (onSaveSettings) {
              onSaveSettings({
                quranSettings: {
                  ...(quranSettings as any),
                  reciterId: reciter.id,
                },
              });
            }
          }}
          onClose={() => setIsReciterPickerVisible(false)}
          language={appLang}
        />

        {/* Khatmah Modal */}
        <KhatmahModal
          visible={isKhatmahModalVisible}
          onClose={() => setIsKhatmahModalVisible(false)}
          onNavigateToPage={(page) => {
            setReadingMode('mushaf');
            mushafReaderRef.current?.jumpToPage(page);
          }}
          language={appLang}
        />

        {/* Tafsir Modal */}
        <TafsirModal
          visible={!!tafsirTarget}
          surahNumber={tafsirTarget?.surah || 1}
          ayahNumber={tafsirTarget?.ayah || 1}
          arabicAyahText={tafsirTarget?.arabic}
          onClose={() => setTafsirTarget(null)}
          language={appLang}
        />

        {/* Verse Share Modal */}
        <VerseShareModal
          visible={!!shareTarget}
          surahNumber={shareTarget?.surah || 1}
          ayahNumber={shareTarget?.ayah || 1}
          arabicText={shareTarget?.arabic || ''}
          translationFr={shareTarget?.translationFr}
          translationEn={shareTarget?.translationEn}
          language={appLang}
          onClose={() => setShareTarget(null)}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  floatingPlayerContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 12,
    backgroundColor: 'transparent',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  mushafLinearBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 4,
    backgroundColor: 'transparent',
  },
  mushafSideActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mushafPageNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flex: 1,
    paddingHorizontal: 6,
  },
  mushafPaginationBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mushafCircleBtnInner: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mushafPageJumpBadge: {
    alignItems: 'center',
  },
  mushafBadgeContent: {
    paddingHorizontal: 16,
    paddingVertical: 3,
    alignItems: 'center',
  },
  mushafBadgeText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    includeFontPadding: false,
  },
  mushafBadgeSubText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    marginTop: 0,
    includeFontPadding: false,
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
  },
  surahSelectorNum: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  surahSelectorTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  surahSelectorArabic: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  fontStepper: {
    flexDirection: 'row',
    alignItems: 'center',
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  // Floating Header Island Styles
  floatingHeaderContainer: {
    position: 'absolute',
    top: 6,
    left: 12,
    right: 12,
    zIndex: 50,
  },
  floatingHeaderCard: {
    width: '100%',
  },
  floatingHeaderContent: {
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 8,
    gap: 6,
  },
  floatingHeaderDivider: {
    height: 1,
    marginVertical: 2,
    marginHorizontal: 4,
  },
  tabBarWrapper: {
    paddingVertical: 6,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 2,
    gap: 6,
    alignItems: 'center',
  },
  tabButton: {
    paddingVertical: 5,
    paddingHorizontal: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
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
    fontFamily: 'Outfit_500Medium',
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
  heroCardInner: {
    width: '100%',
    padding: 20,
    alignItems: 'center',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  heroBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  heroTypeBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  heroJuz: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  heroArabicTitle: {
    fontSize: 34,
    fontFamily: 'KFGQPCHafs',
    lineHeight: 64,
    writingDirection: 'rtl',
    marginBottom: 4,
    textAlign: 'center',
  },
  heroFrenchTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginBottom: 2,
    textAlign: 'center',
  },
  heroEnglishSub: {
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  basmalahContainer: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  basmalahText: {
    fontSize: 26,
    fontFamily: 'KFGQPCHafs',
    lineHeight: 52,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  basmalahTranslation: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  // Structure cards for Juz, Hizb, Sajda, Favorites
  structureCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  structureCardInner: {
    padding: 16,
  },
  structureBadgeInner: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readPillInner: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sajdaTypePillInner: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sajdaAudioBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  removeFavBtnInner: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favActionBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  heroTypeBadgeInner: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playSurahBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  crossSurahChipInner: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  structureArabicTitle: {
    fontSize: 20,
    fontFamily: 'KFGQPCHafs',
    lineHeight: 40,
    writingDirection: 'rtl',
  },
  structureDesc: {
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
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
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  readPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  readPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  sajdaCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  sajdaArabicText: {
    fontFamily: 'KFGQPCHafs',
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
    borderTopWidth: 1,
    borderTopColor: '#cfae68',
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
    fontFamily: 'Outfit_700Bold',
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
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFavoritesTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyFavoritesDesc: {
    fontFamily: 'Outfit_400Regular',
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
    fontFamily: 'KFGQPCHafs',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginVertical: 8,
    lineHeight: 42,
  },
  favTranslationText: {
    fontFamily: 'Outfit_400Regular',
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  // Dynamic Search Bar Styles
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    marginRight: 2,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    paddingVertical: 0,
    includeFontPadding: false,
  },
  clearSearchBtn: {
    padding: 2,
  },
  searchFeedbackContainer: {
    marginTop: 6,
    gap: 6,
  },
  searchCountBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  searchCountText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  crossSurahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  crossSurahLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  crossSurahChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  crossSurahChipText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  // Empty Search Results State
  emptySearchContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptySearchTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySearchSubtitle: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  clearFilterBtn: {
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cfae68',
  },
  clearFilterBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  headerModeToggleCard: {
    flex: 1,
    height: 38,
  },
  headerModeToggleContent: {
    height: 35,
    justifyContent: 'center',
    padding: 0,
  },
  modeToggleContainer: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  modeToggleInner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 35,
    padding: 2,
    width: '100%',
  },
  modeToggleTab: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 15,
  },
  modeToggleTabActive: {
    // Both tabs have flex: 1
  },
  modeToggleLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    includeFontPadding: false,
  },
  khatmahHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 35,
    justifyContent: 'center',
  },
  khatmahHeaderText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
  },
  camembertFloatingBtnContainer: {
    position: 'absolute',
    zIndex: 110,
  },
  camembertGoldCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  camembertBtnInner: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
