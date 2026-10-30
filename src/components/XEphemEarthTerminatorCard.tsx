import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Rect, Path, Line, Circle, G, Text as SvgText, Defs, RadialGradient, Stop, ClipPath, Image as SvgImage } from 'react-native-svg';
import * as Astronomy from 'astronomy-engine';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { GlobalSatelliteCloudLayer } from './GlobalSatelliteCloudLayer';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { XEPHEM_WORLD_MAP_D } from '../assets/xephemWorldMapPath';
import { GoldBorderCard } from './GoldBorderCard';
import { DEFAULT_LOCATION } from '../lib/defaultLocation';

const SUN_IMG = require('../assets/celestial/sun.png');
const MOON_IMG = require('../assets/celestial/moon.png');

export interface XEphemEarthTerminatorCardProps {
  lat?: number;
  lon?: number;
  cityName?: string;
  cloudCoverPct?: number;
  temperatureC?: number;
  pressureHpa?: number;
  language?: SupportedLanguage;
}

// Map dimensions for viewBox 0 0 360 180 (1 unit = 1 degree lon/lat)
export const MAP_W = 360;
export const MAP_H = 180;

export function getVisibleMapMarkerX(x: number, margin = 13): number {
  return Math.max(margin, Math.min(MAP_W - margin, x));
}

export function formatCoord(deg: number, isLat: boolean, isRTL: boolean): string {
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const m = Math.round((abs - d) * 60);
  let card = '';
  if (isLat) {
    card = deg >= 0 ? (isRTL ? 'ش' : 'N') : (isRTL ? 'ج' : 'S');
  } else {
    card = deg >= 0 ? (isRTL ? 'ق' : 'E') : (isRTL ? 'غ' : 'W');
  }
  const str = `${d}°${m.toString().padStart(2, '0')}' ${card}`;
  return isRTL ? toArabicDigits(str) : str;
}

/**
 * Calcule le tracé SVG du terminateur solaire (frontière Jour/Nuit)
 * selon la géométrie sphérique rigoureuse d'XEphem (earthmenu.c: e_issunlit).
 */
export function computeTerminatorPaths(sunLatDeg: number, sunLngDeg: number, twilightOffsetDeg = 0): { poly: string; line: string } {
  const tanDec = Math.tan((sunLatDeg * Math.PI) / 180);
  const sinTwilight = Math.sin((twilightOffsetDeg * Math.PI) / 180);
  const cosDec = Math.cos((sunLatDeg * Math.PI) / 180);
  const sinDec = Math.sin((sunLatDeg * Math.PI) / 180);

  const points: { x: number; y: number }[] = [];
  const step = 2; // Échantillonnage précis tous les 2 degrés de longitude

  for (let lng = -180; lng <= 180; lng += step) {
    const dLngRad = ((lng - sunLngDeg) * Math.PI) / 180;
    let latDeg: number;

    if (twilightOffsetDeg === 0) {
      // Terminateur géométrique standard (Alt = 0°)
      if (Math.abs(tanDec) < 0.0001) {
        latDeg = -Math.cos(dLngRad) * 90;
      } else {
        const latRad = Math.atan(-Math.cos(dLngRad) / tanDec);
        latDeg = (latRad * 180) / Math.PI;
      }
    } else {
      // Frontière crépusculaire avec décalage en altitude (-6°, etc.)
      // Deux solutions existent ; on retient celle continue avec le terminateur géométrique
      // pour éviter le saut de branche d'atan2 (bande verticale à ±90° du Soleil).
      const a = sinDec;
      const b = cosDec * Math.cos(dLngRad);
      const r = Math.sqrt(a * a + b * b);
      const phi = Math.atan2(b, a);
      const ratio = sinTwilight / r;
      if (Math.abs(ratio) <= 1) {
        const baseRad =
          Math.abs(tanDec) < 0.0001
            ? -Math.cos(dLngRad) * (Math.PI / 2)
            : Math.atan(-Math.cos(dLngRad) / tanDec);
        const wrap = (v: number) => {
          let w = v % (2 * Math.PI);
          if (w > Math.PI) w -= 2 * Math.PI;
          if (w <= -Math.PI) w += 2 * Math.PI;
          return w;
        };
        const asinR = Math.asin(ratio);
        const candidates = [wrap(asinR - phi), wrap(Math.PI - asinR - phi)].filter(
          (c) => Math.abs(c) <= Math.PI / 2 + 1e-9
        );
        const latRad = candidates.length
          ? candidates.reduce((best, c) => (Math.abs(c - baseRad) < Math.abs(best - baseRad) ? c : best))
          : baseRad;
        latDeg = (latRad * 180) / Math.PI;
      } else {
        latDeg = sunLatDeg >= 0 ? -88 : 88;
      }
    }

    latDeg = Math.max(-88, Math.min(88, latDeg));
    const x = lng + 180;
    const y = 90 - latDeg;
    points.push({ x, y });
  }

  if (points.length === 0) return { poly: '', line: '' };

  let lineD = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    lineD += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }

  let polyD = lineD;
  // Fermer le polygone du côté plongé dans la nuit
  if (sunLatDeg < 0) {
    // Soleil dans l'hémisphère Sud -> Pôle Nord dans l'obscurité (haut)
    polyD += ` L ${MAP_W} 0 L 0 0 Z`;
  } else {
    // Soleil dans l'hémisphère Nord -> Pôle Sud dans l'obscurité (bas)
    polyD += ` L ${MAP_W} ${MAP_H} L 0 ${MAP_H} Z`;
  }

  return { poly: polyD, line: lineD };
}

