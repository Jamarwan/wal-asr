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
  DEFAULT_ATMOSPHERE,
  getApparentAltitude,
  getAtmosphericRefraction,
  calculateOpticalAirmass,
  calculateAtmosphericExtinction,
} from '../lib/astronomyPhysics';
import { formatDMS, SUNRISE_GEOMETRIC_ALTITUDE_DEG } from '../lib/astronomyMetrics';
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
    apparentAlt,
    atmosphericWeather?.surfacePressureHpa,
    atmosphericWeather?.tempC
  ) ?? 0;
  const solarPathVisible = sunAltitudeDeg >= SUNRISE_GEOMETRIC_ALTITUDE_DEG;
  const airmass = solarPathVisible ? calculateOpticalAirmass(apparentAlt) : null;
  const aod = atmosphericWeather?.aerosolOpticalDepth ?? 0.15;
  const dust = atmosphericWeather?.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3;
  const extinction = solarPathVisible ? calculateAtmosphericExtinction(apparentAlt, aod, dust) : null;
  const extinctionMag = extinction?.totalExtinctionMag;
  const refractionDms = `+${Math.floor(refractionArcmin)}'${String(Math.round((refractionArcmin % 1) * 60)).padStart(2, '0')}"`;
  const apparentAltDms = formatDMS(apparentAlt);

  const dni = atmosphericWeather?.directNormalIrradianceWm2;
  const pressure = atmosphericWeather?.surfacePressureHpa;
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
          <Text style={[styles.metricSub, { color: theme.textMuted, marginBottom: 10, textAlign: isRTL ? 'right' : 'left' }]}>
            {atmosphericWeather
                ? (language === 'ar'
                  ? 'مدخلات نموذج الطقس؛ تُستخدم القيم المرجعية عند غياب البيانات'
                  : language === 'en'
                    ? 'Weather-model inputs; reference values are used when data is unavailable'
                    : 'Entrées du modèle météo; valeurs de référence si une donnée manque')
                : (language === 'ar'
                  ? 'بيانات الطقس غير متاحة؛ تُستخدم أجواء مرجعية'
                  : language === 'en'
                    ? 'Weather data unavailable; standard atmosphere used'
                    : 'Données météo indisponibles; atmosphère standard utilisée')}
          </Text>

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
                  {solarPathVisible
                    ? (isRTL ? formatDmsString(apparentAltDms, true) : apparentAltDms)
                    : (language === 'ar' ? 'تحت الأفق' : language === 'en' ? 'Below horizon' : 'Sous l’horizon')}
                </Text>
                <Text style={[styles.metricSub, { color: isDark ? theme.emeraldLight : '#006272' }]}>
                  {language === 'ar'
                    ? `انكسار : ${toArabicDigits(refractionDms)}`
                    : language === 'en'
                      ? `Refraction: ${refractionDms}`
                      : `Réfraction : ${refractionDms}`}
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
                  {language === 'ar' ? 'الكتلة الهوائية (Kasten–Young)' : language === 'en' ? 'Optical airmass (Kasten–Young)' : "Masse d'air optique (Kasten–Young)"}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emerald }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {airmass == null ? '—' : isRTL ? toArabicDigits(airmass.toFixed(2)) : `${airmass.toFixed(2)} X`}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {!solarPathVisible
                    ? (language === 'ar' ? 'غير منطبق تحت الأفق' : language === 'en' ? 'Not applicable below horizon' : 'Non applicable sous l’horizon')
                    : sunAltitudeDeg > 30
                    ? (language === 'ar' ? 'مسار جوي أقصر' : language === 'en' ? 'Shorter atmospheric path' : 'Trajet atmosphérique plus court')
                    : (language === 'ar' ? 'مسار جوي أطول' : language === 'en' ? 'Longer atmospheric path' : 'Trajet atmosphérique plus long')}
                </Text>
              </View>
            </View>

            {/* Ligne 2 : Extinction atmosphérique & rayonnement direct */}
            <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Extinction atmosphérique */}
              <View
                style={[
                  styles.metricCell,
                  { backgroundColor: isDark ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.04)' },
                  isRTL && { alignItems: 'flex-end' },
                ]}
              >
                <Text style={[styles.metricLabel, { color: theme.textMuted }]} numberOfLines={1}>
                  {language === 'ar' ? 'الانطفاء الجوي' : language === 'en' ? 'Atmospheric extinction' : 'Extinction atmosphérique'}
                </Text>
                <Text style={[styles.metricVal, { color: isDark ? theme.gold : '#8A5700' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {extinctionMag == null
                    ? '—'
                    : language === 'ar'
                      ? `${toArabicDigits(extinctionMag.toFixed(2))} قدر`
                      : `${extinctionMag.toFixed(2)} mag`}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {extinctionMag == null
                    ? (language === 'ar' ? 'غير منطبق تحت الأفق' : language === 'en' ? 'Not applicable below horizon' : 'Non applicable sous l’horizon')
                    : `${atmosphericWeather?.aodDataAvailable
                      ? `AOD 550 ${isRTL ? toArabicDigits(aod.toFixed(2)) : aod.toFixed(2)}`
                      : (language === 'ar' ? `AOD مرجعي ${toArabicDigits(aod.toFixed(2))}` : language === 'en' ? `reference AOD ${aod.toFixed(2)}` : `AOD de référence ${aod.toFixed(2)}`)}${isRTL ? ' – ' : ' · '}${atmosphericWeather?.dustDataAvailable
                        ? `${isRTL ? toArabicDigits(Math.round(dust)) : Math.round(dust)} µg/m³`
                        : (language === 'ar' ? `غبار مرجعي ${toArabicDigits(Math.round(dust))}` : language === 'en' ? `reference dust ${Math.round(dust)}` : `poussières de référence ${Math.round(dust)}`)}`}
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
                  {language === 'ar' ? 'الإشعاع المباشر المقدّر' : language === 'en' ? 'Modelled direct irradiance' : 'Irradiance directe estimée'}
                </Text>
                <Text style={[styles.metricVal, { color: theme.emeraldLight }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {dni != null
                    ? (language === 'ar' ? `${toArabicDigits(Math.round(dni))} و/م²` : `${Math.round(dni)} W/m²`)
                    : (language === 'ar' ? 'غير متاح' : language === 'en' ? 'Unavailable' : 'Indisponible')}
                </Text>
                <Text style={[styles.metricSub, { color: theme.textMuted }]}>
                  {temp != null && pressure != null
                    ? (language === 'ar'
                        ? `${toArabicDigits(pressure.toFixed(1))} هـ.با · ${toArabicDigits(temp)}`
                        : `${pressure.toFixed(1)} hPa · ${temp}`)
                    : (language === 'ar' ? 'بيانات الطقس غير متاحة' : language === 'en' ? 'Weather data unavailable' : 'Données météo indisponibles')}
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
