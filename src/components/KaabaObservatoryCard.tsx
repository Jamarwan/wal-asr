import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Rect, Path, Line, Circle, G, Text as SvgText, Defs, RadialGradient, Stop, ClipPath, Image as SvgImage } from 'react-native-svg';
import * as Astronomy from 'astronomy-engine';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import {
  SupportedLanguage,
  toArabicDigits,
  getWeatherConditionDesc,
  getMoonPhaseName,
  getWindDirectionLabel,
} from '../lib/i18n/translations';
import { WeatherLottieIcon } from './WeatherLottieIcon';
import MoonPhaseIcon from './MoonPhaseIcon';

import {
  KAABA_LAT,
  KAABA_LNG,
  KAABA_COORDINATES,
  KAABA_ELEVATION,
} from '../lib/compass/qiblaMath';

// Alias local et re-export pour rétrocompatibilité
export { KAABA_COORDINATES };
const KAABA_LON = KAABA_LNG;

// Nuit 100% dégagée → vraie phase lunaire (code 800)
const CLEAR_NIGHT_CODES = [800];
import { GoldBorderCard } from './GoldBorderCard';
import { GlobalSatelliteCloudLayer } from './GlobalSatelliteCloudLayer';
import { KaabaWeatherBanner } from './KaabaWeatherBanner';
import { XEPHEM_WORLD_MAP_D } from '../assets/xephemWorldMapPath';
import {
  MAP_W,
  MAP_H,
  formatCoord,
  getVisibleMapMarkerX,
  computeTerminatorPaths,
} from './XEphemEarthTerminatorCard';
import {
  calculateEphemeris,
  getSkyConditionRatingLabel,
  getSkyConditionSummary,
  WeatherAtmosphericContext,
} from '../lib/ephemeris';
import { fetchCurrentWeather, CurrentWeather, formatTemperature, TemperatureUnit } from '../lib/weatherService';

const SUN_IMG = require('../assets/celestial/sun.png');
const MOON_IMG = require('../assets/celestial/moon.png');


export interface KaabaObservatoryCardProps {
  language?: SupportedLanguage;
  temperatureUnit?: TemperatureUnit;
}

