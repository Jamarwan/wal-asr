import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import * as Astronomy from 'astronomy-engine';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getSunAstronomicalData, formatDMS } from '../lib/astronomyMetrics';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { AstroLottie } from './AstroLottie';
import { GoldBorderCard } from './GoldBorderCard';
import { VisibleCelestialBodiesCard } from './VisibleCelestialBodiesCard';
import { JplHorizonsSolarCard } from './JplHorizonsSolarCard';
import { CesiumGlobeCard } from './CesiumGlobeCard';
import { CelestialSphereCard } from './CelestialSphereCard';
import { ZumarVerseCard } from './ZumarVerseCard';
import {
  SupportedLanguage,
  toArabicDigits,
  getTranslation,
  getZodiacName,
  formatDmsString,
  formatDayLength,
  formatRelativeDay,
  formatArcLabel,
  formatArcCenterStatus,
} from '../lib/i18n/translations';
import {
  getApparentAltitude,
  getAtmosphericRefraction,
  calculateOpticalAirmass,
  calculateAtmosphericExtinction,
} from '../lib/astronomyPhysics';
import { CurrentWeather } from '../lib/weatherService';
import {
  getNasaSolarData,
  getInitialNasaSolarData,
  NasaSolarPayload,
  calculateSolarParallacticAngle,
  getSolarPPositionAngle,
  NASA_SDO_URLS,
} from '../lib/nasaSolarService';

const SUN_IMAGE = require('../assets/sun_real.png');
const EARTH_DEFAULT_IMAGE = require('../assets/celestial/earth.png');
const SUN_ICON = require('../assets/celestial/sun.png');
const EARTH_ICON = require('../assets/celestial/earth.png');

interface Props {
  lat: number;
  lon: number;
  language?: SupportedLanguage;
  weather?: CurrentWeather;
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
}

type CelestialViewMode = 'sun' | 'dscovr';
type SdoChannel = 'hd' | 'hmiic' | 'aia171';

const MONTHS_SHORT_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_SHORT_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

/**
 * Formate la date et l'heure UTC d'un cliché satellite NASA DSCOVR / EPIC
 * Ex: "2026-10-08 21:40:12" -> "8 oct. 2026 · 21:40 UTC"
 */
function formatEpicDateTime(dateStr?: string, language: SupportedLanguage = 'fr'): string {
  if (!dateStr) {
    return language === 'ar' ? 'الوقت الفعلي' : language === 'en' ? 'Real-time' : 'Temps réel';
  }
  try {
    const cleanStr = dateStr.replace(' ', 'T');
    const isoStr = cleanStr.endsWith('Z') ? cleanStr : cleanStr + 'Z';
    const d = new Date(isoStr);
    if (!isNaN(d.getTime())) {
      const day = d.getUTCDate();
      const monthIdx = d.getUTCMonth();
      const year = d.getUTCFullYear();
      const hh = String(d.getUTCHours()).padStart(2, '0');
      const mm = String(d.getUTCMinutes()).padStart(2, '0');

      let monthName = '';
      if (language === 'ar') {
        monthName = MONTHS_SHORT_AR[monthIdx] || '';
      } else if (language === 'en') {
        monthName = MONTHS_SHORT_EN[monthIdx] || '';
      } else {
        monthName = MONTHS_SHORT_FR[monthIdx] || '';
      }

      let res = `${day} ${monthName} ${year} · ${hh}:${mm} UTC`;
      if (language === 'ar') {
        res = toArabicDigits(res);
      }
      return res;
    }
  } catch {
    // fallback
  }

  const parts = dateStr.split(' ');
  const ymd = parts[0] || '';
  const hm = (parts[1] || '').slice(0, 5);
  const fallback = `${ymd} · ${hm} UTC`;
  return language === 'ar' ? toArabicDigits(fallback) : fallback;
}

