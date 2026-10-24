import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Svg, {
  Circle,
  Line,
  Path,
  Defs,
  RadialGradient,
  Stop,
  Text as SvgText,
  G,
} from 'react-native-svg';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits, getTranslation } from '../lib/i18n/translations';
import { KAABA_LAT, KAABA_LNG, KAABA_ELEVATION } from '../lib/compass/qiblaMath';
import {
  computeCelestialSky,
  VisibleBodyItem,
  VB,
  CX,
  CY,
  R_HORIZON,
} from '../lib/celestialService';
import { StarAstroIcon } from './StarAstroIcon';
import { GoldBorderCard } from './GoldBorderCard';
import { MOON_FRAMES } from '../lib/moonFrameMap';
import { getMoonView } from '../lib/moonDisplay';
import { moonLitPath } from '../lib/skyBodies';
import { moonLitAngleOnZenithChart } from '../lib/skyPath';

const CELESTIAL_PHOTOS: Record<string, any> = {
  sun: require('../assets/celestial/sun.png'),
  moon: require('../assets/celestial/moon.png'),
  mercury: require('../assets/celestial/mercury.png'),
  venus: require('../assets/celestial/venus.png'),
  earth: require('../assets/celestial/earth.png'),
  mars: require('../assets/celestial/mars.png'),
  jupiter: require('../assets/celestial/jupiter.png'),
  saturn: require('../assets/celestial/saturn.png'),
  uranus: require('../assets/celestial/uranus.png'),
  neptune: require('../assets/celestial/neptune.png'),
  pluto: require('../assets/celestial/pluto.png'),
};

export interface VisibleCelestialBodiesCardProps {
  lat: number;
  lon: number;
  /**
   * Instant affiché. S'il est omis, la carte utilise l'heure réelle, rafraîchie toutes les minutes
   * (l'ancien `date = new Date()` par défaut recréait la date à chaque rendu et annulait les useMemo).
   */
  date?: Date;
  cityName?: string;
  language?: SupportedLanguage;
}

