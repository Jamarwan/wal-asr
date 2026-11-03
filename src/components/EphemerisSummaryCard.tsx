import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { EphemerisData, getSkyConditionRatingLabel, getSkyConditionSummary } from '../lib/ephemeris';
import { MoonNasaImage } from './MoonNasaImage';
import { SunSkyIcon } from './SunSkyIcon';
import { CelestialMeridianSkyChart } from './CelestialMeridianSkyChart';
import { FurqanVerseCard } from './FurqanVerseCard';
import { GoldBorderCard } from './GoldBorderCard';
import { SupportedLanguage, toArabicDigits, getTranslation, getMoonPhaseName } from '../lib/i18n/translations';

export interface EphemerisSummaryCardProps {
  ephem: EphemerisData;
  lat?: number;
  lon?: number;
  date?: Date;
  cityName?: string;
  onPressSun?: () => void;
  onPressMoon?: () => void;
  language?: SupportedLanguage;
  showSkyConditions?: boolean;
  isActive?: boolean;
  onOpenQuranToAyah?: (surahNumber: number, ayahNumber: number) => void;
  onPlayAyah?: (surahNumber: number, ayahNumber: number) => void;
}

export function EphemerisSummaryCard({
  ephem,
  lat = 14.7,
  lon = -17.4,
  date,
  cityName,
  onPressSun,
  onPressMoon,
  language = 'fr',
  showSkyConditions = true,
  isActive = true,
  onOpenQuranToAyah,
  onPlayAyah,
}: EphemerisSummaryCardProps) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;

  return (
    <View style={styles.card}>
      {/* Top Header Row */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={12}
          angle="diagonal"
          innerBackgroundColor={theme.badgeBg}
        >
          <View
            style={[
              styles.badge,
              {
                backgroundColor: 'transparent',
                borderWidth: 0,
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            <Ionicons name="planet-outline" size={13} color={theme.sectionBadgeIcon} />
            <Text style={[styles.badgeText, { color: theme.sectionBadgeText }]}>
              {isRTL ? 'الأفلاك السماوية' : language === 'en' ? 'CELESTIAL EPHEMERIS' : 'ÉPHÉMÉRIDES CÉLESTES'}
            </Text>
          </View>
        </GoldBorderCard>
      </View>

      {/* Dual Column Tiles: Soleil & Lune */}
      <View style={[styles.tilesRow, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* Soleil Summary Tile */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={{ flex: 1 }}
        >
          <TouchableOpacity
            style={styles.tileContent}
            onPress={onPressSun}
            activeOpacity={0.75}
          >
            <View style={[styles.tileHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.tileTitleGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={styles.iconCircle}>
                  <SunSkyIcon size={24} />
                </View>
                <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>
                  {isRTL ? 'الشمس' : language === 'en' ? 'Sun' : 'Soleil'}
                </Text>
              </View>
              <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={14} color={theme.gold} />
            </View>

            <View style={styles.tileDataBody}>
              <View style={[styles.timeRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.timeItem, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.timeLabel, { color: theme.textMuted }]}>
                    {isRTL ? 'الشروق' : language === 'en' ? 'Rise' : 'Lever'}
                  </Text>
                  <Text style={[styles.timeValue, { color: theme.textPrimary }]}>
                    {isRTL ? toArabicDigits(ephem.sunriseTime) : ephem.sunriseTime || '--:--'}
                  </Text>
                </View>

                <View style={styles.timeDivider} />

                <View style={[styles.timeItem, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.timeLabel, { color: theme.textMuted }]}>
                    {isRTL ? 'الغروب' : language === 'en' ? 'Set' : 'Coucher'}
                  </Text>
                  <Text style={[styles.timeValue, { color: theme.textPrimary }]}>
                    {isRTL ? toArabicDigits(ephem.sunsetTime) : ephem.sunsetTime || '--:--'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.tileFooter, isRTL && { alignItems: 'flex-start' }]}>
              <Text style={[styles.footerLink, { color: theme.gold }]}>
                {isRTL ? '← المسار والشفق' : language === 'en' ? 'Trajectory & Twilights →' : 'Trajectoire & Crépuscules →'}
              </Text>
            </View>
          </TouchableOpacity>
        </GoldBorderCard>

        {/* Lune Summary Tile */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={16}
          angle="diagonal"
          innerBackgroundColor={theme.cardAlt}
          style={{ flex: 1 }}
        >
          <TouchableOpacity
            style={styles.tileContent}
            onPress={onPressMoon}
            activeOpacity={0.75}
          >
            <View style={[styles.tileHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.tileTitleGroup, isRTL && { flexDirection: 'row-reverse' }]}>
                <View
                  style={[
                    styles.iconCircle,
                    {
                      backgroundColor: '#050D0A',
                      overflow: 'hidden',
                      borderWidth: 1,
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.12)',
                    },
                  ]}
                >
                  <MoonNasaImage
                    lat={lat}
                    lon={lon}
                    date={date}
                    moonAgeDays={ephem.moonAgeDays}
                    parallacticAngle={ephem.parallacticAngle}
                    zenithLimbAngle={ephem.zenithLimbAngle}
                    moonRotationDeg={ephem.moonRotationDeg}
                    phaseAngle={ephem.phaseAngle}
                    moonFraction={ephem.moonFraction}
                    size={24}
                    isDark={isDark}
                  />
                </View>
                <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>
                  {isRTL ? 'القمر' : language === 'en' ? 'Moon' : 'Lune'}
                </Text>
              </View>
              <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={14} color={theme.gold} />
            </View>

            <View style={[styles.tileDataBody, isRTL && { alignItems: 'flex-end' }]}>
              <Text style={[styles.moonPhaseName, { color: theme.emeraldLight }]} numberOfLines={1}>
                {getMoonPhaseName(ephem.moonPhaseCode, language)}
              </Text>
              {(() => {
                const rawPct = ephem.moonFraction ?? 0;
                const numStr = rawPct >= 99.95 ? '100' : rawPct >= 99.0 || (rawPct > 0 && rawPct < 1.0) ? rawPct.toFixed(1) : Math.round(rawPct).toString();
                const formattedPct = language === 'fr' ? numStr.replace('.', ',') : numStr;
                return (
                  <Text style={[styles.moonFractionText, { color: theme.textSecondary }]}>
                    {isRTL
                      ? `${toArabicDigits(formattedPct)}٪ مضاءة`
                      : `${formattedPct}% ${language === 'en' ? 'illuminated' : 'illuminée'}`}
                  </Text>
                );
              })()}
            </View>

            <View style={[styles.tileFooter, isRTL && { alignItems: 'flex-start' }]}>
              <Text style={[styles.footerLink, { color: theme.gold }]}>
                {isRTL ? '← الدورة والأطوار' : language === 'en' ? 'Cycle & Phases →' : 'Cycle & Éphémérides →'}
              </Text>
            </View>
          </TouchableOpacity>
        </GoldBorderCard>
      </View>

      {/* Barre de Conditions d'Observation Astronomique (Seeing, Réfraction atmosphérique Saemundsson / XEphem) */}
      {showSkyConditions && ephem.skyConditions && (
        <View style={[styles.skyConditionCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <View style={[styles.skyConditionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.skyConditionTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View
                style={[
                  styles.ratingDot,
                  {
                    backgroundColor:
                      ephem.skyConditions.rating === 'excellent'
                        ? '#10B981'
                        : ephem.skyConditions.rating === 'good'
                        ? '#06B6D4'
                        : ephem.skyConditions.rating === 'fair'
                        ? '#F59E0B'
                        : '#EF4444',
                  },
                ]}
              />
              <Text style={[styles.skyConditionTitle, { color: theme.textPrimary }]}>
                {isRTL
                  ? `ظروف الرصد: ${getSkyConditionRatingLabel(ephem.skyConditions.rating, language)}`
                  : language === 'en'
                  ? `Observing conditions: ${getSkyConditionRatingLabel(ephem.skyConditions.rating, language)}`
                  : `Conditions d’observation : ${getSkyConditionRatingLabel(ephem.skyConditions.rating, language)}`}
              </Text>
            </View>

            <Text style={[styles.skySummaryText, { color: theme.textSecondary }]}>
              {getSkyConditionSummary(ephem.skyConditions.score, language, ephem.skyConditions)}
            </Text>
          </View>

          {/* Métriques atmosphériques Saemundsson/Bennett & Airmass Hardie (XEphem) */}
          <View style={[styles.skyMetricsRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.skyMetricBadge, isRTL && { flexDirection: 'row-reverse' }]}>
              <Feather name="activity" size={11} color={theme.emerald} />
              <Text style={[styles.skyMetricLabel, { color: theme.textMuted }]}>
                {isRTL ? 'انكسار الأفق:' : language === 'en' ? 'Horizon refr.:' : 'Réfraction horizon :'}
              </Text>
              <Text style={[styles.skyMetricValue, { color: theme.textPrimary }]}>
                {isRTL ? `${toArabicDigits(ephem.horizonRefractionArcmin.toFixed(1))}'` : `${ephem.horizonRefractionArcmin.toFixed(1)}'`}
              </Text>
            </View>

            {ephem.moonAirmass < 35 && (
              <View style={[styles.skyMetricBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                <Feather name="layers" size={11} color={theme.cyan} />
                <Text style={[styles.skyMetricLabel, { color: theme.textMuted }]}>
                  {isRTL ? 'كتلة الهواء القمرية:' : language === 'en' ? 'Moon airmass:' : 'Masse d\'air Lune :'}
                </Text>
                <Text style={[styles.skyMetricValue, { color: theme.textPrimary }]}>
                  {isRTL ? `${toArabicDigits(ephem.moonAirmass.toFixed(1))}X` : `${ephem.moonAirmass.toFixed(1)}X`}
                </Text>
              </View>
            )}

            <View style={[styles.skyMetricBadge, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="sparkles-outline" size={11} color={theme.gold} />
              <Text style={[styles.skyMetricLabel, { color: theme.textMuted }]}>
                Seeing:
              </Text>
              <Text style={[styles.skyMetricValue, { color: theme.textPrimary }]}>
                ~{isRTL ? toArabicDigits(ephem.skyConditions.seeingArcsec.toFixed(1)) : ephem.skyConditions.seeingArcsec.toFixed(1)}"
              </Text>
            </View>
          </View>
          <Text
            style={{
              color: theme.textMuted,
              fontSize: 9,
              lineHeight: 13,
              marginTop: 6,
              textAlign: isRTL ? 'right' : 'left',
            }}
          >
            {isRTL
              ? 'تقدير يستند إلى بيانات الطقس ونموذج، وليس قياسًا مباشرًا للسماء.'
              : language === 'en'
                ? 'Estimate based on weather data and a model, not a direct measurement of the sky.'
                : 'Estimation basée sur les données météo et un modèle, pas une mesure directe du ciel.'}
          </Text>
        </View>
      )}

      {/* Carte Verset Coranique : Sourate Al-Furqān 25:61 (Constellations, Soleil & Lune) */}
      <FurqanVerseCard
        language={language}
        onOpenQuranToAyah={onOpenQuranToAyah}
        onPlayAyah={onPlayAyah}
      />

      {/* Carte du Ciel Méridienne en Temps Réel avec Graduations et Données d'Observation */}
      <CelestialMeridianSkyChart
        lat={lat}
        lon={lon}
        cityName={cityName}
        language={language}
        isActive={isActive}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tileContent: {
    padding: 12,
    justifyContent: 'space-between',
  },
  tile: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    justifyContent: 'space-between',
  },
  tileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tileTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  tileDataBody: {
    marginVertical: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeItem: {
    flex: 1,
    alignItems: 'center',
  },
  timeDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  timeLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    marginBottom: 2,
  },
  timeValue: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  moonPhaseName: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    marginBottom: 2,
  },
  moonFractionText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  tileFooter: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  footerLink: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  skyConditionCard: {
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    marginTop: 12,
    gap: 8,
  },
  skyConditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  skyConditionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  skyConditionTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  skySummaryText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  skyMetricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  skyMetricBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  skyMetricLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  skyMetricValue: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
});
