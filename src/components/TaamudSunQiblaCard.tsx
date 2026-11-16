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
  Image,
  ScrollView,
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
import LottieView from 'lottie-react-native';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { useQuranAudio } from '../quran/useQuranAudio';
import { VerseShareModal } from './quran/VerseShareModal';
import {
  computeTaamudData,
  shadowLengthRatio,
  shadowMmPerMeter,
  computeAltitudeDay,
  formatMinuteOfDay,
  AltitudeDay,
} from '../lib/taamudService';
import { getLocationDateParts, utcOffsetSecondsAt } from '../lib/timeZoneUtils';
import { KAABA_LAT, KAABA_LNG, KAABA_ELEVATION } from '../lib/compass/qiblaMath';
import { greatCircle } from '../lib/taamudGeometry';
import { formatQuranReference, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { TaamudEphemerisHistoryCard } from './TaamudEphemerisHistoryCard';
import {
  TaamudAltitudeChart,
  TaamudShadowCompass,
  TaamudZenithGnomon,
  TaamudVisibilityMap,
  ChartPalette,
} from './TaamudCharts';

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
const SUNRISE_LOTTIE = require('../../assets/weather-lottie/sunrise-dark.json');
const SUNSET_LOTTIE = require('../../assets/weather-lottie/sunset-dark.json');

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
  utcOffsetMinutes?: number;
  timeZone?: string;
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
  isPlaying?: boolean;
}

type PerspectiveMode = 'makkah' | 'local';
type VisualMode = 'dome' | 'altitude' | 'shadow' | 'zenith' | 'map';

