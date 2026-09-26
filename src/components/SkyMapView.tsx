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
import * as Astronomy from 'astronomy-engine';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

export interface SkyMapViewProps {
  lat: number;
  lon: number;
  date?: Date;
  language?: SupportedLanguage;
  size?: number;
}

interface StarItem {
  key: string;
  name: { fr: string; ar: string; en: string };
  ra: number;
  dec: number;
  mag: number;
}

const BRIGHT_STARS: StarItem[] = [
  { key: 'sirius', name: { fr: 'Sirius', ar: 'الشعرى', en: 'Sirius' }, ra: 6.75, dec: -16.72, mag: -1.46 },
  { key: 'canopus', name: { fr: 'Canopus', ar: 'سهيل', en: 'Canopus' }, ra: 6.40, dec: -52.70, mag: -0.74 },
  { key: 'arcturus', name: { fr: 'Arcturus', ar: 'السماك', en: 'Arcturus' }, ra: 14.26, dec: 19.18, mag: -0.05 },
  { key: 'vega', name: { fr: 'Véga', ar: 'الواقع', en: 'Vega' }, ra: 18.62, dec: 38.78, mag: 0.03 },
  { key: 'capella', name: { fr: 'Capella', ar: 'العيوق', en: 'Capella' }, ra: 5.28, dec: 46.00, mag: 0.08 },
  { key: 'rigel', name: { fr: 'Rigel', ar: 'رجل الجوزاء', en: 'Rigel' }, ra: 5.24, dec: -8.20, mag: 0.13 },
  { key: 'procyon', name: { fr: 'Procyon', ar: 'الشامية', en: 'Procyon' }, ra: 7.65, dec: 5.22, mag: 0.34 },
  { key: 'betelgeuse', name: { fr: 'Bételgeuse', ar: 'إبط الجوزاء', en: 'Betelgeuse' }, ra: 5.92, dec: 7.41, mag: 0.50 },
  { key: 'altair', name: { fr: 'Altaïr', ar: 'الطائر', en: 'Altair' }, ra: 19.84, dec: 8.87, mag: 0.77 },
  { key: 'aldebaran', name: { fr: 'Aldébaran', ar: 'الدبران', en: 'Aldebaran' }, ra: 4.60, dec: 16.51, mag: 0.85 },
  { key: 'antares', name: { fr: 'Antarès', ar: 'قلب العقرب', en: 'Antares' }, ra: 16.49, dec: -26.43, mag: 0.96 },
  { key: 'spica', name: { fr: 'Spica', ar: 'الأعزل', en: 'Spica' }, ra: 13.42, dec: -11.16, mag: 0.98 },
  { key: 'pollux', name: { fr: 'Pollux', ar: 'التوأم', en: 'Pollux' }, ra: 7.76, dec: 28.03, mag: 1.14 },
  { key: 'fomalhaut', name: { fr: 'Fomalhaut', ar: 'فم الحوت', en: 'Fomalhaut' }, ra: 22.96, dec: -29.62, mag: 1.17 },
  { key: 'deneb', name: { fr: 'Deneb', ar: 'ذنب الدجاجة', en: 'Deneb' }, ra: 20.69, dec: 45.28, mag: 1.25 },
  { key: 'regulus', name: { fr: 'Régulus', ar: 'قلب الأسد', en: 'Regulus' }, ra: 10.14, dec: 11.97, mag: 1.36 },
  { key: 'polaris', name: { fr: 'Polaire', ar: 'الجدي', en: 'Polaris' }, ra: 2.53, dec: 89.26, mag: 1.98 },
];

const PLANET_TARGETS = [
  { key: 'mercury', body: Astronomy.Body.Mercury, color: '#c7bba7', name: { fr: 'Mercure', ar: 'عطارد', en: 'Mercury' } },
  { key: 'venus', body: Astronomy.Body.Venus, color: '#f7e39e', name: { fr: 'Vénus', ar: 'الزهرة', en: 'Venus' } },
  { key: 'mars', body: Astronomy.Body.Mars, color: '#f87171', name: { fr: 'Mars', ar: 'المريخ', en: 'Mars' } },
  { key: 'jupiter', body: Astronomy.Body.Jupiter, color: '#e3c9a2', name: { fr: 'Jupiter', ar: 'المشتري', en: 'Jupiter' } },
  { key: 'saturn', body: Astronomy.Body.Saturn, color: '#e5d59e', name: { fr: 'Saturne', ar: 'زحل', en: 'Saturn' } },
];

// Canevas de projection normalisé
const VB = 340;
const CX = VB / 2;
const CY = VB / 2;
const R_HORIZON = 135; // Rayon de l'horizon

