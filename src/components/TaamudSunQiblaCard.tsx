import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import Svg, {
  G,
  Rect,
  Circle,
  Line,
  Path,
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient as SvgRadialGradient,
  Stop,
  Text as SvgText,
  Image as SvgImage,
} from 'react-native-svg';
import * as Astronomy from 'astronomy-engine';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { useQuranAudio } from '../quran/useQuranAudio';
import { VerseShareModal } from './quran/VerseShareModal';
import { computeTaamudData } from '../lib/taamudService';
import { KAABA_LAT, KAABA_LNG, KAABA_ELEVATION } from '../lib/compass/qiblaMath';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { TaamudEphemerisHistoryCard } from './TaamudEphemerisHistoryCard';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  (UIManager as any).setLayoutAnimationEnabledExperimental
) {
  (UIManager as any).setLayoutAnimationEnabledExperimental(true);
}

const SURAH_NUMBER = 25;
const AYAH_NUMBER_START = 45;

const ARABIC_VERSE_TEXT =
  'أَلَمْ تَرَ إِلَىٰ رَبِّكَ كَيْفَ مَدَّ ٱلظِّلَّ وَلَوْ شَآءَ لَجَعَلَهُۥ سَاكِنًۭا ثُمَّ جَعَلْنَا ٱلشَّمْسَ عَلَيْهِ دَلِيلًۭا ۞ ثُمَّ قَبَضْنَـٰهُ إِلَيْنَا قَبْضًۭا يَسِيرًۭا';

const TRANSLATION_FR =
  '« N’as-tu pas vu comment ton Seigneur étend l’ombre ? S’Il avait voulu, certes, Il l’aurait faite immobile. Puis Nous lui fîmes du soleil son indice, puis Nous la saisissons [pour la ramener] vers Nous avec facilité. »';

const TRANSLATION_EN =
  '« Have you not considered your Lord - how He extends the shadow? And if He willed, He could have made it stationary. Then We made the sun for it an indicator; Then We hold it in Our hand for a gentle grasping. »';

// Assets officiels Wal-Asr
const KAABA_CREAM_IMG = require('../../assets/icones-menus/kaaba_cream.png');
const SUN_IMG = require('../assets/celestial/sun.png');

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
  isPlaying?: boolean;
}

type PerspectiveMode = 'makkah' | 'local';

