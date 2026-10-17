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
  Ellipse,
  Polygon,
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
import { computeTaamudData, shadowLengthRatio, shadowMmPerMeter } from '../lib/taamudService';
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

// Constellation d'étoiles célestes avec aigrettes de diffraction
const CELESTIAL_STARS = [
  { cx: 42, cy: 45, r: 0.9, op: 0.7, spike: false },
  { cx: 78, cy: 80, r: 1.2, op: 0.85, spike: false },
  { cx: 105, cy: 52, r: 0.7, op: 0.5, spike: false },
  { cx: 135, cy: 95, r: 1.0, op: 0.75, spike: false },
  { cx: 205, cy: 60, r: 0.8, op: 0.6, spike: false },
  { cx: 235, cy: 90, r: 1.3, op: 0.9, spike: true },
  { cx: 268, cy: 55, r: 0.8, op: 0.65, spike: false },
  { cx: 295, cy: 75, r: 1.1, op: 0.8, spike: false },
  { cx: 58, cy: 130, r: 0.8, op: 0.55, spike: false },
  { cx: 85, cy: 165, r: 1.0, op: 0.7, spike: false },
  { cx: 125, cy: 145, r: 0.7, op: 0.45, spike: false },
  { cx: 215, cy: 140, r: 0.9, op: 0.65, spike: false },
  { cx: 255, cy: 155, r: 1.2, op: 0.85, spike: true },
  { cx: 285, cy: 135, r: 0.8, op: 0.5, spike: false },
  { cx: 48, cy: 195, r: 0.7, op: 0.4, spike: false },
  { cx: 298, cy: 190, r: 0.7, op: 0.4, spike: false },
];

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

  // ── MOTEUR ASTRONOMIQUE : VOÛTE CÉLESTE HARMONIQUE DOUCE (DÔME NATUREL EST -> ZÉNITH -> OUEST) ──
  // Paramètres géométriques SVG : Largeur 340, Hauteur 260
  // X : 30 = Horizon Est (Lever), 170 = Méridien / Zénith, 310 = Horizon Ouest (Coucher)
  // Y : 225 = Horizon (0°), 35 = Zénith (90°) -> Portée Alt = 190 px
  const chartData = useMemo(() => {
    const X_CENTER = 170;
    const X_EAST = 30;
    const X_WEST = 310;
    const Y_HORIZON = 205; // Base de l'horizon, offrant 75px d'espace aéré pour le sol et les badges
    const Y_ZENITH = 38;  // Zénith (90°)
    const ALT_SPAN = Y_HORIZON - Y_ZENITH; // 167 px pour 90°

    const obs =
      perspective === 'makkah'
        ? new Astronomy.Observer(KAABA_LAT, KAABA_LNG, KAABA_ELEVATION)
        : new Astronomy.Observer(lat, lon, 50);

    const transitDate = selectedEvent.utcDate;

    // 1. Éphéméride du Soleil au moment exact du Ta'amud
    const eq = Astronomy.Equator(Astronomy.Body.Sun, transitDate, obs, true, true);
    const hor = Astronomy.Horizon(transitDate, obs, eq.ra, eq.dec, 'normal');

    // Déclinaison solaire et culmination maximale de la journée
    const dec = eq.dec;
    const obsLat = perspective === 'makkah' ? KAABA_LAT : lat;
    const maxAltOfDay =
      perspective === 'makkah'
        ? Math.max(89.5, hor.altitude)
        : Math.max(12, Math.min(90, 90 - Math.abs(obsLat - dec)));

    // 2. Voûte Céleste Harmonique & Majestueuse (Dôme céleste stable et strictement identique dans les deux vues)
    // Utilise une arche harmonique continue sin(θ)^0.70 pour une courbure sphérique douce et naturelle
    const numSteps = 70;
    const pathDPoints: string[] = [];
    for (let i = 0; i <= numSteps; i++) {
      const frac = i / numSteps; // 0 (lever) -> 0.5 (culmination) -> 1 (coucher)
      const theta = frac * Math.PI;
      const pxX = X_EAST + frac * (X_WEST - X_EAST);
      const archFactor = Math.pow(Math.sin(theta), 0.7);
      const pxY = Y_HORIZON - archFactor * ALT_SPAN;
      pathDPoints.push(`${i === 0 ? 'M' : 'L'} ${pxX.toFixed(1)} ${pxY.toFixed(1)}`);
    }

    const trajectoryPathD = pathDPoints.join(' ');
    const trajectoryFillD = `${trajectoryPathD} L ${X_WEST} ${Y_HORIZON} L ${X_EAST} ${Y_HORIZON} Z`;

    // 3. Position physique exacte du Soleil sur la voûte céleste
    let sunX = X_CENTER;
    let sunY = Y_HORIZON - (Math.max(0, hor.altitude) / 90) * ALT_SPAN;
    const isDaylight = hor.altitude > 0;

    if (perspective === 'makkah') {
      sunX = X_CENTER;
      sunY = Y_HORIZON - (Math.max(0, hor.altitude) / 90) * ALT_SPAN; // ~38 px (zénith)
    } else {
      // En vue locale : le Soleil est positionné rigoureusement sur la même voûte céleste
      const clampedAlt = Math.max(0, Math.min(90, hor.altitude));
      const altFraction = clampedAlt / 90;
      const thetaBase = Math.asin(Math.min(1, Math.max(0, Math.pow(altFraction, 1 / 0.7))));
      const isMorning = hor.azimuth < 180;
      const theta = isMorning ? thetaBase : Math.PI - thetaBase;
      const sunFrac = theta / Math.PI;
      sunX = X_EAST + sunFrac * (X_WEST - X_EAST);
      sunY = Y_HORIZON - altFraction * ALT_SPAN;
    }

    // 4. Géométrie du Gnomon et ombre portée (En vue locale)
    const gnomonBaseX = X_CENTER;
    const gnomonBaseY = Y_HORIZON; // 205
    const gnomonHeight = 35;
    const gnomonTopX = X_CENTER;
    const gnomonTopY = Y_HORIZON - gnomonHeight; // 170

    // Ombre au sol projetée à l'opposé de la direction solaire
    const sunAltRad = Math.max(15, hor.altitude) * (Math.PI / 180);
    const calculatedShadowLen = gnomonHeight / Math.tan(sunAltRad);
    const shadowLength = Math.max(18, Math.min(60, calculatedShadowLen));
    const shadowDirection = sunX < X_CENTER ? 1 : -1; // Soleil à l'Est -> Ombre vers l'Ouest
    const shadowEndX = X_CENTER + shadowDirection * shadowLength;
    const shadowRatio = shadowLengthRatio(hor.altitude);
    const shadowMm = shadowMmPerMeter(Math.max(0, 90 - hor.altitude));

    // 5. Position de la Sainte Kaaba (Makkah) et du repère Qibla (Local)
    const kaabaX = X_CENTER;
    const kaabaY = 186; // Posée majestueusement sur l'horizon à La Mecque (Zénith 90°)
    const qiblaX = sunX < X_CENTER ? Math.min(130, Math.max(50, sunX)) : Math.max(210, Math.min(290, sunX));

    return {
      sunX,
      sunY,
      sunAlt: hor.altitude,
      sunAz: hor.azimuth,
      maxAltOfDay,
      isDaylight,
      trajectoryPathD,
      trajectoryFillD,
      kaabaX,
      kaabaY,
      qiblaX,
      gnomonBaseX,
      gnomonBaseY,
      gnomonTopX,
      gnomonTopY,
      shadowEndX,
      shadowRatio,
      shadowMm,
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
        <View style={[styles.canvasBox, { borderColor: theme.line, backgroundColor: isDark ? '#020712' : '#07162C' }]}>
          <Svg width="100%" height={280} viewBox="0 0 340 280" preserveAspectRatio="none">
            <Defs>
              <SvgLinearGradient id="meridianSkyBg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={isDark ? '#020712' : '#07162C'} />
                <Stop offset="45%" stopColor={isDark ? '#061324' : '#0D2545'} />
                <Stop offset="75%" stopColor={isDark ? '#0C1F38' : '#143765'} />
                <Stop offset="100%" stopColor={isDark ? '#122B4D' : '#1B477D'} />
              </SvgLinearGradient>

              {/* Remplissage volumétrique atmosphérique lumineux sous l'arche diurne */}
              <SvgLinearGradient id="celestialArcFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={theme.goldLight} stopOpacity="0.22" />
                <Stop offset="30%" stopColor={theme.gold} stopOpacity="0.12" />
                <Stop offset="75%" stopColor={theme.gold} stopOpacity="0.04" />
                <Stop offset="100%" stopColor={theme.gold} stopOpacity="0" />
              </SvgLinearGradient>

              {/* Faisceau zénithal sacré (Ta'āmud à La Mecque) */}
              <SvgLinearGradient id="zenithBeamGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
                <Stop offset="25%" stopColor={theme.goldLight} stopOpacity="0.28" />
                <Stop offset="70%" stopColor={theme.gold} stopOpacity="0.12" />
                <Stop offset="100%" stopColor={theme.gold} stopOpacity="0.02" />
              </SvgLinearGradient>

              {/* Plateforme / étagère d'horizon */}
              <SvgLinearGradient id="groundShelfGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={isDark ? '#081320' : '#0D2138'} stopOpacity="0.95" />
                <Stop offset="100%" stopColor={isDark ? '#02060C' : '#06101C'} stopOpacity="1" />
              </SvgLinearGradient>

              {/* Couronne solaire multi-couches */}
              <SvgRadialGradient id="sunOuterCorona" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.45" />
                <Stop offset="50%" stopColor={theme.goldLight} stopOpacity="0.18" />
                <Stop offset="100%" stopColor={theme.gold} stopOpacity="0" />
              </SvgRadialGradient>
              <SvgRadialGradient id="sunInnerCorona" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <Stop offset="40%" stopColor="#FFE082" stopOpacity="0.65" />
                <Stop offset="80%" stopColor={theme.gold} stopOpacity="0.25" />
                <Stop offset="100%" stopColor={theme.gold} stopOpacity="0" />
              </SvgRadialGradient>

              {/* Gnomon métallique or précieux */}
              <SvgLinearGradient id="gnomonGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#B38728" />
                <Stop offset="50%" stopColor="#FBF5B7" />
                <Stop offset="100%" stopColor="#AA771C" />
              </SvgLinearGradient>

              {/* Cour d'honneur du Mataf autour de la Kaaba */}
              <SvgRadialGradient id="matafGrad" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={theme.goldLight} stopOpacity="0.28" />
                <Stop offset="70%" stopColor={theme.gold} stopOpacity="0.08" />
                <Stop offset="100%" stopColor={theme.gold} stopOpacity="0" />
              </SvgRadialGradient>
            </Defs>

            {/* FOND DU CIEL CÉLESTE */}
            <Rect x="0" y="0" width="340" height="280" fill="url(#meridianSkyBg)" />

            {/* ÉTOILES CÉLESTES SCINTILLANTES AVEC AIGRETTES DE DIFFRACTION */}
            <G>
              {CELESTIAL_STARS.map((s, idx) => (
                <G key={`star-${idx}`} opacity={s.op}>
                  <Circle cx={s.cx} cy={s.cy} r={s.r} fill="#FFFFFF" />
                  {s.spike && (
                    <>
                      <Line x1={s.cx - 3.5} y1={s.cy} x2={s.cx + 3.5} y2={s.cy} stroke="#FFFFFF" strokeWidth="0.6" opacity="0.8" />
                      <Line x1={s.cx} y1={s.cy - 3.5} x2={s.cx} y2={s.cy + 3.5} stroke="#FFFFFF" strokeWidth="0.6" opacity="0.8" />
                    </>
                  )}
                </G>
              ))}
            </G>

            {/* REMPLISSAGE VOLUMÉTRIQUE ATMOSPHÉRIQUE SOUS L'ARCHE */}
            {chartData.trajectoryFillD ? (
              <Path d={chartData.trajectoryFillD} fill="url(#celestialArcFill)" />
            ) : null}

            {/* TRAJECTOIRE CÉLESTE DIURNE HARMONIQUE & SOUPLE (DOUBLE CONTOUR OR) */}
            {chartData.trajectoryPathD ? (
              <>
                <Path
                  d={chartData.trajectoryPathD}
                  stroke={theme.goldLight}
                  strokeWidth="3.6"
                  fill="none"
                  strokeOpacity="0.22"
                />
                <Path
                  d={chartData.trajectoryPathD}
                  stroke={theme.gold}
                  strokeWidth="1.8"
                  fill="none"
                  strokeOpacity="0.95"
                />
              </>
            ) : null}

            {/* GRADUATIONS D'ALTITUDE Y (30°, 60°, 90°) AVEC MICRO-BADGES */}
            {[90, 60, 30].map((deg) => {
              const y = 205 - (deg / 90) * 167;
              const isNinety = deg === 90;
              return (
                <G key={`alt-${deg}`}>
                  <Rect
                    x="5"
                    y={y - 7}
                    width="22"
                    height="14"
                    rx="4"
                    fill="rgba(4, 10, 20, 0.75)"
                    stroke={isNinety ? theme.gold : 'rgba(255, 255, 255, 0.22)'}
                    strokeWidth="0.6"
                  />
                  <SvgText
                    x="16"
                    y={y + 3.5}
                    fontSize="8.5"
                    fontWeight="700"
                    fill={isNinety ? theme.gold : '#E2E8F0'}
                    textAnchor="middle"
                  >
                    {isRTL ? `${toArabicDigits(deg)}\u00B0` : `${deg}\u00B0`}
                  </SvgText>

                  {/* Ligne pointillée d'altitude */}
                  <Line
                    x1="29"
                    y1={y}
                    x2="311"
                    y2={y}
                    stroke={isNinety ? theme.gold : 'rgba(255, 255, 255, 0.22)'}
                    strokeDasharray={isNinety ? '3,3' : '2,4'}
                    strokeWidth={isNinety ? '0.9' : '0.5'}
                    opacity={isNinety ? 0.8 : 0.4}
                  />
                </G>
              );
            })}

            {/* AXE MÉRIDIEN VERTICAL CENTRAL */}
            <Line
              x1="170"
              y1="28"
              x2="170"
              y2="205"
              stroke={theme.gold}
              strokeDasharray="3,4"
              strokeWidth="0.8"
              opacity="0.38"
            />

            {/* BANDEAU SUPÉRIEUR (ZÉNITH / MÉRIDIEN) */}
            {perspective === 'makkah' ? (
              <G>
                <Rect
                  x="80"
                  y="7"
                  width="180"
                  height="18"
                  rx="9"
                  fill="rgba(4, 10, 20, 0.88)"
                  stroke={theme.gold}
                  strokeWidth="0.8"
                />
                <SvgText x="170" y="19.5" fill={theme.gold} fontSize="9" fontWeight="800" textAnchor="middle">
                  {isRTL ? '✦ السمت الشمسي التام • ٩٠°' : isEn ? '✦ SOLAR ZENITH CULMINATION • 90°' : '✦ ZÉNITH SOLAIRE • CULMINATION 90°'}
                </SvgText>
              </G>
            ) : (
              <G>
                <Rect
                  x="90"
                  y="7"
                  width="160"
                  height="18"
                  rx="9"
                  fill="rgba(4, 10, 20, 0.88)"
                  stroke="rgba(230, 198, 135, 0.5)"
                  strokeWidth="0.8"
                />
                <SvgText x="170" y="19.5" fill={theme.goldLight} fontSize="9" fontWeight="700" textAnchor="middle">
                  {isRTL
                    ? `الميريديان المحلي (أوج ${toArabicDigits(chartData.maxAltOfDay.toFixed(1))}\u00B0)`
                    : isEn
                    ? `LOCAL MERIDIAN (Peak ${chartData.maxAltOfDay.toFixed(1)}°)`
                    : `MÉRIDIEN LOCAL (Zénith ${chartData.maxAltOfDay.toFixed(1)}°)`}
                </SvgText>
              </G>
            )}

            {/* SOCLE D'HORIZON SPACIEUX (Y = 205 À 280) */}
            <Rect x="0" y="205" width="340" height="75" fill="url(#groundShelfGrad)" />
            <Line x1="0" y1="205" x2="340" y2="205" stroke={theme.gold} strokeWidth="1.2" opacity="0.8" />

            {/* REPÈRES CARDINAUX : EST (LEVER), OUEST (COUCHER) CLAIREMENT DÉGAGÉS */}
            <G fontSize="9" fontWeight="700" fill="#E2E8F0" textAnchor="middle">
              <SvgText x="32" y="224">
                {isRTL ? 'الشرق (شروق)' : isEn ? 'E (Rise)' : 'E (Lever)'}
              </SvgText>
              <SvgText x="308" y="224">
                {isRTL ? 'الغرب (غروب)' : isEn ? 'W (Set)' : 'O (Coucher)'}
              </SvgText>
            </G>

            {/* ── RENDU EN MODE MAKKAH (ZÉNITH ET KAABA) ── */}
            {perspective === 'makkah' && (
              <G>
                {/* 1. FAISCEAU ZÉNITHAL SACRÉ DU TA'ĀMUD */}
                <Polygon points="166,48 174,48 186,176 154,176" fill="url(#zenithBeamGrad)" />
                <Line
                  x1="170"
                  y1="48"
                  x2="170"
                  y2="176"
                  stroke={theme.gold}
                  strokeDasharray="3,3"
                  strokeWidth="1.2"
                  opacity="0.8"
                />

                {/* 2. COUR DU MATAF AUTOUR DE LA KAABA */}
                <Ellipse cx="170" cy="204" rx="26" ry="6" fill="url(#matafGrad)" stroke={theme.gold} strokeWidth="0.8" strokeDasharray="3,2" />

                {/* 3. SAINTE KAABA SUR L'HORIZON */}
                <Circle cx="170" cy="186" r="18" stroke={theme.goldLight} strokeWidth="0.8" strokeDasharray="3,3" opacity="0.6" />
                <SvgImage
                  href={KAABA_CREAM_IMG}
                  x={170 - 14}
                  y={186 - 14}
                  width="28"
                  height="28"
                  preserveAspectRatio="xMidYMid meet"
                />

                {/* 4. BADGE OFFICIEL OMBRE NULLE AU SOL PARFAITEMENT DÉGAGÉ */}
                <Rect
                  x="65"
                  y="244"
                  width="210"
                  height="24"
                  rx="12"
                  fill="rgba(3, 8, 16, 0.94)"
                  stroke={theme.gold}
                  strokeWidth="1"
                />
                <SvgText x="170" y="260" fill={theme.gold} fontSize="9.5" fontWeight="800" textAnchor="middle">
                  {isRTL ? '✦ ظل الشاخص = ٠ مم (سمت ٩٠°)' : '✦ Ombre au sol = 0 mm (Zénith 90°)'}
                </SvgText>
              </G>
            )}

            {/* ── RENDU EN MODE LOCAL (GNOMON, OMBRE & ALIGNEMENT QIBLA) ── */}
            {perspective === 'local' && (
              <G>
                {/* 1. LE GNOMON PHYSIQUE EN OR MÉTALLIQUE */}
                {/* Socle du gnomon */}
                <Rect x="163" y="203" width="14" height="4" rx="2" fill={theme.gold} />
                {/* Fût vertical du gnomon */}
                <Line
                  x1={chartData.gnomonBaseX}
                  y1={chartData.gnomonBaseY}
                  x2={chartData.gnomonTopX}
                  y2={chartData.gnomonTopY}
                  stroke="url(#gnomonGrad)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                {/* Sphère sommitale */}
                <Circle cx={chartData.gnomonTopX} cy={chartData.gnomonTopY} r="3" fill={theme.gold} />
                <SvgText x={chartData.gnomonTopX} y={chartData.gnomonTopY - 6} fill={theme.gold} fontSize="8.5" fontWeight="700" textAnchor="middle">
                  {isRTL ? 'شاخص' : 'Gnomon'}
                </SvgText>

                {/* 2. RAYON SOLAIRE DIRECT DEPUIS LE SOLEIL VERS LE SOMMET DU GNOMON */}
                <Line
                  x1={chartData.sunX}
                  y1={chartData.sunY}
                  x2={chartData.gnomonTopX}
                  y2={chartData.gnomonTopY}
                  stroke="#FFE599"
                  strokeDasharray="3,3"
                  strokeWidth="1"
                  opacity="0.8"
                />

                {/* 3. OMBRE PHYSIQUE PROJETÉE SUR LE SOL (OPPOSÉE AU SOLEIL) */}
                <Line
                  x1={chartData.gnomonBaseX}
                  y1="205"
                  x2={chartData.shadowEndX}
                  y2="205"
                  stroke="#000000"
                  strokeWidth="4.5"
                  opacity="0.75"
                  strokeLinecap="round"
                />
                <Line
                  x1={chartData.gnomonBaseX}
                  y1="205"
                  x2={chartData.shadowEndX}
                  y2="205"
                  stroke={theme.gold}
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                  opacity="0.85"
                />
                <SvgText
                  x={(chartData.gnomonBaseX + chartData.shadowEndX) / 2}
                  y="219"
                  fill={theme.textMuted}
                  fontSize="8"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {isRTL
                    ? `الظل (${toArabicDigits(chartData.shadowRatio.toFixed(2))}×)`
                    : `Ombre (${chartData.shadowRatio.toFixed(2)}×)`}
                </SvgText>

                {/* 4. ALIGNEMENT TERRESTRE DE LA QIBLA (AU SOL, STRICTEMENT OPPOSÉ À L'OMBRE) */}
                {/* Ligne sacrée de la Qibla tracée au sol depuis le gnomon vers l'azimut de La Mecque */}
                <Line
                  x1={chartData.gnomonBaseX}
                  y1="205"
                  x2={chartData.qiblaX}
                  y2="205"
                  stroke={theme.emerald}
                  strokeWidth="2.5"
                  strokeDasharray="4,2"
                />
                <SvgText
                  x={(chartData.gnomonBaseX + chartData.qiblaX) / 2}
                  y="219"
                  fill={theme.emerald}
                  fontSize="8"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {isRTL ? 'اتجاه القبلة' : 'Axe Qibla'}
                </SvgText>

                {/* Marqueur directionnel Qibla sur l'horizon */}
                <G>
                  <Circle
                    cx={chartData.qiblaX}
                    cy="205"
                    r="10"
                    fill="rgba(4, 10, 20, 0.92)"
                    stroke={theme.emerald}
                    strokeWidth="1.2"
                  />
                  {/* Flèche directionnelle vers la Qibla */}
                  <Polygon
                    points={chartData.qiblaX < chartData.gnomonBaseX
                      ? `${chartData.qiblaX - 5},205 ${chartData.qiblaX + 3},200 ${chartData.qiblaX + 3},210`
                      : `${chartData.qiblaX + 5},205 ${chartData.qiblaX - 3},200 ${chartData.qiblaX - 3},210`}
                    fill={theme.emerald}
                  />
                  <SvgText
                    x={chartData.qiblaX}
                    y="191"
                    fontSize="8.5"
                    fontWeight="800"
                    fill={theme.emerald}
                    textAnchor="middle"
                  >
                    {isRTL ? 'القبلة' : 'Qibla'}
                  </SvgText>
                </G>

                {/* 5. BADGE D'ALIGNEMENT QIBLA AU BAS DE LA CARTE PARFAITEMENT DÉGAGÉ */}
                <Rect
                  x="45"
                  y="244"
                  width="250"
                  height="24"
                  rx="12"
                  fill="rgba(3, 8, 16, 0.94)"
                  stroke={theme.emerald}
                  strokeWidth="1"
                />
                <SvgText x="170" y="260" fill={theme.emerald} fontSize="9" fontWeight="700" textAnchor="middle">
                  {isRTL
                    ? `✦ اتجاه القبلة = اتجاه الشمس (${toArabicDigits(selectedEvent.userQiblaBearing.toFixed(1))}\u00B0)`
                    : `✦ Direction Qibla = Direction du Soleil (${selectedEvent.userQiblaBearing}°)`}
                </SvgText>
              </G>
            )}

            {/* ── LE SOLEIL RAYONNANT MULTI-COUCHES AVEC BADGE CARTOUCHE ── */}
            <G>
              {/* Couronne externe */}
              <Circle
                cx={chartData.sunX}
                cy={chartData.sunY}
                r={perspective === 'makkah' ? 28 : 22}
                fill="url(#sunOuterCorona)"
              />
              {/* Halo interne éclatant */}
              <Circle
                cx={chartData.sunX}
                cy={chartData.sunY}
                r={perspective === 'makkah' ? 18 : 14}
                fill="url(#sunInnerCorona)"
              />
              {/* Fines aigrettes solaires */}
              <Line
                x1={chartData.sunX - 18}
                y1={chartData.sunY}
                x2={chartData.sunX + 18}
                y2={chartData.sunY}
                stroke={theme.goldLight}
                strokeWidth="0.8"
                opacity="0.5"
              />
              <Line
                x1={chartData.sunX}
                y1={chartData.sunY - 18}
                x2={chartData.sunX}
                y2={chartData.sunY + 18}
                stroke={theme.goldLight}
                strokeWidth="0.8"
                opacity="0.5"
              />

              {/* Icône officielle du Soleil */}
              <SvgImage
                href={SUN_IMG}
                x={chartData.sunX - 12}
                y={chartData.sunY - 12}
                width="24"
                height="24"
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Badge cartouche flottant pour le Soleil */}
              {perspective === 'makkah' ? (
                <G>
                  <Rect
                    x={chartData.sunX - 60}
                    y={chartData.sunY + 16}
                    width="120"
                    height="17"
                    rx="8.5"
                    fill="rgba(4, 10, 20, 0.88)"
                    stroke={theme.gold}
                    strokeWidth="0.8"
                  />
                  <SvgText
                    x={chartData.sunX}
                    y={chartData.sunY + 28}
                    fontSize="9"
                    fontWeight="800"
                    fill={theme.gold}
                    textAnchor="middle"
                  >
                    {isRTL
                      ? `الشمس في السمت (${selectedEvent.kaabaSunAltitudeDms})`
                      : isEn
                      ? `Zenith Sun (${selectedEvent.kaabaSunAltitudeDms})`
                      : `Soleil au Zénith (${selectedEvent.kaabaSunAltitudeDms})`}
                  </SvgText>
                </G>
              ) : (
                <G>
                  <Rect
                    x={chartData.sunX - 42}
                    y={chartData.sunY - 24}
                    width="84"
                    height="16"
                    rx="8"
                    fill="rgba(4, 10, 20, 0.88)"
                    stroke={theme.gold}
                    strokeWidth="0.8"
                  />
                  <SvgText
                    x={chartData.sunX}
                    y={chartData.sunY - 12.5}
                    fontSize="9"
                    fontWeight="800"
                    fill={theme.gold}
                    textAnchor="middle"
                  >
                    {isRTL
                      ? `الشمس (${toArabicDigits(chartData.sunAlt.toFixed(1))}\u00B0)`
                      : isEn
                      ? `Sun (${chartData.sunAlt.toFixed(1)}°)`
                      : `Soleil (${chartData.sunAlt.toFixed(1)}°)`}
                  </SvgText>
                </G>
              )}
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
                  : (isRTL
                      ? (isFinite(chartData.shadowRatio)
                          ? `${toArabicDigits(Math.round(chartData.shadowMm))} مم/م (${toArabicDigits(chartData.shadowRatio.toFixed(2))}×) · ${toArabicDigits(selectedEvent.userShadowBearing)}°`
                          : 'الشمس تحت الأفق')
                      : (isFinite(chartData.shadowRatio)
                          ? `${Math.round(chartData.shadowMm)} mm/m (${chartData.shadowRatio.toFixed(2)}×) · ${selectedEvent.userShadowBearing}°`
                          : 'Nuit (Soleil couché)'))}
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
