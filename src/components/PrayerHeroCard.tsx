import React from 'react';
import { View, Text, StyleSheet, DimensionValue } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { PrayerSummary } from '../lib/prayerService';
import { getTranslation, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { localizeCityName } from '../lib/settingsService';
import { GoldBorderCard } from './GoldBorderCard';

export function PrayerHeroCard({
  prayer,
  hijriFormatted,
  cityName,
  language = 'fr',
}: {
  prayer: PrayerSummary;
  hijriFormatted: string;
  cityName: string;
  language?: SupportedLanguage;
}) {
  const { theme, isDark } = useTheme();
  const t = getTranslation(language);
  const isRTL = t.isRTL;

  const progressWidth: DimensionValue = (Math.round(prayer.progressPercent) + '%') as DimensionValue;

  // Format remaining time nicely according to language
  const formattedRemaining = React.useMemo(() => {
    if (prayer.timeRemainingMs <= 0) {
      return language === 'en' ? 'now' : language === 'ar' ? 'الآن' : 'maintenant';
    }
    // Dernière minute : décompte précis en secondes
    if (prayer.timeRemainingMs < 60000) {
      const s = Math.ceil(prayer.timeRemainingMs / 1000);
      if (s <= 0) return language === 'en' ? 'now' : language === 'ar' ? 'الآن' : 'maintenant';
      if (language === 'ar') return `خلال ${toArabicDigits(s)} ث`;
      if (language === 'en') return `in ${s}s`;
      return `dans ${s} s`;
    }

    const totalMinutes = Math.ceil(prayer.timeRemainingMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (language === 'ar') {
      if (hours > 0) {
        return `خلال ${toArabicDigits(hours)} س و ${toArabicDigits(mins)} د`;
      }
      return `خلال ${toArabicDigits(mins)} دقيقة`;
    }
    if (language === 'en') {
      if (hours > 0) {
        return `in ${hours}h ${String(mins).padStart(2, '0')}m`;
      }
      return `in ${mins} min`;
    }
    if (hours > 0) {
      return `dans ${hours}h ${String(mins).padStart(2, '0')}mn`;
    }
    return `dans ${mins} mn`;
  }, [prayer.timeRemainingMs, prayer.timeRemainingStr, language]);

  const nextTime = prayer.nextPrayerTime || prayer.prayers?.find((p) => p.isNext)?.time || '';

  const displayCity = localizeCityName(cityName, language);

  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={24}
      angle="diagonal"
      glow={true}
      innerBackgroundColor={theme.cardAlt}
      style={styles.cardContainer}
      contentStyle={styles.cardContent}
    >
      {/* Top Header: Ville & Durée restante */}
      <View style={[styles.topRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={14}
          angle="diagonal"
          innerBackgroundColor={theme.badgeBg}
        >
          <View
            style={[
              styles.cityPill,
              {
                backgroundColor: 'transparent',
                borderWidth: 0,
              },
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            <Ionicons name="location-sharp" size={13} color="#f2e7d2" />
            <Text
              style={[styles.cityText, { color: '#f2e7d2' }]}
              numberOfLines={1}
            >
              {displayCity}
            </Text>
          </View>
        </GoldBorderCard>

        {formattedRemaining ? (
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={14}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <View
              style={[
                styles.remainingPill,
                {
                  backgroundColor: 'transparent',
                  borderWidth: 0,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Feather name="clock" size={12} color="#f2e7d2" />
              <Text style={[styles.remainingText, { color: '#f2e7d2' }]}>
                {formattedRemaining}
              </Text>
            </View>
          </GoldBorderCard>
        ) : null}
      </View>

      {/* Eyebrow: Prochaine Prière / Lever du soleil */}
      <Text style={[styles.eyebrow, { color: theme.textMuted }, isRTL && { textAlign: 'right' }]}>
        {prayer.nextPrayer === 'sunrise' ? (t.sunriseEventLabel || 'LEVER DU SOLEIL') : t.nextPrayerLabel}
      </Text>

      {/* Main Focus: Nom de la prière & Heure alignés */}
      <View style={[styles.mainRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.prayerTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
          {isRTL ? (
            <>
              <Text style={[styles.prayerNameArPrimary, { color: theme.emerald }]}>
                {prayer.nextPrayerNameAr}
              </Text>
              <Text style={[styles.prayerNameSub, { color: theme.textSecondary }]}>
                {prayer.nextPrayerName}
              </Text>
            </>
          ) : (
            <>
              <Text style={[styles.prayerNameEn, { color: theme.textPrimary }]}>{prayer.nextPrayerName}</Text>
              <Text style={[styles.prayerNameAr, { color: theme.emerald }]}>{prayer.nextPrayerNameAr}</Text>
            </>
          )}
        </View>

        {nextTime ? (
          <View style={styles.prayerTimeContainer}>
            <Text
              style={[
                styles.prayerTimeText,
                { color: isDark ? theme.emeraldLight : theme.emerald },
              ]}
            >
              {isRTL ? `${toArabicDigits(nextTime)}\u00A0` : `${nextTime}\u00A0`}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Progress Bar */}
      <View style={styles.progressSection}>
        <View style={[styles.progressBarTrack, { backgroundColor: theme.cardAlt }]}>
          <View
            style={[
              styles.progressBarFill,
              { width: progressWidth, backgroundColor: theme.emerald },
            ]}
          />
        </View>
        <View style={[styles.progressLabels, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.progressSub, { color: theme.textMuted }]} numberOfLines={1}>
            {prayer.previousPrayerName
              ? isRTL
                ? `${prayer.previousPrayerNameAr || prayer.previousPrayerName} · ${toArabicDigits(prayer.previousPrayerTime || '')}`
                : `${prayer.previousPrayerName} · ${prayer.previousPrayerTime}`
              : t.previousPrayerLabel}
          </Text>

          <Text style={[styles.progressPercent, { color: theme.textMuted }]} numberOfLines={1}>
            {isRTL
              ? `${toArabicDigits(Math.round(prayer.progressPercent))}٪ ${t.elapsedLabel}`
              : `${Math.round(prayer.progressPercent)}% ${t.elapsedLabel}`}
          </Text>
        </View>
      </View>
    </GoldBorderCard>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: 16,
    marginTop: 0,
  },
  cardContent: {
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
  },
  cityText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  remainingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  remainingText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  mainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 12,
  },
  eyebrow: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 4,
    marginTop: 2,
  },
  prayerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
  },
  prayerNameEn: {
    fontSize: 26,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  prayerNameAr: {
    fontSize: 24,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  prayerNameArPrimary: {
    fontSize: 28,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '900',
  },
  prayerNameSub: {
    fontSize: 16,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  prayerTimeContainer: {
    flexShrink: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingLeft: 4,
    paddingRight: 8,
    minWidth: 84,
  },
  prayerTimeText: {
    fontSize: 28,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0,
    includeFontPadding: true,
    paddingRight: 6,
  },
  progressSection: {
    marginTop: 4,
  },
  progressBarTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  progressSub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  progressPercent: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
});