export const TaamudSunQiblaCard: React.FC<Props> = ({
  lat,
  lon,
  cityName,
  language = 'fr',
  onOpenQuranToAyah,
  onPlayAyah,
  isPlaying: isPlayingProp,
}) => {
  const { theme, isDark } = useTheme();
  const quranAudio = useQuranAudio();
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<'may' | 'july'>('may');
  const [perspective, setPerspective] = useState<PerspectiveMode>('makkah');

  // Animation douce de pulsation solaire
  const pulseAnim = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.85,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [pulseAnim]);

  // Calcul de l'année par défaut du prochain cycle de Ta'amud
  const defaultYear = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const julyLimit = new Date(Date.UTC(curYear, 6, 17, 12, 0, 0));
    return now.getTime() > julyLimit.getTime() ? curYear + 1 : curYear;
  }, []);

  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);

  // Calcul astronomique haute précision en temps réel pour l'année sélectionnée
  const taamudData = useMemo(() => {
    return computeTaamudData(new Date(), lat, lon, language, selectedYear);
  }, [lat, lon, language, selectedYear]);

  const selectedEvent = useMemo(() => {
    return (
      taamudData.events.find((e) => e.id === selectedEventId) ||
      taamudData.events[0]
    );
  }, [taamudData, selectedEventId]);

  const eventMay = taamudData.events[0];
  const eventJuly = taamudData.events[1];

  const isRTL = language === 'ar';
  const isEn = language === 'en';

  // Coordonnées fixes sacrées officielles de la Kaaba
  const kaabaCoordsStr = isRTL ? '٢١°٢٥\'ش، ٣٩°٤٩\'ق' : '21°25\'N, 39°49\'E';

  // Formatage des coordonnées réelles GPS du mobile en temps réel (dynamique)
  const formatCoordDMS = (val: number, isLatitude: boolean): string => {
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const min = Math.round((abs - deg) * 60);
    const dirFr = isLatitude ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'O');
    const dirAr = isLatitude ? (val >= 0 ? 'ش' : 'ج') : (val >= 0 ? 'ق' : 'غ');
    const dir = isRTL ? dirAr : dirFr;
    const degStr = isRTL ? toArabicDigits(deg) : `${deg}`;
    const minStr = isRTL
      ? toArabicDigits(min < 10 ? '0' + min : min)
      : (min < 10 ? '0' + min : `${min}`);
    return `${degStr}°${minStr}'${dir}`;
  };

  const localCoordsStr = `${formatCoordDMS(lat, true)}, ${formatCoordDMS(lon, false)}`;

  const isThisVerseCurrent =
    quranAudio.surahNumber === SURAH_NUMBER &&
    quranAudio.ayahNumber === AYAH_NUMBER_START;

  const isPlaying =
    isPlayingProp !== undefined
      ? isPlayingProp
      : quranAudio.isPlaying && isThisVerseCurrent;

  const isLoading = isThisVerseCurrent && quranAudio.isLoading;

  const handlePlayToggle = () => {
    if (onPlayAyah) {
      onPlayAyah(SURAH_NUMBER, AYAH_NUMBER_START);
    } else {
      quranAudio.togglePlaySingleAyah(SURAH_NUMBER, AYAH_NUMBER_START);
    }
  };

  const switchEvent = (id: 'may' | 'july') => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    setSelectedEventId(id);
  };

  const switchPerspective = (p: PerspectiveMode) => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    setPerspective(p);
  };

  // ── MOTEUR ASTRONOMIQUE RÉEL : VOÛTE CÉLESTE NATURELLE HARMONIEUSE (EST -> ZÉNITH -> OUEST) ──
  // Paramètres géométriques SVG : Largeur 340, Hauteur 260
  // X : 30 = Horizon Est (Lever), 170 = Méridien / Zénith, 310 = Horizon Ouest (Coucher)
  // Y : 225 = Horizon (0°), 35 = Zénith (90°) -> Portée Alt = 190 px
  const chartData = useMemo(() => {
    const X_CENTER = 170;
    const X_EAST = 30;
    const X_WEST = 310;
    const Y_HORIZON = 225;
    const Y_ZENITH = 35;
    const ALT_SPAN = Y_HORIZON - Y_ZENITH; // 190 px pour 90°

    const obs =
      perspective === 'makkah'
        ? new Astronomy.Observer(KAABA_LAT, KAABA_LNG, KAABA_ELEVATION)
        : new Astronomy.Observer(lat, lon, 50);

    const transitDate = selectedEvent.utcDate;

    // 1. Position exacte du Soleil au transit (culmination)
    const eq = Astronomy.Equator(Astronomy.Body.Sun, transitDate, obs, true, true);
    const hor = Astronomy.Horizon(transitDate, obs, eq.ra, eq.dec, 'normal');
    const sunCulmAlt = Math.max(0, hor.altitude);
    const sunX = X_CENTER;
    const sunY = Y_HORIZON - (sunCulmAlt / 90) * ALT_SPAN;

    // 2. Trajectoire diurne continue et fluide de l'Est à l'Ouest (Voûte céleste naturelle)
    let halfDayHours = 6.2; // Valeur diurne fin mai / mi-juillet
    try {
      const riseSearch = Astronomy.SearchRiseSet(
        Astronomy.Body.Sun,
        obs,
        -1,
        new Date(transitDate.getTime() - 12 * 3600000),
        1
      );
      if (riseSearch) {
        halfDayHours = Math.abs(transitDate.getTime() - riseSearch.date.getTime()) / 3600000;
      }
    } catch {}

    const pathDPoints: string[] = [];
    const numSteps = 50;
    for (let i = 0; i <= numSteps; i++) {
      const frac = i / numSteps; // 0 (lever) -> 0.5 (culmination) -> 1 (coucher)
      const tHour = (frac - 0.5) * 2 * halfDayHours;
      const sampleTime = new Date(transitDate.getTime() + tHour * 3600000);
      const sEq = Astronomy.Equator(Astronomy.Body.Sun, sampleTime, obs, true, true);
      const sHor = Astronomy.Horizon(sampleTime, obs, sEq.ra, sEq.dec, 'normal');
      const alt = Math.max(0, sHor.altitude);

      const pxX = X_EAST + frac * (X_WEST - X_EAST);
      const pxY = Y_HORIZON - (alt / 90) * ALT_SPAN;
      pathDPoints.push(`${i === 0 ? 'M' : 'L'} ${pxX.toFixed(1)} ${pxY.toFixed(1)}`);
    }

    // 3. Position de la Sainte Kaaba sur la carte
    let kaabaX = X_CENTER;
    let kaabaY = Y_HORIZON - 14;
    if (perspective === 'local') {
      const qiblaDelta = ((selectedEvent.userQiblaBearing - 180 + 540) % 360) - 180;
      kaabaX = Math.max(50, Math.min(290, X_CENTER + (qiblaDelta / 90) * 55));
      kaabaY = Y_HORIZON - 14;
    }

    return {
      sunX,
      sunY,
      sunAlt: hor.altitude,
      sunAz: hor.azimuth,
      trajectoryPathD: pathDPoints.join(' '),
      kaabaX,
      kaabaY,
    };
  }, [perspective, selectedEvent, lat, lon]);

  return (
    <View style={styles.container}>
      {/* ======================================================== */}
      {/* 1. CARTE AUTONOME DU VERSET CORANIQUE (AL-FURQĀN 25:45-46) */}
      {/* ======================================================== */}
      <View style={styles.verseCardWrapper}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={18}
          angle="diagonal"
          innerBackgroundColor={theme.card}
          contentStyle={styles.verseTileContent}
        >
          {/* Texte arabe du verset */}
          <View style={styles.arabicBox}>
            <Text style={[styles.arabicVerseText, { color: theme.textPrimary }]}>
              ﴿ {ARABIC_VERSE_TEXT} ﴾
            </Text>
          </View>

          {/* Traduction */}
          <View style={styles.translationBox}>
            <Text style={[styles.translationText, { color: theme.textSecondary }]}>
              {language === 'en' ? TRANSLATION_EN : TRANSLATION_FR}
            </Text>
          </View>

          {/* Footer de référence et actions audio / mushaf / partage */}
          <View
            style={[
              styles.verseFooterRow,
              { borderTopColor: theme.line },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            <View style={[styles.refGroup, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="sparkles" size={13} color={theme.gold} style={{ marginRight: 4 }} />
              <Text style={[styles.refSurah, { color: theme.gold }]}>
                {language === 'ar' ? 'سورة الفرقان' : 'Sourate Al-Furqān'}
              </Text>
              <Text style={[styles.refAyah, { color: theme.textMuted }]}>
                · 25:45-46
              </Text>
            </View>

            <View style={styles.actionsGroup}>
              <GoldBorderCard
                borderWidth={1}
                borderRadius={14}
                angle="diagonal"
                glow={isPlaying}
                innerGradient={true}
              >
                <TouchableOpacity
                  style={styles.iconActionBtn}
                  onPress={handlePlayToggle}
                  activeOpacity={0.75}
                  accessibilityLabel="Écouter le verset"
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
                  borderRadius={14}
                  angle="diagonal"
                  innerBackgroundColor={theme.cardAlt}
                >
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => onOpenQuranToAyah(SURAH_NUMBER, AYAH_NUMBER_START)}
                    activeOpacity={0.75}
                    accessibilityLabel="Lire dans le Saint Coran"
                  >
                    <Ionicons name="book-outline" size={14} color={theme.textPrimary} />
                  </TouchableOpacity>
                </GoldBorderCard>
              )}

              <GoldBorderCard
                borderWidth={1}
                borderRadius={14}
                angle="diagonal"
                innerBackgroundColor={theme.cardAlt}
              >
                <TouchableOpacity
                  style={styles.iconActionBtn}
                  onPress={() => setShareModalVisible(true)}
                  activeOpacity={0.75}
                  accessibilityLabel="Partager le verset"
                >
                  <Ionicons name="share-social-outline" size={14} color={theme.textPrimary} />
                </TouchableOpacity>
              </GoldBorderCard>
            </View>
          </View>
        </GoldBorderCard>
      </View>

      {/* ======================================================== */}
      {/* 2. OBSERVATOIRE CÉLESTE & CORRÉLATION (PLEINE LARGEUR)    */}
      {/* ======================================================== */}
      <View style={styles.observatoryContainer}>
        {/* Titre de section officiel */}
        <View style={[styles.sectionHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.sectionHeaderTitle, { color: theme.textSecondary }]}>
            {isRTL
              ? 'الظل والشمس'
              : language === 'en'
              ? 'THE SHADOW AND THE SUN'
              : 'L’OMBRE ET LE SOLEIL'}
          </Text>
        </View>

        {/* ── LES 3 CORRÉLATIONS PHYSIQUES & SACRÉES DU SOLEIL ET DE L'OMBRE ── */}
        <View style={styles.correlationRowsList}>
          {/* 1. Temps */}
          <View style={[styles.correlationRowItem, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.iconCircle, { backgroundColor: theme.goldMuted }]}>
              <Ionicons name="time-outline" size={16} color={theme.gold} />
            </View>
            <View style={[styles.correlationRowContent, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.correlationTitle, { color: theme.textPrimary }]}>
                {isRTL ? 'الميقات (الوقت)' : 'Pour le Temps'}
              </Text>
              <Text style={[styles.correlationDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {isRTL
                  ? 'طول الظل يحدد دخول وقت صلاتي الظهر والعصر بدقة تامة.'
                  : 'La longueur de l’ombre détermine l’entrée des prières de Dhuhr (début d’allongement) et de ’Asr (ombre égale à l’objet).'}
              </Text>
            </View>
          </View>

          {/* 2. Direction */}
          <View style={[styles.correlationRowItem, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.iconCircle, { backgroundColor: theme.goldMuted }]}>
              <Ionicons name="compass-outline" size={16} color={theme.gold} />
            </View>
            <View style={[styles.correlationRowContent, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.correlationTitle, { color: theme.textPrimary }]}>
                {isRTL ? 'القبلة (الاتجاه)' : 'Pour la Direction'}
              </Text>
              <Text style={[styles.correlationDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {isRTL
                  ? 'محور الظل لحظة الزوال الشمسي يحدد خط الشمال والجنوب الجغرافي الدقيق.'
                  : 'L’axe de l’ombre à midi solaire indique l’axe Nord-Sud géographique exact.'}
              </Text>
            </View>
          </View>

          {/* 3. Phénomène Ta'āmud (Définition perpétuelle universelle) */}
          <View style={[styles.correlationRowItem, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.iconCircle, { backgroundColor: theme.goldMuted }]}>
              <Ionicons name="sunny-outline" size={16} color={theme.gold} />
            </View>
            <View style={[styles.correlationRowContent, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.correlationTitle, { color: theme.textPrimary }]}>
                {isRTL ? 'تعامد الشمس (القبلة بالظل)' : 'Le Phénomène Ta’āmud'}
              </Text>
              <Text style={[styles.correlationDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {isRTL
                  ? 'مرتان كل عام، يتعامد قرص الشمس تماماً فوق الكعبة المشرفة (٩٠°)، فيشير ظل أي شاخص حول العالم إلى عكس اتجاه القبلة مباشرة: الوقت يكشف الاتجاه.'
                  : language === 'en'
                  ? 'Twice a year, the sun culminates at the absolute zenith of the Holy Kaaba (90°). At this precise moment, the shadow points exactly opposite to the Kaaba: time directly reveals the Qibla.'
                  : 'Deux fois par an, le soleil culmine au zénith absolu de la Sainte Kaaba (90°). À cet instant précis, l’ombre de tout objet vertical sur Terre pointe exactement à l’opposé de la Kaaba : le temps révèle directement la Qibla.'}
              </Text>
            </View>
          </View>
        </View>

        {/* ── SÉLECTEUR D'ANNÉE DYNAMIQUE POUR LE PHÉNOMÈNE (AUCUN RECODAGE) ── */}
        <View style={[styles.yearSelectorRow, { borderColor: theme.line, backgroundColor: theme.cardAlt }]}>
          <TouchableOpacity
            style={[styles.yearArrowBtn, { borderColor: theme.line, backgroundColor: theme.card }]}
            onPress={() => {
              try { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); } catch {}
              setSelectedYear((y) => y - 1);
            }}
            activeOpacity={0.7}
            accessibilityLabel="Année précédente"
          >
            <Ionicons name="chevron-back" size={16} color={theme.gold} />
          </TouchableOpacity>

          <View style={styles.yearCenterBadge}>
            <Text style={[styles.yearLabel, { color: theme.gold }]}>
              {isRTL ? `دورة عام ${toArabicDigits(selectedYear)}` : `CYCLE CÉLESTE ${selectedYear}`}
            </Text>
            <Text style={[styles.yearSubLabel, { color: theme.textMuted }]}>
              {selectedYear === defaultYear
                ? (isRTL ? 'الدورة الفلكية القادمة' : 'Prochain cycle astronomique')
                : (isRTL ? 'حساب فلكي مباشر' : 'Éphéméride dynamique')}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.yearArrowBtn, { borderColor: theme.line, backgroundColor: theme.card }]}
            onPress={() => {
              try { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); } catch {}
              setSelectedYear((y) => y + 1);
            }}
            activeOpacity={0.7}
            accessibilityLabel="Année suivante"
          >
            <Ionicons name="chevron-forward" size={16} color={theme.gold} />
          </TouchableOpacity>
        </View>

        {/* ── SÉLECTEUR ÉLÉGANT DES 2 DATES DYNAMIQUES ── */}
        <View style={[styles.sleekSegmentedBar, { backgroundColor: theme.cardAlt, borderColor: theme.line }]}>
          <TouchableOpacity
            style={[
              styles.sleekSegmentBtn,
              selectedEventId === 'may' && [styles.sleekSegmentBtnActive, { backgroundColor: theme.badgeBg }],
            ]}
            onPress={() => switchEvent('may')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.sleekSegmentText,
                { color: selectedEventId === 'may' ? theme.sectionBadgeText : theme.textMuted },
              ]}
              numberOfLines={1}
            >
              ☀️ {eventMay.dayAndMonthStr} · {eventMay.makkahTimeStr} AST
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sleekSegmentBtn,
              selectedEventId === 'july' && [styles.sleekSegmentBtnActive, { backgroundColor: theme.badgeBg }],
            ]}
            onPress={() => switchEvent('july')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.sleekSegmentText,
                { color: selectedEventId === 'july' ? theme.sectionBadgeText : theme.textMuted },
              ]}
              numberOfLines={1}
            >
              ☀️ {eventJuly.dayAndMonthStr} · {eventJuly.makkahTimeStr} AST
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── SÉLECTEUR DES 2 PERSPECTIVES (KAABA & GPS MOBILE) ── */}
        <View style={[styles.perspectiveToggleRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={[
              styles.perspectiveChip,
              perspective === 'makkah' && [
                styles.perspectiveChipActive,
                { backgroundColor: theme.badgeBg, borderColor: theme.borderGold },
              ],
              perspective !== 'makkah' && {
                borderColor: theme.line,
                backgroundColor: theme.cardAlt,
              },
            ]}
            onPress={() => switchPerspective('makkah')}
            activeOpacity={0.8}
          >
            <View style={styles.perspectiveChipContent}>
              <View
                style={[
                  styles.perspectiveHeaderRow,
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <Ionicons
                  name="location"
                  size={12}
                  color={perspective === 'makkah' ? theme.goldLight : theme.textMuted}
                  style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.perspectiveChipTitle,
                    {
                      color:
                        perspective === 'makkah'
                          ? theme.sectionBadgeText
                          : theme.textPrimary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {isRTL ? '١. Sainte Kaaba' : '1. Sainte Kaaba'}
                </Text>
              </View>
              <Text
                style={[
                  styles.perspectiveChipSub,
                  {
                    color:
                      perspective === 'makkah' ? theme.goldLight : theme.textMuted,
                  },
                  isRTL && { textAlign: 'right' },
                ]}
                numberOfLines={1}
              >
                {kaabaCoordsStr}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.perspectiveChip,
              perspective === 'local' && [
                styles.perspectiveChipActive,
                { backgroundColor: theme.badgeBg, borderColor: theme.borderGold },
              ],
              perspective !== 'local' && {
                borderColor: theme.line,
                backgroundColor: theme.cardAlt,
              },
            ]}
            onPress={() => switchPerspective('local')}
            activeOpacity={0.8}
          >
            <View style={styles.perspectiveChipContent}>
              <View
                style={[
                  styles.perspectiveHeaderRow,
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <Ionicons
                  name="compass"
                  size={12}
                  color={perspective === 'local' ? theme.goldLight : theme.textMuted}
                  style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.perspectiveChipTitle,
                    {
                      color:
                        perspective === 'local'
                          ? theme.sectionBadgeText
                          : theme.textPrimary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {isRTL ? '٢. Position GPS' : '2. Position GPS'}
                </Text>
              </View>
              <Text
                style={[
                  styles.perspectiveChipSub,
                  {
                    color:
                      perspective === 'local' ? theme.goldLight : theme.textMuted,
                  },
                  isRTL && { textAlign: 'right' },
                ]}
                numberOfLines={1}
              >
                {localCoordsStr}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ── CARTE CÉLESTE HARMONIEUSE (DÔME NATUREL EST -> ZÉNITH -> OUEST) ── */}
        <View style={[styles.canvasBox, { borderColor: theme.line, backgroundColor: isDark ? '#050C16' : '#0B1A2C' }]}>
          <Svg width="100%" height={240} viewBox="0 0 340 260" preserveAspectRatio="none">
            <Defs>
              <SvgLinearGradient id="meridianSkyBg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={isDark ? '#050C16' : '#0B1A2C'} />
                <Stop offset="50%" stopColor={isDark ? '#0B1A2C' : '#12273D'} />
                <Stop offset="85%" stopColor={isDark ? '#12273D' : '#1C3852'} />
                <Stop offset="100%" stopColor={isDark ? '#1C3852' : '#23496B'} />
              </SvgLinearGradient>

              <SvgRadialGradient id="sunGlowFilter" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.9" />
                <Stop offset="35%" stopColor={theme.goldLight} stopOpacity="0.5" />
                <Stop offset="70%" stopColor={theme.gold} stopOpacity="0.2" />
                <Stop offset="100%" stopColor={theme.gold} stopOpacity="0" />
              </SvgRadialGradient>
            </Defs>

            {/* FOND DU CIEL (Remplit 100% de canvasBox sans bordure interne) */}
            <Rect x="0" y="0" width="340" height="260" fill="url(#meridianSkyBg)" />

            {/* ÉTOILES DU FOND CÉLESTE */}
            <G opacity="0.65">
              <Circle cx="45" cy="50" r="0.8" fill="#FFFFFF" />
              <Circle cx="110" cy="70" r="1.1" fill="#FFFFFF" />
              <Circle cx="290" cy="55" r="0.9" fill="#FFFFFF" />
              <Circle cx="70" cy="120" r="0.8" fill="#FFFFFF" />
              <Circle cx="270" cy="110" r="0.8" fill="#FFFFFF" />
              <Circle cx="220" cy="65" r="1.0" fill="#FFFFFF" />
              <Circle cx="90" cy="180" r="0.8" fill="#FFFFFF" />
              <Circle cx="250" cy="175" r="0.8" fill="#FFFFFF" />
            </G>

            {/* ── GRADUATIONS D'ALTITUDE Y (0°, 30°, 60°, 90°) ── */}
            {[90, 60, 30, 0].map((deg) => {
              const y = 225 - (deg / 90) * 190;
              const isNinety = deg === 90;
              return (
                <G key={`alt-${deg}`}>
                  <SvgText
                    x="22"
                    y={y + 3.5}
                    fontSize="9.5"
                    fontWeight="700"
                    fill={isNinety ? theme.gold : '#FFFFFF'}
                    textAnchor="end"
                  >
                    {isRTL ? `${toArabicDigits(deg)}\u00B0` : `${deg}\u00B0`}
                  </SvgText>

                  <Line
                    x1="26"
                    y1={y}
                    x2="32"
                    y2={y}
                    stroke={isNinety ? theme.gold : '#FFFFFF'}
                    strokeWidth="1"
                    opacity="0.8"
                  />
                  <Line
                    x1="308"
                    y1={y}
                    x2="314"
                    y2={y}
                    stroke={isNinety ? theme.gold : '#FFFFFF'}
                    strokeWidth="1"
                    opacity="0.8"
                  />
                  <Line
                    x1="32"
                    y1={y}
                    x2="308"
                    y2={y}
                    stroke={isNinety ? theme.gold : '#FFFFFF'}
                    strokeDasharray="2,4"
                    strokeWidth="0.6"
                    opacity={isNinety ? 0.6 : 0.3}
                  />
                </G>
              );
            })}

            {/* ── REPÈRES CARDINAUX : EST (LEVER), ZÉNITH, OUEST (COUCHER) ── */}
            <G fontSize="9.5" fontWeight="700" fill="#FFFFFF" textAnchor="middle">
              <SvgText x="30" y="242">
                {isRTL ? 'الشرق' : isEn ? 'E (Rise)' : 'E (Lever)'}
              </SvgText>
              {perspective === 'local' && (
                <SvgText x="170" y="22" fill={theme.gold} fontWeight="800">
                  {isRTL ? 'الزوال الشمسي' : isEn ? 'CULMINATION' : 'CULMINATION (ZÉNITH)'}
                </SvgText>
              )}
              <SvgText x="310" y="242">
                {isRTL ? 'الغرب' : isEn ? 'W (Set)' : 'O (Coucher)'}
              </SvgText>
            </G>

            {/* AXE MÉRIDIEN VERTICAL CENTRAL */}
            <Line
              x1="170"
              y1="26"
              x2="170"
              y2="225"
              stroke={theme.gold}
              strokeDasharray="3,3"
              strokeWidth="0.8"
              opacity="0.6"
            />

            {/* ── TRAJECTOIRE CÉLESTE DIURNE COMPLÈTE & HARMONIEUSE ── */}
            {chartData.trajectoryPathD ? (
              <Path
                d={chartData.trajectoryPathD}
                stroke={theme.goldLight}
                strokeWidth="1.8"
                fill="none"
                strokeOpacity="0.9"
              />
            ) : null}

            {/* LIGNE D'HORIZON (ALT = 0°) */}
            <Line x1="26" y1="225" x2="314" y2="225" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />

            {/* RAYON DE LUMIÈRE VERTICAL (ZÉNITH KAABA EN MODE MAKKAH) */}
            {perspective === 'makkah' && (
              <Line
                x1={chartData.sunX}
                y1={chartData.sunY + 12}
                x2={chartData.kaabaX}
                y2={chartData.kaabaY - 14}
                stroke={theme.gold}
                strokeDasharray="3,2"
                strokeWidth="1.2"
                opacity="0.75"
              />
            )}

            {/* ALIGNEMENT OPTIQUE QIBLA EN MODE LOCAL */}
            {perspective === 'local' && (
              <Line
                x1={chartData.kaabaX}
                y1={chartData.kaabaY}
                x2={chartData.sunX}
                y2={chartData.sunY}
                stroke={theme.gold}
                strokeDasharray="4,3"
                strokeWidth="1.4"
                opacity="0.8"
              />
            )}

            {/* ── SOLEIL (ICÔNE OFFICIELLE) ── */}
            <G>
              <Circle cx={chartData.sunX} cy={chartData.sunY} r="18" fill="url(#sunGlowFilter)" />
              <SvgImage
                href={SUN_IMG}
                x={chartData.sunX - 12}
                y={chartData.sunY - 12}
                width="24"
                height="24"
                preserveAspectRatio="xMidYMid meet"
              />
              <SvgText
                x={chartData.sunX}
                y={chartData.sunY <= 45 ? 18 : chartData.sunY - 16}
                fontSize="10"
                fontWeight="800"
                fill="#050C16"
                stroke="#050C16"
                strokeWidth="2.5"
                textAnchor="middle"
              >
                {perspective === 'makkah'
                  ? (isRTL
                      ? `الشمس في السمت (${selectedEvent.kaabaSunAltitudeDms})`
                      : isEn
                      ? `Sun at Zenith (${selectedEvent.kaabaSunAltitudeDms})`
                      : `Soleil au Zénith (${selectedEvent.kaabaSunAltitudeDms})`)
                  : (isRTL
                      ? `الشمس (${toArabicDigits(chartData.sunAlt.toFixed(1))}\u00B0)`
                      : isEn
                      ? `Sun (${chartData.sunAlt.toFixed(1)}\u00B0)`
                      : `Soleil (${chartData.sunAlt.toFixed(1)}\u00B0)`)}
              </SvgText>
              <SvgText
                x={chartData.sunX}
                y={chartData.sunY <= 45 ? 18 : chartData.sunY - 16}
                fontSize="10"
                fontWeight="800"
                fill={theme.gold}
                textAnchor="middle"
              >
                {perspective === 'makkah'
                  ? (isRTL
                      ? `الشمس في السمت (${selectedEvent.kaabaSunAltitudeDms})`
                      : isEn
                      ? `Sun at Zenith (${selectedEvent.kaabaSunAltitudeDms})`
                      : `Soleil au Zénith (${selectedEvent.kaabaSunAltitudeDms})`)
                  : (isRTL
                      ? `الشمس (${toArabicDigits(chartData.sunAlt.toFixed(1))}\u00B0)`
                      : isEn
                      ? `Sun (${chartData.sunAlt.toFixed(1)}\u00B0)`
                      : `Soleil (${chartData.sunAlt.toFixed(1)}\u00B0)`)}
              </SvgText>
            </G>

            {/* ── SAINTE KAABA (ICÔNE OFFICIELLE KAABA_CREAM.PNG) ── */}
            <G>
              <SvgImage
                href={KAABA_CREAM_IMG}
                x={chartData.kaabaX - 15}
                y={chartData.kaabaY - 15}
                width="30"
                height="30"
                preserveAspectRatio="xMidYMid meet"
              />
              <SvgText
                x={chartData.kaabaX}
                y={chartData.kaabaY + 22}
                fontSize="9.5"
                fontWeight="800"
                fill="#050C16"
                stroke="#050C16"
                strokeWidth="2.5"
                textAnchor="middle"
              >
                {isRTL ? 'الكعبة المشرفة' : 'Sainte Kaaba'}
              </SvgText>
              <SvgText
                x={chartData.kaabaX}
                y={chartData.kaabaY + 22}
                fontSize="9.5"
                fontWeight="800"
                fill={theme.textPrimary}
                textAnchor="middle"
              >
                {isRTL ? 'الكعبة المشرفة' : 'Sainte Kaaba'}
              </SvgText>
            </G>
          </Svg>
        </View>

        {/* ── TÉLÉMÉTRIE & MÉTRIQUES SCIENTIFIQUES HAUTE LISIBILITÉ ── */}
        <View style={[styles.telemetryCard, { backgroundColor: theme.cardAlt, borderColor: theme.line }]}>
          {/* Ligne 1 : Événement & Culmination */}
          <View style={[styles.telemetryRow, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.telemetryColLeft, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.telemetryLabel, { color: theme.textMuted }]}>
                {isRTL ? 'الزوال الشمسي (مكة)' : 'Culmination Solaire (Makkah)'}
              </Text>
              <Text style={[styles.telemetryValueMain, { color: theme.gold }]}>
                {selectedEvent.makkahTimeStr} <Text style={[styles.telemetryUnit, { color: theme.textSecondary }]}>AST</Text>
              </Text>
            </View>
            <View style={[styles.telemetryColRight, isRTL && { alignItems: 'flex-start' }]}>
              <Text style={[styles.telemetryLabel, { color: theme.textMuted }]}>
                {isRTL ? 'التوقيت المحلي (GPS)' : 'Heure Locale (GPS)'}
              </Text>
              <Text style={[styles.telemetryValueMain, { color: theme.textPrimary }]}>
                {selectedEvent.localTimeStr}
              </Text>
            </View>
          </View>

          {/* Ligne 2 : Hauteur & Déclinaison */}
          <View style={[styles.telemetryRow, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.telemetryColLeft, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.telemetryLabel, { color: theme.textMuted }]}>
                {isRTL ? 'الارتفاع الشمسي' : 'Hauteur du Soleil'}
              </Text>
              <Text style={[styles.telemetryValueSub, { color: theme.emerald }]}>
                {perspective === 'makkah'
                  ? `${selectedEvent.kaabaSunAltitudeDms} (Zénith)`
                  : `${chartData.sunAlt.toFixed(2)}°`}
              </Text>
            </View>
            <View style={[styles.telemetryColRight, isRTL && { alignItems: 'flex-start' }]}>
              <Text style={[styles.telemetryLabel, { color: theme.textMuted }]}>
                {isRTL ? 'الميل الشمسي' : 'Déclinaison Solaire'}
              </Text>
              <Text style={[styles.telemetryValueSub, { color: theme.gold }]}>
                {`${selectedEvent.solarDeclinationDms} (Lat. Kaaba)`}
              </Text>
            </View>
          </View>

          {/* Ligne 3 : Ombre portée / Alignement Qibla */}
          <View style={[styles.telemetryRow, { borderBottomWidth: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.telemetryColLeft, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.telemetryLabel, { color: theme.textMuted }]}>
                {isRTL ? 'طول الظل' : 'Ombre d’un Gnomon'}
              </Text>
              <Text style={[styles.telemetryValueSub, { color: theme.gold }]}>
                {perspective === 'makkah'
                  ? (isRTL ? '~ ١٫٢ مم / م (شبه منعدم)' : '~ 1.2 mm / m (Quasi-nulle)')
                  : `Ombre à ${selectedEvent.userShadowBearing}°`}
              </Text>
            </View>
            <View style={[styles.telemetryColRight, isRTL && { alignItems: 'flex-start' }]}>
              <Text style={[styles.telemetryLabel, { color: theme.textMuted }]}>
                {isRTL ? 'اتجاه القبلة' : 'Alignement Qibla'}
              </Text>
              <Text style={[styles.telemetryValueSub, { color: theme.emerald }]}>
                {`Qibla : ${selectedEvent.userQiblaBearing}° (Opposé à 180°)`}
              </Text>
            </View>
          </View>
        </View>

        {/* ── CARTE DÉPLIABLE : ÉPHÉMÉRIDES ET CALCULS DU TA'ĀMUD (2024-2035) ── */}
        <TaamudEphemerisHistoryCard language={language} />
      </View>

      {/* MODAL DE PARTAGE DU VERSET */}
      <VerseShareModal
        visible={shareModalVisible}
        surahNumber={SURAH_NUMBER}
        ayahNumber={AYAH_NUMBER_START}
        arabicText={ARABIC_VERSE_TEXT}
        translationFr={TRANSLATION_FR}
        translationEn={TRANSLATION_EN}
        onClose={() => setShareModalVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 8,
    marginBottom: 8,
  },
  verseCardWrapper: {
    width: '100%',
    marginBottom: 16,
  },
  verseTileContent: {
    padding: 16,
  },
  arabicBox: {
    paddingVertical: 4,
    alignItems: 'center',
  },
  arabicVerseText: {
    fontFamily: 'KFGQPCHafs',
    fontSize: 18,
    lineHeight: 34,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  translationBox: {
    marginTop: 8,
    marginBottom: 12,
  },
  translationText: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12.5,
    lineHeight: 19,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  verseFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  refGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refSurah: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12,
    fontWeight: '700',
  },
  refAyah: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    marginLeft: 4,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  observatoryContainer: {
    width: '100%',
    marginTop: 20,
    gap: 12,
  },
  sectionHeaderRow: {
    width: '100%',
    paddingHorizontal: 2,
    paddingTop: 4,
    paddingBottom: 6,
    alignItems: 'flex-start',
  },
  sectionHeaderTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  correlationRowsList: {
    gap: 10,
  },
  correlationRowItem: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  correlationRowContent: {
    flex: 1,
    gap: 2,
  },
  correlationTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  correlationDesc: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    lineHeight: 17,
  },
  yearSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  yearArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearCenterBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  yearLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  yearSubLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  sleekSegmentedBar: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  sleekSegmentBtn: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sleekSegmentBtnActive: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  sleekSegmentText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  perspectiveToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  perspectiveChip: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 9,
    justifyContent: 'center',
  },
  perspectiveChipActive: {
    borderWidth: 1.5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  perspectiveChipContent: {
    width: '100%',
  },
  perspectiveHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  perspectiveChipTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  perspectiveChipSub: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  canvasBox: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  telemetryCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  telemetryColLeft: {
    flex: 1,
  },
  telemetryColRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  telemetryLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginBottom: 2,
  },
  telemetryValueMain: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  telemetryUnit: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  telemetryValueSub: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
