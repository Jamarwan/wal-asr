import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { GoldBorderCard } from './GoldBorderCard';
import { computeSolarEphemeris } from '../lib/solarEphemerisService';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface SolarEphemerisCardProps {
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
  now?: Date;
  initialExpanded?: boolean;
}

const REGION_TRANSLATIONS: Record<string, { en: string; ar: string }> = {
  'Péninsule Arabique & Proche-Orient': {
    en: 'Arabian Peninsula & Near East',
    ar: 'شبه الجزيرة العربية والشرق الأدنى',
  },
  'Continent Africain': {
    en: 'African Continent',
    ar: 'القارة الأفريقية',
  },
  'Europe & Méditerranée': {
    en: 'Europe & Mediterranean',
    ar: 'أوروبا والبحر الأبيض المتوسط',
  },
  'Asie & Sous-continent Indien': {
    en: 'Asia & Indian Subcontinent',
    ar: 'آسيا وشبه القارة الهندية',
  },
  'Océanie & Pacifique Sud': {
    en: 'Oceania & South Pacific',
    ar: 'أوقيانوسيا وجنوب المحيط الهادئ',
  },
  'Amérique du Nord': {
    en: 'North America',
    ar: 'أمريكا الشمالية',
  },
  'Amérique du Sud': {
    en: 'South America',
    ar: 'أمريكا الجنوبية',
  },
  'Océan Atlantique': {
    en: 'Atlantic Ocean',
    ar: 'المحيط الأطلسي',
  },
  'Océan Indien': {
    en: 'Indian Ocean',
    ar: 'المحيط الهندي',
  },
  'Océan Pacifique': {
    en: 'Pacific Ocean',
    ar: 'المحيط الهادئ',
  },
};

function formatSubSolarRegion(regionStr: string, language: SupportedLanguage): string {
  if (language === 'ar' && REGION_TRANSLATIONS[regionStr]?.ar) {
    return REGION_TRANSLATIONS[regionStr].ar;
  }
  if (language === 'en' && REGION_TRANSLATIONS[regionStr]?.en) {
    return REGION_TRANSLATIONS[regionStr].en;
  }
  return regionStr;
}

function formatHeliographicLat(str: string, language: SupportedLanguage): string {
  if (language === 'ar') {
    return toArabicDigits(str.replace('Nord', 'شمالاً').replace('Sud', 'جنوباً'));
  }
  if (language === 'en') {
    return str.replace('Nord', 'North').replace('Sud', 'South');
  }
  return str;
}