export const TaamudSunQiblaCard: React.FC<Props> = ({
  lat,
  lon,
  cityName,
  language = 'fr',
  utcOffsetMinutes,
  timeZone,
  onOpenQuranToAyah,
  onPlayAyah,
  isPlaying: isPlayingProp,
}) => {
  const { theme, isDark } = useTheme();
  const quranAudio = useQuranAudio();
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<'may' | 'july'>('may');
  const [perspective, setPerspective] = useState<PerspectiveMode>('makkah');
  const [visualMode, setVisualMode] = useState<VisualMode>('dome');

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
    const curYear = getLocationDateParts(now, timeZone, (utcOffsetMinutes ?? 0) * 60).year;
    const events = computeTaamudData(now, KAABA_LAT, KAABA_LNG, 'fr', curYear).events;
    return events.every((event) => event.isPassed) ? curYear + 1 : curYear;
  }, [timeZone, utcOffsetMinutes]);

  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);

  // Calcul astronomique haute précision en temps réel pour l'année sélectionnée
  const taamudData = useMemo(() => {
    return computeTaamudData(new Date(), lat, lon, language, selectedYear, utcOffsetMinutes, timeZone);
  }, [lat, lon, language, selectedYear, utcOffsetMinutes, timeZone]);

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

  // Ombre réelle à la Kaaba (mm par mètre de gnomon) : quasi nulle mais pas exactement 0
  const kaabaShadowStr = (() => {
    const mm = selectedEvent.shadowMmPerMeter;
    const s = mm < 0.05 ? '0' : mm.toFixed(1);
    if (isRTL) return `${toArabicDigits(s.replace('.', '٫'))} مم/م`;
    return `${isEn ? s : s.replace('.', ',')} mm/m`;
  })();
  const kaabaZenithOffsetStr = selectedEvent.zenithOffsetDms.replace(/^0°/, '');

  // Coordonnées fixes sacrées officielles de la Kaaba
  const kaabaCoordsStr = isRTL ? '٢١°٢٥\'ش، ٣٩°٤٩\'ق' : '21°25\'N, 39°49\'E';

  // Formatage des coordonnées réelles GPS du mobile en temps réel (dynamique)
  const formatCoordDMS = (val: number, isLatitude: boolean): string => {
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const min = Math.round((abs - deg) * 60);
    const dirFr = isLatitude ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'O');
    const dirAr = isLatitude ? (val >= 0 ? 'ش' : 'ج') : (val >= 0 ? 'ق' : 'غ');
    const dirEn = isLatitude ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
    const dir = isRTL ? dirAr : isEn ? dirEn : dirFr;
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

  const switchVisualMode = (mode: VisualMode) => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    } catch {}
    setVisualMode(mode);
  };

  // ── MOTEUR ASTRONOMIQUE : VOÛTE CÉLESTE HARMONIQUE (COMPUTE ALTITUDE DAY & ÉPHÉMÉRIDES TA'ĀMUD) ──
  // Paramètres géométriques SVG : Largeur 340, Hauteur 280
  // X : 30 = Horizon Est (Lever), 170 = Méridien / Zénith, 310 = Horizon Ouest (Coucher)
  // Y : 205 = Horizon (0°), 38 = Zénith (90°) -> Portée Alt = 167 px
  const chartData = useMemo(() => {
    const X_CENTER = 170;
    const X_EAST = 30;
    const X_WEST = 310;
    const Y_HORIZON = 205; // Base de l'horizon, offrant 75px d'espace aéré pour le sol et les badges
    const Y_ZENITH = 38; // Zénith (90°)
    const ALT_SPAN = Y_HORIZON - Y_ZENITH; // 167 px pour 90°

    const obsLat = perspective === 'makkah' ? KAABA_LAT : lat;
    const obsLon = perspective === 'makkah' ? KAABA_LNG : lon;
    const obsElev = perspective === 'makkah' ? KAABA_ELEVATION : 50;
    const obs = new Astronomy.Observer(obsLat, obsLon, obsElev);

    const transitDate = selectedEvent.utcDate;

    // 1. Éphéméride du Soleil au moment exact du Ta'amud
    const eq = Astronomy.Equator(Astronomy.Body.Sun, transitDate, obs, true, true);
    const hor = Astronomy.Horizon(transitDate, obs, eq.ra, eq.dec, 'normal');

    // Décalage horaire local en minutes pour la journée étudiée
    const localOffset =
      perspective === 'makkah'
        ? 180
        : typeof selectedEvent.localOffsetMinutes === 'number'
        ? selectedEvent.localOffsetMinutes
        : -new Date().getTimezoneOffset();

    // 2. Calcul astronomique haute fidélité de la courbe solaire sur 24h via computeAltitudeDay
    const altDay: AltitudeDay = computeAltitudeDay(
      transitDate,
      obsLat,
      obsLon,
      obsElev,
      localOffset,
      10 // Échantillonnage toutes les 10 minutes (145 points)
    );

    const maxAltOfDay =
      perspective === 'makkah' ? Math.max(89.5, hor.altitude) : Math.max(0, altDay.maxAlt);

    const sunriseStr =
      altDay.sunriseMinute !== null ? formatMinuteOfDay(altDay.sunriseMinute) : null;
    const sunsetStr =
      altDay.sunsetMinute !== null ? formatMinuteOfDay(altDay.sunsetMinute) : null;

    // 3. Construction de la trajectoire diurne céleste réelle
    let trajectoryPathD = '';
    let trajectoryFillD = '';

    if (
      altDay.sunriseMinute !== null &&
      altDay.sunsetMinute !== null &&
      altDay.sunsetMinute > altDay.sunriseMinute
    ) {
      // Cas astronomique standard : Soleil se lève et se couche
      const dayMinutes = altDay.sunsetMinute - altDay.sunriseMinute;
      const daylightSamples = altDay.samples.filter(
        (s) => s.minute >= altDay.sunriseMinute! && s.minute <= altDay.sunsetMinute!
      );

      const pathPoints: string[] = [];
      // Point initial au lever (Horizon Est)
      pathPoints.push(`M ${X_EAST.toFixed(1)} ${Y_HORIZON.toFixed(1)}`);

      for (const sample of daylightSamples) {
        const frac = (sample.minute - altDay.sunriseMinute) / dayMinutes;
        const pxX = X_EAST + frac * (X_WEST - X_EAST);
        const clampedAlt = Math.max(0, sample.alt);
        const pxY = Y_HORIZON - (clampedAlt / 90) * ALT_SPAN;
        pathPoints.push(`L ${pxX.toFixed(1)} ${pxY.toFixed(1)}`);
      }

      // Point final au coucher (Horizon Ouest)
      pathPoints.push(`L ${X_WEST.toFixed(1)} ${Y_HORIZON.toFixed(1)}`);

      trajectoryPathD = pathPoints.join(' ');
      trajectoryFillD = `${trajectoryPathD} L ${X_WEST} ${Y_HORIZON} L ${X_EAST} ${Y_HORIZON} Z`;
    } else {
      // Secours harmonique (zones polaires ou transition sans lever/coucher)
      const numSteps = 70;
      const pathDPoints: string[] = [];
      for (let i = 0; i <= numSteps; i++) {
        const frac = i / numSteps;
        const theta = frac * Math.PI;
        const pxX = X_EAST + frac * (X_WEST - X_EAST);
        const archFactor = Math.pow(Math.sin(theta), 0.7);
        const pxY = Y_HORIZON - archFactor * ALT_SPAN;
        pathDPoints.push(`${i === 0 ? 'M' : 'L'} ${pxX.toFixed(1)} ${pxY.toFixed(1)}`);
      }
      trajectoryPathD = pathDPoints.join(' ');
      trajectoryFillD = `${trajectoryPathD} L ${X_WEST} ${Y_HORIZON} L ${X_EAST} ${Y_HORIZON} Z`;
    }

    // 4. Position physique exacte du Soleil sur la voûte céleste à l'instant du Ta'amud
    let sunX = X_CENTER;
    let sunY = Y_HORIZON - (Math.max(0, hor.altitude) / 90) * ALT_SPAN;
    const isDaylight = hor.altitude > 0;

    if (perspective === 'makkah') {
      sunX = X_CENTER;
      sunY = Y_HORIZON - (Math.max(0, hor.altitude) / 90) * ALT_SPAN; // ~38 px (zénith 90°)
    } else {
      if (
        altDay.sunriseMinute !== null &&
        altDay.sunsetMinute !== null &&
        altDay.sunsetMinute > altDay.sunriseMinute
      ) {
        const dayMinutes = altDay.sunsetMinute - altDay.sunriseMinute;
        const frac = (altDay.eventMinute - altDay.sunriseMinute) / dayMinutes;
        const clampedFrac = Math.max(0, Math.min(1, frac));
        sunX = X_EAST + clampedFrac * (X_WEST - X_EAST);
        sunY = Y_HORIZON - (Math.max(0, hor.altitude) / 90) * ALT_SPAN;
      } else {
        const clampedAlt = Math.max(0, Math.min(90, hor.altitude));
        const altFraction = clampedAlt / 90;
        const thetaBase = Math.asin(Math.min(1, Math.max(0, Math.pow(altFraction, 1 / 0.7))));
        const isMorning = hor.azimuth < 180;
        const theta = isMorning ? thetaBase : Math.PI - thetaBase;
        const sunFrac = theta / Math.PI;
        sunX = X_EAST + sunFrac * (X_WEST - X_EAST);
        sunY = Y_HORIZON - altFraction * ALT_SPAN;
      }
    }

    // 5. Géométrie du Gnomon et ombre portée (En vue locale)
    const gnomonBaseX = X_CENTER;
    const gnomonBaseY = Y_HORIZON; // 205
    const gnomonHeight = 35;
    const gnomonTopX = X_CENTER;
    const gnomonTopY = Y_HORIZON - gnomonHeight; // 170

    // Ombre au sol projetée à l'opposé de la direction solaire
    const shadowRatio = shadowLengthRatio(hor.altitude);
    const calculatedShadowLen = Number.isFinite(shadowRatio) ? gnomonHeight * shadowRatio : 0;
    const shadowLength = Math.min(X_CENTER - X_EAST, calculatedShadowLen);
    const shadowDirection = sunX < X_CENTER ? 1 : -1; // Soleil à l'Est -> Ombre vers l'Ouest
    const shadowEndX = X_CENTER + shadowDirection * shadowLength;
    const shadowMm = shadowMmPerMeter(Math.max(0, 90 - hor.altitude));

    // 6. Position de la Sainte Kaaba (Makkah) et du repère Qibla (Local)
    const kaabaX = X_CENTER;
    const kaabaY = 186; // Posée majestueusement sur l'horizon à La Mecque (Zénith 90°)
    const qiblaX =
      sunX < X_CENTER
        ? Math.min(130, Math.max(50, sunX))
        : Math.max(210, Math.min(290, sunX));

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
      sunriseStr,
      sunsetStr,
      altDay,
      localOffset,
    };
  }, [perspective, selectedEvent, lat, lon]);

  const gcKaabaUser = useMemo(() => {
    return greatCircle(KAABA_LAT, KAABA_LNG, lat, lon);
  }, [lat, lon]);

  const chartPalette = useMemo<ChartPalette>(
    () => ({
      gold: '#F59E0B',
      goldLight: '#FDE047',
      textPrimary: '#FFFFFF',
      textMuted: '#CBD5E1',
      line: 'rgba(255, 255, 255, 0.18)',
      emerald: '#34D399',
      panelTop: isDark ? '#020712' : '#07162C',
      panelMid: isDark ? '#061324' : '#0D2545',
      panelBottom: isDark ? '#0C1F38' : '#143765',
    }),
    [isDark]
  );

  const chartCardinals = useMemo(() => {
    if (isRTL) return { N: 'ش', E: 'ق', S: 'ج', W: 'غ' };
    if (isEn) return { N: 'N', E: 'E', S: 'S', W: 'W' };
    return { N: 'N', E: 'E', S: 'S', W: 'O' };
  }, [isRTL, isEn]);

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
          {language !== 'ar' && (
            <View style={styles.translationBox}>
              <Text style={[styles.translationText, { color: theme.textSecondary }]}>
                {language === 'en' ? TRANSLATION_EN : TRANSLATION_FR}
              </Text>
            </View>
          )}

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
              <Text style={[styles.refAyah, { color: theme.textMuted }, isRTL && { writingDirection: 'ltr' }]}>
                {isRTL ? formatQuranReference(25, '45-46', true) : `· ${formatQuranReference(25, '45-46')}`}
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
                  accessibilityLabel={language === 'ar' ? 'استماع إلى الآية' : language === 'en' ? 'Listen to verse' : 'Écouter le verset'}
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
                    accessibilityLabel={language === 'ar' ? 'قراءة في القرآن الكريم' : language === 'en' ? 'Read in the Holy Quran' : 'Lire dans le Saint Coran'}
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
                  accessibilityLabel={language === 'ar' ? 'مشاركة الآية' : language === 'en' ? 'Share verse' : 'Partager le verset'}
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
                {isRTL ? 'الميقات (الوقت)' : isEn ? 'Prayer Times' : 'Pour le Temps'}
              </Text>
              <Text style={[styles.correlationDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {isRTL
                  ? 'طول الظل يحدد دخول وقت الظهر (بداية الزيادة بعد الزوال) والعصر حسب المذهب الفقهي: مِثْل طول الشاخص عند الجمهور (الشافعي والمالكي والحنبلي) أو مِثْلَيْه عند الحنفية، مضافاً لفيء الزوال.'
                  : isEn
                  ? 'The shadow length determines the entry of Dhuhr (beginning of elongation) and ’Asr according to calculation method: 1× object length in Standard method (Shafi\'i, Maliki, Hanbali) or 2× in Hanafi school, added to the noon shadow.'
                  : 'La longueur de l’ombre détermine l’entrée des prières de Dhuhr (début d’allongement) et de ’Asr selon la méthode de calcul : 1 fois la taille de l’objet en méthode standard (Chaféite, Mâlikite, Hanbalite) ou 2 fois pour l’école Hanafite, ajoutée à l’ombre du midi.'}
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
                {isRTL ? 'القبلة (الاتجاه)' : isEn ? 'Qibla Direction' : 'Pour la Direction'}
              </Text>
              <Text style={[styles.correlationDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {isRTL
                  ? 'محور الظل لحظة الزوال الشمسي يحدد خط الشمال والجنوب الجغرافي الدقيق.'
                  : isEn
                  ? 'The shadow axis at solar noon indicates the exact geographic North-South axis.'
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
                {isRTL ? 'تعامد الشمس (القبلة بالظل)' : isEn ? 'The Ta’āmud Phenomenon' : 'Le Phénomène Ta’āmud'}
              </Text>
              <Text style={[styles.correlationDesc, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                {isRTL
                  ? 'مرتان كل عام، يقترب مركز الشمس من سمت الكعبة المشرفة إلى أقصى حد سنوي. وفي المواقع التي تكون فيها الشمس فوق الأفق، يشير ظل الشاخص تقريباً إلى عكس اتجاه القبلة.'
                  : isEn
                  ? 'Twice a year, the Sun reaches its closest annual approach to the zenith above the Holy Kaaba. Where the Sun is above the horizon, a vertical rod’s shadow points approximately opposite to the Qibla.'
                  : 'Deux fois par an, le Soleil atteint son rapprochement annuel maximal du zénith au-dessus de la Kaaba. Là où le Soleil est au-dessus de l’horizon, l’ombre d’un bâton vertical indique approximativement la direction opposée à la Qibla.'}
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
              {isRTL ? `دورة عام ${toArabicDigits(selectedYear)}` : isEn ? `CELESTIAL CYCLE ${selectedYear}` : `CYCLE CÉLESTE ${selectedYear}`}
            </Text>
            <Text style={[styles.yearSubLabel, { color: theme.textMuted }]}>
              {selectedYear === defaultYear
                ? (isRTL ? 'الدورة الفلكية القادمة' : isEn ? 'Upcoming astronomical cycle' : 'Prochain cycle astronomique')
                : (isRTL ? 'حساب فلكي مباشر' : isEn ? 'Dynamic ephemeris' : 'Éphéméride dynamique')}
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
            <View style={[styles.inlineLabelRow, { justifyContent: 'center' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons
                name="sunny"
                size={12}
                color={selectedEventId === 'may' ? theme.goldLight : theme.textMuted}
                style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }}
              />
              <Text
                style={[
                  styles.sleekSegmentText,
                  { color: selectedEventId === 'may' ? theme.sectionBadgeText : theme.textMuted },
                ]}
                numberOfLines={1}
              >
                {isRTL
                  ? `${eventMay.dayAndMonthStr} – ${toArabicDigits(eventMay.makkahTimeStr)} (مكة)`
                  : `${eventMay.dayAndMonthStr} · ${eventMay.makkahTimeStr} AST`}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sleekSegmentBtn,
              selectedEventId === 'july' && [styles.sleekSegmentBtnActive, { backgroundColor: theme.badgeBg }],
            ]}
            onPress={() => switchEvent('july')}
            activeOpacity={0.8}
          >
            <View style={[styles.inlineLabelRow, { justifyContent: 'center' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons
                name="sunny"
                size={12}
                color={selectedEventId === 'july' ? theme.goldLight : theme.textMuted}
                style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }}
              />
              <Text
                style={[
                  styles.sleekSegmentText,
                  { color: selectedEventId === 'july' ? theme.sectionBadgeText : theme.textMuted },
                ]}
                numberOfLines={1}
              >
                {isRTL
                  ? `${eventJuly.dayAndMonthStr} – ${toArabicDigits(eventJuly.makkahTimeStr)} (مكة)`
                  : `${eventJuly.dayAndMonthStr} · ${eventJuly.makkahTimeStr} AST`}
              </Text>
            </View>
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
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {isRTL ? '١. الكعبة المشرفة' : isEn ? '1. Holy Kaaba' : '1. Ste Kaaba'}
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
                  {isRTL ? '٢. الموقع الجغرافي (GPS)' : isEn ? '2. GPS Location' : '2. Position GPS'}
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

        {/* ── SÉLECTEUR DE MODE DE VISUALISATION (DÔME, COURBE 24H, OMBRE, ZÉNITH, CARTE) ── */}
        <View style={styles.visualModeContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.visualModeScroll, isRTL && { flexDirection: 'row-reverse' }]}
          >
            {/* 1. Dôme Céleste */}
            <TouchableOpacity
              style={[
                styles.visualModePill,
                visualMode === 'dome'
                  ? [styles.visualModePillActive, { backgroundColor: theme.badgeBg, borderColor: theme.borderGold }]
                  : { backgroundColor: theme.cardAlt, borderColor: theme.line },
              ]}
              onPress={() => switchVisualMode('dome')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="planet-outline"
                size={13}
                color={visualMode === 'dome' ? theme.goldLight : theme.textMuted}
              />
              <Text
                style={[
                  styles.visualModePillText,
                  { color: visualMode === 'dome' ? theme.sectionBadgeText : theme.textPrimary },
                ]}
              >
                {isRTL ? 'القبة السماوية' : isEn ? 'Celestial Dome' : 'Dôme céleste'}
              </Text>
            </TouchableOpacity>

            {/* 2. Courbe 24h */}
            <TouchableOpacity
              style={[
                styles.visualModePill,
                visualMode === 'altitude'
                  ? [styles.visualModePillActive, { backgroundColor: theme.badgeBg, borderColor: theme.borderGold }]
                  : { backgroundColor: theme.cardAlt, borderColor: theme.line },
              ]}
              onPress={() => switchVisualMode('altitude')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="trending-up-outline"
                size={13}
                color={visualMode === 'altitude' ? theme.goldLight : theme.textMuted}
              />
              <Text
                style={[
                  styles.visualModePillText,
                  { color: visualMode === 'altitude' ? theme.sectionBadgeText : theme.textPrimary },
                ]}
              >
                {isRTL ? 'منحنى الارتفاع (٢٤س)' : isEn ? '24h Sun Curve' : 'Courbe 24h'}
              </Text>
            </TouchableOpacity>

            {/* 3. Boussole d'Ombre */}
            <TouchableOpacity
              style={[
                styles.visualModePill,
                visualMode === 'shadow'
                  ? [styles.visualModePillActive, { backgroundColor: theme.badgeBg, borderColor: theme.borderGold }]
                  : { backgroundColor: theme.cardAlt, borderColor: theme.line },
              ]}
              onPress={() => switchVisualMode('shadow')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="compass-outline"
                size={13}
                color={visualMode === 'shadow' ? theme.goldLight : theme.textMuted}
              />
              <Text
                style={[
                  styles.visualModePillText,
                  { color: visualMode === 'shadow' ? theme.sectionBadgeText : theme.textPrimary },
                ]}
              >
                {isRTL ? 'بوصلة الظل' : isEn ? 'Shadow Compass' : "Boussole d'ombre"}
              </Text>
            </TouchableOpacity>

            {/* 4. Zénith Kaaba */}
            <TouchableOpacity
              style={[
                styles.visualModePill,
                visualMode === 'zenith'
                  ? [styles.visualModePillActive, { backgroundColor: theme.badgeBg, borderColor: theme.borderGold }]
                  : { backgroundColor: theme.cardAlt, borderColor: theme.line },
              ]}
              onPress={() => switchVisualMode('zenith')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="cube-outline"
                size={13}
                color={visualMode === 'zenith' ? theme.goldLight : theme.textMuted}
              />
              <Text
                style={[
                  styles.visualModePillText,
                  { color: visualMode === 'zenith' ? theme.sectionBadgeText : theme.textPrimary },
                ]}
              >
                {isRTL ? 'سمت الكعبة المشرفة' : isEn ? 'Holy Kaaba Zenith' : 'Zénith Ste Kaaba'}
              </Text>
            </TouchableOpacity>

            {/* 5. Carte Visibilité */}
            <TouchableOpacity
              style={[
                styles.visualModePill,
                visualMode === 'map'
                  ? [styles.visualModePillActive, { backgroundColor: theme.badgeBg, borderColor: theme.borderGold }]
                  : { backgroundColor: theme.cardAlt, borderColor: theme.line },
              ]}
              onPress={() => switchVisualMode('map')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="globe-outline"
                size={13}
                color={visualMode === 'map' ? theme.goldLight : theme.textMuted}
              />
              <Text
                style={[
                  styles.visualModePillText,
                  { color: visualMode === 'map' ? theme.sectionBadgeText : theme.textPrimary },
                ]}
              >
                {isRTL ? 'خريطة الرؤية' : isEn ? 'Visibility Map' : 'Carte visibilité'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* ── CANEVAS GRAPHIQUE PRINCIPAL HARMONIEUX ── */}
        <View style={[styles.canvasBox, { borderColor: theme.line, backgroundColor: isDark ? '#020712' : '#07162C' }]}>
          {visualMode === 'dome' && (
            <>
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

            {/* REPÈRES CARDINAUX : EST (LEVER), OUEST (COUCHER) DÉLÉGUÉS AUX CARTOUCHES LOTTIE ANIMÉS */}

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
                  x="55"
                  y="244"
                  width="230"
                  height="25"
                  rx="12.5"
                  fill="rgba(8, 14, 24, 0.96)"
                  stroke={theme.gold}
                  strokeWidth="1.2"
                />
                <SvgText x="170" y="260.5" fill={theme.gold} fontSize="10" fontWeight="800" textAnchor="middle">
                  {isRTL
                    ? `✦ ظل الشاخص ≈ ${kaabaShadowStr} (بُعد سمتي ${kaabaZenithOffsetStr})`
                    : isEn
                      ? `✦ Shadow ≈ ${kaabaShadowStr} (zenith offset ${kaabaZenithOffsetStr})`
                      : `✦ Ombre ≈ ${kaabaShadowStr} (écart au zénith ${kaabaZenithOffsetStr})`}
                </SvgText>
              </G>
            )}

            {/* ── RENDU EN MODE LOCAL (GNOMON, OMBRE & ALIGNEMENT QIBLA) ── */}
            {perspective === 'local' && (
              <G>
                {/* 1. LE GNOMON PHYSIQUE EN OR MÉTALLIQUE */}
                {/* Socle du gnomon */}
                <Rect x="163" y="202" width="14" height="5" rx="2.5" fill={theme.gold} />
                {/* Fût vertical du gnomon */}
                <Line
                  x1={chartData.gnomonBaseX}
                  y1={chartData.gnomonBaseY}
                  x2={chartData.gnomonTopX}
                  y2={chartData.gnomonTopY}
                  stroke="url(#gnomonGrad)"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
                {/* Sphère sommitale */}
                <Circle cx={chartData.gnomonTopX} cy={chartData.gnomonTopY} r="3.2" fill={theme.gold} />
                <SvgText x={chartData.gnomonTopX} y={chartData.gnomonTopY - 6} fill={theme.gold} fontSize="9" fontWeight="800" textAnchor="middle">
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
                  strokeWidth="1.2"
                  opacity="0.85"
                />

                {/* 3. OMBRE PHYSIQUE PROJETÉE SUR LE SOL (OPPOSÉE AU SOLEIL) */}
                {chartData.isDaylight && Math.abs(chartData.shadowEndX - chartData.gnomonBaseX) >= 1 ? (
                  <>
                    <Line
                      x1={chartData.gnomonBaseX}
                      y1="205"
                      x2={chartData.shadowEndX}
                      y2="205"
                      stroke="#000000"
                      strokeWidth="5"
                      opacity="0.85"
                      strokeLinecap="round"
                    />
                    <Line
                      x1={chartData.gnomonBaseX}
                      y1="205"
                      x2={chartData.shadowEndX}
                      y2="205"
                      stroke="#F59E0B"
                      strokeWidth="2.5"
                      strokeDasharray="3,2"
                    />
                  </>
                ) : null}
                {/* Cartouche Badge Ombre haute lisibilité */}
                <Rect
                  x="178"
                  y="214"
                  width="75"
                  height="20"
                  rx="6"
                  fill="rgba(45, 26, 6, 0.95)"
                  stroke="#F59E0B"
                  strokeWidth="1"
                />
                <SvgText
                  x="215.5"
                  y="228"
                  fill="#FDE68A"
                  fontSize="10"
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {Number.isFinite(chartData.shadowRatio)
                    ? isRTL
                      ? `الظل ${toArabicDigits(chartData.shadowRatio.toFixed(2))}×`
                      : isEn
                        ? `Shadow ${chartData.shadowRatio.toFixed(2)}×`
                        : `Ombre ${chartData.shadowRatio.toFixed(2)}×`
                    : isRTL
                      ? 'لا يوجد ظل مباشر'
                      : isEn
                        ? 'No direct shadow'
                        : 'Pas d’ombre directe'}
                </SvgText>

                {/* 4. ALIGNEMENT TERRESTRE DE LA QIBLA (AU SOL, STRICTEMENT OPPOSÉ À L'OMBRE) */}
                <Line
                  x1={chartData.gnomonBaseX}
                  y1="205"
                  x2={chartData.qiblaX}
                  y2="205"
                  stroke={theme.emerald}
                  strokeWidth="3.2"
                  strokeDasharray="5,2"
                />
                {/* Cartouche Badge Axe Qibla haute lisibilité */}
                <Rect
                  x="89"
                  y="214"
                  width="70"
                  height="20"
                  rx="6"
                  fill="rgba(6, 40, 30, 0.95)"
                  stroke={theme.emerald}
                  strokeWidth="1"
                />
                <SvgText
                  x="124"
                  y="228"
                  fill="#34D399"
                  fontSize="10"
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {isRTL ? 'محور القبلة' : isEn ? 'Qibla Axis' : 'Axe Qibla'}
                </SvgText>

                {/* Marqueur directionnel Qibla sur l'horizon avec cartouche badge */}
                <G>
                  <Circle
                    cx={chartData.qiblaX}
                    cy="205"
                    r="11"
                    fill="rgba(4, 18, 12, 0.95)"
                    stroke={theme.emerald}
                    strokeWidth="1.5"
                  />
                  {/* Flèche directionnelle vers la Qibla */}
                  <Polygon
                    points={chartData.qiblaX < chartData.gnomonBaseX
                      ? `${chartData.qiblaX - 6},205 ${chartData.qiblaX + 4},199 ${chartData.qiblaX + 4},211`
                      : `${chartData.qiblaX + 6},205 ${chartData.qiblaX - 4},199 ${chartData.qiblaX - 4},211`}
                    fill="#34D399"
                  />
                  {/* Cartouche badge Qibla */}
                  <Rect
                    x={chartData.qiblaX - 22}
                    y="174"
                    width="44"
                    height="17"
                    rx="5"
                    fill="rgba(4, 20, 14, 0.95)"
                    stroke={theme.emerald}
                    strokeWidth="1"
                  />
                  <SvgText
                    x={chartData.qiblaX}
                    y="186.5"
                    fontSize="9.5"
                    fontWeight="800"
                    fill="#34D399"
                    textAnchor="middle"
                  >
                    {isRTL ? 'القبلة' : 'Qibla'}
                  </SvgText>
                </G>

                {/* 5. BADGE D'ALIGNEMENT QIBLA AU BAS DE LA CARTE PARFAITEMENT DÉGAGÉ */}
                <Rect
                  x="35"
                  y="244"
                  width="270"
                  height="25"
                  rx="12.5"
                  fill="rgba(3, 16, 12, 0.96)"
                  stroke={theme.emerald}
                  strokeWidth="1.2"
                />
                <SvgText x="170" y="260.5" fill="#34D399" fontSize="10" fontWeight="800" textAnchor="middle">
                  {isRTL
                    ? `✦ اتجاه القبلة = اتجاه الشمس (${toArabicDigits(selectedEvent.userQiblaBearing.toFixed(1))}\u00B0)`
                    : isEn
                      ? `✦ Qibla Direction = Sun Direction (${selectedEvent.userQiblaBearing.toFixed(1)}°)`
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

          {/* CARTOUCHES HORIZON AVEC LOTTIES OFFICIELLES (LEVER & COUCHER DU SOLEIL) */}
          <View style={[styles.horizonLottieRow, isRTL && { flexDirection: 'row-reverse' }]} pointerEvents="box-none">
            {/* Cartouche Lever de Soleil (Est) */}
            <View style={[styles.horizonLottiePill, { backgroundColor: isDark ? 'rgba(6, 16, 28, 0.92)' : 'rgba(12, 30, 52, 0.92)', borderColor: theme.gold }]}>
              <LottieView
                source={SUNRISE_LOTTIE}
                autoPlay
                loop
                colorFilters={[
                  { keypath: 'Horizon', color: '#FFFFFF' },
                  { keypath: 'Horizon/**', color: '#FFFFFF' },
                ]}
                style={styles.horizonLottieAnim}
              />
              <Text style={[styles.horizonLottieText, { color: theme.goldLight }]}>
                {isRTL
                  ? `شرق · ${chartData.sunriseStr ? toArabicDigits(chartData.sunriseStr) : 'شروق'}`
                  : isEn
                  ? `E · ${chartData.sunriseStr || 'Rise'}`
                  : `E · ${chartData.sunriseStr || '06:12'}`}
              </Text>
            </View>

            {/* Cartouche Coucher de Soleil (Ouest) */}
            <View style={[styles.horizonLottiePill, { backgroundColor: isDark ? 'rgba(6, 16, 28, 0.92)' : 'rgba(12, 30, 52, 0.92)', borderColor: theme.gold }]}>
              <LottieView
                source={SUNSET_LOTTIE}
                autoPlay
                loop
                colorFilters={[
                  { keypath: 'Horizon', color: '#FFFFFF' },
                  { keypath: 'Horizon/**', color: '#FFFFFF' },
                ]}
                style={styles.horizonLottieAnim}
              />
              <Text style={[styles.horizonLottieText, { color: theme.goldLight }]}>
                {isRTL
                  ? `غرب · ${chartData.sunsetStr ? toArabicDigits(chartData.sunsetStr) : 'غروب'}`
                  : isEn
                  ? `W · ${chartData.sunsetStr || 'Set'}`
                  : `O · ${chartData.sunsetStr || '19:43'}`}
              </Text>
            </View>
          </View>
        </>
      )}

      {visualMode === 'altitude' && (
        <TaamudAltitudeChart
          data={chartData.altDay}
          title={
            perspective === 'makkah'
              ? (isRTL ? 'ارتفاع الشمس في مكة المكرمة (٢٤ ساعة)' : isEn ? 'SUN ALTITUDE IN MAKKAH (24H)' : 'HAUTEUR DU SOLEIL À LA MECQUE (24H)')
              : (isRTL ? `ارتفاع الشمس (${cityName || 'الموقع'})` : isEn ? `SUN ALTITUDE (${cityName?.toUpperCase() || 'LOCAL'})` : `HAUTEUR DU SOLEIL (${cityName?.toUpperCase() || 'POSITION LOCALE'})`)
          }
          timeZoneLabel={perspective === 'makkah' ? 'AST · UTC+3' : (isRTL ? `توقيت محلي (UTC${chartData.localOffset >= 0 ? '+' : ''}${Math.round(chartData.localOffset / 60)})` : `LOCAL · UTC${chartData.localOffset >= 0 ? '+' : ''}${Math.round(chartData.localOffset / 60)}`)}
          eventLabel={
            perspective === 'makkah'
              ? `${isRTL ? toArabicDigits(selectedEvent.makkahTimeStr) : selectedEvent.makkahTimeStr}${isRTL ? ' – ' : ' · '}${selectedEvent.kaabaSunAltitudeDms}`
              : `${isRTL ? toArabicDigits(selectedEvent.localTimeStr) : selectedEvent.localTimeStr}${isRTL ? ' – ' : ' · '}${isRTL ? toArabicDigits(selectedEvent.userSunAltitude.toFixed(1)) : selectedEvent.userSunAltitude.toFixed(1)}°`
          }
          sunriseLabel={isRTL ? 'شروق' : isEn ? 'Rise' : 'Lever'}
          sunsetLabel={isRTL ? 'غروب' : isEn ? 'Set' : 'Coucher'}
          zenithLabel={isRTL ? 'السمت ٩٠°' : isEn ? 'Zenith 90°' : 'Zénith 90°'}
          showZenithLine={perspective === 'makkah'}
          palette={chartPalette}
        />
      )}

      {visualMode === 'shadow' && (
        <TaamudShadowCompass
          sunAzimuth={selectedEvent.userSunAzimuth}
          sunAltitude={selectedEvent.userSunAltitude}
          qiblaBearing={selectedEvent.userQiblaBearing}
          isSunUp={selectedEvent.isSunUpAtUserLocation}
          cardinals={chartCardinals}
          legendSun={
            isRTL
              ? `الشمس: سمت ${toArabicDigits(selectedEvent.userSunAzimuth.toFixed(1))}° · ارتفاع ${toArabicDigits(selectedEvent.userSunAltitude.toFixed(1))}°`
              : isEn
              ? `Sun: az ${selectedEvent.userSunAzimuth.toFixed(1)}° · alt ${selectedEvent.userSunAltitude.toFixed(1)}°`
              : `Soleil : az ${selectedEvent.userSunAzimuth.toFixed(1)}° · alt ${selectedEvent.userSunAltitude.toFixed(1)}°`
          }
          legendShadow={
            isRTL
              ? `الظل: ${toArabicDigits(selectedEvent.userShadowBearing.toFixed(1))}° ➔ القبلة: ${toArabicDigits(selectedEvent.userQiblaBearing.toFixed(1))}°`
              : isEn
              ? `Shadow: ${selectedEvent.userShadowBearing.toFixed(1)}° ➔ Qibla: ${selectedEvent.userQiblaBearing.toFixed(1)}°`
              : `Ombre : ${selectedEvent.userShadowBearing.toFixed(1)}° ➔ Qibla : ${selectedEvent.userQiblaBearing.toFixed(1)}°`
          }
          belowHorizonText={
            isRTL
              ? 'الشمس تحت الأفق\nالظاهرة غير مرئية محلياً'
              : isEn
              ? 'Sun below horizon\nAlignment not locally visible'
              : "Soleil sous l'horizon\nAlignement non observable localement"
          }
          sunImage={SUN_IMG}
          palette={chartPalette}
        />
      )}

      {visualMode === 'zenith' && (
        <TaamudZenithGnomon
          shadowLabel={
            isRTL
              ? `الظل ≈ ${toArabicDigits((selectedEvent.shadowMmPerMeter < 0.05 ? '0' : selectedEvent.shadowMmPerMeter.toFixed(1)).replace('.', '٫'))} مم/م`
              : isEn
              ? `Shadow ≈ ${selectedEvent.shadowMmPerMeter < 0.05 ? '0' : selectedEvent.shadowMmPerMeter.toFixed(1)} mm/m`
              : `Ombre ≈ ${selectedEvent.shadowMmPerMeter < 0.05 ? '0' : selectedEvent.shadowMmPerMeter.toFixed(1)} mm par mètre de gnomon`
          }
          shadowMmPerMeter={selectedEvent.shadowMmPerMeter}
          zenithLabel={
            isRTL
              ? `الشمس على بعد ${kaabaZenithOffsetStr} من السمت التام (٩٠°)`
              : isEn
              ? `Sun at ${kaabaZenithOffsetStr} from perfect zenith (90°)`
              : `Soleil à ${kaabaZenithOffsetStr} du zénith parfait (90°)`
          }
          sunImage={SUN_IMG}
          kaabaImage={KAABA_CREAM_IMG}
          palette={chartPalette}
        />
      )}

      {visualMode === 'map' && (
        <TaamudVisibilityMap
          angularDistanceDeg={gcKaabaUser.angularDeg}
          bearingFromKaabaDeg={gcKaabaUser.bearingDeg}
          userLabel={
            isRTL
              ? `${cityName || 'الموقع'} – ${toArabicDigits(Math.round(gcKaabaUser.distanceKm))} كم`
              : isEn
              ? `${cityName || 'GPS Location'} · ${Math.round(gcKaabaUser.distanceKm).toLocaleString('en-US')} km`
              : `${cityName || 'Position GPS'} · ${Math.round(gcKaabaUser.distanceKm).toLocaleString('fr-FR')} km`
          }
          isSunUp={selectedEvent.isSunUpAtUserLocation}
          cardinals={chartCardinals}
          dayLabel={isRTL ? 'نهار (الشمس طالعة)' : isEn ? 'Day (Sun up)' : 'Jour (Soleil levé)'}
          nightLabel={isRTL ? 'ليل (الشمس غاربة)' : isEn ? 'Night (Sun down)' : 'Nuit (Soleil couché)'}
          terminatorLabel={isRTL ? 'خط الغلس (٩٠٫٨°)' : isEn ? 'Terminator (90.8°)' : 'Terminateur (90,8°)'}
          statusText={
            selectedEvent.isSunUpAtUserLocation
              ? (isRTL ? '✓ الظاهرة قابلة للرصد من موقعكم' : isEn ? '✓ Observable from your location' : '✓ Phénomène observable depuis votre position')
              : (isRTL ? '✕ الظاهرة غير قابلة للرصد (ليل محلي)' : isEn ? '✕ Not observable (local night)' : '✕ Phénomène non observable (nuit locale)')
          }
          kaabaImage={KAABA_CREAM_IMG}
          palette={chartPalette}
        />
      )}
    </View>

        {/* ── TÉLÉMÉTRIE & MÉTRIQUES SCIENTIFIQUES HAUTE LISIBILITÉ ── */}
        <View style={[styles.telemetryCard, { backgroundColor: theme.cardAlt, borderColor: theme.line }]}>
          {/* En-tête de section Télémétrie */}
          <View style={[styles.telemetryHeader, { borderBottomColor: theme.line }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="analytics-outline" size={14} color={theme.gold} style={isRTL ? { marginLeft: 6 } : { marginRight: 6 }} />
            <Text style={[styles.telemetryHeaderTitle, { color: theme.gold }]}>
              {isRTL
                ? 'بيانات التعامد الشمسي المباشرة'
                : isEn
                ? 'LIVE TA’ĀMUD TELEMETRY'
                : 'TÉLÉMÉTRIE DU TA’ĀMUD EN TEMPS RÉEL'}
            </Text>
          </View>

          {/* 1. Bandeau Horaires Synchronisés (Duo-Clock Instrument) */}
          <View style={[styles.duoClockRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.clockBox, { backgroundColor: theme.card, borderColor: theme.line }, isRTL && { alignItems: 'flex-end' }]}>
              <View style={[styles.inlineLabelRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="sunny" size={12} color={theme.gold} style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }} />
                <Text style={[styles.microLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'الزوال الشمسي (مكة)' : isEn ? 'CULMINATION (MAKKAH)' : 'CULMINATION (LA MECQUE)'}
                </Text>
              </View>
              <Text style={[styles.clockTimeMain, { color: theme.gold }]}>
                {isRTL ? toArabicDigits(selectedEvent.makkahTimeStr) : selectedEvent.makkahTimeStr}{' '}
                <Text style={[styles.clockTimeTz, { color: theme.textSecondary }]}>
                  {isRTL ? 'توقيت مكة' : 'AST'}
                </Text>
              </Text>
              <Text style={[styles.clockSubNote, { color: theme.textSecondary }]}>
                {isRTL ? 'الزوال فوق الكعبة المشرفة' : isEn ? 'Sacred zenith meridian' : 'Méridien zénithal sacré'}
              </Text>
            </View>

            <View style={[styles.clockBox, { backgroundColor: theme.card, borderColor: theme.line }, isRTL && { alignItems: 'flex-end' }]}>
              <View style={[styles.inlineLabelRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="time-outline" size={12} color={theme.textSecondary} style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }} />
                <Text style={[styles.microLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'التوقيت المحلي (GPS)' : isEn ? 'LOCAL TIME (GPS)' : 'HEURE LOCALE (GPS)'}
                </Text>
              </View>
              <Text style={[styles.clockTimeMain, { color: theme.textPrimary }]}>
                {isRTL ? toArabicDigits(selectedEvent.localTimeStr) : selectedEvent.localTimeStr}
              </Text>
              <Text style={[styles.clockSubNote, { color: theme.textSecondary }]}>
                {isRTL ? 'لحظة رصد الظل بالموقع' : isEn ? 'Ground shadow moment' : 'Instant de projection au sol'}
              </Text>
            </View>
          </View>

          {/* 2. Grille des Coordonnées Célestes (Hauteur & Déclinaison) */}
          <View style={[styles.metricsGridRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricTile, { backgroundColor: theme.card, borderColor: theme.line }, isRTL && { alignItems: 'flex-end' }]}>
              <View style={[styles.inlineLabelRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="compass-outline" size={11} color={theme.emerald} style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }} />
                <Text style={[styles.microLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'ارتفاع قرص الشمس' : isEn ? 'SUN ALTITUDE' : 'HAUTEUR DU SOLEIL'}
                </Text>
              </View>
              <Text style={[styles.metricValueLarge, { color: theme.emerald }]}>
                {perspective === 'makkah'
                  ? selectedEvent.kaabaSunAltitudeDms
                  : (isRTL ? `${toArabicDigits(chartData.sunAlt.toFixed(2))}°` : `${chartData.sunAlt.toFixed(2)}°`)}
              </Text>
              <Text style={[styles.metricSubInfo, { color: theme.textSecondary }]}>
                {perspective === 'makkah'
                  ? (isRTL ? 'سمت رأسي (٩٠°)' : isEn ? 'Absolute zenith (90°)' : 'Zénith absolu (90°)')
                  : (isRTL ? 'ظاهري مع الانكسار' : isEn ? 'Apparent with refraction' : 'Apparente avec réfraction')}
              </Text>
            </View>

            <View style={[styles.metricTile, { backgroundColor: theme.card, borderColor: theme.line }, isRTL && { alignItems: 'flex-end' }]}>
              <View style={[styles.inlineLabelRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="globe-outline" size={11} color={theme.gold} style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }} />
                <Text style={[styles.microLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'الميل الشمسي' : isEn ? 'SOLAR DECLINATION' : 'DÉCLINAISON SOLAIRE'}
                </Text>
              </View>
              <Text style={[styles.metricValueLarge, { color: theme.gold }]}>
                {selectedEvent.solarDeclinationDms}
              </Text>
              <Text style={[styles.metricSubInfo, { color: theme.textSecondary }]}>
                {isRTL ? 'عرض الكعبة المشرفة (٢١°٢٥\'ش)' : isEn ? 'Holy Kaaba Lat. (21°25\'N)' : 'Lat. Ste Kaaba (21°25\'N)'}
              </Text>
            </View>
          </View>

          {/* 3. Section Gnomonique & Alignement Sacré de la Qibla */}
          {perspective === 'makkah' ? (
            <View style={[styles.kaabaFullWidthTile, { backgroundColor: theme.card, borderColor: theme.line }]}>
              <View style={[styles.kaabaFullRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View
                  style={[
                    styles.gnomonIconWrap,
                    {
                      backgroundColor: isDark ? '#0f4d44' : '#00798e',
                      borderWidth: 1.5,
                      borderColor: isDark ? theme.gold : '#CFAE68',
                    },
                  ]}
                >
                  <Image source={KAABA_CREAM_IMG} style={{ width: 20, height: 20 }} resizeMode="contain" />
                </View>
                <View style={[styles.kaabaFullTextWrap, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.microLabel, { color: theme.gold }]}>
                    {isRTL ? 'المرجع الكوني للقبلة' : isEn ? 'UNIVERSAL QIBLA REFERENCE' : 'RÉFÉRENCE UNIVERSELLE DE LA QIBLA'}
                  </Text>
                  <Text style={[styles.gnomonValuePrimary, { color: theme.gold }]}>
                    {isRTL ? `ظل الشاخص ≈ ${kaabaShadowStr} · في الموقع (الكعبة المشرفة)` : isEn ? `Shadow ≈ ${kaabaShadowStr} · On site (Holy Kaaba)` : `Ombre ≈ ${kaabaShadowStr} · Sur place (Ste Kaaba)`}
                  </Text>
                  <Text style={[styles.gnomonSubDescr, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? 'الشمس تتعامد فوق الكعبة المشرفة تماماً (سمت ٩٠°). ينعدم الظل.'
                      : isEn
                      ? 'The Sun culminates directly over the Holy Kaaba (90° zenith). Shadow disappears.'
                      : 'Le Soleil culmine à la verticale exacte de la Ste Kaaba (90°). L’ombre s’annule.'}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.localGnomonContainer}>
              {/* Tuile 1 : Ombre physique du gnomon */}
              <View style={[styles.gnomonDetailCard, { borderColor: theme.line, backgroundColor: theme.card }]}>
                <View style={[styles.gnomonCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View
                    style={[
                      styles.miniBadgeCircle,
                      {
                        backgroundColor: isDark ? 'rgba(207, 174, 104, 0.18)' : 'rgba(177, 131, 54, 0.14)',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(207, 174, 104, 0.35)' : 'rgba(177, 131, 54, 0.30)',
                      },
                    ]}
                  >
                    <Ionicons name="sunny-outline" size={13} color={theme.gold} />
                  </View>
                  <Text style={[styles.microLabel, { color: theme.gold }]}>
                    {isRTL ? 'طول واتجاه الظل (شاخص ١ م)' : isEn ? 'PHYSICAL SHADOW (1 m GNOMON)' : 'OMBRE PHYSIQUE AU SOL (GNOMON 1 m)'}
                  </Text>
                </View>
                <View style={[styles.gnomonCardBody, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.gnomonValuePrimary, { color: theme.gold }]}>
                    {isFinite(chartData.shadowRatio)
                      ? (isRTL
                          ? `${toArabicDigits(Math.round(chartData.shadowMm))} مم / م  (${toArabicDigits(chartData.shadowRatio.toFixed(2))}×)`
                          : `${Math.round(chartData.shadowMm)} mm / m  (${chartData.shadowRatio.toFixed(2)}×)`)
                      : (isRTL ? 'الشمس تحت الأفق' : isEn ? 'Night (Sun below horizon)' : 'Nuit (Soleil couché)')}
                  </Text>
                  <Text style={[styles.gnomonSubDescr, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isFinite(chartData.shadowRatio)
                      ? (isRTL
                          ? `اتجاه الظل على الأرض : سمت ${toArabicDigits(selectedEvent.userShadowBearing)}°`
                          : isEn
                          ? `Ground shadow direction: azimuth ${selectedEvent.userShadowBearing}°`
                          : `Direction de l’ombre au sol : azimut ${selectedEvent.userShadowBearing}°`)
                      : (isRTL ? 'لا يمكن قياس الظل ليلاً' : isEn ? 'No direct shadow at night' : 'Pas d’ombre directe durant la nuit')}
                  </Text>
                </View>
              </View>

              {/* Tuile 2 : Alignement direct vers la Qibla */}
              <View style={[styles.gnomonDetailCard, { borderColor: 'rgba(16, 185, 129, 0.35)', backgroundColor: theme.card }]}>
                <View style={[styles.gnomonCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.miniBadgeCircle, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                    <Ionicons name="compass" size={13} color={theme.emerald} />
                  </View>
                  <Text style={[styles.microLabel, { color: theme.emerald }]}>
                    {isRTL ? 'الاتجاه المقدس للقبلة' : isEn ? 'SACRED QIBLA ALIGNMENT' : 'ALIGNEMENT SACRÉ DE LA QIBLA'}
                  </Text>
                </View>
                <View style={[styles.gnomonCardBody, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.gnomonValuePrimary, { color: theme.emerald }]}>
                    {isRTL
                      ? `اتجاه الكعبة المشرفة : ${toArabicDigits(selectedEvent.userQiblaBearing)}°`
                      : isEn
                      ? `Holy Kaaba Axis: ${selectedEvent.userQiblaBearing}°`
                      : `Axe Ste Kaaba : ${selectedEvent.userQiblaBearing}°`}
                  </Text>
                  <Text style={[styles.gnomonSubDescr, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
                    {isRTL
                      ? `عكس محور الظل تماماً (${toArabicDigits(selectedEvent.userShadowBearing)}° - ١٨٠° = ${toArabicDigits(selectedEvent.userQiblaBearing)}°)`
                      : isEn
                      ? `Strictly opposite to the shadow axis (${selectedEvent.userShadowBearing}° − 180° = ${selectedEvent.userQiblaBearing}°)`
                      : `Strictement opposé à l’axe de l’ombre (${selectedEvent.userShadowBearing}° − 180° = ${selectedEvent.userQiblaBearing}°)`}
                  </Text>
                </View>
              </View>

              {/* Tuile 3 : Règle pratique visuelle (Callout) */}
              <View style={[styles.ruleCalloutBox, { backgroundColor: theme.badgeBg, borderColor: theme.borderGold }, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="bulb-outline" size={16} color="#F2E7D2" />
                <Text style={[styles.ruleCalloutText, { color: '#F2E7D2' }, isRTL && { textAlign: 'right' }]}>
                  {isRTL
                    ? 'القاعدة العملية: قف بحيث يكون ظلك خلفك تماماً (أو انظر في اتجاه قرص الشمس بحذر) لتستقبل الكعبة المشرفة مباشرة.'
                    : isEn
                    ? 'Golden Rule: Turn your back to the stick shadow (or cautiously face the Sun) to align precisely with the Holy Kaaba.'
                    : 'Règle d’or : Tournez le dos à l’ombre de la tige (ou faites face au Soleil) pour être orienté exactement vers la Ste Kaaba.'}
                </Text>
              </View>
            </View>
          )}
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
        language={language}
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
  visualModeContainer: {
    marginTop: 8,
    marginBottom: 8,
  },
  visualModeScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  visualModePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 14,
    borderWidth: 1,
    gap: 5,
  },
  visualModePillActive: {
    borderWidth: 1.5,
  },
  visualModePillText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  canvasBox: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  horizonLottieRow: {
    position: 'absolute',
    top: 211,
    left: 6,
    right: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  horizonLottiePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  horizonLottieAnim: {
    width: 20,
    height: 20,
  },
  horizonLottieText: {
    fontSize: 9,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  telemetryCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  telemetryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  telemetryHeaderTitle: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  duoClockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clockBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  inlineLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  microLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  clockTimeMain: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  clockTimeTz: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  clockSubNote: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 2,
  },
  metricsGridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricTile: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  metricValueLarge: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
    marginBottom: 1,
  },
  metricSubInfo: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  kaabaFullWidthTile: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  kaabaFullRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  gnomonIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kaabaFullTextWrap: {
    flex: 1,
  },
  localGnomonContainer: {
    gap: 8,
  },
  gnomonDetailCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
  },
  gnomonCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  miniBadgeCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gnomonCardBody: {
    marginTop: 2,
  },
  gnomonValuePrimary: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginBottom: 2,
  },
  gnomonSubDescr: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    lineHeight: 14,
  },
  ruleCalloutBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  ruleCalloutText: {
    flex: 1,
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    lineHeight: 14.5,
  },
});