export function KaabaObservatoryCard({
  language = 'fr',
  temperatureUnit = 'C',
}: KaabaObservatoryCardProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const formatWeatherTemperature = (tempC: number) => {
    const formatted = formatTemperature(tempC, temperatureUnit);
    return isRTL ? toArabicDigits(formatted) : formatted;
  };
  const staleLabel = language === 'ar' ? 'بيانات قديمة' : language === 'en' ? 'Outdated data' : 'Données anciennes';

  const [now, setNow] = useState<Date>(new Date());
  const [showDetails, setShowDetails] = useState<boolean>(true);
  const [showClouds, setShowClouds] = useState<boolean>(true);
  const [kaabaWeather, setKaabaWeather] = useState<CurrentWeather | null>(null);

  // ── 1. Rafraîchissement Live en Temps Réel (chaque seconde) ──
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // ── 2. Récupération Météo en Temps Réel pour La Mecque (Open-Meteo) ──
  useEffect(() => {
    let isMounted = true;
    const loadWeather = async () => {
      try {
        const w = await fetchCurrentWeather(
          KAABA_COORDINATES.latitude,
          KAABA_COORDINATES.longitude,
          'Makkah'
        );
        if (isMounted) {
          setKaabaWeather(w && !w.isSimulated ? w : null);
        }
      } catch {
        // En cas d'absence de réseau, les fallbacks astronomiques standard opèrent
      }
    };

    loadWeather();
    const weatherTimer = setInterval(loadWeather, 10 * 60 * 1000); // toutes les 10 min
    return () => {
      isMounted = false;
      clearInterval(weatherTimer);
    };
  }, []);

  // ── 3. Éphémérides & Conditions d'Observation Céleste pour la Sainte Kaaba ──
  const ephem = useMemo(() => {
    const weatherCtx: WeatherAtmosphericContext | undefined = kaabaWeather && !kaabaWeather.isSimulated ? {
      cloudCoverPct: kaabaWeather.cloudCoverPct,
      tempC: kaabaWeather.tempC,
      humidityPct: kaabaWeather.humidity,
      pressureHpa: kaabaWeather.surfacePressureHpa,
      visibilityM: kaabaWeather.visibilityM,
      aerosolOpticalDepth: kaabaWeather.aerosolOpticalDepth,
      dustUgM3: kaabaWeather.dustUgM3,
      isSimulated: kaabaWeather.isSimulated,
      temp850hPaC: kaabaWeather.temp850hPaC,
      temp500hPaC: kaabaWeather.temp500hPaC,
      temp200hPaC: kaabaWeather.temp200hPaC,
      windSpeed200hPaKmh: kaabaWeather.windSpeed200hPaKmh,
      windKph: kaabaWeather.windKph,
    } : undefined;
    return calculateEphemeris(
      KAABA_COORDINATES.latitude,
      KAABA_COORDINATES.longitude,
      now,
      weatherCtx,
      180,
      language,
      'Asia/Riyadh'
    );
  }, [now, kaabaWeather, language]);

  // ── 4. Mécanique Céleste Mondiale XEphem rapportée à la Kaaba ──
  const astroData = useMemo(() => {
    const obs = new Astronomy.Observer(
      KAABA_COORDINATES.latitude,
      KAABA_COORDINATES.longitude,
      KAABA_COORDINATES.elevation
    );
    const sunEq = Astronomy.Equator(Astronomy.Body.Sun, now, obs, true, true);
    const moonEq = Astronomy.Equator(Astronomy.Body.Moon, now, obs, true, true);
    const gmstH = Astronomy.SiderealTime(now);

    // Zénith Solaire mondial (Subsolar Point)
    const sunLat = sunEq.dec;
    const sunLng = ((sunEq.ra * 15 - gmstH * 15 + 540) % 360) - 180;

    // Zénith Lunaire mondial (Sublunar Point)
    const moonLat = moonEq.dec;
    const moonLng = ((moonEq.ra * 15 - gmstH * 15 + 540) % 360) - 180;

    // Altitudes et azimuts topocentriques vus depuis la Sainte Kaaba
    const sunHor = Astronomy.Horizon(now, obs, sunEq.ra, sunEq.dec, 'normal');
    const moonHor = Astronomy.Horizon(now, obs, moonEq.ra, moonEq.dec, 'normal');

    // Phase et illumination lunaire
    const moonPhaseAngle = Astronomy.MoonPhase(now);
    const moonIllum = ((1 - Math.cos((moonPhaseAngle * Math.PI) / 180)) / 2) * 100;

    // Statut d'illumination diurne/nocturne à la Kaaba
    let siteStatus = 'day';
    if (sunHor.altitude < -18) siteStatus = 'night';
    else if (sunHor.altitude < -12) siteStatus = 'astro_twilight';
    else if (sunHor.altitude < -6) siteStatus = 'naut_twilight';
    else if (sunHor.altitude < 0) siteStatus = 'civil_twilight';

    return {
      sunLat,
      sunLng,
      moonLat,
      moonLng,
      sunAlt: sunHor.altitude,
      sunAz: sunHor.azimuth,
      moonAlt: moonHor.altitude,
      moonAz: moonHor.azimuth,
      moonIllum,
      moonPhaseAngle,
      siteStatus,
    };
  }, [now]);

  // Positions SVG sur la projection cartographique équirectangulaire
  const sunX = ((astroData.sunLng + 180) % 360);
  const sunY = 90 - astroData.sunLat;

  const moonX = ((astroData.moonLng + 180) % 360);
  const moonY = 90 - astroData.moonLat;
  const visibleMoonX = getVisibleMapMarkerX(moonX);
  const moonLabelOffset = moonX > visibleMoonX ? -8 : moonX < visibleMoonX ? 8 : 0;

  const kaabaX = ((KAABA_COORDINATES.longitude + 180) % 360);
  const kaabaY = 90 - KAABA_COORDINATES.latitude;

  // Tracés du terminateur et du crépuscule civil
  const terminatorPaths = useMemo(
    () => computeTerminatorPaths(astroData.sunLat, astroData.sunLng, 0),
    [astroData.sunLat, astroData.sunLng]
  );
  const civilTwilightPaths = useMemo(
    () => computeTerminatorPaths(astroData.sunLat, astroData.sunLng, -6),
    [astroData.sunLat, astroData.sunLng]
  );

  // Libellé de statut d'illumination à La Mecque
  const siteStatusLabel = useMemo(() => {
    switch (astroData.siteStatus) {
      case 'day':
        return language === 'ar' ? 'نهار' : language === 'en' ? 'Daylight' : 'Jour';
      case 'civil_twilight':
        return language === 'ar' ? 'شفق مدني' : language === 'en' ? 'Civil Twilight' : 'Crépuscule civil';
      case 'naut_twilight':
        return language === 'ar' ? 'شفق بحري' : language === 'en' ? 'Nautical Twilight' : 'Crépuscule nautique';
      case 'astro_twilight':
        return language === 'ar' ? 'شفق فلكي' : language === 'en' ? 'Astronomical Twilight' : 'Crépuscule astronomique';
      default:
        return language === 'ar' ? 'ليل' : language === 'en' ? 'Night' : 'Nuit';
    }
  }, [astroData.siteStatus, language]);

  // Heure légale officielle en direct à La Mecque (fuseau horaire du point de référence : UTC+3)
  const makkahTimeStr = useMemo(() => {
    try {
      const formatted = new Intl.DateTimeFormat('fr-FR', {
        timeZone: 'Asia/Riyadh',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(now);
      return `${formatted} UTC+3`;
    } catch {
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const mDate = new Date(utcMs + 3 * 3600000);
      const hh = String(mDate.getHours()).padStart(2, '0');
      const mm = String(mDate.getMinutes()).padStart(2, '0');
      const ss = String(mDate.getSeconds()).padStart(2, '0');
      return `${hh}:${mm}:${ss} UTC+3`;
    }
  }, [now]);

  // Couleurs de la carte
  const oceanColor = isDark ? '#0A2540' : '#1D4ED8';
  const continentFill = isDark ? '#1F4E34' : '#2E7D32';
  const continentStroke = isDark ? '#2E6948' : '#388E3C';

  const kaabaTitle =
    language === 'ar'
      ? 'الكعبة المشرفة'
      : language === 'en'
        ? 'Holy Kaaba'
        : 'St Kaaba';

  return (
    <View style={styles.container}>
      {/* ── 1. En-tête : Titre Vue Terre & Terminateur + Pastille Horloge La Mecque ── */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <Text style={[styles.titleText, { color: theme.textSecondary }]}>
          {isRTL ? 'رؤية الأرض والنهار/الليل' : language === 'en' ? 'EARTH VIEW & TERMINATOR' : 'VUE TERRE & TERMINATEUR'}
        </Text>

        {/* Pastille info fuseau horaire La Mecque (UTC+3) */}
        <View
          style={[
            styles.utcBadge,
            {
              backgroundColor: isDark ? theme.emeraldTint : theme.emeraldMuted,
              borderColor: theme.emerald,
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <Feather name="clock" size={11} color={isDark ? theme.emeraldLight : theme.emerald} />
          <Text
            style={[
              styles.utcText,
              { color: isDark ? theme.emeraldLight : theme.emerald },
            ]}
          >
            {isRTL ? toArabicDigits(makkahTimeStr) : makkahTimeStr}
          </Text>
        </View>
      </View>

      {/* ── 2. Planisphère Vectoriel Mondial & Terminateur centré sur la Kaaba ── */}
      <View style={styles.mapWrapper}>
        <Svg width="100%" height="100%" viewBox="0 0 360 180">
          <Defs>
            <ClipPath id="kaabaDayMapClip">
              <Rect x="0" y="0" width="360" height="180" rx="20" ry="20" />
            </ClipPath>
            <RadialGradient id="kaabaDaylightGlow" cx={sunX} cy={sunY} r="180" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.48" />
              <Stop offset="30%" stopColor="#FEF08A" stopOpacity="0.28" />
              <Stop offset="70%" stopColor="#93C5FD" stopOpacity="0.12" />
              <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <G clipPath="url(#kaabaDayMapClip)">
            {/* Océan Terrestre */}
            <Rect x="0" y="0" width="360" height="180" fill={oceanColor} />

            {/* Lignes de référence céleste */}
            <Line x1="0" y1="90" x2="360" y2="90" stroke="#FDE047" strokeDasharray="3,4" strokeWidth="0.7" opacity="0.35" />
            <Line x1="180" y1="0" x2="180" y2="180" stroke="#38BDF8" strokeDasharray="3,4" strokeWidth="0.7" opacity="0.35" />
            <Line x1="0" y1="66.6" x2="360" y2="66.6" stroke="#94A3B8" strokeDasharray="1,5" strokeWidth="0.5" opacity="0.25" />
            <Line x1="0" y1="113.4" x2="360" y2="113.4" stroke="#94A3B8" strokeDasharray="1,5" strokeWidth="0.5" opacity="0.25" />

            {/* Continents de la Terre */}
            <Path d={XEPHEM_WORLD_MAP_D} fill={continentFill} stroke={continentStroke} strokeWidth="0.6" />

            {/* Éclat solaire plein jour */}
            <Rect x="0" y="0" width="360" height="180" fill="url(#kaabaDaylightGlow)" />
          </G>
        </Svg>

        {/* Masse Nuageuse Mondiale par Satellite IR NOAA/RealEarth */}
        {showClouds && (
          <GlobalSatelliteCloudLayer language={language} />
        )}

        {/* Couche Nuit, Terminateur & Marqueurs Astronomiques */}
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 180"
          style={[StyleSheet.absoluteFillObject, { zIndex: 2, elevation: 2 }]}
          pointerEvents="none"
        >
          <Defs>
            <ClipPath id="kaabaNightMapClip">
              <Rect x="0" y="0" width="360" height="180" rx="20" ry="20" />
            </ClipPath>
          </Defs>

          <G clipPath="url(#kaabaNightMapClip)">
            {/* Ombre Crépuscule civil */}
            {civilTwilightPaths.poly ? (
              <Path d={civilTwilightPaths.poly} fill="#020617" opacity="0.28" />
            ) : null}

            {/* Ombre Nuit Noire */}
            {terminatorPaths.poly ? (
              <Path d={terminatorPaths.poly} fill="#020617" opacity="0.68" />
            ) : null}

            {/* Frontière lumineuse du terminateur */}
            {terminatorPaths.line ? (
              <Path d={terminatorPaths.line} stroke="#FDE047" strokeWidth="0.8" fill="none" opacity="0.55" />
            ) : null}

            {/* ── ☀️ Zénith Solaire ── */}
            <G>
              <Line x1="0" y1={sunY} x2="360" y2={sunY} stroke="#FDE047" strokeDasharray="2,5" strokeWidth="0.6" opacity="0.45" />
              <Circle cx={sunX} cy={sunY} r="11" fill="none" stroke="#FDE047" strokeWidth="0.8" strokeDasharray="2,2" opacity="0.85" />
              <Line x1={sunX - 14} y1={sunY} x2={sunX - 10} y2={sunY} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />
              <Line x1={sunX + 10} y1={sunY} x2={sunX + 14} y2={sunY} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />
              <Line x1={sunX} y1={sunY - 14} x2={sunX} y2={sunY - 10} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />
              <Line x1={sunX} y1={sunY + 10} x2={sunX} y2={sunY + 14} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />
              <SvgImage href={SUN_IMG} x={sunX - 7} y={sunY - 7} width="14" height="14" preserveAspectRatio="xMidYMid meet" />
              <SvgText x={sunX} y={Math.max(12, sunY - 13)} fontSize="7" fontWeight="800" fill="#FDE047" textAnchor="middle">
                {isRTL ? 'السمت الشمسي' : language === 'en' ? 'Sun' : 'Soleil'}
              </SvgText>
            </G>

            {/* ── 🌙 Zénith Lunaire ── */}
            <G>
              <Line x1="0" y1={moonY} x2="360" y2={moonY} stroke="#CBD5E1" strokeDasharray="2,5" strokeWidth="0.6" opacity="0.35" />
              {visibleMoonX !== moonX && (
                <>
                  <Line x1={moonX} y1={moonY} x2={visibleMoonX} y2={moonY} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.8" />
                  <Circle cx={moonX} cy={moonY} r="2" fill="#CBD5E1" />
                </>
              )}
              <Circle cx={visibleMoonX} cy={moonY} r="10" fill="none" stroke="#CBD5E1" strokeWidth="0.8" strokeDasharray="2,2" opacity="0.75" />
              <Line x1={visibleMoonX - 13} y1={moonY} x2={visibleMoonX - 9} y2={moonY} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />
              <Line x1={visibleMoonX + 9} y1={moonY} x2={visibleMoonX + 13} y2={moonY} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />
              <Line x1={visibleMoonX} y1={moonY - 13} x2={visibleMoonX} y2={moonY - 9} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />
              <Line x1={visibleMoonX} y1={moonY + 9} x2={visibleMoonX} y2={moonY + 13} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />
              <SvgImage href={MOON_IMG} x={visibleMoonX - 6} y={moonY - 6} width="12" height="12" preserveAspectRatio="xMidYMid meet" />
              <SvgText
                x={visibleMoonX + moonLabelOffset}
                y={Math.min(174, moonY + 16)}
                fontSize="7"
                fontWeight="800"
                fill="#E2E8F0"
                textAnchor={moonLabelOffset < 0 ? 'end' : moonLabelOffset > 0 ? 'start' : 'middle'}
              >
                {isRTL ? 'السمت القمري' : language === 'en' ? 'Moon' : 'Lune'}
              </SvgText>
            </G>

            {/* ── 📍 POINT DE RÉFÉRENCE : SAINTE KAABA (LA MECQUE) ── */}
            <G>
              <Circle cx={kaabaX} cy={kaabaY} r="7" fill="none" stroke="#10B981" strokeWidth="1.2" opacity="0.8" />
              <Circle cx={kaabaX} cy={kaabaY} r="3" fill="#10B981" />
              <SvgText
                x={kaabaX}
                y={Math.max(14, Math.min(170, kaabaY - 8))}
                fontSize="8"
                fontWeight="800"
                fill="#FFFFFF"
                stroke="#000000"
                strokeWidth="2"
                textAnchor="middle"
              >
                📍 {kaabaTitle}
              </SvgText>
              <SvgText
                x={kaabaX}
                y={Math.max(14, Math.min(170, kaabaY - 8))}
                fontSize="8"
                fontWeight="800"
                fill="#34D399"
                textAnchor="middle"
              >
                📍 {kaabaTitle}
              </SvgText>
            </G>
          </G>

          <Rect
            x="0.6"
            y="0.6"
            width="358.8"
            height="178.8"
            rx="19.4"
            ry="19.4"
            fill="none"
            stroke={theme.cardBorder}
            strokeWidth="1.2"
          />
        </Svg>
      </View>

      {/* ── 3. Barre de Contrôles & Bascule Télémétrie ── */}
      <View style={[styles.controlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={10}
          angle="diagonal"
          innerBackgroundColor={theme.badgeBg}
        >
          <TouchableOpacity
            style={styles.toggleBtnContent}
            onPress={() => setShowDetails(!showDetails)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={showDetails ? 'chevron-up-outline' : 'chevron-down-outline'}
              size={14}
              color={theme.sectionBadgeIcon}
            />
            <Text style={[styles.toggleBtnText, { color: theme.sectionBadgeText }]}>
              {showDetails
                ? (isRTL ? 'إخفاء التلسكوب الفلكي' : language === 'en' ? 'Hide Telemetry' : 'Masquer la télémétrie')
                : (isRTL ? 'عرض التلسكوب الفلكي' : language === 'en' ? 'Show Telemetry' : 'Télémétrie céleste')}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>

        <TouchableOpacity
          style={[
            styles.cloudPill,
            {
              backgroundColor: isDark
                ? (showClouds ? theme.emeraldTint : theme.card)
                : (showClouds ? theme.emeraldMuted : theme.card),
              borderColor: showClouds ? theme.emerald : theme.cardBorder,
              borderWidth: 1,
            },
          ]}
          onPress={() => setShowClouds(!showClouds)}
          activeOpacity={0.7}
        >
          <Feather
            name="cloud"
            size={12}
            color={
              showClouds
                ? (isDark ? theme.emeraldLight : theme.emerald)
                : theme.textMuted
            }
          />
          <Text
            style={[
              styles.cloudPillText,
              {
                color: showClouds
                  ? (isDark ? theme.emeraldLight : theme.emerald)
                  : theme.textSecondary,
                fontWeight: '600',
              },
            ]}
          >
            {kaabaWeather?.cloudCoverPct != null
              ? (isRTL
                ? `سحب: ${toArabicDigits(kaabaWeather.cloudCoverPct)}٪`
                : language === 'en'
                  ? `Clouds: ${kaabaWeather.cloudCoverPct}%`
                  : `Nuages : ${kaabaWeather.cloudCoverPct}%`)
              : (isRTL ? 'الكتلة السحابية' : language === 'en' ? 'Cloud Cover' : 'Masse nuageuse')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── 4. Télémétrie Céleste Complète XEphem pour la Sainte Kaaba ── */}
      {showDetails && (
        <View style={[styles.telemetryGrid, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          {/* Tuile 1 : Zénith Solaire */}
          <View style={styles.telemetryTile}>
            <View style={[styles.tileHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.miniDot, { backgroundColor: '#F59E0B' }]} />
              <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>
                {isRTL ? 'السمت الشمسي' : language === 'en' ? 'Solar Zenith' : 'Zénith Solaire'}
              </Text>
            </View>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(astroData.sunLat, true, isRTL)}
            </Text>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(astroData.sunLng, false, isRTL)}
            </Text>
            <Text style={[styles.tileHighlight, { color: theme.goldText }]}>
              {isRTL ? `الارتفاع: ${toArabicDigits(astroData.sunAlt.toFixed(1))}°` : `Alt: ${astroData.sunAlt.toFixed(1)}°`}
            </Text>
          </View>

          <View style={[styles.tileDivider, { backgroundColor: theme.line }]} />

          {/* Tuile 2 : Zénith Lunaire */}
          <View style={styles.telemetryTile}>
            <View style={[styles.tileHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.miniDot, { backgroundColor: '#94A3B8' }]} />
              <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>
                {isRTL ? 'السمت القمري' : language === 'en' ? 'Lunar Zenith' : 'Zénith Lunaire'}
              </Text>
            </View>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(astroData.moonLat, true, isRTL)}
            </Text>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(astroData.moonLng, false, isRTL)}
            </Text>
            <Text style={[styles.tileHighlight, { color: theme.cyan }]}>
              {isRTL
                ? `مضاء: ${toArabicDigits(Math.round(astroData.moonIllum))}٪`
                : language === 'en'
                  ? `${Math.round(astroData.moonIllum)}% illuminated`
                  : `${Math.round(astroData.moonIllum)}% éclairé`}
            </Text>
          </View>

          <View style={[styles.tileDivider, { backgroundColor: theme.line }]} />

          {/* Tuile 3 : Sainte Kaaba (Point de Référence) */}
          <View style={styles.telemetryTile}>
            <View style={[styles.tileHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.miniDot, { backgroundColor: '#10B981' }]} />
              <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>
                {kaabaTitle}
              </Text>
            </View>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(KAABA_COORDINATES.latitude, true, isRTL)}
            </Text>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(KAABA_COORDINATES.longitude, false, isRTL)}
            </Text>
            <Text style={[styles.tileHighlight, { color: theme.emeraldLight }]}>
              {kaabaWeather?.tempC != null ? `${formatWeatherTemperature(kaabaWeather.tempC)} · ` : ''}{siteStatusLabel}
            </Text>
          </View>
        </View>
      )}

      <KaabaWeatherBanner weather={kaabaWeather} />

      {/* ── 5. Composant Fusionné : Météo Temps Réel & Conditions Célestes (Kaaba) avec Contour Or Métallique Wal-Asr ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={16}
        angle="diagonal"
        innerBackgroundColor={theme.cardAlt}
        style={{ marginTop: 10 }}
        contentStyle={styles.skyConditionCardContent}
      >
        {/* ── A. Météo en Temps Réel à la Sainte Kaaba (Reprise de la carte Météo Accueil) ── */}
        {kaabaWeather && (
          <>
            <View style={[styles.weatherHeroRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.weatherHeroLeft, isRTL && { alignItems: 'flex-end' }]}>
                <View style={[styles.weatherTempRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.weatherHeroTemp, { color: theme.textPrimary }]}>
                    {'\u200E'}{formatWeatherTemperature(kaabaWeather.tempC)}
                  </Text>
                  <View style={[styles.weatherDescWrap, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.weatherConditionText, { color: theme.cyan }]} numberOfLines={1}>
                      {getWeatherConditionDesc(kaabaWeather.description || kaabaWeather.conditionCode, language, kaabaWeather.isDay, kaabaWeather.lat, kaabaWeather.tempC)}
                      {kaabaWeather.isStale ? ` · ${staleLabel}` : ''}
                    </Text>
                    <Text style={[styles.weatherFeelsLikeText, { color: theme.textMuted }]}>
                      {isRTL
                        ? `المحسوسة ${formatWeatherTemperature(kaabaWeather.feelsLikeC)}\u200E`
                        : language === 'en'
                          ? `Feels like ${formatWeatherTemperature(kaabaWeather.feelsLikeC)}`
                          : `Ressenti ${formatWeatherTemperature(kaabaWeather.feelsLikeC)}`}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.weatherHeroIconContainer}>
                {!kaabaWeather.isDay && CLEAR_NIGHT_CODES.includes(kaabaWeather.conditionCode) ? (
                  <MoonPhaseIcon
                    size={76}
                    lat={KAABA_LAT}
                    lon={KAABA_LON}
                    phaseAngle={astroData.moonPhaseAngle}
                    moonFraction={astroData.moonIllum}
                    parallacticAngle={ephem.parallacticAngle}
                    skyOrientation={true}
                    colorTop="#86C3DB"
                    colorBottom="#72B9D5"
                  />
                ) : (
                  <WeatherLottieIcon
                    conditionCode={kaabaWeather.conditionCode}
                    isDay={kaabaWeather.isDay}
                    size={108}
                    loop={true}
                    autoPlay={true}
                  />
                )}
              </View>
            </View>

            {/* Badges météo Kaaba : Répartition propre et équilibrée à 100% de la largeur */}
            <View style={[styles.weatherMetricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                <Feather name="droplet" size={11} color={theme.cyan} />
                <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {isRTL ? `${toArabicDigits(kaabaWeather.humidity)}٪` : `${kaabaWeather.humidity}%`}
                </Text>
              </View>

              <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                <Feather name="wind" size={11} color={theme.emerald} />
                <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {isRTL ? `${toArabicDigits(kaabaWeather.windKph)} كم/س` : `${kaabaWeather.windKph} km/h`}
                </Text>
              </View>

              {((kaabaWeather.visibilityM != null ? kaabaWeather.visibilityM : 25000) > 0) && (
                <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Feather name="eye" size={11} color={theme.emeraldLight ?? theme.cyan} />
                  <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {isRTL
                      ? `${toArabicDigits(Math.round((kaabaWeather.visibilityM || 25000) / 1000))} كم`
                      : `${Math.round((kaabaWeather.visibilityM || 25000) / 1000)} km`}
                  </Text>
                </View>
              )}

              {kaabaWeather.surfacePressureHpa != null && (
                <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="speedometer-outline" size={11} color={theme.gold} />
                  <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {isRTL ? `${toArabicDigits(Math.round(kaabaWeather.surfacePressureHpa))} هـ.ب` : `${Math.round(kaabaWeather.surfacePressureHpa)} hPa`}
                  </Text>
                </View>
              )}

              {kaabaWeather.precipitationProbabilityPct != null && kaabaWeather.precipitationProbabilityPct > 0 ? (
                <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="umbrella-outline" size={11} color={theme.cyan} />
                  <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {isRTL ? `${toArabicDigits(kaabaWeather.precipitationProbabilityPct)}٪` : `${kaabaWeather.precipitationProbabilityPct}%`}
                  </Text>
                </View>
              ) : kaabaWeather.cloudCoverPct != null ? (
                <View style={[styles.weatherMetricPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="cloud-outline" size={11} color={theme.textMuted} />
                  <Text style={[styles.weatherMetricText, { color: theme.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {isRTL ? `${toArabicDigits(kaabaWeather.cloudCoverPct)}٪` : `${kaabaWeather.cloudCoverPct}%`}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Séparateur avec la section observation céleste */}
            <View style={[styles.cardDivider, { backgroundColor: theme.line }]} />
          </>
        )}

        {/* ── B. Observation Céleste & Qualité Astronomique (Kaaba) ── */}
        {ephem.skyConditions && (() => {
          const rating = ephem.skyConditions.rating;
          const ratingColor =
            rating === 'excellent'
              ? '#10B981'
              : rating === 'good'
                ? '#06B6D4'
                : rating === 'fair'
                  ? '#F59E0B'
                  : '#EF4444';

          const isMoonVisible = ephem.moonAirmass < 35 && astroData.moonAlt > -1;

          return (
            <>
              {/* En-tête Observation : Titre & résumé à gauche, Badge de qualité à droite */}
              <View style={[styles.skyConditionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.skyTitleBlock, isRTL && { alignItems: 'flex-end' }]}>
                  <View style={[styles.skyConditionTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={[styles.ratingDot, { backgroundColor: ratingColor }]} />
                    <Text style={[styles.skyConditionTitle, { color: theme.textPrimary }]}>
                      {isRTL
                        ? 'الرصد الفلكي'
                        : language === 'en'
                          ? 'Sky observation'
                          : 'Observation céleste'}
                    </Text>
                  </View>
                  <Text style={[styles.skySummaryText, { color: theme.textSecondary }]}>
                    {getSkyConditionSummary(ephem.skyConditions.score, language, ephem.skyConditions)}
                  </Text>
                </View>

                {/* Badge pastille info harmonisée selon le mode clair / sombre */}
                <View
                  style={[
                    styles.ratingBadge,
                    {
                      backgroundColor: isDark ? theme.emeraldTint : theme.emeraldMuted,
                      borderColor: theme.emerald,
                    },
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  <Text style={[styles.ratingBadgeText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                    {getSkyConditionRatingLabel(rating, language)}
                  </Text>
                </View>
              </View>

              {/* Grille équilibrée à 3 cartes atmosphériques (100% de la largeur, flex: 1) */}
              <View style={[styles.skyMetricsGrid, isRTL && { flexDirection: 'row-reverse' }]}>
                {/* Carte 1 : Réfraction atmosphérique à l'horizon */}
                <View style={[styles.skyMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.skyMetricCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Feather name="activity" size={11} color={theme.emerald} />
                    <Text style={[styles.skyMetricCardLabel, { color: theme.textMuted }]} numberOfLines={1}>
                      {isRTL ? 'الانكسار' : language === 'en' ? 'Refraction' : 'Réfraction'}
                    </Text>
                  </View>
                  <Text style={[styles.skyMetricCardValue, { color: theme.textPrimary }]} numberOfLines={1}>
                    {isRTL ? `${toArabicDigits(ephem.horizonRefractionArcmin.toFixed(1))}'` : `${ephem.horizonRefractionArcmin.toFixed(1)}'`}
                  </Text>
                </View>

                {/* Carte 2 : Masse d'air lunaire ou Transparence */}
                <View style={[styles.skyMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.skyMetricCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Feather name={isMoonVisible ? "layers" : "eye"} size={11} color={theme.cyan} />
                    <Text style={[styles.skyMetricCardLabel, { color: theme.textMuted }]} numberOfLines={1}>
                      {isMoonVisible
                        ? (isRTL ? 'كتلة القمر' : language === 'en' ? 'Moon airmass' : 'Masse Lune')
                        : (isRTL ? 'الشفافية' : language === 'en' ? 'Transparency' : 'Transparence')}
                    </Text>
                  </View>
                  <Text style={[styles.skyMetricCardValue, { color: theme.textPrimary }]} numberOfLines={1}>
                    {isMoonVisible
                      ? (isRTL ? `${toArabicDigits(ephem.moonAirmass.toFixed(1))}X` : `${ephem.moonAirmass.toFixed(1)}X`)
                      : (ephem.skyConditions.transparency || (isRTL ? 'عالية' : 'Haute'))}
                  </Text>
                </View>

                {/* Carte 3 : Seeing / Turbulence astronomique */}
                <View style={[styles.skyMetricCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)', borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.skyMetricCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="sparkles-outline" size={11} color={theme.gold} />
                    <Text style={[styles.skyMetricCardLabel, { color: theme.textMuted }]} numberOfLines={1}>
                      Seeing
                    </Text>
                  </View>
                  <Text style={[styles.skyMetricCardValue, { color: theme.textPrimary }]} numberOfLines={1}>
                    ~{isRTL ? toArabicDigits(ephem.skyConditions.seeingArcsec.toFixed(1)) : ephem.skyConditions.seeingArcsec.toFixed(1)}"
                  </Text>
                </View>
              </View>
            </>
          );
        })()}
      </GoldBorderCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 10,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  titleText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  utcBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  utcText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  mapWrapper: {
    width: '100%',
    aspectRatio: MAP_W / MAP_H,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#0A2540',
    position: 'relative',
    marginBottom: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 2,
  },
  toggleBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  toggleBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  cloudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  cloudPillText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  telemetryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 10,
  },
  telemetryTile: {
    flex: 1,
    alignItems: 'flex-start',
  },
  tileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  miniDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  tileTitle: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  tileCoord: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    lineHeight: 13,
  },
  tileHighlight: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    marginTop: 3,
  },
  tileDivider: {
    width: 1,
    height: 48,
    marginHorizontal: 6,
  },
  skyConditionCardContent: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 2,
  },
  skyConditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    marginTop: 0,
  },
  skyTitleBlock: {
    flex: 1,
    gap: 2,
  },
  skyConditionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  skyConditionTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  skySummaryText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginLeft: 13,
  },
  ratingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  skyMetricsGrid: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 3,
  },
  skyMetricCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1,
    gap: 2,
  },
  skyMetricCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  skyMetricCardLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  skyMetricCardValue: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  weatherHeroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  weatherHeroLeft: {
    flex: 1,
  },
  weatherTempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherHeroTemp: {
    fontSize: 38,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingRight: 6,
  },
  weatherDescWrap: {
    flex: 1,
    gap: 3,
    justifyContent: 'center',
  },
  weatherConditionText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  weatherFeelsLikeText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  weatherHeroIconContainer: {
    width: 108,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherMetricsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 4,
    marginBottom: 2,
  },
  weatherMetricPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 2,
    paddingVertical: 5,
    borderRadius: 8,
  },
  weatherMetricText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  cardDivider: {
    width: '100%',
    height: 1,
    marginVertical: 4,
  },
});
