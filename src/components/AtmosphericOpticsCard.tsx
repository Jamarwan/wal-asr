import React, { useState } from 'react';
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
import { SupportedLanguage, toArabicDigits, formatDmsString } from '../lib/i18n/translations';
import {
  getApparentAltitude,
  getAtmosphericRefraction,
  calculateOpticalAirmass,
  calculateAtmosphericExtinction,
} from '../lib/astronomyPhysics';
import { formatDMS } from '../lib/astronomyMetrics';
import { CurrentWeather, TemperatureUnit, formatTemperature } from '../lib/weatherService';

if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface AtmosphericOpticsCardProps {
  sunAltitudeDeg: number;
  weather?: CurrentWeather;
  temperatureUnit?: TemperatureUnit;
  language?: SupportedLanguage;
  initialExpanded?: boolean;
}

export const AtmosphericOpticsCard: React.FC<AtmosphericOpticsCardProps> = ({
  sunAltitudeDeg,
  weather,
  temperatureUnit = 'C',
  language = 'fr',
  initialExpanded = false,
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const [expanded, setExpanded] = useState<boolean>(initialExpanded);
  const atmosphericWeather = weather && !weather.isSimulated ? weather : undefined;

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Haptics.selectionAsync().catch(() => {});
    setExpanded((prev) => !prev);
  };

  // Optique et physique atmosphérique de précision (Bennett 1982, Hardie 1962, CAMS)
  const apparentAlt = getApparentAltitude(
    sunAltitudeDeg,
    atmosphericWeather?.surfacePressureHpa,
    atmosphericWeather?.tempC
  );
  const refractionArcmin = getAtmosphericRefraction(
    sunAltitudeDeg,
    atmosphericWeather?.surfacePressureHpa,
    atmosphericWeather?.tempC
  ) ?? 0;
  const airmass = calculateOpticalAirmass(Math.max(0.1, apparentAlt)) ?? 1.0;
  const aod = atmosphericWeather?.aerosolOpticalDepth ?? 0.15;
  const extinction = calculateAtmosphericExtinction(
    Math.max(0.1, apparentAlt),
    aod
  );
  const extinctionMag = extinction?.totalExtinctionMag ?? 0.2;
  const refractionDms = `+${Math.floor(refractionArcmin)}'${String(Math.round((refractionArcmin % 1) * 60)).padStart(2, '0')}"`;
  const apparentAltDms = formatDMS(apparentAlt);

  const dni = atmosphericWeather?.directNormalIrradianceWm2;
  const pressure = atmosphericWeather?.surfacePressureHpa != null ? Math.round(atmosphericWeather.surfacePressureHpa) : 1013;
  const temp = atmosphericWeather?.tempC != null ? formatTemperature(atmosphericWeather.tempC, temperatureUnit) : null;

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
            name="weather-partly-cloudy"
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
              ? 'الفيزياء والبصريات الجوية'
              : language === 'en'
              ? 'Atmospheric Optics & Physics'
              : 'Physique & optique atmosphérique'}
          </Text>
          <Feather
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={isDark ? theme.gold : '#f2e7d2'}
          />
        </TouchableOpacity>
      </GoldBorderCard>

      {/* ── CONTENU DÉPLIABLE DYNAMIQUE ── */}
      {expanded && (
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={styles.cardOuter}
          contentStyle={styles.cardContent}
        >
          {/* Header Row */}
          <View style={[styles.cardHeaderSmall, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.title, { color: theme.textSecondary }]}>
              {language === 'ar'
                ? 'الفيزياء والبصريات الجوية'
                : language === 'en'
                ? 'ATMOSPHERIC OPTICS & PHYSICS'
                : 'PHYSIQUE & OPTIQUE ATMOSPHÉRIQUE'}
            </Text>
          </View>

          {/* Grille 2x2 des Métriques Atmosphériques */}
          <View style={styles.metricsGrid}>
            {/* Ligne 1 : Altitude Apparente & Masse d'air */}
            <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Altitude Apparente (Bennett) */}
              <View
                style={[
                  styles.metricCell,
                  { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' },
                  isRTL && { alignItems: 'flex-end' },
                ]}
              >
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {language === 'ar' ? 'الارتفاع الظاهري (انكسار)' : language === 'en' ? 'Apparent Alt. (Refracted)' : 'Altitude Apparente'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.cyan }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {isRTL ? formatDmsString(apparentAltDms, true) : apparentAltDms}
                </Text>
                <Text style={[styles.metricSub, { color: isDark ? theme.emeraldLight : '#006272' }]}>
                  {language === 'ar' ? `انكسار : ${toArabicDigits(refractionDms)}` : `Réfraction : ${refractionDms}`}
                </Text>
              </View>

              {/* Masse d'air optique (Hardie / Kasten-Young) */}
              <View
                style={[
                  styles.metricCell,
                  { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' },
                  isRTL && { alignItems: 'flex-end' },
                ]}
              >
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {language === 'ar' ? 'الكتلة الهوائية (Hardie)' : language === 'en' ? 'Optical Airmass (X)' : "Masse d'air optique"}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {isRTL ? toArabicDigits((airmass ?? 1).toFixed(2)) : `${(airmass ?? 1).toFixed(2)} X`}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {sunAltitudeDeg > 30
                    ? (language === 'ar' ? 'سمك جوي مثالي' : language === 'en' ? 'Direct Zenith' : 'Zénith direct')
                    : (language === 'ar' ? 'سمك جوي مائل' : language === 'en' ? 'Thick Horizon' : 'Horizon épais')}
                </Text>
              </View>
            </View>

            {/* Ligne 2 : Extinction CAMS & Rayonnement direct */}
            <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Extinction CAMS */}
              <View
                style={[
                  styles.metricCell,
                  { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' },
                  isRTL && { alignItems: 'flex-end' },
                ]}
              >
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {language === 'ar' ? 'الخفوت الجوي (CAMS)' : language === 'en' ? 'Atm. Extinction' : 'Extinction CAMS'}
                </Text>
                <Text style={[styles.metricVal, { color: isDark ? theme.gold : '#8A5700' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {language === 'ar'
                    ? `${toArabicDigits((extinctionMag ?? 0.2).toFixed(2))} قدر`
                    : `${(extinctionMag ?? 0.2).toFixed(2)} mag`}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  AOD 550: {isRTL ? toArabicDigits((aod ?? 0.15).toFixed(2)) : (aod ?? 0.15).toFixed(2)}
                </Text>
              </View>

              {/* Irradiance Directe */}
              <View
                style={[
                  styles.metricCell,
                  { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' },
                  isRTL && { alignItems: 'flex-end' },
                ]}
              >
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {language === 'ar' ? 'الإشعاع المباشر' : language === 'en' ? 'Direct Solar Irradiance' : 'Irradiance Directe'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emeraldLight }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {dni != null && dni > 0
                    ? (language === 'ar' ? `${toArabicDigits(Math.round(dni))} و/م²` : `${Math.round(dni)} W/m²`)
                    : (language === 'ar' ? '٠ و/م² (ليل)' : language === 'en' ? '0 W/m² (Night)' : '0 W/m² (Nuit)')}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {temp != null
                    ? (language === 'ar'
                        ? `${toArabicDigits(pressure)} هـ.با · ${toArabicDigits(temp)}`
                        : `${pressure} hPa · ${temp}`)
                    : `${pressure} hPa`}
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
                ? '▲ طي البصريات الجوية'
                : language === 'en'
                ? '▲ Collapse Atmospheric Optics'
                : '▲ Réduire la physique atmosphérique'}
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
  cardHeaderSmall: {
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
    borderColor: 'rgba(150, 150, 150, 0.1)',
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
