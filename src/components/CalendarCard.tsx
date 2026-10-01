import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { formatHijriUmmAlQura, HijriDateInfo, getHijriYearOverview, YEAR_ANCHORS } from '../lib/hijri';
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

const MONTHS_SHORT_FR = [
  'Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin',
  'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.',
];
const MONTHS_SHORT_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const MONTHS_SHORT_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export function CalendarCard({ initialDate = new Date(), onSelectDate, language = 'fr', style, showWeekStrip = true }: Props) {
  const { theme, isDark } = useTheme();
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate);
  const [concordanceMode, setConcordanceMode] = useState<'month' | 'year'>('month');

  const t = getTranslation(language);
  const isRTL = t.isRTL;

  const daysShort = language === 'ar' ? DAYS_SHORT_AR : language === 'en' ? DAYS_SHORT_EN : DAYS_SHORT_FR;
  const daysFull = language === 'ar' ? DAYS_FULL_AR : language === 'en' ? DAYS_FULL_EN : DAYS_FULL_FR;
  const monthsFull = language === 'ar' ? MONTHS_FULL_AR : language === 'en' ? MONTHS_FULL_EN : MONTHS_FULL_FR;
  const monthsShort = language === 'ar' ? MONTHS_SHORT_AR : language === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_FR;

  // Compute Hijri data for the currently selected date
  const hijri = useMemo<HijriDateInfo>(() => {
    return formatHijriUmmAlQura(selectedDate, language);
  }, [selectedDate, language]);

  // Vue d'ensemble des 12 mois lunaires pour la concordance mois par mois
  const hijriYearOverview = useMemo(() => {
    try {
      return getHijriYearOverview(selectedDate);
    } catch {
      return null;
    }
  }, [selectedDate]);

  // Liste pluriannuelle pour la concordance année par année
  const yearsOverview = useMemo(() => {
    const list = [1444, 1445, 1446, 1447, 1448, 1449, 1450, 1451, 1452];
    return list.map((y) => {
      try {
        const anchorStr = YEAR_ANCHORS[y];
        const anchorDate = new Date(anchorStr + 'T12:00:00Z');
        const overview = getHijriYearOverview(anchorDate);
        const startY = anchorDate.getFullYear();
        const endY = overview.months[11]?.endDate ? overview.months[11].endDate.getFullYear() : startY + 1;
        const gregSpan = startY === endY ? `${startY}` : `${startY}–${endY}`;
        const isSelected = y === hijri.year;
        return {
          year: y,
          gregSpan,
          totalDays: overview.totalDays,
          anchorDate,
          isSelected,
        };
      } catch {
        return {
          year: y,
          gregSpan: `${y + 578}–${y + 579}`,
          totalDays: 355,
          anchorDate: new Date(`${y + 578}-01-01`),
          isSelected: y === hijri.year,
        };
      }
    });
  }, [hijri.year]);

  const isToday = useMemo(() => {
    const today = new Date();
    return (
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear()
    );
  }, [selectedDate]);

  // Navigate by step (day, month, year depending on mode)
  const handleShiftStep = (direction: -1 | 1) => {
    const next = new Date(selectedDate);
    if (concordanceMode === 'month') {
      next.setMonth(next.getMonth() + direction);
    } else if (concordanceMode === 'year') {
      next.setFullYear(next.getFullYear() + direction);
    } else {
      next.setDate(next.getDate() + direction);
    }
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
    <View style={[styles.card, style]}>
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

          <View style={[styles.stepIndicatorPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
            <Text style={[styles.stepIndicatorText, { color: theme.emerald }]}>
              {concordanceMode === 'month' ? (language === 'ar' ? '±شهر' : '±1m') : concordanceMode === 'year' ? (language === 'ar' ? '±سنة' : '±1an') : (language === 'ar' ? '±يوم' : '±1j')}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}
            onPress={() => handleShiftStep(isRTL ? 1 : -1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={15} color={theme.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}
            onPress={() => handleShiftStep(isRTL ? -1 : 1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name={isRTL ? 'chevron-left' : 'chevron-right'} size={15} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Dual Concordance Banner: Gregorian & Hijri */}
      {(() => {
        const hasSpecialEvent = Boolean(isRTL ? hijri.specialEventAr : hijri.specialEvent);
        return (
          <>
            <View style={[styles.dualGrid, (!showWeekStrip && !hasSpecialEvent) && { marginBottom: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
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
            {hasSpecialEvent && (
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

            {/* ── Section Concordance Optimisée : Mois par Mois & Année par Année ── */}
            <View style={styles.concordanceSection}>
              <View style={[styles.concordanceHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.concordanceTitleText, { color: theme.textSecondary }]}>
                  {concordanceMode === 'month'
                    ? (language === 'ar' ? 'التوافق شهراً بشهر' : language === 'en' ? 'MONTH-BY-MONTH CONCORDANCE' : 'CONCORDANCE MOIS PAR MOIS')
                    : (language === 'ar' ? 'التوافق سنة بسنة' : language === 'en' ? 'YEAR-BY-YEAR CONCORDANCE' : 'CONCORDANCE ANNÉE PAR ANNÉE')}
                </Text>

                {/* Sélecteur compact Mois / Année */}
                <View style={[styles.modeToggleGroup, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }, isRTL && { flexDirection: 'row-reverse' }]}>
                  <TouchableOpacity
                    style={[
                      styles.modeToggleBtn,
                      concordanceMode === 'month' && { backgroundColor: theme.cardAlt, borderColor: theme.emerald },
                    ]}
                    onPress={() => setConcordanceMode('month')}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.modeToggleText,
                        { color: concordanceMode === 'month' ? theme.emerald : theme.textMuted },
                      ]}
                    >
                      {language === 'ar' ? 'شهور' : language === 'en' ? '12 Months' : '12 Mois'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modeToggleBtn,
                      concordanceMode === 'year' && { backgroundColor: theme.cardAlt, borderColor: theme.emerald },
                    ]}
                    onPress={() => setConcordanceMode('year')}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.modeToggleText,
                        { color: concordanceMode === 'year' ? theme.emerald : theme.textMuted },
                      ]}
                    >
                      {language === 'ar' ? 'سنوات' : language === 'en' ? 'Years' : 'Années'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Ruban 1 : Concordance Mois par Mois */}
              {concordanceMode === 'month' && hijriYearOverview && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={[styles.concordanceScroll, isRTL && { flexDirection: 'row-reverse' }]}
                >
                  {hijriYearOverview.months.map((m) => {
                    const isSelected = m.monthIndex === hijri.monthIndex;
                    const startStr = `${m.startDate.getDate()} ${monthsShort[m.startDate.getMonth()]}`;
                    const endStr = `${m.endDate.getDate()} ${monthsShort[m.endDate.getMonth()]}`;
                    const monthName = language === 'ar' ? m.monthNameAr : language === 'en' ? m.monthNameEn : m.monthNameFr;
                    const daysLabel = language === 'ar' ? `${toArabicDigits(m.daysInMonth)} ج` : `${m.daysInMonth} j`;

                    return (
                      <TouchableOpacity
                        key={m.monthIndex}
                        style={[
                          styles.concordanceMonthPill,
                          { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                          isSelected && {
                            backgroundColor: theme.emeraldMuted,
                            borderColor: theme.emerald,
                          },
                        ]}
                        onPress={() => {
                          setSelectedDate(m.startDate);
                          onSelectDate?.(m.startDate);
                        }}
                        activeOpacity={0.75}
                      >
                        <View style={[styles.pillTopRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text
                            style={[
                              styles.pillMonthName,
                              { color: isSelected ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textPrimary },
                            ]}
                            numberOfLines={1}
                          >
                            {language === 'ar' ? toArabicDigits(m.monthIndex) : m.monthIndex}. {monthName}
                          </Text>
                          <Text style={[styles.pillDaysBadge, { color: isSelected ? theme.emerald : theme.textMuted }]}>
                            {daysLabel}
                          </Text>
                        </View>
                        <Text style={[styles.pillGregSpan, { color: isSelected ? theme.textPrimary : theme.textSecondary }]}>
                          {startStr} – {endStr}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {/* Ruban 2 : Concordance Année par Année */}
              {concordanceMode === 'year' && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={[styles.concordanceScroll, isRTL && { flexDirection: 'row-reverse' }]}
                >
                  {yearsOverview.map((item) => {
                    const isSelected = item.isSelected;
                    const yearStr = language === 'ar' ? `${toArabicDigits(item.year)} هـ` : `${item.year} AH`;
                    const daysStr = language === 'ar' ? `${toArabicDigits(item.totalDays)} يوماً` : `${item.totalDays} jours`;

                    return (
                      <TouchableOpacity
                        key={item.year}
                        style={[
                          styles.concordanceYearPill,
                          { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                          isSelected && {
                            backgroundColor: theme.emeraldMuted,
                            borderColor: theme.emerald,
                          },
                        ]}
                        onPress={() => {
                          setSelectedDate(item.anchorDate);
                          onSelectDate?.(item.anchorDate);
                        }}
                        activeOpacity={0.75}
                      >
                        <View style={[styles.pillTopRow, isRTL && { flexDirection: 'row-reverse' }]}>
                          <Text
                            style={[
                              styles.pillYearTitle,
                              { color: isSelected ? (isDark ? theme.emeraldLight : theme.emerald) : theme.textPrimary },
                            ]}
                          >
                            {yearStr}
                          </Text>
                          <Text style={[styles.pillDaysBadge, { color: isSelected ? theme.emerald : theme.textMuted }]}>
                            {daysStr}
                          </Text>
                        </View>
                        <Text style={[styles.pillGregSpan, { color: isSelected ? theme.textPrimary : theme.textSecondary }]}>
                          {item.gregSpan}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </>
        );
      })()}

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
    marginHorizontal: 16,
    marginTop: 0,
    marginBottom: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
  stepIndicatorPill: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 2,
  },
  stepIndicatorText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  dualGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  dateBlock: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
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
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 8,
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
  concordanceSection: {
    marginTop: 10,
    marginBottom: 4,
  },
  concordanceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 1,
  },
  concordanceTitleText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  modeToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: 8,
    gap: 3,
  },
  modeToggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  modeToggleText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  concordanceScroll: {
    paddingVertical: 4,
    gap: 8,
  },
  concordanceMonthPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 120,
    justifyContent: 'center',
  },
  concordanceYearPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 124,
    justifyContent: 'center',
  },
  pillTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 2,
  },
  pillMonthName: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  pillYearTitle: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  pillDaysBadge: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  pillGregSpan: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
});