export const SolarEphemerisCard: React.FC<SolarEphemerisCardProps> = ({
  lat,
  lon,
  cityName = 'Ma Position',
  language = 'fr',
  now: propNow,
  initialExpanded = false,
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const [expanded, setExpanded] = useState<boolean>(initialExpanded);

  // Si now n'est pas fourni par le parent, on rafraîchit en direct toutes les 5 secondes
  const [internalNow, setInternalNow] = useState<Date>(new Date());

  useEffect(() => {
    if (propNow) return;
    const timer = setInterval(() => setInternalNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, [propNow]);

  const effectiveTimestamp = Math.floor((propNow || internalNow).getTime() / 5000) * 5000;
  const effectiveDate = useMemo(() => new Date(effectiveTimestamp), [effectiveTimestamp]);

  const ephem = useMemo(() => {
    return expanded ? computeSolarEphemeris(lat, lon, effectiveDate) : null;
  }, [expanded, lat, lon, effectiveDate]);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Haptics.selectionAsync().catch(() => {});
    setExpanded((prev) => !prev);
  };

  const num = (val: string | number) => {
    if (isRTL) return toArabicDigits(val);
    return String(val);
  };

  return (
    <View style={styles.container}>
      {/* ── CTA BOUTON GOLD BORDER (Style officiel Wal-Asr) ── */}
      <GoldBorderCard
        borderWidth={1.5}
        borderRadius={10}
        angle="horizontal"
        innerBackgroundColor={isDark ? theme.card : theme.badgeBg}
      >
        <TouchableOpacity
          style={[styles.ctaBtnContent, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={toggleExpand}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="satellite-variant"
            size={16}
            color={isDark ? theme.emerald : '#f2e7d2'}
          />
          <Text
            style={[
              styles.ctaBtnText,
              {
                color: isDark ? theme.emerald : '#f2e7d2',
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
            numberOfLines={1}
          >
            {language === 'ar'
              ? 'حسابات فلكية شمسية (محرك فلكي)'
              : language === 'en'
              ? 'Solar Ephemeris (Astronomy Engine)'
              : 'Éphémérides solaires (modèle embarqué)'}
          </Text>
          <Feather
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={isDark ? theme.gold : '#f2e7d2'}
          />
        </TouchableOpacity>
      </GoldBorderCard>

      {/* ── CONTENU DÉPLIABLE DYNAMIQUE ── */}
      {expanded && ephem && (
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={styles.cardOuter}
          contentStyle={styles.cardContent}
        >
          {/* ── 1. En-tête typographique officiel conforme Wal-Asr ── */}
          <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.title, { color: theme.textSecondary }]}>
              {isRTL
                ? 'حسابات فلكية شمسية (محرك فلكي)'
                : language === 'en'
                ? 'SOLAR EPHEMERIS (ASTRONOMY ENGINE)'
                : 'ÉPHÉMÉRIDES SOLAIRES (MODÈLE EMBARQUÉ)'}
            </Text>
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
                  📍 {formatSubSolarRegion(ephem.subSolarRegion, language)}
                </Text>
              </View>

              <View style={[styles.subSolarDistBox, isRTL ? { alignItems: 'flex-start' } : { alignItems: 'flex-end' }]}>
                <Text style={[styles.subSolarDistLabel, { color: theme.textMuted }]}>
                  {language === 'ar' ? `المسافة من ${cityName}` : language === 'en' ? `Distance from ${cityName}` : `Distance de ${cityName}`}
                </Text>
                <Text style={[styles.subSolarDistVal, { color: theme.gold }]}>
                  {isRTL
                    ? `${toArabicDigits(ephem.distanceToSubSolarStr.replace(' km', ''))} كم`
                    : ephem.distanceToSubSolarStr}
                </Text>
              </View>
            </View>
          </View>

          {/* ── 3. Mesures astronomiques calculées par Astronomy Engine ── */}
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
                  ⏱️ {language === 'ar' ? 'زمن انتقال الضوء' : language === 'en' ? 'One-way light time' : 'Temps de propagation'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1}>
                  {isRTL
                    ? toArabicDigits(ephem.lightTimeStr.replace('m', ' د').replace('s', ' ث'))
                    : ephem.lightTimeStr}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]} numberOfLines={1}>
                  {language === 'ar' ? 'الشمس إلى موقع الرصد' : language === 'en' ? 'Sun to observing location' : 'Soleil → lieu d’observation'}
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
                  🛰️ {language === 'ar' ? 'السرعة الشعاعية شمس–أرض' : language === 'en' ? 'Sun–Earth radial velocity' : 'Vitesse radiale Soleil–Terre'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.cyan }]} numberOfLines={1}>
                  {isRTL
                    ? `${toArabicDigits(ephem.radialVelocityKmS.replace(' km/s', ''))} كم/ث`
                    : ephem.radialVelocityKmS}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]} numberOfLines={1}>
                  {ephem.radialVelocityKmS.startsWith('+')
                    ? (language === 'ar' ? 'المسافة تزداد' : language === 'en' ? 'Distance increasing' : 'Distance croissante')
                    : (language === 'ar' ? 'المسافة تتناقص' : language === 'en' ? 'Distance decreasing' : 'Distance décroissante')}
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
                  📐 {language === 'ar' ? 'الزاوية المنظورية' : language === 'en' ? 'Parallactic Angle' : 'Angle Parallactique'}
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
                  ✨ {language === 'ar' ? 'المطلع والميل (تاريخ الرصد)' : language === 'en' ? 'RA / Dec (of date)' : 'Coordonnées équatoriales de date'}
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
                  B₀: {formatHeliographicLat(ephem.heliographicLatStr, language)}
                </Text>
              </View>
            </View>
          </View>

          {/* Bouton pour replier avec retour fluide au CTA */}
          <TouchableOpacity
            onPress={toggleExpand}
            style={[styles.collapseBottomBtn, { borderColor: theme.line || theme.cardBorder }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.collapseBottomText, { color: isDark ? theme.gold : theme.emerald }]}>
              {language === 'ar'
                ? '▲ طي تقويم ناسا JPL'
                : language === 'en'
                ? '▲ Collapse JPL Ephemeris'
                : '▲ Réduire les éphémérides JPL'}
            </Text>
          </TouchableOpacity>
        </GoldBorderCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 14,
  },
  ctaBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  ctaBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    flex: 1,
    marginHorizontal: 8,
  },
  cardOuter: {
    width: '100%',
    marginTop: 6,
  },
  cardContent: {
    padding: 14,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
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
  collapseBottomBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginTop: 4,
    borderTopWidth: 1,
  },
  collapseBottomText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
  },
});
