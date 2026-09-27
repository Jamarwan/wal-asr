import React from 'react';
import { View, Text, StyleSheet, DimensionValue } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { PrayerSummary } from '../lib/prayerService';
import { getTranslation, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { HeaderDatePill } from './HeaderDatePill';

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
    const hours = Math.floor(prayer.timeRemainingMs / 3600000);
    const mins = Math.floor((prayer.timeRemainingMs % 3600000) / 60000);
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
    return prayer.timeRemainingStr;
  }, [prayer.timeRemainingMs, prayer.timeRemainingStr, language]);

  const nextTime = prayer.nextPrayerTime || prayer.prayers?.find((p) => p.isNext)?.time || '';

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
      {/* Top Header: Ville & Date Hégirienne */}
      <View style={[styles.topRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.cityPill, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="location-sharp" size={13} color={theme.emerald} />
          <Text style={[styles.cityText, { color: theme.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
            {cityName}
          </Text>
        </View>
        <HeaderDatePill
          hijriFormatted={hijriFormatted}
          language={language}
        />
      </View>

      {/* Main Focus: Prochaine Prière & Compte à rebours */}
      <View style={[styles.mainRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.prayerInfoCol, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>{t.nextPrayerLabel}</Text>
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
        </View>

        <View style={[styles.countdownBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Feather name="clock" size={15} color={isDark ? theme.emeraldLight : theme.emerald} />
          <Text style={[styles.countdownText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
            {formattedRemaining}
          </Text>
        </View>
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
          <Text style={[styles.progressSub, { color: theme.textMuted }]}>{t.previousPrayerLabel}</Text>
          <View style={[styles.progressEndRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {nextTime ? (
              <Text style={[styles.nextPrayerTimeText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {isRTL ? toArabicDigits(nextTime) : nextTime}
              </Text>
            ) : null}
            <Text style={[styles.progressPercent, { color: theme.textMuted }]}>
              {nextTime ? ' · ' : ''}
              {isRTL
                ? `${toArabicDigits(Math.round(prayer.progressPercent))}٪ ${t.elapsedLabel}`
                : `${Math.round(prayer.progressPercent)}% ${t.elapsedLabel}`}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginHorizontal: 16,
    marginTop: 0,
    borderWidth: 1,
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
    borderWidth: 1,
    maxWidth: '52%',
  },
  cityText: {
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  hijriPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  hijriText: {
    fontSize: 12,
    fontWeight: '700',
  },
  mainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  prayerInfoCol: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  prayerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  prayerNameEn: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  prayerNameAr: {
    fontSize: 24,
    fontWeight: '800',
  },
  prayerNameArPrimary: {
    fontSize: 28,
    fontWeight: '900',
  },
  prayerNameSub: {
    fontSize: 16,
    fontWeight: '600',
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  countdownText: {
    fontSize: 13,
    fontWeight: '800',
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
    fontWeight: '500',
  },
  progressPercent: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  progressEndRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nextPrayerTimeText: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