export const SunDetailView: React.FC<Props> = ({
  lat,
  lon,
  language = 'fr',
  weather,
  onOpenQuranToAyah,
  onPlayAyah,
}) => {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;
  const [now, setNow] = useState(new Date());

  // Modes d'observation céleste : Vue directe du Soleil vs Vue inverse Terre (DSCOVR/EPIC)
  const [viewMode, setViewMode] = useState<CelestialViewMode>('sun');
  const [sdoChannel, setSdoChannel] = useState<SdoChannel>('hd');
  const [nasaData, setNasaData] = useState<NasaSolarPayload>(getInitialNasaSolarData);
  const [selectedFrameIndex, setSelectedFrameIndex] = useState<number>(() => {
    const init = getInitialNasaSolarData();
    return Math.max(0, init.frames.length - 1);
  });
  const [imageError, setImageError] = useState<boolean>(false);
  const [earthImageError, setEarthImageError] = useState<boolean>(false);
  const [earthLoading, setEarthLoading] = useState<boolean>(false);

  // Chargement ultra-rapide en tâche de fond (SWR: 0ms cache immédiat)
  useEffect(() => {
    let mounted = true;
    const loadData = (force = false) => {
      getNasaSolarData(force).then((data) => {
        if (mounted && data) {
          setNasaData(data);
          if (data.frames.length > 0) {
            setSelectedFrameIndex((prev) => Math.min(prev, data.frames.length - 1));
          }
        }
      });
    };

    loadData();
    const interval = setInterval(() => loadData(true), 15 * 60 * 1000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // Real-time ticking every second for celestial observatory precision
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const sun = getSunAstronomicalData(lat, lon, now);

  // Calcul astronomique haute précision de l'angle parallactique (q)
  const observer = new Astronomy.Observer(lat, lon, 0);
  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, now, observer, true, true);
  const parallacticAngle = calculateSolarParallacticAngle(
    lat,
    sunEq.dec,
    sun.hourAngleHours
  );
  // Angle de position P du pôle de rotation solaire (Meeus chap. 29)
  const solarPAngle = getSolarPPositionAngle(now);

  // Orientation apparente par rapport au zénith local :
  // - Images spatiales SDO réelles (HMI / AIA) : pôle solaire d'origine en haut -> rotation (q - P)
  // - Illustration composite HD : rotation de l'angle parallactique q seul
  const isRealSdoChannel = sdoChannel === 'hmiic' || sdoChannel === 'aia171';
  const effectiveDiscRotation = isRealSdoChannel
    ? parallacticAngle - solarPAngle
    : parallacticAngle;
  const isSunBelowHorizon = sun.altitudeDeg < -0.833;

  const frames = nasaData?.frames || [];
  const currentFrame = frames.length > 0 ? frames[Math.min(selectedFrameIndex, frames.length - 1)] : null;

  // Optique et physique atmosphérique de précision (Bennett 1982, Hardie 1962, CAMS)
  const apparentAlt = getApparentAltitude(
    sun.altitudeDeg,
    weather?.surfacePressureHpa,
    weather?.tempC
  );
  const refractionArcmin = getAtmosphericRefraction(
    sun.altitudeDeg,
    weather?.surfacePressureHpa,
    weather?.tempC
  ) ?? 0;
  const airmass = calculateOpticalAirmass(Math.max(0.1, apparentAlt)) ?? 1.0;
  const aod = weather?.aerosolOpticalDepth ?? 0.15;
  const extinction = calculateAtmosphericExtinction(
    Math.max(0.1, apparentAlt),
    aod
  );
  const extinctionMag = extinction?.totalExtinctionMag ?? 0.2;
  const refractionDms = `+${Math.floor(refractionArcmin)}'${String(Math.round((refractionArcmin % 1) * 60)).padStart(2, '0')}"`;
  const apparentAltDms = formatDMS(apparentAlt);

  return (
    <View style={styles.container}>
      {/* Main Celestial Card */}
      <View style={styles.mainCard}>
        {/* Card Title & NASA Switcher */}
        <View style={[styles.cardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.cardHeaderTitle, { color: theme.textSecondary }]}>
            {language === 'ar' ? 'مرصد الشمس والأرض' : language === 'en' ? 'SOLAR & EARTH OBSERVATORY' : 'OBSERVATOIRE SOLAIRE & TERRE'}
          </Text>
        </View>

        {/* ======================================================== */}
        {/* SÉLECTEUR HAUT DE GAMME : VUE DU SOLEIL vs VUE INVERSE   */}
        {/* ======================================================== */}
        <View
          style={[
            styles.modeSelectorContainer,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
              borderColor: isDark ? theme.cardBorder : 'rgba(0,0,0,0.1)',
            },
          ]}
        >
          {/* Option 1 : Vue directe du Soleil */}
          <TouchableOpacity
            style={[
              styles.modeTabButton,
              viewMode === 'sun' && [
                styles.modeTabButtonActive,
                { backgroundColor: isDark ? theme.cardAlt : '#FFFFFF', borderColor: theme.gold },
              ],
            ]}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setViewMode('sun');
            }}
            activeOpacity={0.8}
          >
            <View style={[styles.modeTabContent, isRTL && { flexDirection: 'row-reverse' }]}>
              <Image source={SUN_ICON} style={styles.modeTabIcon} resizeMode="contain" />
              <Text
                style={[
                  styles.modeTabText,
                  { color: viewMode === 'sun' ? theme.gold : theme.textMuted },
                  viewMode === 'sun' && styles.modeTabTextBold,
                ]}
                numberOfLines={1}
              >
                {language === 'ar' ? 'الشمس (مباشر)' : language === 'en' ? 'Sun (Direct)' : 'Soleil (Direct)'}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Option 2 : Vue inverse — La Terre vue du Soleil (DSCOVR / EPIC) */}
          <TouchableOpacity
            style={[
              styles.modeTabButton,
              viewMode === 'dscovr' && [
                styles.modeTabButtonActive,
                { backgroundColor: isDark ? theme.cardAlt : '#FFFFFF', borderColor: theme.emerald },
              ],
            ]}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setEarthImageError(false);
              setViewMode('dscovr');
            }}
            activeOpacity={0.8}
          >
            <View style={[styles.modeTabContent, isRTL && { flexDirection: 'row-reverse' }]}>
              <Image source={EARTH_ICON} style={styles.modeTabIcon} resizeMode="contain" />
              <Text
                style={[
                  styles.modeTabText,
                  { color: viewMode === 'dscovr' ? theme.emerald : theme.textMuted },
                  viewMode === 'dscovr' && styles.modeTabTextBold,
                ]}
                numberOfLines={1}
              >
                {language === 'ar' ? 'الأرض من الشمس' : language === 'en' ? 'Earth from Sun' : 'Terre vue du Soleil'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ======================================================== */}
        {/* CARTE SPATIALE PRINCIPALE : FOND NOIR PUR (#000000)      */}
        {/* ======================================================== */}
        <View
          style={[
            styles.sunSpaceCard,
            {
              borderColor: isDark ? theme.cardBorder : 'rgba(0, 0, 0, 0.12)',
            },
          ]}
        >
          {/* Overlays d'informations astronomiques en haut de la photo */}
          <View style={styles.cardTopOverlay}>
            {/* Badge Source NASA ou Composite HD */}
            <View style={styles.badgePill}>
              <View
                style={[
                  styles.badgeDot,
                  {
                    backgroundColor:
                      viewMode === 'sun'
                        ? sdoChannel === 'hd'
                          ? theme.gold
                          : imageError
                          ? '#F87171'
                          : '#4ADE80'
                        : theme.emerald,
                  },
                ]}
              />
              <Text style={styles.badgePillText}>
                {viewMode === 'sun'
                  ? (sdoChannel === 'hd'
                    ? (language === 'ar' ? 'نموذج HD' : 'Composite HD')
                    : imageError
                    ? (language === 'ar' ? 'SDO (محلي)' : language === 'en' ? 'SDO (Offline)' : 'SDO (Hors ligne)')
                    : 'NASA SDO · Direct')
                  : 'NASA DSCOVR · L1'}
              </Text>
            </View>

            {/* Métrique d'orientation ou d'horodatage */}
            <View style={styles.badgePill}>
              <Text style={styles.badgePillSub} numberOfLines={1}>
                {viewMode === 'sun'
                  ? (isSunBelowHorizon
                    ? `${language === 'ar' ? 'تحت الأفق · ' : language === 'en' ? 'Below horiz. · ' : 'Couché · '}${language === 'ar' ? 'الميل ' : language === 'en' ? 'Tilt ' : 'Déversement '}${effectiveDiscRotation >= 0 ? '+' : ''}${language === 'ar' ? toArabicDigits(effectiveDiscRotation.toFixed(1)) : effectiveDiscRotation.toFixed(1)}°`
                    : `${language === 'ar' ? 'الميل : ' : language === 'en' ? 'Tilt: ' : 'Déversement : '}${effectiveDiscRotation >= 0 ? '+' : ''}${language === 'ar' ? toArabicDigits(effectiveDiscRotation.toFixed(1)) : effectiveDiscRotation.toFixed(1)}°`)
                  : currentFrame
                  ? formatEpicDateTime(currentFrame.date, language)
                  : language === 'ar'
                  ? 'الوقت الفعلي'
                  : language === 'en'
                  ? 'Real-time'
                  : 'Temps réel'}
              </Text>
            </View>
          </View>

          {/* CORPS : RENDU DU DISQUE CÉLESTE */}
          {viewMode === 'sun' ? (
            /* 1. VUE DU SOLEIL (Incliné dynamiquement selon l'axe héliographique et le zénith local) */
            <View style={styles.celestialImageWrapper}>
              <Image
                source={
                  sdoChannel === 'hmiic' && !imageError
                    ? { uri: NASA_SDO_URLS.continuum }
                    : sdoChannel === 'aia171' && !imageError
                    ? { uri: NASA_SDO_URLS.aia171 }
                    : SUN_IMAGE
                }
                onError={() => setImageError(true)}
                style={[
                  styles.sunPhoto,
                  {
                    transform: [{ rotate: `${effectiveDiscRotation.toFixed(2)}deg` }],
                    opacity: isSunBelowHorizon ? 0.6 : 1,
                  },
                ]}
                resizeMode="contain"
              />
            </View>
          ) : (
            /* 2. VUE INVERSE : LA TERRE VUE DU SOLEIL (DSCOVR / EPIC) */
            <View style={styles.celestialImageWrapper}>
              <Image
                key={`earth-${currentFrame?.identifier || selectedFrameIndex}`}
                source={
                  earthImageError || !currentFrame
                    ? EARTH_DEFAULT_IMAGE
                    : currentFrame.hdUrl
                    ? { uri: currentFrame.hdUrl }
                    : currentFrame.thumbUrl
                    ? { uri: currentFrame.thumbUrl }
                    : EARTH_DEFAULT_IMAGE
                }
                onLoadStart={() => setEarthLoading(true)}
                onLoadEnd={() => setEarthLoading(false)}
                onError={() => {
                  setEarthImageError(true);
                  setEarthLoading(false);
                }}
                style={styles.earthPhoto}
                resizeMode="contain"
              />
              {earthLoading && (
                <View style={styles.imageLoadingOverlay}>
                  <ActivityIndicator size="small" color="#00D1B2" />
                </View>
              )}
            </View>
          )}

          {/* Overlays / Sélecteurs en bas du conteneur noir */}
          {viewMode === 'sun' ? (
            <>
              {/* Canaux SDO pour le Soleil */}
              <View style={styles.channelRow}>
                <TouchableOpacity
                  style={[styles.channelChip, sdoChannel === 'hd' && styles.channelChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSdoChannel('hd');
                    setImageError(false);
                  }}
                >
                  <Text style={[styles.channelChipText, sdoChannel === 'hd' && styles.channelChipTextActive]}>
                    HD
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.channelChip, sdoChannel === 'hmiic' && styles.channelChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSdoChannel('hmiic');
                    setImageError(false);
                  }}
                >
                  <Text style={[styles.channelChipText, sdoChannel === 'hmiic' && styles.channelChipTextActive]}>
                    Taches (HMI)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.channelChip, sdoChannel === 'aia171' && styles.channelChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSdoChannel('aia171');
                    setImageError(false);
                  }}
                >
                  <Text style={[styles.channelChipText, sdoChannel === 'aia171' && styles.channelChipTextActive]}>
                    Couronne 171Å
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Légende astrophysique contextuelle sous le sélecteur SDO */}
              <View style={styles.channelDescriptionBox}>
                <Text style={styles.channelDescriptionText}>
                  {sdoChannel === 'hmiic'
                    ? (language === 'ar'
                      ? '🔬 الغلاف الضوئي (NASA SDO) : النقاط الداكنة هي البقع الشمسية الحقيقية (حقول مغناطيسية قوية). كل نقطة قد تفوق حجم كوكب الأرض.'
                      : language === 'en'
                      ? '🔬 NASA SDO Photosphere: Dark specks are actual sunspots (intense magnetic flux). Each spot can exceed the size of planet Earth.'
                      : '🔬 Photosphère NASA SDO : Les points sombres sont les taches solaires réelles (champs magnétiques intenses). Chaque point peut dépasser la taille de la Terre.')
                    : sdoChannel === 'aia171'
                    ? (language === 'ar'
                      ? '⚡ الإكليل الشمسي (171Å) : بلازما فائقة الحرارة (مليون درجة) وحلقات مغناطيسية متوهجة.'
                      : language === 'en'
                      ? '⚡ Solar Corona (171Å): Ultra-hot plasma loops (1 million degrees) and magnetic field lines.'
                      : '⚡ Couronne solaire (171Å) : Boucles de plasma à 1 million de degrés et lignes de champ magnétique.')
                    : (language === 'ar'
                      ? '☀️ رسم عالي الدقة للقرص الشمسي والنشاط السطحي.'
                      : language === 'en'
                      ? '☀️ High-definition composite view of the solar disc.'
                      : '☀️ Vue composite haute définition du disque solaire.')}
                </Text>
              </View>
            </>
          ) : (
            /* Bandeau d'information et timeline pour la Terre (DSCOVR) */
            <View style={styles.epicFooterContainer}>
              {currentFrame && (
                <Text style={styles.epicSubsolarLabel} numberOfLines={1}>
                  Zénith solaire : {Math.abs(currentFrame.lat).toFixed(1)}°{currentFrame.lat >= 0 ? 'N' : 'S'},{' '}
                  {Math.abs(currentFrame.lon).toFixed(1)}°{currentFrame.lon >= 0 ? 'E' : 'W'} · {currentFrame.region}
                </Text>
              )}

              {/* Stepper temporel interactif (faire tourner la Terre vue du Soleil) */}
              {frames.length > 1 && (
                <View style={styles.epicTimelineRow}>
                  <TouchableOpacity
                    style={styles.epicStepButton}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setEarthImageError(false);
                      setSelectedFrameIndex((prev) => Math.max(0, prev - 1));
                    }}
                    disabled={selectedFrameIndex === 0}
                  >
                    <Text style={[styles.epicStepButtonText, selectedFrameIndex === 0 && { opacity: 0.3 }]}>
                      ◀
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.epicTimelineIndicator}>
                    Image {selectedFrameIndex + 1} / {frames.length}
                  </Text>

                  <TouchableOpacity
                    style={styles.epicStepButton}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setEarthImageError(false);
                      setSelectedFrameIndex((prev) => Math.min(frames.length - 1, prev + 1));
                    }}
                    disabled={selectedFrameIndex >= frames.length - 1}
                  >
                    <Text
                      style={[
                        styles.epicStepButtonText,
                        selectedFrameIndex >= frames.length - 1 && { opacity: 0.3 },
                      ]}
                    >
                      ▶
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Fiche d'astrophysique de la vue inverse (Quand DSCOVR est sélectionné) */}
        {viewMode === 'dscovr' && currentFrame && (
          <View style={styles.metricsGrid}>
            <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.metricCell,
                  { backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.04)' },
                  isRTL && { alignItems: 'flex-end' },
                ]}
              >
                <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'موقع المرصد' : 'Position Observatoire'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emerald }]}>
                  Lagrange L1 (1.5M km)
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  Équilibre gravitationnel Terre-Soleil
                </Text>
              </View>

              <View
                style={[
                  styles.metricCell,
                  { backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.04)' },
                  isRTL && { alignItems: 'flex-end' },
                ]}
              >
                <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'إضاءة الأرض' : 'Phase terrestre'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.gold }]}>
                  {isRTL ? 'قرص مضاء (L1)' : 'Disque diurne (L1)'}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {isRTL ? 'وجه الأرض المضاء بنور الشمس' : 'Face diurne vue du satellite'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Dynamic Trajectory Arc: Follows Lever-Coucher logic & Day arch / Night dip */}
        <CelestialTrajectoryArc
          type="sun"
          isUp={sun.arc.isUp}
          startLabel={formatArcLabel(sun.arc.startLabel, language)}
          startTime={isRTL ? toArabicDigits(sun.arc.startTimeStr) : sun.arc.startTimeStr}
          startSub={formatRelativeDay(sun.arc.startSub, language)}
          startIcon={
            <AstroLottie
              name={sun.arc.startLabel === 'Lev' ? 'sunrise' : 'sunset'}
              size={34}
              isDark={isDark}
            />
          }
          endLabel={formatArcLabel(sun.arc.endLabel, language)}
          endTime={isRTL ? toArabicDigits(sun.arc.endTimeStr) : sun.arc.endTimeStr}
          endSub={formatRelativeDay(sun.arc.endSub, language)}
          endIcon={
            <AstroLottie
              name={sun.arc.endLabel === 'Couch' ? 'sunset' : 'sunrise'}
              size={34}
              isDark={isDark}
            />
          }
          progressRatio={sun.arc.progressRatio}
          centerStatusText={formatArcCenterStatus(sun.arc.isUp, language)}
          centerStatusIcon={sun.arc.isUp ? 'eye' : 'eye-off'}
          accentColor={theme.gold}
          isRTL={isRTL}
        />

        {/* 3 Quick Ephemeris Metrics Row with Animated Lotties (Lever, Zénith, Coucher) */}
        <View style={[styles.quickEphemerisRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Lever */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.cardAlt}
            style={{ flex: 1 }}
            contentStyle={styles.quickMetricCardContent}
          >
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الشروق' : language === 'en' ? 'Rise' : 'Lever'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(sun.riseStr) : sun.riseStr}</Text>
          </GoldBorderCard>

          {/* Zénith (Midi Solaire) */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.cardAlt}
            style={{ flex: 1 }}
            contentStyle={styles.quickMetricCardContent}
          >
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزوال' : language === 'en' ? 'Zenith' : 'Zénith'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(sun.transitStr) : sun.transitStr}</Text>
          </GoldBorderCard>

          {/* Coucher */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.cardAlt}
            style={{ flex: 1 }}
            contentStyle={styles.quickMetricCardContent}
          >
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الغروب' : language === 'en' ? 'Set' : 'Coucher'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(sun.setStr) : sun.setStr}</Text>
          </GoldBorderCard>
        </View>

        {/* 2-Column Astronomical Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'الارتفاع' : language === 'en' ? 'Altitude' : 'Altitude'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{isRTL ? formatDmsString(sun.altitudeDms, true) : sun.altitudeDms}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'السمت' : language === 'en' ? 'Azimuth' : 'Azimut'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{isRTL ? formatDmsString(sun.azimuthDms, true) : sun.azimuthDms}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'الزاوية الساعية' : language === 'en' ? 'Hour Angle' : 'Angle horaire'}</Text>
              <Text
                style={[styles.metricVal, { color: theme.emerald }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {isRTL ? formatDmsString(sun.hourAngleStr, true) : sun.hourAngleStr}
              </Text>
            </View>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'البرج' : language === 'en' ? 'Zodiac' : 'Zodiaque'}</Text>
              <Text style={[styles.metricVal, { color: theme.emeraldLight }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{getZodiacName(sun.zodiac, language)}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'طول النهار' : language === 'en' ? 'Day Length' : 'Durée du jour'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{formatDayLength(sun.dayLengthStr, language)}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>{isRTL ? 'المسافة' : language === 'en' ? 'Distance' : 'Distance'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {isRTL
                  ? `${toArabicDigits(sun.distanceAU.replace(' UA', '').replace(',', '٫'))} و.ف`
                  : language === 'en'
                  ? sun.distanceAU.replace(' UA', ' AU').replace(',', '.')
                  : sun.distanceAU}
              </Text>
            </View>
          </View>
        </View>

        {/* Crépuscules Card: Civil, Nautique, Astronomique (Aube & Crépuscule du soir) */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={{ width: '100%', marginTop: 14 }}
          contentStyle={styles.twilightCardContent}
        >
          <View style={[styles.twilightHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[{ flexDirection: 'row', alignItems: 'center' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.twilightTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'أطوار الشفق' : language === 'en' ? 'TWILIGHTS' : 'CRÉPUSCULES'}
              </Text>
            </View>
          </View>

          {/* 2 Columns: Aube (Matin) & Crépuscule (Soir) */}
          <View style={[styles.twilightColumnsRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {/* Colonne Matin */}
            <View style={styles.twilightCol}>
              <View style={[styles.twilightColHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightColTitle, { color: isDark ? theme.gold : '#8A5700' }]}>
                  {isRTL ? 'الفجر (صباحاً)' : language === 'en' ? 'Dawn (Morning)' : 'Aube (Matin)'}
                </Text>
              </View>

              <View style={[styles.twilightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'فلكي (\u200E-١٨°)' : language === 'en' ? 'Astronomical (-18°)' : 'Astronomique (-18°)'}
                </Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {isRTL ? toArabicDigits(sun.twilights.morning.astronomical) : sun.twilights.morning.astronomical}
                </Text>
              </View>

              <View style={[styles.twilightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'بحري (\u200E-١٢°)' : language === 'en' ? 'Nautical (-12°)' : 'Nautique (-12°)'}
                </Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {isRTL ? toArabicDigits(sun.twilights.morning.nautical) : sun.twilights.morning.nautical}
                </Text>
              </View>

              <View style={[styles.twilightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'مدني (\u200E-٦°)' : language === 'en' ? 'Civil (-6°)' : 'Civil (-6°)'}
                </Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {isRTL ? toArabicDigits(sun.twilights.morning.civil) : sun.twilights.morning.civil}
                </Text>
              </View>

              <View
                style={[
                  styles.twilightRowHighlight,
                  {
                    backgroundColor: isDark ? theme.emeraldMuted : theme.emeraldTint,
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(70, 160, 129, 0.35)' : theme.emeraldMuted,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <Text style={[styles.twilightRowLabelHighlight, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {isRTL ? 'شروق (٠°)' : language === 'en' ? 'Rise (0°)' : 'Lever (0°)'}
                </Text>
                <Text style={[styles.twilightRowValueHighlight, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                  {isRTL ? toArabicDigits(sun.twilights.morning.sunrise) : sun.twilights.morning.sunrise}
                </Text>
              </View>
            </View>

            {/* Séparateur vertical */}
            <View style={[styles.twilightColDivider, { backgroundColor: theme.cardBorder }]} />

            {/* Colonne Soir */}
            <View style={styles.twilightCol}>
              <View style={[styles.twilightColHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightColTitle, { color: theme.cyan }]}>
                  {isRTL ? 'الغسق (مساءً)' : language === 'en' ? 'Dusk (Evening)' : 'Crépuscule (Soir)'}
                </Text>
              </View>

              <View
                style={[
                  styles.twilightRowHighlight,
                  {
                    backgroundColor: isDark ? 'rgba(207, 174, 104, 0.16)' : 'rgba(207, 174, 104, 0.15)',
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(207, 174, 104, 0.35)' : 'rgba(180, 130, 40, 0.30)',
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <Text style={[styles.twilightRowLabelHighlight, { color: isDark ? theme.gold : '#8A5700' }]}>
                  {isRTL ? 'غروب (٠°)' : language === 'en' ? 'Set (0°)' : 'Coucher (0°)'}
                </Text>
                <Text style={[styles.twilightRowValueHighlight, { color: isDark ? theme.gold : '#8A5700' }]}>
                  {isRTL ? toArabicDigits(sun.twilights.evening.sunset) : sun.twilights.evening.sunset}
                </Text>
              </View>

              <View style={[styles.twilightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'مدني (\u200E-٦°)' : language === 'en' ? 'Civil (-6°)' : 'Civil (-6°)'}
                </Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {isRTL ? toArabicDigits(sun.twilights.evening.civil) : sun.twilights.evening.civil}
                </Text>
              </View>

              <View style={[styles.twilightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'بحري (\u200E-١٢°)' : language === 'en' ? 'Nautical (-12°)' : 'Nautique (-12°)'}
                </Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {isRTL ? toArabicDigits(sun.twilights.evening.nautical) : sun.twilights.evening.nautical}
                </Text>
              </View>

              <View style={[styles.twilightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'فلكي (\u200E-١٨°)' : language === 'en' ? 'Astronomical (-18°)' : 'Astronomique (-18°)'}
                </Text>
                <Text style={[styles.twilightRowValue, { color: theme.textPrimary }]}>
                  {isRTL ? toArabicDigits(sun.twilights.evening.astronomical) : sun.twilights.evening.astronomical}
                </Text>
              </View>
            </View>
          </View>
        </GoldBorderCard>

        {/* Instrumentation scientifique : Éphémérides Solaires JPL Horizons (NASA DE440) */}
        <JplHorizonsSolarCard
          lat={lat}
          lon={lon}
          cityName={weather?.cityName || 'Ma Ville'}
          language={language}
          now={now}
        />

        {/* Physique & Optique Atmosphérique Card (Bennett 1982, Hardie 1962, CAMS) */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={{ width: '100%', marginTop: 14 }}
          contentStyle={{ padding: 14 }}
        >
          <View style={[styles.cardHeaderSmall, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.twilightTitle, { color: theme.textSecondary }]}>
              {isRTL ? 'الفيزياء والبصريات الجوية' : language === 'en' ? 'ATMOSPHERIC OPTICS & PHYSICS' : 'PHYSIQUE & OPTIQUE ATMOSPHÉRIQUE'}
            </Text>
          </View>

          <View style={styles.metricsGrid}>
            {/* Row 1: Altitude Apparente (Réfractée) & Masse d'air */}
            <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.metricCell, { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' }, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {isRTL ? 'الارتفاع الظاهري (انكسار)' : language === 'en' ? 'Apparent Alt. (Refracted)' : 'Altitude Apparente'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.cyan }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {isRTL ? formatDmsString(apparentAltDms, true) : apparentAltDms}
                </Text>
                <Text style={[styles.metricSub, { color: isDark ? theme.emeraldLight : '#006272' }]}>
                  {isRTL ? `انكسار : ${toArabicDigits(refractionDms)}` : `Réfraction : ${refractionDms}`}
                </Text>
              </View>

              <View style={[styles.metricCell, { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' }, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {isRTL ? 'الكتلة الهوائية (Hardie)' : language === 'en' ? 'Optical Airmass (X)' : "Masse d'air optique"}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {isRTL ? toArabicDigits((airmass ?? 1).toFixed(2)) : `${(airmass ?? 1).toFixed(2)} X`}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {sun.altitudeDeg > 30 ? (isRTL ? 'سمك جوي مثالي' : 'Zénith direct') : (isRTL ? 'سمك جوي مائل' : 'Horizon épais')}
                </Text>
              </View>
            </View>

            {/* Row 2: Extinction CAMS / Rayleigh & Rayonnement direct */}
            <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.metricCell, { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' }, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {isRTL ? 'الخفوت الجوي (CAMS)' : language === 'en' ? 'Atm. Extinction' : 'Extinction CAMS'}
                </Text>
                <Text style={[styles.metricVal, { color: isDark ? theme.gold : '#8A5700' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {isRTL ? `${toArabicDigits((extinctionMag ?? 0.2).toFixed(2))} قدر` : `${(extinctionMag ?? 0.2).toFixed(2)} mag`}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  AOD 550: {isRTL ? toArabicDigits((aod ?? 0.15).toFixed(2)) : (aod ?? 0.15).toFixed(2)}
                </Text>
              </View>

              <View style={[styles.metricCell, { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' }, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {isRTL ? 'الإشعاع المباشر' : language === 'en' ? 'Direct Solar Irradiance' : 'Irradiance Directe'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emeraldLight }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {weather?.directNormalIrradianceWm2 != null && weather.directNormalIrradianceWm2 > 0
                    ? (isRTL ? `${toArabicDigits(Math.round(weather.directNormalIrradianceWm2))} و/م²` : `${Math.round(weather.directNormalIrradianceWm2)} W/m²`)
                    : (isRTL ? '٠ و/م² (ليل)' : '0 W/m² (Nuit)')}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {weather?.surfacePressureHpa != null ? `${Math.round(weather.surfacePressureHpa)} hPa · ${Math.round(weather.tempC)}°C` : '1013 hPa'}
                </Text>
              </View>
            </View>
          </View>
        </GoldBorderCard>

        {/* Carte de Verset Coranique · Sourate Az-Zumar (39:5) · Enroulement sphérique du jour et de la nuit */}
        <ZumarVerseCard
          language={language}
          onOpenQuranToAyah={onOpenQuranToAyah}
          onPlayAyah={onPlayAyah}
        />

        {/* Simulateur 3D Photoréaliste CesiumJS · Rotation tactile libre */}
        <CesiumGlobeCard
          lat={lat}
          lon={lon}
          cityName={weather?.cityName}
          language={language}
        />

        {/* Note exégétique et géodésique : « Yukawwiru » (Enroulement sphérique et rotation terrestre) */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={styles.exegesisCard}
          contentStyle={{ padding: 14 }}
        >
          <View style={[styles.exegesisHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.exegesisIconWrap, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.35)' : 'rgba(0, 121, 142, 0.15)' }]}>
              <Ionicons name="globe-outline" size={14} color={isDark ? theme.emeraldLight : '#00798E'} />
            </View>
            <Text style={[styles.exegesisTitle, { color: isDark ? theme.emeraldLight : '#00798E' }, isRTL && { textAlign: 'right' }]}>
              {isRTL
                ? 'دلالة فعل « يُكَوِّرُ » :'
                : language === 'en'
                ? 'The Verb “Yukawwiru” (يُكَوِّرُ) :'
                : 'Le verbe « Yukawwiru » (يُكَوِّرُ) :'}
            </Text>
          </View>
          <Text style={[styles.exegesisBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
            {isRTL
              ? 'مشتق من الجذر (ك-و-ر)، الذي يدل في اللغة العربية على اللفّ والتدوير (التكوير)، كلفّ العمامة (الكِوارة) على الرأس المستدير. ويدل استعمال هذا الفعل على أن الليل والنهار يتعاقبان ويلتفان باستمرار على سطح كروي، واصفاً دوران الأرض وحركة خط الغلس والضوء (الترمينيتور).'
              : language === 'en'
              ? 'Derived from the root K-W-R, which in Arabic signifies wrapping or winding around a sphere, just as a turban (Kuwārah) is wound around a round head. This verb conveys that night and day continuously wrap around a curved, spherical surface, describing the Earth’s rotation and the continuous progression of the day/night terminator.'
              : 'Issu de la racine K-W-R (ك-و-ر), qui désigne en arabe l’action d’enrouler (Takwîr), comme on enroule un turban (Kuwârah) autour d’une tête sphérique. L’usage de ce verbe indique que l’ombre et la lumière s’enroulent continuellement sur une surface courbe et sphérique, décrivant la rotation de la Terre et la progression continue du terminateur jour/nuit.'}
          </Text>
        </GoldBorderCard>

        {/* Sphère Céleste Locale 3D · Horizon topocentrique, Soleil, Lune, Planètes */}
        <CelestialSphereCard
          lat={lat}
          lon={lon}
          language={language}
        />

        {/* Note exégétique et cosmologique : « Kullun yajrî » (Trajectoires célestes) */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={styles.exegesisCard}
          contentStyle={{ padding: 14 }}
        >
          <View style={[styles.exegesisHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.exegesisIconWrap, { backgroundColor: isDark ? 'rgba(207, 174, 104, 0.15)' : 'rgba(177, 131, 54, 0.12)' }]}>
              <Ionicons name="planet-outline" size={14} color={theme.gold} />
            </View>
            <Text style={[styles.exegesisTitle, { color: theme.gold }, isRTL && { textAlign: 'right' }]}>
              {isRTL
                ? 'جريان الشمس والقمر (« كُلٌّ يَجْرِي ») :'
                : language === 'en'
                ? 'The Course of the Sun and Moon (“Kullun yajrī”) :'
                : 'La trajectoire du Soleil et de la Lune (« Kullun yajrî » - كُلٌّ يَجْرِي) :'}
            </Text>
          </View>
          <Text style={[styles.exegesisBody, { color: theme.textSecondary }, isRTL && { textAlign: 'right' }]}>
            {isRTL
              ? 'يربط القرآن الكريم هذا التكوير بحركة الأجرام السماوية للشمس والقمر، مؤكداً أن كلاً منهما يتحرك في فلك ومسار محدد إلى أجل مسمى.'
              : language === 'en'
              ? 'The verse directly links this wrapping to the celestial mechanics of the Sun and Moon, affirming that each travels along a defined orbit until an appointed term.'
              : 'Le verset relie directement cet enroulement à la mécanique céleste du Soleil et de la Lune, affirmant que chacun d’eux se déplace le long d’une orbite définie jusqu’à un terme précis.'}
          </Text>
        </GoldBorderCard>
      </View>

      {/* Section unifiée : Carte du ciel et astres visibles au-dessus de l'horizon */}
      <VisibleCelestialBodiesCard lat={lat} lon={lon} date={now} language={language} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginTop: 26,
    paddingBottom: 0,
  },
  cardHeader: {
    width: '100%',
    paddingHorizontal: 2,
    paddingTop: 4,
    paddingBottom: 6,
    alignItems: 'flex-start',
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  mainCard: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  modeSelectorContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
    marginBottom: 10,
  },
  modeTabButton: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  modeTabButtonActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  modeTabText: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  modeTabTextBold: {
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  modeTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  modeTabIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  sunSpaceCard: {
    width: '100%',
    backgroundColor: '#000000',
    borderRadius: 22,
    borderWidth: 1,
    paddingTop: 16,
    paddingBottom: 16,
    minHeight: 350,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginVertical: 6,
    position: 'relative',
  },
  cardTopOverlay: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    gap: 6,
  },
  badgeDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
  },
  badgePillText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  badgePillSub: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    color: 'rgba(255, 255, 255, 0.88)',
    fontVariant: ['tabular-nums'],
  },
  celestialImageWrapper: {
    width: 246,
    height: 246,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 34,
    marginBottom: 8,
    position: 'relative',
  },
  sunPhoto: {
    width: 240,
    height: 240,
  },
  earthPhoto: {
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  imageLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 120,
  },
  channelRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    zIndex: 10,
  },
  channelChip: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  channelChipActive: {
    backgroundColor: 'rgba(242, 231, 210, 0.22)',
    borderColor: '#F2E7D2',
  },
  channelChipText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    color: 'rgba(255, 255, 255, 0.65)',
  },
  channelChipTextActive: {
    color: '#F2E7D2',
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  channelDescriptionBox: {
    paddingHorizontal: 16,
    marginTop: 8,
    alignItems: 'center',
    zIndex: 10,
  },
  channelDescriptionText: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    color: 'rgba(255, 255, 255, 0.72)',
    textAlign: 'center',
    lineHeight: 14,
  },
  epicFooterContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginTop: 8,
    gap: 8,
    zIndex: 10,
  },
  epicSubsolarLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
  },
  epicTimelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  epicStepButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  epicStepButtonText: {
    fontSize: 13,
    color: '#00D1B2',
    fontWeight: '800',
  },
  epicTimelineIndicator: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    color: 'rgba(255, 255, 255, 0.75)',
    fontVariant: ['tabular-nums'],
  },
  quickEphemerisRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 10,
    marginBottom: 12,
  },
  quickMetricCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    gap: 4,
  },
  quickMetricLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  quickMetricValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricsGrid: {
    width: '100%',
    marginTop: 6,
    gap: 10,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricCell: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.15)',
    gap: 3,
  },
  metricLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  metricVal: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  twilightCardContent: {
    padding: 14,
    gap: 12,
  },
  twilightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  twilightTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  twilightColumnsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  twilightCol: {
    flex: 1,
    gap: 6,
  },
  twilightColDivider: {
    width: 1,
    height: '100%',
  },
  twilightColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  twilightColTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  twilightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 2,
  },
  twilightRowLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  twilightRowValue: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  twilightRowHighlight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  twilightRowLabelHighlight: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  twilightRowValueHighlight: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  cardHeaderSmall: {
    marginBottom: 8,
  },
  metricSub: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    marginTop: 2,
  },
  exegesisCard: {
    width: '100%',
    marginTop: 12,
  },
  exegesisHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  exegesisIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exegesisTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 13,
    flex: 1,
  },
  exegesisBody: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12.5,
    lineHeight: 18.5,
  },
});
