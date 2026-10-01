import React, { useState, useEffect, useMemo } from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { GoldBorderCard } from './GoldBorderCard';

export interface HeaderDatePillProps {
  currentDate?: Date;
  hijriFormatted?: string;
  language?: SupportedLanguage;
  pillStyle?: any;
  textStyle?: any;
}

export function formatGregorianHeaderDate(date: Date, language: SupportedLanguage = 'fr'): string {
  try {
    if (language === 'ar') {
      const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      const monthNames = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
      ];
      const day = dayNames[date.getDay()];
      const dayNum = toArabicDigits(date.getDate());
      const month = monthNames[date.getMonth()];
      const year = toArabicDigits(date.getFullYear());
      return `${day} ${dayNum} ${month} ${year}`;
    }
    if (language === 'en') {
      const str = date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      return str;
    }
    // French (default)
    const str = date.toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return str.charAt(0).toUpperCase() + str.slice(1);
  } catch {
    return date.toDateString();
  }
}

/**
 * Pastille de date d'en-tête (Accueil, Prières, Météo) :
 * - Conditionnée strictement à la configuration de la langue de l'application :
 *    • Arabe ('ar')   => Date Hégirienne (croissant de lune 🌙)
 *    • Français ('fr') ou Anglais ('en') => Date Grégorienne (calendrier 📅)
 * - Taper sur la pastille permet à l'utilisateur de basculer instantanément entre les deux calendriers.
 */
export function HeaderDatePill({
  currentDate = new Date(),
  hijriFormatted = '',
  language = 'fr',
  pillStyle,
  textStyle,
}: HeaderDatePillProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  // Le type de date par défaut est conditionné à la configuration langue :
  const defaultMode: 'hijri' | 'gregorian' = language === 'ar' ? 'hijri' : 'gregorian';
  const [calendarMode, setCalendarMode] = useState<'hijri' | 'gregorian'>(defaultMode);

  // Synchronisation lors d'un changement de langue
  useEffect(() => {
    setCalendarMode(language === 'ar' ? 'hijri' : 'gregorian');
  }, [language]);

  const gregorianStr = useMemo(
    () => formatGregorianHeaderDate(currentDate, language),
    [currentDate, language]
  );

  const hijriStr = useMemo(() => {
    if (!hijriFormatted) return '';
    return isRTL ? toArabicDigits(hijriFormatted) : hijriFormatted;
  }, [hijriFormatted, isRTL]);

  const isHijri = calendarMode === 'hijri';
  const displayText = isHijri ? hijriStr : gregorianStr;

  if (!displayText) return null;

  return (
    <GoldBorderCard
      borderWidth={1.5}
      borderRadius={14}
      angle="diagonal"
      innerBackgroundColor={isDark ? '#0f4d44' : '#00798e'}
      style={pillStyle}
    >
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => setCalendarMode((prev) => (prev === 'hijri' ? 'gregorian' : 'hijri'))}
        style={[
          styles.pill,
          isRTL && { flexDirection: 'row-reverse' },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Date: ${displayText}. Appuyer pour basculer de calendrier.`}
      >
        {isHijri ? (
          <Feather name="moon" size={12} color={theme.sectionBadgeIcon} />
        ) : (
          <Ionicons name="calendar-outline" size={12} color={theme.sectionBadgeIcon} />
        )}
        <Text
          style={[styles.text, { color: theme.sectionBadgeText }, textStyle]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {displayText}
        </Text>
      </TouchableOpacity>
    </GoldBorderCard>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    flexShrink: 1,
  },
  text: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
});