export function XEphemEarthTerminatorCard({
  lat = DEFAULT_LOCATION.lat,
  lon = DEFAULT_LOCATION.lon,
  cityName = 'Grand Yoff',
  cloudCoverPct,
  temperatureC,
  language = 'fr',
}: XEphemEarthTerminatorCardProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  const [now, setNow] = useState<Date>(() => new Date());
  const [showDetails, setShowDetails] = useState<boolean>(true);
  const [showClouds, setShowClouds] = useState<boolean>(true);

  // Rafraîchissement live automatique toutes les secondes (temps réel)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // ── Calculs Astronomiques Mondiaux XEphem (libastro) ──
  const ephem = useMemo(() => {
    const obs = new Astronomy.Observer(lat, lon, 0);
    const sunEq = Astronomy.Equator(Astronomy.Body.Sun, now, obs, true, true);
    const moonEq = Astronomy.Equator(Astronomy.Body.Moon, now, obs, true, true);
    const gmstH = Astronomy.SiderealTime(now);

    // Coordonnées terrestres du Zénith Solaire (Subsolar Point)
    const sunLat = sunEq.dec;
    const sunLng = ((sunEq.ra * 15 - gmstH * 15 + 540) % 360) - 180;

    // Coordonnées terrestres du Zénith Lunaire (Sublunar Point)
    const moonLat = moonEq.dec;
    const moonLng = ((moonEq.ra * 15 - gmstH * 15 + 540) % 360) - 180;

    // Altitudes topocentriques au-dessus de l'horizon local de l'observateur
    const sunHor = Astronomy.Horizon(now, obs, sunEq.ra, sunEq.dec, 'normal');
    const moonHor = Astronomy.Horizon(now, obs, moonEq.ra, moonEq.dec, 'normal');

    // Phase et illumination de la Lune
    const moonPhaseAngle = Astronomy.MoonPhase(now);
    const moonIllum = ((1 - Math.cos((moonPhaseAngle * Math.PI) / 180)) / 2) * 100;

    // Statut d'illumination du site local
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
      siteStatus,
    };
  }, [lat, lon, now]);

  // Coordonnées SVG des points d'intérêt sur la carte (Equirectangulaire)
  const sunX = ((ephem.sunLng + 180) % 360);
  const sunY = 90 - ephem.sunLat;

  const moonX = ((ephem.moonLng + 180) % 360);
  const moonY = 90 - ephem.moonLat;
  const visibleMoonX = getVisibleMapMarkerX(moonX);
  const moonLabelOffset = moonX > visibleMoonX ? -8 : moonX < visibleMoonX ? 8 : 0;

  const siteX = ((lon + 180) % 360);
  const siteY = 90 - lat;

  // Tracé du terminateur Jour/Nuit et du crépuscule civil
  const terminatorPaths = useMemo(() => computeTerminatorPaths(ephem.sunLat, ephem.sunLng, 0), [ephem.sunLat, ephem.sunLng]);
  const civilTwilightPaths = useMemo(() => computeTerminatorPaths(ephem.sunLat, ephem.sunLng, -6), [ephem.sunLat, ephem.sunLng]);

  // Libellé de statut d'illumination local
  const siteStatusLabel = useMemo(() => {
    switch (ephem.siteStatus) {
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
  }, [ephem.siteStatus, language]);

  // Couleurs lumineuses et réalistes de la Terre (Plein Jour éclatant)
  const oceanColor = isDark ? '#0A2540' : '#1D4ED8';
  const continentFill = isDark ? '#1F4E34' : '#2E7D32';
  const continentStroke = isDark ? '#2E6948' : '#388E3C';

  const timeUtcStr = now.toISOString().substring(11, 19) + ' UTC';

  return (
    <View style={styles.container}>
      {/* ── 1. En-tête de la Carte XEphem ── */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <Text style={[styles.titleText, { color: theme.textSecondary }]}>
          {isRTL ? 'رؤية الأرض والنهار/الليل' : language === 'en' ? 'EARTH VIEW & TERMINATOR' : 'VUE TERRE & TERMINATEUR'}
        </Text>

        {/* Badge heure UTC live (pastille info harmonisée) */}
        <View
          style={[
            styles.utcBadge,
            {
              backgroundColor: isDark ? theme.emeraldTint : theme.emeraldMuted,
              borderColor: theme.emerald,
              borderWidth: 1,
            },
          ]}
        >
          <Feather name="clock" size={11} color={isDark ? theme.emeraldLight : theme.emerald} />
          <Text style={[styles.utcText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
            {isRTL ? toArabicDigits(timeUtcStr) : timeUtcStr}
          </Text>
        </View>
      </View>

      {/* ── 2. Planisphère Vectoriel Mondial, Masse Nuageuse & Terminateur ── */}
      <View style={styles.mapWrapper}>
        {/* Couche 1 : Terre, Océan & Éclat Solaire Diurne Lumineux */}
        <Svg width="100%" height="100%" viewBox="0 0 360 180">
          <Defs>
            <ClipPath id="dayMapClip">
              <Rect x="0" y="0" width="360" height="180" rx="20" ry="20" />
            </ClipPath>
            {/* Illumination solaire directe du jour (éclat diurne naturel) */}
            <RadialGradient id="daylightGlow" cx={sunX} cy={sunY} r="180" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.48" />
              <Stop offset="30%" stopColor="#FEF08A" stopOpacity="0.28" />
              <Stop offset="70%" stopColor="#93C5FD" stopOpacity="0.12" />
              <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <G clipPath="url(#dayMapClip)">
            {/* Océan Terrestre Bleu Vif */}
            <Rect x="0" y="0" width="360" height="180" fill={oceanColor} />

            {/* Lignes de référence céleste : Équateur & Greenwich */}
            <Line x1="0" y1="90" x2="360" y2="90" stroke="#FDE047" strokeDasharray="3,4" strokeWidth="0.7" opacity="0.35" />
            <Line x1="180" y1="0" x2="180" y2="180" stroke="#38BDF8" strokeDasharray="3,4" strokeWidth="0.7" opacity="0.35" />

            {/* Tropiques */}
            <Line x1="0" y1="66.6" x2="360" y2="66.6" stroke="#94A3B8" strokeDasharray="1,5" strokeWidth="0.5" opacity="0.25" />
            <Line x1="0" y1="113.4" x2="360" y2="113.4" stroke="#94A3B8" strokeDasharray="1,5" strokeWidth="0.5" opacity="0.25" />

            {/* Continents de la Terre (Base vectorielle rigoureuse XEphem) */}
            <Path d={XEPHEM_WORLD_MAP_D} fill={continentFill} stroke={continentStroke} strokeWidth="0.6" />

            {/* Éclat solaire plein jour (donne toute sa luminosité au côté jour) */}
            <Rect x="0" y="0" width="360" height="180" fill="url(#daylightGlow)" />
          </G>
        </Svg>

        {/* Couche 2 : Masse Nuageuse Mondiale par Satellite en Direct (RealEarth NOAA/SSEC IR) */}
        {showClouds && (
          <GlobalSatelliteCloudLayer language={language} />
        )}

        {/* Couche 3 : Nuit Noire Céleste & Points Astronomiques XEphem */}
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 180"
          style={[StyleSheet.absoluteFillObject, { zIndex: 2, elevation: 2 }]}
          pointerEvents="none"
        >
          <Defs>
            <ClipPath id="nightMapClip">
              <Rect x="0" y="0" width="360" height="180" rx="20" ry="20" />
            </ClipPath>
          </Defs>

          <G clipPath="url(#nightMapClip)">
            {/* Ombre du Crépuscule civil */}
            {civilTwilightPaths.poly ? (
              <Path d={civilTwilightPaths.poly} fill="#020617" opacity="0.28" />
            ) : null}

            {/* Ombre de la Nuit (Terminateur Solaire) */}
            {terminatorPaths.poly ? (
              <Path d={terminatorPaths.poly} fill="#020617" opacity="0.68" />
            ) : null}

            {/* Ligne lumineuse du terminateur (frontière aube/crépuscule) */}
            {terminatorPaths.line ? (
              <Path d={terminatorPaths.line} stroke="#FDE047" strokeWidth="0.8" fill="none" opacity="0.55" />
            ) : null}

            {/* ── ☀️ POINT SOUS-SOLAIRE & TRACÉS (Subsolar point) ── */}
            <G>
              {/* Tracé de la course solaire (parallèle de déclinaison) */}
              <Line
                x1="0"
                y1={sunY}
                x2="360"
                y2={sunY}
                stroke="#FDE047"
                strokeDasharray="2,5"
                strokeWidth="0.6"
                opacity="0.45"
              />
              {/* Tracé d'anneau de visée / ciblage */}
              <Circle
                cx={sunX}
                cy={sunY}
                r="11"
                fill="none"
                stroke="#FDE047"
                strokeWidth="0.8"
                strokeDasharray="2,2"
                opacity="0.85"
              />
              {/* Réticule de visée fin */}
              <Line x1={sunX - 14} y1={sunY} x2={sunX - 10} y2={sunY} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />
              <Line x1={sunX + 10} y1={sunY} x2={sunX + 14} y2={sunY} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />
              <Line x1={sunX} y1={sunY - 14} x2={sunX} y2={sunY - 10} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />
              <Line x1={sunX} y1={sunY + 10} x2={sunX} y2={sunY + 14} stroke="#FDE047" strokeWidth="0.8" opacity="0.8" />

              {/* Icône PNG du Soleil */}
              <SvgImage
                href={SUN_IMG}
                x={sunX - 7}
                y={sunY - 7}
                width="14"
                height="14"
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Libellé discret */}
              <SvgText
                x={sunX}
                y={Math.max(12, sunY - 13)}
                fontSize="7"
                fontWeight="800"
                fill="#FDE047"
                textAnchor="middle"
              >
                {isRTL ? 'السمت الشمسي' : language === 'en' ? 'Sun' : 'Soleil'}
              </SvgText>
            </G>

            {/* ── 🌙 POINT SOUS-LUNAIRE & TRACÉS (Sublunar point) ── */}
            <G>
              {/* Tracé de la course lunaire (parallèle de déclinaison) */}
              <Line
                x1="0"
                y1={moonY}
                x2="360"
                y2={moonY}
                stroke="#CBD5E1"
                strokeDasharray="2,5"
                strokeWidth="0.6"
                opacity="0.35"
              />
              {/* Tracé d'anneau de visée / ciblage */}
              {visibleMoonX !== moonX && (
                <>
                  <Line x1={moonX} y1={moonY} x2={visibleMoonX} y2={moonY} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.8" />
                  <Circle cx={moonX} cy={moonY} r="2" fill="#CBD5E1" />
                </>
              )}
              <Circle
                cx={visibleMoonX}
                cy={moonY}
                r="10"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="0.8"
                strokeDasharray="2,2"
                opacity="0.75"
              />
              {/* Réticule de visée fin */}
              <Line x1={visibleMoonX - 13} y1={moonY} x2={visibleMoonX - 9} y2={moonY} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />
              <Line x1={visibleMoonX + 9} y1={moonY} x2={visibleMoonX + 13} y2={moonY} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />
              <Line x1={visibleMoonX} y1={moonY - 13} x2={visibleMoonX} y2={moonY - 9} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />
              <Line x1={visibleMoonX} y1={moonY + 9} x2={visibleMoonX} y2={moonY + 13} stroke="#CBD5E1" strokeWidth="0.8" opacity="0.75" />

              {/* Icône PNG de la Lune */}
              <SvgImage
                href={MOON_IMG}
                x={visibleMoonX - 6}
                y={moonY - 6}
                width="12"
                height="12"
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Libellé discret */}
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

            {/* ── 📍 SITE DE L'OBSERVATEUR (Grand Yoff / Dakar) ── */}
            <G>
              <Circle cx={siteX} cy={siteY} r="7" fill="none" stroke="#10B981" strokeWidth="1.2" opacity="0.7" />
              <Circle cx={siteX} cy={siteY} r="3" fill="#10B981" />
              <SvgText
                x={siteX < 40 ? siteX + 6 : siteX > 320 ? siteX - 6 : siteX}
                y={Math.max(14, Math.min(170, siteY - 8))}
                fontSize="8"
                fontWeight="800"
                fill="#FFFFFF"
                stroke="#000000"
                strokeWidth="2"
                textAnchor={siteX < 40 ? 'start' : siteX > 320 ? 'end' : 'middle'}
              >
                📍 {cityName}
              </SvgText>
              <SvgText
                x={siteX < 40 ? siteX + 6 : siteX > 320 ? siteX - 6 : siteX}
                y={Math.max(14, Math.min(170, siteY - 8))}
                fontSize="8"
                fontWeight="800"
                fill="#34D399"
                textAnchor={siteX < 40 ? 'start' : siteX > 320 ? 'end' : 'middle'}
              >
                📍 {cityName}
              </SvgText>
            </G>
          </G>

          {/* Bordure vectorielle concentrique parfaitement anti-aliasée */}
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
              color="#f2e7d2"
            />
            <Text style={[styles.toggleBtnText, { color: '#f2e7d2' }]}>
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
              backgroundColor: showClouds ? (isDark ? theme.emeraldTint : theme.emeraldMuted) : theme.card,
              borderColor: showClouds ? theme.emerald : theme.cardBorder,
            },
          ]}
          onPress={() => setShowClouds(!showClouds)}
          activeOpacity={0.7}
        >
          <Feather name="cloud" size={12} color={showClouds ? theme.emerald : theme.textMuted} />
          <Text
            style={[
              styles.cloudPillText,
              { color: showClouds ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textSecondary, fontWeight: '600' },
            ]}
          >
            {cloudCoverPct != null
              ? (isRTL ? `سحب: ${toArabicDigits(cloudCoverPct)}٪` : language === 'en' ? `Clouds: ${cloudCoverPct}%` : `Nuages : ${cloudCoverPct}%`)
              : (isRTL ? 'الكتلة السحابية' : language === 'en' ? 'Cloud Cover' : 'Masse nuageuse')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── 5. Télémétrie Céleste Complète XEphem ── */}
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
              {formatCoord(ephem.sunLat, true, isRTL)}
            </Text>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(ephem.sunLng, false, isRTL)}
            </Text>
            <Text style={[styles.tileHighlight, { color: theme.goldText }]}>
              {isRTL ? `الارتفاع: ${toArabicDigits(ephem.sunAlt.toFixed(1))}°` : `Alt: ${ephem.sunAlt.toFixed(1)}°`}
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
              {formatCoord(ephem.moonLat, true, isRTL)}
            </Text>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(ephem.moonLng, false, isRTL)}
            </Text>
            <Text style={[styles.tileHighlight, { color: theme.cyan }]}>
              {isRTL ? `مضاء: ${toArabicDigits(Math.round(ephem.moonIllum))}٪` : language === 'en' ? `${Math.round(ephem.moonIllum)}% illuminated` : `${Math.round(ephem.moonIllum)}% éclairé`}
            </Text>
          </View>

          <View style={[styles.tileDivider, { backgroundColor: theme.line }]} />

          {/* Tuile 3 : Site Local & Observation */}
          <View style={styles.telemetryTile}>
            <View style={[styles.tileHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.miniDot, { backgroundColor: '#10B981' }]} />
              <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>
                {cityName}
              </Text>
            </View>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(lat, true, isRTL)}
            </Text>
            <Text style={[styles.tileCoord, { color: theme.textSecondary }]}>
              {formatCoord(lon, false, isRTL)}
            </Text>
            <Text style={[styles.tileHighlight, { color: theme.emeraldLight }]}>
              {temperatureC != null ? `${isRTL ? toArabicDigits(temperatureC) : temperatureC}°C · ` : ''}{siteStatusLabel}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 6,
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
});
