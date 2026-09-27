import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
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
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

export interface SkyMapViewProps {
  lat: number;
  lon: number;
  date?: Date;
  language?: SupportedLanguage;
  size?: number;
}

import {
  computeCelestialSky,
  VB,
  CX,
  CY,
  R_HORIZON,
} from '../lib/celestialService';

export function SkyMapView({
  lat,
  lon,
  date = new Date(),
  language = 'fr',
  size = 320,
}: SkyMapViewProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  // Calcul astronomique topocentrique local (partagé avec la liste des astres)
  const celestialData = useMemo(() => {
    return computeCelestialSky(lat, lon, date, language);
  }, [lat, lon, date, language]);

  const visibleStars = celestialData.stars;
  const visiblePlanets = celestialData.planetsAndMoon.filter((p) => p.type === 'planet');
  const moonItem = celestialData.moon;
  const sunItem = celestialData.sun;
  const countTotal = celestialData.countTotal;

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

  return (
    <View style={[styles.container, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* En-tête de la carte céleste */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconWrap, { backgroundColor: theme.emeraldMuted }]}>
            <Ionicons name="telescope-outline" size={17} color={theme.emerald} />
          </View>
          <View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {language === 'ar' ? 'خريطة السماء المباشرة' : language === 'en' ? 'Live Sky Map' : 'Carte du Ciel en direct'}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              {language === 'ar'
                ? 'إسقاط سمتي محلي · السمت في المركز'
                : language === 'en'
                ? 'Local azimuthal stereographic projection · Zenith at center'
                : 'Projection azimutale locale · Zénith au centre'}
            </Text>
          </View>
        </View>

        {/* Badge compteur d'astres visibles */}
        <View style={[styles.badge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <Text style={[styles.badgeText, { color: theme.emerald }]}>
            {isRTL
              ? `${toArabicDigits(countTotal)} أجرام فوق الأفق`
              : `${countTotal} astres au-dessus`}
          </Text>
        </View>
      </View>

      {/* Le Disque Céleste SVG */}
      <View style={styles.svgWrap}>
        <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
          <Defs>
            {/* Dégradé du ciel sombre Falak */}
            <RadialGradient id="sky_bg" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#0d1424" />
              <Stop offset="80%" stopColor="#0a0f1e" />
              <Stop offset="100%" stopColor="#060913" />
            </RadialGradient>
            {/* Lueur pour la Lune */}
            <RadialGradient id="moon_glow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="rgba(242, 230, 193, 0.45)" />
              <Stop offset="100%" stopColor="rgba(242, 230, 193, 0)" />
            </RadialGradient>
          </Defs>

          {/* Fond de voûte céleste (disque sombre à l'intérieur de l'horizon) */}
          <Circle cx={CX} cy={CY} r={R_HORIZON} fill="url(#sky_bg)" />

          {/* Cercles de hauteur 30° et 60° */}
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
            y={CY - R_HORIZON - 8}
            fill="#8b93ad"
            fontSize={12}
            fontWeight="800"
            textAnchor="middle"
          >
            {cardinals.N}
          </SvgText>
          <SvgText
            x={CX + R_HORIZON + 12}
            y={CY + 4}
            fill="#8b93ad"
            fontSize={12}
            fontWeight="800"
            textAnchor="middle"
          >
            {cardinals.E}
          </SvgText>
          <SvgText
            x={CX}
            y={CY + R_HORIZON + 16}
            fill="#8b93ad"
            fontSize={12}
            fontWeight="800"
            textAnchor="middle"
          >
            {cardinals.S}
          </SvgText>
          <SvgText
            x={CX - R_HORIZON - 12}
            y={CY + 4}
            fill="#8b93ad"
            fontSize={12}
            fontWeight="800"
            textAnchor="middle"
          >
            {cardinals.W}
          </SvgText>

          {/* 1. Étoiles visibles avec lueur et noms */}
          {visibleStars.map((s) => (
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

          {/* 2. Planètes visibles (losanges colorés) */}
          {visiblePlanets.map((pl) => {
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

          {/* 3. La Lune en direct (si au-dessus de l'horizon) */}
          {moonItem && (
            <G>
              <Circle cx={moonItem.x} cy={moonItem.y} r={14} fill="url(#moon_glow)" />
              <Circle
                cx={moonItem.x}
                cy={moonItem.y}
                r={6.5}
                fill="#3a3f52"
                stroke="#e8e6d8"
                strokeWidth={0.8}
              />
              {/* Portion éclairée */}
              <Circle
                cx={moonItem.x}
                cy={moonItem.y}
                r={6.5 * Math.max(0.1, (moonItem.illum ?? 100) / 100)}
                fill="#f2e6c1"
              />
              <SvgText
                x={moonItem.labelX}
                y={moonItem.labelY}
                fill="#f2e6c1"
                fontSize={8.5}
                fontWeight="800"
                textAnchor="middle"
              >
                {language === 'ar' ? `القمر (${toArabicDigits(moonItem.illumStr || '')}٪)` : `Lune (${moonItem.illumStr || ''}%)`}
              </SvgText>
            </G>
          )}

          {/* 4. Le Soleil (si en plein jour) */}
          {sunItem && (
            <G>
              <Circle cx={sunItem.x} cy={sunItem.y} r={16} fill="rgba(245, 190, 56, 0.35)" />
              <Circle cx={sunItem.x} cy={sunItem.y} r={7} fill="#e3b34c" stroke="#fff9e6" strokeWidth={1} />
              <SvgText
                x={sunItem.x}
                y={sunItem.y + 17}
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
          <Circle cx={4} cy={4} r={3} />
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
        {moonItem && (
          <View style={styles.legendItem}>
            <View style={[styles.dotLegend, { backgroundColor: '#f2e6c1' }]} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>
              {language === 'ar' ? 'القمر' : language === 'en' ? 'Moon' : 'Lune'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    marginTop: 0,
    marginBottom: 24,
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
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
    fontWeight: '600',
  },
});
