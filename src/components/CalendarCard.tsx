import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { formatHijriUmmAlQura, HijriDateInfo } from '../lib/hijri';
import { getTranslation, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';

interface Props {
  initialDate?: Date;
  onSelectDate?: (date: Date) => void;
  language?: SupportedLanguage;
  style?: any;
  showWeekStrip?: boolean;
}

const DAYS_SHORT_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const DAYS_FULL_FR = [
  'Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi',
];
const MONTHS_FULL_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

const DAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_FULL_EN = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];
const MONTHS_FULL_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAYS_SHORT_AR = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const DAYS_FULL_AR = [
  'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت',
];
const MONTHS_FULL_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export function CalendarCard({ initialDate = new Date(), onSelectDate, language = 'fr', style, showWeekStrip = true }: Props) {
  const { theme, isDark } = useTheme();
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);

  const t = getTranslation(language);
  const isRTL = t.isRTL;

  const daysShort = language === 'ar' ? DAYS_SHORT_AR : language === 'en' ? DAYS_SHORT_EN : DAYS_SHORT_FR;
  const daysFull = language === 'ar' ? DAYS_FULL_AR : language === 'en' ? DAYS_FULL_EN : DAYS_FULL_FR;
  const monthsFull = language === 'ar' ? MONTHS_FULL_AR : language === 'en' ? MONTHS_FULL_EN : MONTHS_FULL_FR;

  // Compute Hijri data for the currently selected date
  const hijri = useMemo<HijriDateInfo>(() => {
    return formatHijriUmmAlQura(selectedDate, language);
  }, [selectedDate, language]);

  const isToday = useMemo(() => {
    const today = new Date();
    return (
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear()
    );
  }, [selectedDate]);

  // Navigate day by day
  const handleShiftDay = (deltaDays: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + deltaDays);
    setSelectedDate(next);
    onSelectDate?.(next);
  };

  const handleResetToday = () => {
    const today = new Date();
    setSelectedDate(today);
    onSelectDate?.(today);
  };

  // Generate 7-day strip centered around the selected date
  const weekDays = useMemo(() => {
    const days = [];
    const offsets = isRTL ? [3, 2, 1, 0, -1, -2, -3] : [-3, -2, -1, 0, 1, 2, 3];
    for (const offset of offsets) {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() + offset);
      const h = formatHijriUmmAlQura(d);
      const isDayToday = (() => {
        const tNow = new Date();
        return (
          d.getDate() === tNow.getDate() &&
          d.getMonth() === tNow.getMonth() &&
          d.getFullYear() === tNow.getFullYear()
        );
      })();
      const isSelected = offset === 0;

      days.push({
        date: d,
        gregorianDay: d.getDate(),
        gregorianDayName: daysShort[d.getDay()],
        hijriDay: h.day,
        isFriday: d.getDay() === 5,
        isWhiteDay: h.isWhiteDay,
        isToday: isDayToday,
        isSelected,
      });
    }
    return days;
  }, [selectedDate, isRTL, daysShort]);

  const dayOfWeekStr = daysFull[selectedDate.getDay()];
  const gregMonthStr = monthsFull[selectedDate.getMonth()];
  const gregYear = selectedDate.getFullYear();
  const gregDay = selectedDate.getDate();

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }, style]}>
      {/* Header with Title & Quick Day Navigator */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.badge, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="calendar-outline" size={13} color={theme.emerald} />
          <Text style={[styles.badgeText, { color: theme.textSecondary }]}>
            {t.calendarCardTitle}
          </Text>
        </View>

        {/* Navigator Buttons */}
        <View style={[styles.navControls, isRTL && { flexDirection: 'row-reverse' }]}>
          {!isToday && (
            <TouchableOpacity
              style={[styles.todayBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}
              onPress={handleResetToday}
            >
              <Text style={[styles.todayBadgeText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                {t.todayLabel}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}
            onPress={() => handleShiftDay(isRTL ? 1 : -1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={15} color={theme.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}
            onPress={() => handleShiftDay(isRTL ? -1 : 1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name={isRTL ? 'chevron-left' : 'chevron-right'} size={15} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Dual Concordance Banner: Gregorian & Hijri */}
      <View style={[styles.dualGrid, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* Gregorian Block */}
        <View style={[styles.dateBlock, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
          <View style={[styles.blockBadgeRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="sunny-outline" size={12} color="#E6A15C" />
            <Text style={[styles.blockTag, { color: theme.textMuted }]}>{t.solarGregorian}</Text>
          </View>
          <Text style={[styles.largeDayNum, { color: theme.textPrimary }]}>
            {isRTL ? toArabicDigits(gregDay) : gregDay}
          </Text>
          <Text style={[styles.dateDetailTitle, { color: theme.textPrimary }]}>
            {dayOfWeekStr}
          </Text>
          <Text style={[styles.dateDetailSub, { color: theme.textSecondary }]}>
            {gregMonthStr} {isRTL ? toArabicDigits(gregYear) : gregYear}
          </Text>
        </View>

        {/* Hijri Block */}
        <View style={[styles.dateBlock, styles.hijriBlock, { backgroundColor: theme.cardAlt, borderColor: isDark ? 'rgba(212, 175, 55, 0.35)' : 'rgba(15, 77, 68, 0.25)' }]}>
          <View style={[styles.blockBadgeRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Feather name="moon" size={12} color="#D4AF37" />
            <Text style={[styles.blockTag, { color: '#D4AF37' }]}>{t.lunarHijri}</Text>
          </View>
          <Text style={[styles.largeDayNum, { color: '#D4AF37' }]}>
            {isRTL ? toArabicDigits(hijri.day) : hijri.day}
          </Text>
          <Text style={[styles.dateDetailTitle, { color: theme.textPrimary }]}>
            {isRTL ? hijri.monthNameAr : hijri.monthName}
          </Text>
          <Text style={[styles.arabicCalligraphy, { color: theme.emerald }]}>
            {isRTL ? toArabicDigits(hijri.formattedAr) : hijri.formattedAr}
          </Text>
        </View>
      </View>

      {/* Special Event / Virtue Banner */}
      {(isRTL ? hijri.specialEventAr : hijri.specialEvent) && (
        <View style={[styles.eventBanner, { backgroundColor: 'rgba(212, 175, 55, 0.12)', borderColor: 'rgba(212, 175, 55, 0.35)' }, isRTL && { flexDirection: 'row-reverse' }]}>
          <MaterialCommunityIcons
            name={hijri.isWhiteDay ? 'moon-full' : hijri.isFriday ? 'mosque' : 'star-crescent'}
            size={16}
            color="#D4AF37"
            style={isRTL ? { marginLeft: 8 } : { marginRight: 8 }}
          />
          <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
            <Text style={[styles.eventTextMain, { color: isDark ? '#D4AF37' : '#8A670D' }]}>
              {isRTL ? hijri.specialEventAr : hijri.specialEvent}
            </Text>
            {!isRTL && hijri.specialEventAr && (
              <Text style={[styles.eventTextAr, { color: isDark ? 'rgba(242, 231, 210, 0.9)' : '#5C440A' }]}>
                {hijri.specialEventAr}
              </Text>
            )}
          </View>
        </View>
      )}

      {/* 7-Day Interactive Concordance Strip */}
      {showWeekStrip && (
        <View style={styles.stripSection}>
          <Text style={[styles.stripTitle, { color: theme.textMuted }, isRTL && { textAlign: 'right' }]}>
            {t.weekSchedule}
          </Text>
          <View style={[styles.stripRow, isRTL && { flexDirection: 'row-reverse' }]}>
            {weekDays.map((item, idx) => {
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.stripPill,
                    { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                    item.isSelected && {
                      backgroundColor: theme.emeraldMuted,
                      borderColor: theme.emerald,
                    },
                    item.isToday && !item.isSelected && {
                      borderColor: '#D4AF37',
                    },
                  ]}
                  onPress={() => {
                    setSelectedDate(item.date);
                    onSelectDate?.(item.date);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.stripDayName,
                      { color: item.isSelected ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textMuted },
                      item.isFriday && { color: theme.emerald, fontWeight: '800' },
                    ]}
                  >
                    {item.gregorianDayName}
                  </Text>

                  <Text
                    style={[
                      styles.stripGregNum,
                      { color: item.isSelected ? theme.textPrimary : theme.textSecondary },
                      item.isSelected && { fontWeight: '800' },
                    ]}
                  >
                    {isRTL ? toArabicDigits(item.gregorianDay) : item.gregorianDay}
                  </Text>

                  <View
                    style={[
                      styles.stripHijriBadge,
                      item.isWhiteDay && { backgroundColor: 'rgba(212, 175, 55, 0.2)' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.stripHijriNum,
                        { color: item.isWhiteDay ? '#D4AF37' : theme.textMuted },
                      ]}
                    >
                      {isRTL ? toArabicDigits(item.hijriDay) : item.hijriDay}
                    </Text>
                  </View>

                  {item.isToday && (
                    <View style={styles.todayDot} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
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
  navControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  todayBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  dualGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  dateBlock: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
  },
  hijriBlock: {
    borderWidth: 1.2,
  },
  blockBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  blockTag: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  largeDayNum: {
    fontSize: 34,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '900',
    letterSpacing: -1,
    marginVertical: -2,
  },
  dateDetailTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    textAlign: 'center',
  },
  dateDetailSub: {
    fontSize: 11.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 2,
    textAlign: 'center',
  },
  arabicCalligraphy: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    marginTop: 3,
    textAlign: 'center',
  },
  eventBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  eventTextMain: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    color: '#D4AF37',
  },
  eventTextAr: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    color: '#F2E7D2',
    opacity: 0.85,
    marginTop: 1,
  },
  stripSection: {
    marginTop: 4,
  },
  stripTitle: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  stripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  stripPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    position: 'relative',
  },
  stripDayName: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    marginBottom: 2,
  },
  stripGregNum: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  stripHijriBadge: {
    marginTop: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  stripHijriNum: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D4AF37',
    position: 'absolute',
    bottom: 2,
  },
});