export function SkyMapView({
  lat,
  lon,
  date = new Date(),
  language = 'fr',
  size = 320,
}: SkyMapViewProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  // Calcul astronomique topocentrique local
  const { visibleStars, visiblePlanets, moonItem, sunItem, countTotal } = useMemo(() => {
    const obs = new Astronomy.Observer(lat, lon, 0);

    // 1. Étoiles visibles
    const stars = BRIGHT_STARS.map((s) => {
      try {
        const h = Astronomy.Horizon(date, obs, s.ra, s.dec, 'normal');
        if (h.altitude <= 0) return null;
        // Projection azimutale stéréographique
        const r = ((90 - h.altitude) / 90) * R_HORIZON;
        const theta = (h.azimuth * Math.PI) / 180;
        const x = CX + r * Math.sin(theta);
        const y = CY - r * Math.cos(theta);
        const dotR = Math.max(1.3, Math.min(5.2, 4.4 - s.mag * 0.95));
        const label = s.name[language] || s.name.fr;
        return { ...s, alt: h.altitude, az: h.azimuth, x, y, dotR, label };
      } catch {
        return null;
      }
    }).filter((s): s is NonNullable<typeof s> => s !== null);

    // 2. Planètes visibles
    const planets = PLANET_TARGETS.map((p) => {
      try {
        const eq = Astronomy.Equator(p.body, date, obs, true, true);
        const h = Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal');
        if (h.altitude <= 0) return null;
        const r = ((90 - h.altitude) / 90) * R_HORIZON;
        const theta = (h.azimuth * Math.PI) / 180;
        const x = CX + r * Math.sin(theta);
        const y = CY - r * Math.cos(theta);
        const label = p.name[language] || p.name.fr;
        return { ...p, alt: h.altitude, az: h.azimuth, x, y, label };
      } catch {
        return null;
      }
    }).filter((p): p is NonNullable<typeof p> => p !== null);

    // 3. Lune
    let moon: {
      x: number;
      y: number;
      alt: number;
      az: number;
      illum: number;
      illumStr: string;
      isUp: boolean;
      labelX: number;
      labelY: number;
    } | null = null;
    try {
      const eqM = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
      const hM = Astronomy.Horizon(date, obs, eqM.ra, eqM.dec, 'normal');
      const illumM = Astronomy.Illumination(Astronomy.Body.Moon, date);
      if (hM.altitude > 0) {
        const r = ((90 - hM.altitude) / 90) * R_HORIZON;
        const theta = (hM.azimuth * Math.PI) / 180;
        const mx = CX + r * Math.sin(theta);
        const my = CY - r * Math.cos(theta);
        const pct = illumM.phase_fraction * 100;
        let illumStr = Math.round(pct).toString();
        if (pct >= 99.95) illumStr = '100';
        else if (pct >= 99.0) illumStr = pct.toFixed(1);
        else if (pct > 0 && pct < 1.0) illumStr = pct.toFixed(1);

        // Anti-collision : si un astre (planète comme Saturne) est proche sous la Lune (< 32px)
        const hasNeighborBelow =
          planets.some((p) => p.y >= my - 6 && Math.hypot(p.x - mx, p.y - my) < 32) ||
          stars.some((s) => s !== null && s.y >= my - 6 && Math.hypot(s.x - mx, s.y - my) < 26);

        const labelAbove = hasNeighborBelow && my > 45;
        // Dégager nettement le libellé du disque (r=6.5) et de la lueur (r=14)
        const labelY = labelAbove ? my - 17 : my + 19;
        // Clamp horizontal pour éviter que le texte ne chevauche l'horizon ou 'O'/'E'
        const labelX = Math.max(CX - R_HORIZON + 30, Math.min(CX + R_HORIZON - 30, mx));

        moon = {
          x: mx,
          y: my,
          alt: hM.altitude,
          az: hM.azimuth,
          illum: pct,
          illumStr,
          isUp: true,
          labelX,
          labelY,
        };
      }
    } catch {}

    // 4. Soleil
    let sun: { x: number; y: number; alt: number; az: number; isUp: boolean } | null = null;
    try {
      const eqS = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
      const hS = Astronomy.Horizon(date, obs, eqS.ra, eqS.dec, 'normal');
      if (hS.altitude > 0) {
        const r = ((90 - hS.altitude) / 90) * R_HORIZON;
        const theta = (hS.azimuth * Math.PI) / 180;
        sun = {
          x: CX + r * Math.sin(theta),
          y: CY - r * Math.cos(theta),
          alt: hS.altitude,
          az: hS.azimuth,
          isUp: true,
        };
      }
    } catch {}

    const total = stars.length + planets.length + (moon ? 1 : 0) + (sun ? 1 : 0);

    return {
      visibleStars: stars,
      visiblePlanets: planets,
      moonItem: moon,
      sunItem: sun,
      countTotal: total,
    };
  }, [lat, lon, date, language]);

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
                r={6.5 * Math.max(0.1, moonItem.illum / 100)}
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
                {language === 'ar' ? `القمر (${toArabicDigits(moonItem.illumStr)}٪)` : `Lune (${moonItem.illumStr}%)`}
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
