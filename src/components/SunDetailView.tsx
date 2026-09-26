import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getSunAstronomicalData, formatCoordinates } from '../lib/astronomyMetrics';
import { CelestialTrajectoryArc } from './CelestialTrajectoryArc';
import { AstroLottie } from './AstroLottie';
import { SunGraphicSvg } from './SunGraphicSvg';
import { SkyMapView } from './SkyMapView';
import { EphemerisData } from '../lib/ephemeris';
import {
  SupportedLanguage,
  toArabicDigits,
  getTranslation,
  getSolarPhaseName,
  getZodiacName,
  formatDayLength,
  formatRelativeDay,
  formatArcLabel,
  formatArcCenterStatus,
  formatDmsString,
} from '../lib/i18n/translations';

interface Props {
  lat: number;
  lon: number;
  cityName?: string;
  ephem?: EphemerisData;
  language?: SupportedLanguage;
}

export const SunDetailView: React.FC<Props> = ({
  lat,
  lon,
  cityName = 'Position actuelle',
  ephem,
  language = 'fr',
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

  const { width: screenWidth } = useWindowDimensions();
  const orrerySize = Math.min(screenWidth - 56, 310);

  const sun = getSunAstronomicalData(lat, lon, now);
  const coordStr = formatCoordinates(lat, lon);

  const dateStr = now.toLocaleDateString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
  });
  const timeStr = now.toLocaleTimeString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Observatory Time & Coordinates Bar */}
      <View style={[styles.observatoryBar, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={[styles.timeRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.obsDate, { color: theme.gold }]}>{isRTL ? toArabicDigits(dateStr) : dateStr}</Text>
          <Text style={[styles.obsTime, { color: theme.gold }]}>{isRTL ? toArabicDigits(timeStr) : timeStr}</Text>
        </View>
        <View style={[styles.coordRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="location-outline" size={13} color={theme.emerald} />
          <Text style={[styles.obsCoord, { color: theme.emeraldLight }]}>
            {cityName} · {isRTL ? toArabicDigits(coordStr) : coordStr}
          </Text>
        </View>
      </View>

      {/* Main Celestial Card */}
      <View style={[styles.mainCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        {/* Falak Orrery Astronomical Sun Graphic */}
        <View style={[styles.sunIconWrap, { height: orrerySize + 8 }]}>
          <SunGraphicSvg
            size={orrerySize}
            isDark={isDark}
            date={now}
            language={language}
            planetScale={1.0}
          />
        </View>

        {/* State Badge with Exact Twilight & Solar Phase */}
        <View style={[styles.stateBadge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons
            name={sun.isDay ? 'sunny' : 'moon-outline'}
            size={16}
            color={sun.isDay ? theme.gold : theme.textSecondary}
          />
          <Text style={[styles.stateText, { color: theme.textPrimary }]}>
            {getSolarPhaseName(sun.currentPhaseName, language)}
          </Text>
          <View style={[styles.altTag, { backgroundColor: theme.emeraldMuted }]}>
            <Text style={[styles.altTagText, { color: theme.emerald }]}>
              {isRTL ? `الارتفاع: ${formatDmsString(sun.altitudeDms, true)}` : `Alt: ${sun.altitudeDms}`}
            </Text>
          </View>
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
              size={24}
              isDark={isDark}
            />
          }
          endLabel={formatArcLabel(sun.arc.endLabel, language)}
          endTime={isRTL ? toArabicDigits(sun.arc.endTimeStr) : sun.arc.endTimeStr}
          endSub={formatRelativeDay(sun.arc.endSub, language)}
          endIcon={
            <AstroLottie
              name={sun.arc.endLabel === 'Couch' ? 'sunset' : 'sunrise'}
              size={24}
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
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="sunrise" size={28} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الشروق' : language === 'en' ? 'Rise' : 'Lever'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(sun.riseStr) : sun.riseStr}</Text>
          </View>

          {/* Zénith (Midi Solaire) */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="clear-day" size={26} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزوال' : language === 'en' ? 'Zenith' : 'Zénith'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(sun.transitStr) : sun.transitStr}</Text>
          </View>

          {/* Coucher */}
          <View style={[styles.quickMetricCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
            <AstroLottie name="sunset" size={28} isDark={isDark} />
            <Text style={[styles.quickMetricLabel, { color: theme.textMuted }]}>{isRTL ? 'الغروب' : language === 'en' ? 'Set' : 'Coucher'}</Text>
            <Text style={[styles.quickMetricValue, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(sun.setStr) : sun.setStr}</Text>
          </View>
        </View>

        {/* 2-Column Astronomical Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'الارتفاع' : language === 'en' ? 'Altitude' : 'Altitude'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{isRTL ? formatDmsString(sun.altitudeDms, true) : sun.altitudeDms}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'السمت' : language === 'en' ? 'Azimuth' : 'Azimut'}</Text>
              <Text style={[styles.metricVal, { color: theme.emerald }]}>{isRTL ? formatDmsString(sun.azimuthDms, true) : sun.azimuthDms}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'الزوال (المنتصف)' : language === 'en' ? 'Transit (Noon)' : 'Transit (Midi)'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(sun.transitStr) : sun.transitStr}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'البرج' : language === 'en' ? 'Zodiac' : 'Zodiaque'}</Text>
              <Text style={[styles.metricVal, { color: theme.emeraldLight }]}>{getZodiacName(sun.zodiac, language)}</Text>
            </View>
          </View>

          <View style={[styles.metricRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'طول النهار' : language === 'en' ? 'Day Length' : 'Durée du jour'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>{formatDayLength(sun.dayLengthStr, language)}</Text>
            </View>
            <View style={[styles.metricCell, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.metricLabel, { color: theme.textMuted }]}>{isRTL ? 'المسافة' : language === 'en' ? 'Distance' : 'Distance'}</Text>
              <Text style={[styles.metricVal, { color: theme.textPrimary }]}>
                {isRTL
                  ? `${toArabicDigits(sun.distanceAU.replace(' UA', '').replace(',', '٫'))} و.ف`
                  : language === 'en'
                  ? sun.distanceAU.replace(' UA', ' AU').replace(',', '.')
                  : sun.distanceAU}
              </Text>
            </View>
          </View>
        </View>

        {/* Crépuscules Card: Civil, Nautique, Astronomique (Aube & Crépuscule du soir) */}
        <View style={[styles.twilightCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <View style={[styles.twilightHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="sunny-outline" size={15} color={theme.gold} />
              <Text style={[styles.twilightTitle, { color: theme.textSecondary }]}>
                {isRTL ? 'أطوار الشفق الفلكي' : language === 'en' ? 'ASTRONOMICAL TWILIGHTS' : 'CRÉPUSCULES ASTRONOMIQUES'}
              </Text>
            </View>
            <View style={[styles.twilightPhaseBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
              <Text style={[styles.twilightPhaseText, { color: theme.emerald }]}>
                {getSolarPhaseName(sun.currentPhaseName, language)}
              </Text>
            </View>
          </View>

          {/* 2 Columns: Aube (Matin) & Crépuscule (Soir) */}
          <View style={[styles.twilightColumnsRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {/* Colonne Matin */}
            <View style={styles.twilightCol}>
              <View style={[styles.twilightColHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="partly-sunny-outline" size={13} color={theme.gold} />
                <Text style={[styles.twilightColTitle, { color: theme.gold }]}>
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

              <View style={[styles.twilightRowHighlight, { backgroundColor: 'rgba(0,0,0,0.18)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabelHighlight, { color: theme.emerald }]}>
                  {isRTL ? 'شروق (٠°)' : language === 'en' ? 'Rise (0°)' : 'Lever (0°)'}
                </Text>
                <Text style={[styles.twilightRowValueHighlight, { color: theme.emerald }]}>
                  {isRTL ? toArabicDigits(sun.twilights.morning.sunrise) : sun.twilights.morning.sunrise}
                </Text>
              </View>
            </View>

            {/* Séparateur vertical */}
            <View style={[styles.twilightColDivider, { backgroundColor: theme.cardBorder }]} />

            {/* Colonne Soir */}
            <View style={styles.twilightCol}>
              <View style={[styles.twilightColHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <Ionicons name="moon-outline" size={13} color={theme.cyan} />
                <Text style={[styles.twilightColTitle, { color: theme.cyan }]}>
                  {isRTL ? 'الغسق (مساءً)' : language === 'en' ? 'Dusk (Evening)' : 'Crépuscule (Soir)'}
                </Text>
              </View>

              <View style={[styles.twilightRowHighlight, { backgroundColor: 'rgba(0,0,0,0.18)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.twilightRowLabelHighlight, { color: theme.gold }]}>
                  {isRTL ? 'غروب (٠°)' : language === 'en' ? 'Set (0°)' : 'Coucher (0°)'}
                </Text>
                <Text style={[styles.twilightRowValueHighlight, { color: theme.gold }]}>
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
        </View>
      </View>

      {/* Falak 360° Live Celestial Sky Map (Carte du Ciel en direct) */}
      <SkyMapView lat={lat} lon={lon} date={now} language={language} size={320} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  observatoryBar: {
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  obsDate: {
    fontSize: 14,
    fontWeight: '700',
  },
  obsTime: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  coordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  obsCoord: {
    fontSize: 11,
    fontWeight: '600',
  },
  mainCard: {
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 18,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 24,
  },
  sunIconWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  stateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginVertical: 8,
  },
  stateText: {
    fontSize: 13,
    fontWeight: '700',
  },
  altTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  altTagText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  quickEphemerisRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 10,
    marginBottom: 12,
  },
  quickMetricCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  quickMetricLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  quickMetricValue: {
    fontSize: 13,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  twilightCard: {
    width: '100%',
    marginTop: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 12,
  },
  twilightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  twilightTitle: {
    fontSize: 11,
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
    fontWeight: '500',
  },
  twilightRowValue: {
    fontSize: 11,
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
    fontWeight: '800',
  },
  twilightRowValueHighlight: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
