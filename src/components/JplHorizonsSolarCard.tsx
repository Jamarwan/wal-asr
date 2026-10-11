import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { computeJplHorizonsSolarEphemeris } from '../lib/jplHorizonsSolarService';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
}

export const JplHorizonsSolarCard: React.FC<Props> = ({
  lat,
  lon,
  cityName = 'Ma Position',
  language = 'fr',
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  const now = useMemo(() => new Date(), []);
  const ephem = useMemo(() => {
    return computeJplHorizonsSolarEphemeris(lat, lon, now);
  }, [lat, lon, now]);

  const num = (val: string | number) => {
    if (isRTL) return toArabicDigits(val);
    return String(val);
  };

  return (
    <GoldBorderCard
      style={styles.cardOuter}
      contentStyle={styles.cardContent}
      innerBackgroundColor={theme.cardAlt}
    >
      {/* ── 1. En-tête officiel NASA JPL Horizons ── */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.headerLeft, isRTL && { alignItems: 'flex-end' }]}>
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor: isDark ? 'rgba(15, 77, 68, 0.45)' : 'rgba(0, 121, 142, 0.12)',
                borderColor: theme.gold,
              },
            ]}
          >
            <View style={[styles.badgeDot, { backgroundColor: theme.emerald }]} />
            <Text style={[styles.badgeText, { color: theme.gold }]}>
              NASA JPL · HORIZONS DE440
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {language === 'ar'
              ? 'تقويم الشمس الفلكي (ناسا JPL)'
              : language === 'en'
              ? 'JPL Horizons Solar Ephemeris'
              : 'Éphémérides Solaires JPL Horizons'}
          </Text>

          <Text style={[styles.subTitle, { color: theme.textMuted }]}>
            {language === 'ar'
              ? 'القياسات الفلكية والميكانيكا السماوية عالية الدقة'
              : language === 'en'
              ? 'High-Precision NASA Astrometry & Celestial Mechanics'
              : 'Astrométrie de haute précision & Mécanique céleste'}
          </Text>
        </View>
      </View>

      {/* ── 2. Bandeau Majeur : Sous-Point Solaire (Zénith direct 90.0°) ── */}
      <View
        style={[
          styles.subSolarBanner,
          {
            backgroundColor: theme.cardAlt,
            borderColor: isDark ? theme.cardBorder : 'rgba(0, 0, 0, 0.08)',
          },
        ]}
      >
        <View style={[styles.subSolarHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.subSolarHeaderLabel, { color: theme.gold }]}>
            ☀️ {language === 'ar' ? 'السمت الشمسي المباشر (٩٠° فوق الأفق)' : language === 'en' ? 'DIRECT SOLAR ZENITH (90.0° SUB-SOLAR POINT)' : 'ZÉNITH SOLAIRE DIRECT (SOUS-POINT 90.0°)'}
          </Text>
        </View>

        <View style={[styles.subSolarBody, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.subSolarCoordBox, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={[styles.subSolarCoords, { color: isDark ? '#F2E7D2' : theme.textPrimary }]}>
              {num(ephem.subSolarCoordsStr)}
            </Text>
            <Text style={[styles.subSolarRegion, { color: theme.emerald }]}>
              📍 {ephem.subSolarRegion}
            </Text>
          </View>

          <View style={[styles.subSolarDistBox, isRTL && { alignItems: 'flex-start' }]}>
            <Text style={[styles.subSolarDistLabel, { color: theme.textMuted }]}>
              {language === 'ar' ? `المسافة من ${cityName}` : language === 'en' ? `Distance from ${cityName}` : `Distance de ${cityName}`}
            </Text>
            <Text style={[styles.subSolarDistVal, { color: theme.gold }]}>
              {num(ephem.distanceToSubSolarStr)}
            </Text>
          </View>
        </View>
      </View>

      {/* ── 3. Grille des 4 Métriques Fondamentales JPL Horizons ── */}
      <View style={styles.metricsGrid}>
        {/* Ligne 1 : Temps-Lumière & Vitesse Radiale */}
        <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Temps-Lumière */}
          <View
            style={[
              styles.metricCell,
              { backgroundColor: theme.cardAlt, borderColor: isDark ? theme.cardBorder : 'rgba(0,0,0,0.06)' },
              isRTL && { alignItems: 'flex-end' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
              ⏱️ {language === 'ar' ? 'زمن وصول الضوء' : language === 'en' ? 'Light-Time' : 'Temps-Lumière (c)'}
            </Text>
            <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1}>
              {num(ephem.lightTimeStr)}
            </Text>
            <Text style={[styles.metricSub, { color: theme.textMuted }]} numberOfLines={1}>
              {language === 'ar' ? 'دورة الشمس إلى الأرض' : language === 'en' ? 'Sun → Earth propagation' : 'Délai Soleil → Observateur'}
            </Text>
          </View>

          {/* Vitesse Radiale */}
          <View
            style={[
              styles.metricCell,
              { backgroundColor: theme.cardAlt, borderColor: isDark ? theme.cardBorder : 'rgba(0,0,0,0.06)' },
              isRTL && { alignItems: 'flex-end' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
              🛰️ {language === 'ar' ? 'السرعة الشعاعية' : language === 'en' ? 'Radial Velocity' : 'Vitesse Radiale (dr/dt)'}
            </Text>
            <Text style={[styles.metricVal, { color: theme.cyan }]} numberOfLines={1}>
              {num(ephem.radialVelocityKmS)}
            </Text>
            <Text style={[styles.metricSub, { color: theme.textMuted }]} numberOfLines={1}>
              {ephem.radialVelocityKmS.startsWith('+')
                ? (language === 'ar' ? 'ابتعاد مداري' : language === 'en' ? 'Receding' : 'Éloignement orbital')
                : (language === 'ar' ? 'اقتراب مداري' : language === 'en' ? 'Approaching' : 'Rapprochement orbital')}
            </Text>
          </View>
        </View>

        {/* Ligne 2 : Angle de Position du Pôle Nord (P) & Angle Parallactique (q) */}
        <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Angle Pôle Solaire P */}
          <View
            style={[
              styles.metricCell,
              { backgroundColor: theme.cardAlt, borderColor: isDark ? theme.cardBorder : 'rgba(0,0,0,0.06)' },
              isRTL && { alignItems: 'flex-end' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
              🧭 {language === 'ar' ? 'زاوية القطب الشمالي (P)' : language === 'en' ? 'North Pole Angle (P)' : 'Angle Pôle Nord (P)'}
            </Text>
            <Text style={[styles.metricVal, { color: theme.gold }]} numberOfLines={1}>
              {num(ephem.polePositionAngleStr)}
            </Text>
            <Text style={[styles.metricSub, { color: theme.textMuted }]} numberOfLines={1}>
              {language === 'ar' ? 'محور دوران الشمس' : language === 'en' ? 'Solar rotation axis' : 'Inclinaison axe solaire'}
            </Text>
          </View>

          {/* Angle Parallactique q */}
          <View
            style={[
              styles.metricCell,
              { backgroundColor: theme.cardAlt, borderColor: isDark ? theme.cardBorder : 'rgba(0,0,0,0.06)' },
              isRTL && { alignItems: 'flex-end' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
              📐 {language === 'ar' ? 'الزاوية المنظورية (q)' : language === 'en' ? 'Parallactic Angle (q)' : 'Angle Parallactique (q)'}
            </Text>
            <Text style={[styles.metricVal, { color: isDark ? theme.emeraldLight : theme.emerald }]} numberOfLines={1}>
              {num(ephem.parallacticAngleStr)}
            </Text>
            <Text style={[styles.metricSub, { color: theme.textMuted }]} numberOfLines={1}>
              {language === 'ar' ? 'السمت بالنسبة للشمال' : language === 'en' ? 'Zenith tilt in sky' : 'Inclinaison / zénith local'}
            </Text>
          </View>
        </View>

        {/* Ligne 3 : Coordonnées Équatoriales & Diamètre Apparent */}
        <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {/* Ascension Droite & Déclinaison */}
          <View
            style={[
              styles.metricCell,
              { backgroundColor: theme.cardAlt, borderColor: isDark ? theme.cardBorder : 'rgba(0,0,0,0.06)' },
              isRTL && { alignItems: 'flex-end' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
              ✨ {language === 'ar' ? 'المطلع المستقيم والميل' : language === 'en' ? 'Equatorial (RA / Dec)' : 'Astrométrie (α, δ)'}
            </Text>
            <Text style={[styles.metricValCompact, { color: theme.textPrimary }]} numberOfLines={1}>
              α: {num(ephem.rightAscensionHms)}
            </Text>
            <Text style={[styles.metricSub, { color: isDark ? theme.cyan : '#006272' }]} numberOfLines={1}>
              δ: {num(ephem.declinationDms)}
            </Text>
          </View>

          {/* Diamètre Apparent & Latitude Héliographique B0 */}
          <View
            style={[
              styles.metricCell,
              { backgroundColor: theme.cardAlt, borderColor: isDark ? theme.cardBorder : 'rgba(0,0,0,0.06)' },
              isRTL && { alignItems: 'flex-end' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
              ☀️ {language === 'ar' ? 'القطر الظاهري والميل B0' : language === 'en' ? 'Apparent Diam. & B0' : 'Diamètre & Pôle B₀'}
            </Text>
            <Text style={[styles.metricValCompact, { color: theme.textPrimary }]} numberOfLines={1}>
              ⌀ {num(ephem.angularDiameterStr)}
            </Text>
            <Text style={[styles.metricSub, { color: theme.gold }]} numberOfLines={1}>
              B₀: {num(ephem.heliographicLatStr)}
            </Text>
          </View>
        </View>
      </View>
    </GoldBorderCard>
  );
};

const styles = StyleSheet.create({
  cardOuter: {
    width: '100%',
    marginTop: 14,
  },
  cardContent: {
    padding: 14,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
    gap: 3,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 5,
    marginBottom: 2,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  subTitle: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
  },
  subSolarBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  subSolarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subSolarHeaderLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  subSolarBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  subSolarCoordBox: {
    flex: 1,
    gap: 2,
  },
  subSolarCoords: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subSolarRegion: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  subSolarDistBox: {
    alignItems: 'flex-end',
    gap: 2,
  },
  subSolarDistLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
  },
  subSolarDistVal: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  metricsGrid: {
    gap: 8,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCell: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 2,
    justifyContent: 'center',
  },
  metricLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  metricVal: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginVertical: 1,
  },
  metricValCompact: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginVertical: 1,
  },
  metricSub: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
  },
});