export const VisibleCelestialBodiesCard: React.FC<VisibleCelestialBodiesCardProps> = ({
  lat,
  lon,
  date: dateProp,
  cityName,
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = language === 'ar';

  // Horloge interne : stable entre deux rendus, rafraîchie chaque minute (sauf si `date` est imposée).
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useEffect(() => {
    if (dateProp) return;
    const id = setInterval(() => setLiveNow(new Date()), 60000);
    return () => clearInterval(id);
  }, [dateProp]);
  const date = dateProp ?? liveNow;

  const [viewMode, setViewMode] = useState<'local' | 'kaaba'>('local');
  const [activeFilter, setActiveFilter] = useState<'all' | 'planetsMoon' | 'stars'>('all');
  const [sortBy, setSortBy] = useState<'alt' | 'mag'>('alt');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const effectiveLat = viewMode === 'kaaba' ? KAABA_LAT : lat;
  const effectiveLon = viewMode === 'kaaba' ? KAABA_LNG : lon;
  const effectiveElevation = viewMode === 'kaaba' ? KAABA_ELEVATION : 0;

  // Calcul astronomique conforme et partagé entre la carte et la liste
  const celestialData = useMemo(() => {
    return computeCelestialSky(effectiveLat, effectiveLon, date, language, effectiveElevation);
  }, [effectiveLat, effectiveLon, date, language, effectiveElevation]);

  // Vue de la Lune (photo + rotation + fraction + orientation), mémoïsée à la minute dans moonDisplay.ts
  const moonView = useMemo(
    () => getMoonView(date, effectiveLat, effectiveLon),
    [date, effectiveLat, effectiveLon]
  );

  const filteredItems = useMemo(() => {
    let list: VisibleBodyItem[] = [];
    if (activeFilter === 'all') {
      list = [...celestialData.allVisible];
    } else if (activeFilter === 'planetsMoon') {
      list = [...celestialData.planetsAndMoon];
    } else {
      list = [...celestialData.stars];
    }

    if (sortBy === 'alt') {
      list.sort((a, b) => b.altitude - a.altitude);
    } else {
      list.sort((a, b) => a.magnitude - b.magnitude);
    }
    return list;
  }, [celestialData, activeFilter, sortBy]);

  const INITIAL_COUNT = 6;
  const displayedItems = isExpanded
    ? filteredItems
    : filteredItems.slice(0, INITIAL_COUNT);
  const hasMore = filteredItems.length > INITIAL_COUNT;

  // Points cardinaux
  const cardinals = useMemo(() => {
    if (language === 'ar') {
      return { N: 'ش', E: 'ق', S: 'ج', W: 'غ' };
    }
    if (language === 'fr') {
      return { N: 'N', E: 'E', S: 'S', W: 'O' };
    }
    return { N: 'N', E: 'E', S: 'S', W: 'W' };
  }, [language]);

  const r30 = ((90 - 30) / 90) * R_HORIZON;
  const r60 = ((90 - 60) / 90) * R_HORIZON;

  // Helper pour l'icône photographique spatiale réelle de chaque astre
  const renderBodyIcon = (item: VisibleBodyItem) => {
    if (item.type === 'moon') {
      const moonPhoto = MOON_FRAMES[moonView.frameNumber];
      return (
        <View style={styles.iconBox}>
          <View
            style={[
              styles.moonDiskContainer,
              {
                borderColor: isDark ? 'rgba(207, 174, 104, 0.45)' : 'rgba(177, 131, 54, 0.35)',
                backgroundColor: isDark ? '#070C16' : '#0B1424',
              },
            ]}
          >
            <Image
              source={moonPhoto}
              style={[styles.moonDiskImage, { transform: [{ rotate: `${moonView.rotationDeg.toFixed(1)}deg` }] }]}
              resizeMode="cover"
            />
          </View>
        </View>
      );
    }

    const photo = CELESTIAL_PHOTOS[item.key] || (item.type === 'sun' ? CELESTIAL_PHOTOS.sun : null);

    if (photo) {
      return (
        <View style={styles.iconBox}>
          <Image
            source={photo}
            style={styles.photoIcon}
            resizeMode="contain"
          />
        </View>
      );
    }
    // Étoile avec diffraction astronomique et couleur spectrale réelle
    return (
      <View style={styles.iconBox}>
        <StarAstroIcon starKey={item.key} magnitude={item.magnitude} size={28} />
      </View>
    );
  };

  // ── Lune sur la carte zénithale : croissant / gibbeuse réel, orienté vers le Soleil ──
  const renderDomeMoon = () => {
    const moon = celestialData.moon;
    if (!moon) return null;
    const R = 6.5;
    // Côté éclairé : angle du ciel réel (depuis le zénith) transposé sur la carte vue de dessus (est à droite)
    const litAngle = moonLitAngleOnZenithChart(moon.x, moon.y, CX, CY, moonView.limbClockAngleDeg);
    const litPath = moonView.fraction >= 0.995 ? '' : moonLitPath(0, 0, R, moonView.fraction);

    return (
      <G>
        <Circle cx={moon.x} cy={moon.y} r={9.5} fill="url(#moon_glow)" />
        {/* Disque entier (côté nuit sombre et subtil, sans contour blanc éblouissant) */}
        <Circle cx={moon.x} cy={moon.y} r={R} fill="#0d1424" stroke="rgba(255, 255, 255, 0.18)" strokeWidth={0.5} />
        {/* Partie éclairée vive avec découpe nette du croissant */}
        {moonView.fraction >= 0.995 ? (
          <Circle cx={moon.x} cy={moon.y} r={R} fill="#FFF3D1" />
        ) : litPath ? (
          <G transform={`translate(${moon.x}, ${moon.y}) rotate(${litAngle.toFixed(1)})`}>
            <Path d={litPath} fill="#FFF3D1" />
          </G>
        ) : null}
        <SvgText
          x={moon.labelX}
          y={moon.labelY}
          fill="#F2E7D2"
          fontSize={8.5}
          fontWeight="800"
          textAnchor="middle"
        >
          {language === 'ar'
            ? `القمر (${toArabicDigits(moon.illumStr || '')}٪)`
            : `Lune (${moon.illumStr || ''}%)`}
        </SvgText>
      </G>
    );
  };

  return (
    <View style={styles.card}>
      {/* ── 1. En-tête : Style avec sélecteur Vue Locale vs Sainte Kaaba ── */}
      <View style={[styles.cardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
        <Text style={[styles.cardHeaderTitle, { color: theme.textSecondary, flex: 1 }]}>
          {isRTL
            ? 'الأجرام المرئية فوق الأفق'
            : language === 'en'
              ? 'VISIBLE CELESTIAL BODIES ABOVE THE HORIZON'
              : "ASTRES VISIBLES AU-DESSUS DE L'HORIZON"}
        </Text>

        {/* Sélecteur compact Vue Locale / Kaaba */}
        <View
          style={[
            styles.viewModeSelector,
            {
              backgroundColor: isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.06)',
              borderColor: isDark ? 'rgba(207, 174, 104, 0.35)' : 'rgba(177, 131, 54, 0.25)',
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.viewModeBtn,
              viewMode === 'local' && {
                backgroundColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.18)',
                borderColor: theme.gold,
                borderWidth: 0.5,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
              setViewMode('local');
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="location-sharp" size={11} color={viewMode === 'local' ? theme.gold : theme.textMuted} />
            <Text
              style={[
                styles.viewModeText,
                { color: viewMode === 'local' ? theme.gold : theme.textMuted },
                viewMode === 'local' && styles.viewModeTextActive,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {isRTL ? 'محلي' : language === 'en' ? 'Local' : 'Locale'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.viewModeBtn,
              viewMode === 'kaaba' && {
                backgroundColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.18)',
                borderColor: theme.gold,
                borderWidth: 0.5,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
              setViewMode('kaaba');
            }}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: 10 }}>🕋</Text>
            <Text
              style={[
                styles.viewModeText,
                { color: viewMode === 'kaaba' ? theme.gold : theme.textMuted },
                viewMode === 'kaaba' && styles.viewModeTextActive,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {isRTL ? 'الكعبة المشرفة' : language === 'en' ? 'Holy Kaaba' : 'Ste Kaaba'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── 2. Carte du Ciel en projection azimutale locale (Falak 360°) ── */}
      <View style={styles.svgWrap}>
        <Svg width={320} height={320} viewBox={`0 0 ${VB} ${VB}`}>
          <Defs>
            <RadialGradient id="sky_bg" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#0d1424" />
              <Stop offset="80%" stopColor="#0a0f1e" />
              <Stop offset="100%" stopColor="#060913" />
            </RadialGradient>
            <RadialGradient id="moon_glow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="rgba(242, 230, 193, 0.14)" />
              <Stop offset="70%" stopColor="rgba(242, 230, 193, 0.03)" />
              <Stop offset="100%" stopColor="transparent" />
            </RadialGradient>
          </Defs>

          {/* Fond ciel Falak */}
          <Circle cx={CX} cy={CY} r={R_HORIZON} fill="url(#sky_bg)" />

          {/* Cercles d'altitude (30° et 60°) */}
          <Circle
            cx={CX}
            cy={CY}
            r={r30}
            fill="none"
            stroke="#232c47"
            strokeWidth={0.8}
            strokeDasharray="3 4"
          />
          <Circle
            cx={CX}
            cy={CY}
            r={r60}
            fill="none"
            stroke="#232c47"
            strokeWidth={0.8}
            strokeDasharray="3 4"
          />

          {/* Méridiens N-S et E-O */}
          <Line
            x1={CX}
            y1={CY - R_HORIZON}
            x2={CX}
            y2={CY + R_HORIZON}
            stroke="#232c47"
            strokeWidth={0.8}
            strokeDasharray="3 5"
          />
          <Line
            x1={CX - R_HORIZON}
            y1={CY}
            x2={CX + R_HORIZON}
            y2={CY}
            stroke="#232c47"
            strokeWidth={0.8}
            strokeDasharray="3 5"
          />

          {/* Marque centrale du Zénith (+90°) */}
          <Circle cx={CX} cy={CY} r={2} fill="#8b93ad" />

          {/* Cercle d'Horizon extérieur (0°) */}
          <Circle
            cx={CX}
            cy={CY}
            r={R_HORIZON}
            fill="none"
            stroke="#3b4668"
            strokeWidth={1.6}
          />

          {/* Points cardinaux */}
          <SvgText
            x={CX}
            y={CY - R_HORIZON - 10}
            fill="#CFAE68"
            fontSize={20}
            fontWeight="900"
            textAnchor="middle"
          >
            {cardinals.N}
          </SvgText>
          <SvgText
            x={CX + R_HORIZON + 18}
            y={CY + 7}
            fill="#CFAE68"
            fontSize={20}
            fontWeight="900"
            textAnchor="middle"
          >
            {cardinals.E}
          </SvgText>
          <SvgText
            x={CX}
            y={CY + R_HORIZON + 24}
            fill="#CFAE68"
            fontSize={20}
            fontWeight="900"
            textAnchor="middle"
          >
            {cardinals.S}
          </SvgText>
          <SvgText
            x={CX - R_HORIZON - 18}
            y={CY + 7}
            fill="#CFAE68"
            fontSize={20}
            fontWeight="900"
            textAnchor="middle"
          >
            {cardinals.W}
          </SvgText>

          {/* 1. Étoiles visibles avec lueur et noms */}
          {celestialData.stars.map((s) => (
            <G key={s.key}>
              {s.mag <= 0.5 && (
                <Circle
                  cx={s.x}
                  cy={s.y}
                  r={s.dotR * 2.2}
                  fill="rgba(223, 228, 242, 0.22)"
                />
              )}
              <Circle
                cx={s.x}
                cy={s.y}
                r={s.dotR}
                fill={s.mag <= 1.0 ? '#ffffff' : '#c9cfe4'}
              />
              {s.mag <= 1.2 && (
                <SvgText
                  x={s.x + s.dotR + 3}
                  y={s.y + 3}
                  fill="rgba(201, 207, 228, 0.85)"
                  fontSize={8.5}
                  fontWeight="600"
                  textAnchor="start"
                >
                  {s.label}
                </SvgText>
              )}
            </G>
          ))}

          {/* 2. Planètes visibles (losanges colorés avec étiquettes) */}
          {celestialData.planetsAndMoon
            .filter((p) => p.type === 'planet')
            .map((pl) => {
              const sz = 4.8;
              const pathD = `M ${pl.x} ${pl.y - sz} L ${pl.x + sz} ${pl.y} L ${pl.x} ${pl.y + sz} L ${pl.x - sz} ${pl.y} Z`;
              return (
                <G key={pl.key}>
                  <Circle cx={pl.x} cy={pl.y} r={sz * 1.8} fill={pl.color} opacity={0.25} />
                  <Path d={pathD} fill={pl.color} stroke="#0a0f1e" strokeWidth={0.8} />
                  <SvgText
                    x={pl.x}
                    y={pl.y + sz + 9}
                    fill={pl.color}
                    fontSize={9}
                    fontWeight="800"
                    textAnchor="middle"
                  >
                    {pl.label}
                  </SvgText>
                </G>
              );
            })}

          {/* 3. La Lune en direct (si au-dessus de l'horizon), avec sa vraie phase orientée */}
          {renderDomeMoon()}

          {/* 4. Le Soleil (si en plein jour) */}
          {celestialData.sun && (
            <G>
              <Circle cx={celestialData.sun.x} cy={celestialData.sun.y} r={16} fill="rgba(245, 190, 56, 0.35)" />
              <Circle cx={celestialData.sun.x} cy={celestialData.sun.y} r={7} fill="#e3b34c" stroke="#fff9e6" strokeWidth={1} />
              <SvgText
                x={celestialData.sun.x}
                y={celestialData.sun.y + 17}
                fill="#e3b34c"
                fontSize={9}
                fontWeight="800"
                textAnchor="middle"
              >
                {language === 'ar' ? 'الشمس' : language === 'en' ? 'Sun' : 'Soleil'}
              </SvgText>
            </G>
          )}
        </Svg>
      </View>

      {/* Légende en bas de carte */}
      <View style={[styles.legendRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={styles.legendItem}>
          <View style={[styles.dotLegend, { backgroundColor: '#ffffff' }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>
            {language === 'ar' ? 'نجوم' : language === 'en' ? 'Stars' : 'Étoiles'}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.diamondLegend, { backgroundColor: '#f7e39e' }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>
            {language === 'ar' ? 'كواكب' : language === 'en' ? 'Planets' : 'Planètes'}
          </Text>
        </View>
        {celestialData.moon && (
          <View style={styles.legendItem}>
            <View style={[styles.dotLegend, { backgroundColor: '#f2e6c1' }]} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>
              {language === 'ar' ? 'القمر' : language === 'en' ? 'Moon' : 'Lune'}
            </Text>
          </View>
        )}
      </View>

      {/* Séparateur élégant entre le dôme céleste et la liste */}
      <View
        style={[
          styles.sectionDivider,
          {
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      />

      {/* ── 3. Filtres & Tri (Chips) ── */}
      <View style={[styles.controlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.filterGroup, isRTL && { flexDirection: 'row-reverse' }]}>
          {[
            { key: 'all' as const, label: `${t.filterAll} (${celestialData.countTotal})` },
            { key: 'planetsMoon' as const, label: `${t.filterPlanetsMoon} (${celestialData.planetsAndMoon.length})` },
            { key: 'stars' as const, label: `${t.filterStars} (${celestialData.stars.length})` },
          ].map((item) => {
            const isSelected = activeFilter === item.key;
            return (
              <GoldBorderCard
                key={item.key}
                borderWidth={1.5}
                borderRadius={14}
                angle="diagonal"
                innerBackgroundColor={
                  isDark
                    ? (isSelected ? theme.emerald : theme.cardAlt)
                    : (isSelected ? '#f2e7d2' : theme.badgeBg)
                }
              >
                <TouchableOpacity
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: 'transparent',
                      borderWidth: 0,
                    },
                  ]}
                  onPress={() => setActiveFilter(item.key)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: isDark
                          ? (isSelected ? '#FFFFFF' : theme.textSecondary)
                          : (isSelected ? theme.badgeBg : '#f2e7d2'),
                      },
                      isSelected && { fontWeight: '800' },
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              </GoldBorderCard>
            );
          })}
        </View>

        {/* Bouton de bascule de Tri (Alt vs Mag) */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={14}
          angle="diagonal"
          innerBackgroundColor={isDark ? theme.cardAlt : theme.badgeBg}
        >
          <TouchableOpacity
            style={[
              styles.sortBtn,
              {
                backgroundColor: 'transparent',
                borderWidth: 0,
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
            onPress={() => setSortBy((prev) => (prev === 'alt' ? 'mag' : 'alt'))}
            activeOpacity={0.7}
          >
            <Ionicons
              name={sortBy === 'alt' ? 'arrow-up-circle-outline' : 'sparkles'}
              size={13}
              color={isDark ? theme.emerald : '#f2e7d2'}
            />
            <Text style={[styles.sortBtnText, { color: isDark ? theme.textSecondary : '#f2e7d2' }]}>
              {sortBy === 'alt' ? t.altitudeLabel : t.magnitudeLabel}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>
      </View>

      {/* ── 4. Liste des astres visibles ── */}
      <View style={styles.listContainer}>
        {displayedItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="cloud-outline" size={28} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t.noBodiesVisible}
            </Text>
          </View>
        ) : (
          displayedItems.map((item, idx) => {
            const isLast = idx === displayedItems.length - 1;
            return (
              <View
                key={item.id}
                style={[
                  styles.itemRow,
                  isRTL && { flexDirection: 'row-reverse' },
                  !isLast && { borderBottomWidth: 1, borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' },
                ]}
              >
                {/* Icône photographique ou spectrale de l'astre */}
                {renderBodyIcon(item)}

                {/* Nom et Constellation / Catégorie */}
                <View style={[styles.itemCenter, isRTL && { alignItems: 'flex-end' }]}>
                  <View style={[styles.nameRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.bodyName, { color: theme.textPrimary }]}>
                      {item.name}
                    </Text>
                    <View style={[styles.categoryBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
                      <Text style={[styles.categoryText, { color: theme.textMuted }]}>
                        {item.categoryOrConstellation}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.azimuthRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Feather name="compass" size={11} color={theme.emerald} />
                    <Text style={[styles.azimuthText, { color: theme.textMuted }]}>
                      {isRTL
                        ? `السمت: ${item.azimuthFormatted} · ${item.directionLabel}`
                        : `Az. ${item.azimuthFormatted} · ${item.directionLabel}`}
                    </Text>
                  </View>
                </View>

                {/* Métriques à droite : Altitude et Magnitude/Éclat */}
                <View style={[styles.itemRight, isRTL && { alignItems: 'flex-start' }]}>
                  <View style={[styles.altPill, { backgroundColor: theme.emeraldMuted, borderColor: theme.borderGold }]}>
                    <Ionicons name="arrow-up" size={11} color={theme.emerald} />
                    <Text style={[styles.altText, { color: theme.emerald }]}>
                      {item.altitudeFormatted}
                    </Text>
                  </View>
                  <Text style={[styles.magText, { color: theme.textMuted }]}>
                    {item.type === 'moon'
                      ? item.magnitudeFormatted
                      : isRTL
                        ? `قدر: ${item.magnitudeFormatted}`
                        : `Mag. ${item.magnitudeFormatted}`}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* ── 5. Bouton "Voir plus" / "Voir moins" ── */}
      {hasMore && (
        <TouchableOpacity
          style={[
            styles.expandBtn,
            { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
          onPress={() => setIsExpanded(!isExpanded)}
          activeOpacity={0.7}
        >
          <Text style={[styles.expandBtnText, { color: theme.emerald }]}>
            {isExpanded
              ? (isRTL ? 'إظهار أقل' : language === 'en' ? 'Show less' : 'Afficher moins')
              : (isRTL
                ? `عرض كل الأجرام (${toArabicDigits(filteredItems.length)})`
                : language === 'en'
                  ? `Show all ${filteredItems.length} bodies (+${filteredItems.length - INITIAL_COUNT})`
                  : `Voir tous les ${filteredItems.length} astres (+${filteredItems.length - INITIAL_COUNT})`)}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={theme.emerald}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginTop: 2,
    marginBottom: 20,
  },
  cardHeader: {
    width: '100%',
    paddingHorizontal: 2,
    paddingTop: 4,
    paddingBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  viewModeSelector: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 2,
    borderWidth: 1,
    gap: 2,
    flexShrink: 0,
  },
  viewModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 13,
    gap: 3,
  },
  viewModeText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  viewModeTextActive: {
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dotLegend: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  diamondLegend: {
    width: 7,
    height: 7,
    transform: [{ rotate: '45deg' }],
  },
  legendText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  sectionDivider: {
    height: 1,
    width: '100%',
    marginVertical: 14,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 6,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  sortBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  listContainer: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoIcon: {
    width: 28,
    height: 28,
  },
  moonDiskContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  moonDiskImage: {
    width: 31,
    height: 31,
  },
  itemCenter: {
    flex: 1,
    justifyContent: 'center',
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  bodyName: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  categoryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  azimuthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  azimuthText: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
  },
  altPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  altText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    color: '#10B981',
    fontVariant: ['tabular-nums'],
  },
  magText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyText: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    textAlign: 'center',
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
  },
  expandBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
});
