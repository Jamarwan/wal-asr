import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { getSunAstronomicalData, formatCoordinates } from '../lib/astronomyMetrics';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { AstroLottie } from './AstroLottie';
import { GoldBorderCard } from './GoldBorderCard';
import { VisibleCelestialBodiesCard } from './VisibleCelestialBodiesCard';
import { TaamudSunQiblaCard } from './TaamudSunQiblaCard';
import { EphemerisData } from '../lib/ephemeris';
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
import { formatDMS } from '../lib/astronomyMetrics';

const SUN_IMAGE = require('../assets/sun_real.png');

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  ephem?: EphemerisData;
  language?: SupportedLanguage;
  weather?: CurrentWeather;
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
}

export const SunDetailView: React.FC<Props> = ({
  lat,
  lon,
  cityName = 'Position actuelle',
  ephem,
  language = 'fr',
  weather,
  onOpenQuranToAyah,
  onPlayAyah,
}) => {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;
  const [now, setNow] = useState(new Date());

  // Real-time ticking every second for celestial observatory precision
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const sun = getSunAstronomicalData(lat, lon, now);
  const coordStr = formatCoordinates(lat, lon);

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
        {/* Card Title: Soleil */}
        <View style={[styles.cardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.cardHeaderTitle, { color: theme.textSecondary }]}>
            {language === 'ar' ? 'الشمس' : language === 'en' ? 'SUN' : 'SOLEIL'}
          </Text>
        </View>

        {/* Carte du Soleil : Fond noir spatial pur (#000000) */}
        <View
          style={[
            styles.sunSpaceCard,
            {
              borderColor: isDark ? theme.cardBorder : 'rgba(0, 0, 0, 0.12)',
            },
          ]}
        >
          <Image
            source={SUN_IMAGE}
            style={styles.sunPhoto}
            resizeMode="contain"
          />
        </View>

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

        {/* Crépuscules Card: Civil, Nautique, Astronomique (Aube & Crépuscule du soir) */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={{ width: '100%', marginTop: 16 }}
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
      </View>

      {/* L'Ombre et le Soleil : La mesure du temps qui révèle la direction (Sourate Al-Furqān 25:45-46 & Phénomène Ta'āmud) */}
      <TaamudSunQiblaCard
        lat={lat}
        lon={lon}
        cityName={cityName}
        language={language}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />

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
    marginBottom: 26,
  },
  sunSpaceCard: {
    width: '100%',
    backgroundColor: '#000000',
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginVertical: 6,
  },
  sunPhoto: {
    width: 210,
    height: 210,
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
  twilightPhaseBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  twilightPhaseText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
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
});
