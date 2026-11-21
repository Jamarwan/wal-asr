import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { formatHijriUmmAlQura, HijriDateInfo, getHijriYearOverview, YEAR_ANCHORS } from '../lib/hijri';
import { getTranslation, SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { GoldBorderCard } from './GoldBorderCard';
import { CalendarDateJump } from './CalendarDateJump';
import { getLocationCalendarDate, getLocationDateParts } from '../lib/timeZoneUtils';

interface Props {
  initialDate?: Date;
  onSelectDate?: (date: Date) => void;
  language?: SupportedLanguage;
  style?: any;
  showWeekStrip?: boolean;
  showConcordance?: boolean;
  timeZone?: string;
  utcOffsetSeconds?: number;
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

const HIJRI_DAYS_FR = [
  'Al-Ahad',
  'Al-Ithnayn',
  'Ath-Thoulatha',
  'Al-Arba\'a',
  'Al-Khamis',
  'Al-Joumou\'a',
  'As-Sabt',
];

const HIJRI_DAYS_EN = [
  'Al-Ahad',
  'Al-Ithnayn',
  'Ath-Thulatha',
  'Al-Arba\'a',
  'Al-Khamis',
  'Al-Jumu\'ah',
  'As-Sabt',
];

const HIJRI_DAYS_AR = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function CalendarCard({
  initialDate = new Date(),
  onSelectDate,
  language = 'fr',
  style,
  showWeekStrip = true,
  showConcordance = true,
  timeZone,
  utcOffsetSeconds = 0,
}: Props) {
  const { theme, isDark } = useTheme();
  const makeCalendarDate = (year: number, month: number, day: number) =>
    getLocationCalendarDate(year, month, day, timeZone, utcOffsetSeconds);
  const initialDateParts = getLocationDateParts(initialDate, timeZone, utcOffsetSeconds);
  const initialDateKey = `${timeZone ?? 'local'}|${utcOffsetSeconds}|${initialDateParts.year}-${initialDateParts.month}-${initialDateParts.day}`;
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    return makeCalendarDate(initialDateParts.year, initialDateParts.month, initialDateParts.day);
  });
  const followsTodayRef = useRef(true);
  const previousInitialDateKeyRef = useRef(initialDateKey);
  const [concordanceMode, setConcordanceMode] = useState<'month' | 'year'>('month');
  const [jumpOpen, setJumpOpen] = useState(false);
  const selectedParts = getLocationDateParts(selectedDate, timeZone, utcOffsetSeconds);
  const selectedWeekday = new Date(Date.UTC(selectedParts.year, selectedParts.month - 1, selectedParts.day)).getUTCDay();

  useEffect(() => {
    if (previousInitialDateKeyRef.current === initialDateKey) return;
    previousInitialDateKeyRef.current = initialDateKey;
    if (followsTodayRef.current) {
      setSelectedDate(makeCalendarDate(initialDateParts.year, initialDateParts.month, initialDateParts.day));
    }
  }, [initialDateKey, initialDateParts.day, initialDateParts.month, initialDateParts.year, timeZone, utcOffsetSeconds]);

  const selectDate = (date: Date) => {
    const parts = getLocationDateParts(date, timeZone, utcOffsetSeconds);
    followsTodayRef.current =
      parts.year === initialDateParts.year &&
      parts.month === initialDateParts.month &&
      parts.day === initialDateParts.day;
    setSelectedDate(date);
    onSelectDate?.(date);
  };

  const t = getTranslation(language);
  const isRTL = t.isRTL;

  const daysShort = language === 'ar' ? DAYS_SHORT_AR : language === 'en' ? DAYS_SHORT_EN : DAYS_SHORT_FR;
  const daysFull = language === 'ar' ? DAYS_FULL_AR : language === 'en' ? DAYS_FULL_EN : DAYS_FULL_FR;
  const hijriDays = language === 'ar' ? HIJRI_DAYS_AR : language === 'en' ? HIJRI_DAYS_EN : HIJRI_DAYS_FR;
  const monthsFull = language === 'ar' ? MONTHS_FULL_AR : language === 'en' ? MONTHS_FULL_EN : MONTHS_FULL_FR;
  const monthsShort = language === 'ar' ? MONTHS_SHORT_AR : language === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_FR;

  // Compute Hijri data for the currently selected date
  const hijri = useMemo<HijriDateInfo>(() => {
    return formatHijriUmmAlQura(selectedDate, language, 0, timeZone, utcOffsetSeconds);
  }, [selectedDate, language, timeZone, utcOffsetSeconds]);

  // Vue d'ensemble des 12 mois lunaires pour la concordance mois par mois
  const hijriYearOverview = useMemo(() => {
    try {
      return getHijriYearOverview(new Date(Date.UTC(selectedParts.year, selectedParts.month - 1, selectedParts.day, 12)));
    } catch {
      return null;
    }
  }, [selectedParts.year, selectedParts.month, selectedParts.day]);

  // Liste pluriannuelle pour la concordance année par année (calculé uniquement en mode 'year')
  const yearsOverview = useMemo(() => {
    if (concordanceMode !== 'year') return [];
    const list = [1444, 1445, 1446, 1447, 1448, 1449, 1450, 1451, 1452];
    return list.map((y) => {
      try {
        const anchorStr = YEAR_ANCHORS[y];
        const anchorDate = new Date(anchorStr + 'T12:00:00Z');
        const overview = getHijriYearOverview(anchorDate);
        const startY = anchorDate.getUTCFullYear();
        const endY = overview.months[11]?.endDate ? overview.months[11].endDate.getUTCFullYear() : startY + 1;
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
  }, [concordanceMode, hijri.year]);

  // Références et positionnement automatique du mois et de l'année actifs
  const monthScrollRef = useRef<ScrollView>(null);
  const yearScrollRef = useRef<ScrollView>(null);
  const monthPositions = useRef<{ [key: number]: { x: number; width: number } }>({});
  const yearPositions = useRef<{ [key: number]: { x: number; width: number } }>({});

  const scrollToActiveMonth = useCallback((animated = true) => {
    const pos = monthPositions.current[hijri.monthIndex];
    const screenWidth = Dimensions.get('window').width;
    if (pos && monthScrollRef.current) {
      const targetX = Math.max(0, pos.x - (screenWidth - 32) / 2 + pos.width / 2);
      monthScrollRef.current.scrollTo({ x: targetX, animated });
    } else if (monthScrollRef.current) {
      const idx = Math.max(0, hijri.monthIndex - 1);
      const estX = idx * 128;
      const targetX = Math.max(0, estX - (screenWidth - 32) / 2 + 60);
      monthScrollRef.current.scrollTo({ x: targetX, animated });
    }
  }, [hijri.monthIndex]);

  const scrollToActiveYear = useCallback((animated = true) => {
    const pos = yearPositions.current[hijri.year];
    const screenWidth = Dimensions.get('window').width;
    if (pos && yearScrollRef.current) {
      const targetX = Math.max(0, pos.x - (screenWidth - 32) / 2 + pos.width / 2);
      yearScrollRef.current.scrollTo({ x: targetX, animated });
    } else if (yearScrollRef.current) {
      const idx = yearsOverview.findIndex((y) => y.isSelected);
      if (idx >= 0) {
        const estX = idx * 132;
        const targetX = Math.max(0, estX - (screenWidth - 32) / 2 + 62);
        yearScrollRef.current.scrollTo({ x: targetX, animated });
      }
    }
  }, [hijri.year, yearsOverview]);

  useEffect(() => {
    if (concordanceMode === 'month') {
      const timer = setTimeout(() => scrollToActiveMonth(true), 80);
      return () => clearTimeout(timer);
    }
  }, [concordanceMode, hijri.monthIndex, scrollToActiveMonth]);

  useEffect(() => {
    if (concordanceMode === 'year') {
      const timer = setTimeout(() => scrollToActiveYear(true), 80);
      return () => clearTimeout(timer);
    }
  }, [concordanceMode, hijri.year, scrollToActiveYear]);

  const todayParts = initialDateParts;
  const isToday =
    selectedParts.day === todayParts.day &&
    selectedParts.month === todayParts.month &&
    selectedParts.year === todayParts.year;

  // Navigate day by day
  const handleShiftStep = (direction: -1 | 1) => {
    const nextParts = new Date(Date.UTC(selectedParts.year, selectedParts.month - 1, selectedParts.day + direction));
    const next = makeCalendarDate(nextParts.getUTCFullYear(), nextParts.getUTCMonth() + 1, nextParts.getUTCDate());
    selectDate(next);
  };

  const handleResetToday = () => {
    const today = makeCalendarDate(initialDateParts.year, initialDateParts.month, initialDateParts.day);
    followsTodayRef.current = true;
    setSelectedDate(today);
    onSelectDate?.(today);
  };

  // Generate 7-day strip centered around the selected date
  const weekDays = useMemo(() => {
    const days = [];
    const offsets = [-3, -2, -1, 0, 1, 2, 3];
    for (const offset of offsets) {
      const currentParts = new Date(Date.UTC(selectedParts.year, selectedParts.month - 1, selectedParts.day + offset));
      const d = makeCalendarDate(currentParts.getUTCFullYear(), currentParts.getUTCMonth() + 1, currentParts.getUTCDate());
      const h = formatHijriUmmAlQura(d, language, 0, timeZone, utcOffsetSeconds);
      const dParts = getLocationDateParts(d, timeZone, utcOffsetSeconds);
      const weekday = new Date(Date.UTC(dParts.year, dParts.month - 1, dParts.day)).getUTCDay();
      const isDayToday = (() => {
        const tNow = getLocationDateParts(initialDate, timeZone, utcOffsetSeconds);
        return dParts.day === tNow.day && dParts.month === tNow.month && dParts.year === tNow.year;
      })();
      const isSelected = offset === 0;

      days.push({
        date: d,
        gregorianDay: dParts.day,
        gregorianDayName: daysShort[weekday],
        hijriDay: h.day,
        isFriday: weekday === 5,
        isWhiteDay: h.isWhiteDay,
        isToday: isDayToday,
        isSelected,
      });
    }
    return days;
  }, [selectedParts.year, selectedParts.month, selectedParts.day, daysShort, language, timeZone, utcOffsetSeconds]);

  // Numéro de semaine ISO-8601 pour la date sélectionnée
  const isoWeek = useMemo(() => {
    const d = new Date(Date.UTC(selectedParts.year, selectedParts.month - 1, selectedParts.day));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }, [selectedParts.year, selectedParts.month, selectedParts.day]);

  const weekNumberLabel = useMemo(() => {
    if (language === 'ar') {
      return `الأسبوع ${toArabicDigits(isoWeek)}`;
    }
    if (language === 'en') {
      return `Week ${isoWeek}`;
    }
    return `Semaine ${isoWeek}`;
  }, [language, isoWeek]);

  const dayOfWeekStr = daysFull[selectedWeekday];
  const hijriDayStr = hijriDays[selectedWeekday];
  const gregMonthStr = monthsFull[selectedParts.month - 1];
  const gregYear = selectedParts.year;
  const gregDay = selectedParts.day;

  return (
    <View style={[styles.card, style]}>
      <CalendarDateJump
        visible={jumpOpen}
        onClose={() => setJumpOpen(false)}
        onPick={(y, m, d) => selectDate(makeCalendarDate(y, m, d))}
        language={language}
        gregorian={{ y: selectedParts.year, m: selectedParts.month, d: selectedParts.day }}
        hijri={{ y: hijri.year, m: hijri.monthIndex, d: hijri.day }}
        timeZone={timeZone}
        utcOffsetSeconds={utcOffsetSeconds}
      />
      {/* Header with Title & Quick Day Navigator */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={10}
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
            <Ionicons name="calendar-outline" size={13} color={theme.sectionBadgeIcon} />
            <Text style={[styles.badgeText, { color: theme.sectionBadgeText }]}>
              {t.calendarCardTitle}
            </Text>
          </View>
        </GoldBorderCard>

        {/* Navigator Buttons */}
        <View style={[styles.navControls, isRTL && { flexDirection: 'row-reverse' }]}>
          {!isToday && (
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={10}
              angle="diagonal"
              innerBackgroundColor={theme.badgeBg}
            >
              <TouchableOpacity
                style={styles.todayBadgeContent}
                onPress={handleResetToday}
              >
                <Text style={[styles.todayBadgeText, { color: '#f2e7d2' }]}>
                  {t.todayLabel}
                </Text>
              </TouchableOpacity>
            </GoldBorderCard>
          )}

          {/* Saisie d'une date précise (grégorienne ou hégirienne) */}
          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={10}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <TouchableOpacity
              style={[styles.dateJumpBtn, isToday && { paddingHorizontal: 9 }]}
              onPress={() => setJumpOpen(true)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={language === 'ar' ? 'الانتقال إلى تاريخ' : language === 'en' ? 'Go to a date' : 'Aller à une date'}
            >
              <Ionicons name="calendar-number-outline" size={14} color="#f2e7d2" />
              {isToday && (
                <Text style={[styles.todayBadgeText, { color: '#f2e7d2' }]}>
                  {`${String(selectedParts.day).padStart(2, '0')}/${String(selectedParts.month).padStart(2, '0')}/${selectedParts.year}`}
                </Text>
              )}
            </TouchableOpacity>
          </GoldBorderCard>

          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={10}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <View
              style={[
                styles.stepIndicatorPill,
                {
                  backgroundColor: 'transparent',
                  borderWidth: 0,
                },
              ]}
            >
              <Text style={[styles.stepIndicatorText, { color: '#f2e7d2' }]}>
                {language === 'ar' ? '±يوم' : language === 'en' ? '±1d' : '±1j'}
              </Text>
            </View>
          </GoldBorderCard>

          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={10}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <TouchableOpacity
              style={styles.navBtnContent}
              onPress={() => handleShiftStep(isRTL ? 1 : -1)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name={isRTL ? 'chevron-right' : 'chevron-left'} size={15} color="#f2e7d2" />
            </TouchableOpacity>
          </GoldBorderCard>

          <GoldBorderCard
            borderWidth={1.5}
            borderRadius={10}
            angle="diagonal"
            innerBackgroundColor={theme.badgeBg}
          >
            <TouchableOpacity
              style={styles.navBtnContent}
              onPress={() => handleShiftStep(isRTL ? -1 : 1)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name={isRTL ? 'chevron-left' : 'chevron-right'} size={15} color="#f2e7d2" />
            </TouchableOpacity>
          </GoldBorderCard>
        </View>
      </View>

      {/* Dual Concordance Banner: Gregorian & Hijri */}
      {(() => {
        const hasSpecialEvent = Boolean(isRTL ? hijri.specialEventAr : hijri.specialEvent);
        return (
          <>
            <View style={[styles.dualGrid, (!showWeekStrip && !hasSpecialEvent) && { marginBottom: 0 }, isRTL && { flexDirection: 'row-reverse' }]}>
              {/* Gregorian Block avec Contour Or Métallique Wal-Asr */}
              <GoldBorderCard
                borderWidth={1.5}
                borderRadius={18}
                angle="diagonal"
                innerBackgroundColor={theme.cardAlt}
                style={{ flex: 1 }}
                fillHeight
                contentStyle={{ padding: 14, alignItems: 'center' }}
              >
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
                {/* Mois et année sur deux lignes fixes : les deux cartes gardent la même hauteur quel que soit le nom du mois */}
                <Text style={[styles.dateDetailSub, { color: theme.textSecondary }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>
                  {`${gregMonthStr}\n${isRTL ? toArabicDigits(gregYear) : gregYear}`}
                </Text>
              </GoldBorderCard>

              {/* Hijri Block avec Contour Or Métallique Wal-Asr */}
              <GoldBorderCard
                borderWidth={1.5}
                borderRadius={18}
                angle="diagonal"
                innerBackgroundColor={theme.cardAlt}
                style={{ flex: 1 }}
                fillHeight
                contentStyle={{ padding: 14, alignItems: 'center' }}
              >
                <View style={[styles.blockBadgeRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Feather name="moon" size={12} color={theme.gold} />
                  <Text style={[styles.blockTag, { color: theme.gold }]}>{t.lunarHijri}</Text>
                </View>
                <Text style={[styles.largeDayNum, { color: theme.gold }]}>
                  {isRTL ? toArabicDigits(hijri.day) : hijri.day}
                </Text>
                <Text style={[styles.dateDetailTitle, { color: theme.textPrimary }]}>
                  {hijriDayStr}
                </Text>
                <Text style={[styles.dateDetailSub, { color: theme.textSecondary }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>
                  {isRTL
                    ? `${hijri.monthNameAr}\n${toArabicDigits(hijri.year)} هـ`
                    : `${hijri.monthName}\n${hijri.year}`}
                </Text>
              </GoldBorderCard>
            </View>

            {/* 7-Day Interactive Concordance Strip */}
            {showWeekStrip && (
              <View style={styles.stripSection}>
                <View style={[styles.stripHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.stripTitle, { color: theme.textMuted }, isRTL && { textAlign: 'right' }]}>
                    {t.weekSchedule}
                  </Text>
                  <View
                    style={[
                      styles.weekBadge,
                      {
                        backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : 'rgba(207, 174, 104, 0.18)',
                        borderColor: isDark ? 'rgba(207, 174, 104, 0.45)' : 'rgba(177, 131, 54, 0.55)',
                      },
                      isRTL && { flexDirection: 'row-reverse' },
                    ]}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={11}
                      color={isDark ? theme.goldLight : theme.gold}
                      style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }}
                    />
                    <Text style={[styles.weekBadgeText, { color: isDark ? theme.goldLight : theme.gold }]}>
                      {weekNumberLabel}
                    </Text>
                  </View>
                </View>
                <View style={[styles.stripRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  {weekDays.map((item, idx) => {
                    const pillContent = (
                      <>
                        <Text
                          style={[
                            styles.stripDayName,
                            {
                              color: item.isSelected
                                ? '#f2e7d2'
                                : item.isFriday
                                  ? theme.emerald
                                  : theme.textMuted,
                            },
                            (item.isSelected || item.isFriday) && { fontWeight: '800' },
                          ]}
                        >
                          {item.gregorianDayName}
                        </Text>

                        <Text
                          style={[
                            styles.stripGregNum,
                            {
                              color: item.isSelected ? '#f2e7d2' : theme.textPrimary,
                            },
                            item.isSelected && { fontWeight: '800' },
                          ]}
                        >
                          {isRTL ? toArabicDigits(item.gregorianDay) : item.gregorianDay}
                        </Text>

                        <View
                          style={[
                            styles.stripHijriBadge,
                            item.isSelected
                              ? { backgroundColor: 'rgba(242, 231, 210, 0.22)' }
                              : item.isWhiteDay
                                ? { backgroundColor: theme.goldMuted }
                                : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.stripHijriNum,
                              {
                                color: item.isSelected
                                  ? '#f2e7d2'
                                  : item.isWhiteDay
                                    ? theme.gold
                                    : theme.textMuted,
                              },
                            ]}
                          >
                            {isRTL ? toArabicDigits(item.hijriDay) : item.hijriDay}
                          </Text>
                        </View>

                        {item.isToday && (
                          <View
                            style={[
                              styles.todayDot,
                              { backgroundColor: item.isSelected ? '#f2e7d2' : theme.gold },
                            ]}
                          />
                        )}
                      </>
                    );

                    if (item.isSelected) {
                      return (
                        <GoldBorderCard
                          key={idx}
                          borderWidth={1.5}
                          borderRadius={12}
                          angle="diagonal"
                          innerBackgroundColor={theme.badgeBg}
                          style={styles.stripPillGoldWrapper}
                          contentStyle={styles.stripPillGoldContent}
                        >
                          <TouchableOpacity
                            style={styles.stripPillInner}
                            onPress={() => {
                              const d = item.date;
                              selectDate(d);
                            }}
                            activeOpacity={0.7}
                          >
                            {pillContent}
                          </TouchableOpacity>
                        </GoldBorderCard>
                      );
                    }

                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.stripPill,
                          {
                            backgroundColor: theme.cardAlt,
                            borderColor: item.isToday ? theme.gold : theme.cardBorder,
                            borderWidth: item.isToday ? 1.5 : 1,
                          },
                        ]}
                        onPress={() => {
                          const d = item.date;
                          selectDate(d);
                        }}
                        activeOpacity={0.7}
                      >
                        {pillContent}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Special Event / Virtue Banner avec Contour Or Wal-Asr */}
            {hasSpecialEvent && (
              <GoldBorderCard
                borderWidth={1.5}
                borderRadius={16}
                angle="horizontal"
                innerBackgroundColor={theme.cardAlt}
                style={{ marginBottom: 8 }}
                contentStyle={[{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11 }, isRTL && { flexDirection: 'row-reverse' }]}
              >
                <MaterialCommunityIcons
                  name={hijri.isWhiteDay ? 'moon-full' : hijri.isFriday ? 'mosque' : 'star-crescent'}
                  size={16}
                  color={theme.gold}
                  style={isRTL ? { marginLeft: 8 } : { marginRight: 8 }}
                />
                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.eventTextMain, { color: isDark ? theme.goldLight : theme.gold }]}>
                    {isRTL ? hijri.specialEventAr : hijri.specialEvent}
                  </Text>
                  {!isRTL && hijri.specialEventAr && (
                    <Text style={[styles.eventTextAr, { color: theme.textSecondary }]}>
                      {hijri.specialEventAr}
                    </Text>
                  )}
                </View>
              </GoldBorderCard>
            )}

            {/* ── Section Concordance Optimisée : Mois par Mois & Année par Année ── */}
            {showConcordance && (
              <View style={styles.concordanceSection}>
                <View style={[styles.concordanceHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.concordanceTitleText, { color: theme.textSecondary }]}>
                    {concordanceMode === 'month'
                      ? (language === 'ar' ? 'التوافق شهراً بشهر' : language === 'en' ? 'MONTH-BY-MONTH CONCORDANCE' : 'CONCORDANCE MOIS PAR MOIS')
                      : (language === 'ar' ? 'التوافق سنة بسنة' : language === 'en' ? 'YEAR-BY-YEAR CONCORDANCE' : 'CONCORDANCE ANNÉE PAR ANNÉE')}
                  </Text>

                  {/* Sélecteur compact Mois / Année - Boutons d'action harmonisés */}
                  <View style={[styles.modeToggleRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <GoldBorderCard
                      borderWidth={1.5}
                      borderRadius={10}
                      angle="diagonal"
                      innerBackgroundColor={
                        concordanceMode === 'month'
                          ? '#f2e7d2'
                          : (theme.badgeBg)
                      }
                    >
                      <TouchableOpacity
                        style={styles.modeActionBtn}
                        onPress={() => setConcordanceMode('month')}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.modeActionText,
                            {
                              color: concordanceMode === 'month'
                                ? theme.badgeBg
                                : theme.sectionBadgeText,
                              fontWeight: concordanceMode === 'month' ? '800' : '600',
                            },
                          ]}
                        >
                          {language === 'ar' ? 'أشهر' : language === 'en' ? 'Months' : 'Mois'}
                        </Text>
                      </TouchableOpacity>
                    </GoldBorderCard>

                    <GoldBorderCard
                      borderWidth={1.5}
                      borderRadius={10}
                      angle="diagonal"
                      innerBackgroundColor={
                        concordanceMode === 'year'
                          ? '#f2e7d2'
                          : (theme.badgeBg)
                      }
                    >
                      <TouchableOpacity
                        style={styles.modeActionBtn}
                        onPress={() => setConcordanceMode('year')}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.modeActionText,
                            {
                              color: concordanceMode === 'year'
                                ? theme.badgeBg
                                : theme.sectionBadgeText,
                              fontWeight: concordanceMode === 'year' ? '800' : '600',
                            },
                          ]}
                        >
                          {language === 'ar' ? 'سنوات' : language === 'en' ? 'Years' : 'Années'}
                        </Text>
                      </TouchableOpacity>
                    </GoldBorderCard>
                  </View>
                </View>

                {/* Ruban 1 : Concordance Mois par Mois */}
                {concordanceMode === 'month' && hijriYearOverview && (
                  <ScrollView
                    ref={monthScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[styles.concordanceScroll, isRTL && { flexDirection: 'row-reverse' }]}
                  >
                    {hijriYearOverview.months.map((m) => {
                      const isSelected = m.monthIndex === hijri.monthIndex;
                      const startDay = m.startDate.getUTCDate();
                      const endDay = m.endDate.getUTCDate();
                      const startStr = `${language === 'ar' ? toArabicDigits(startDay) : startDay} ${monthsShort[m.startDate.getUTCMonth()]}`;
                      const endStr = `${language === 'ar' ? toArabicDigits(endDay) : endDay} ${monthsShort[m.endDate.getUTCMonth()]}`;
                      const monthName = language === 'ar' ? m.monthNameAr : language === 'en' ? m.monthNameEn : m.monthNameFr;
                      const daysLabel = language === 'ar' ? `${toArabicDigits(m.daysInMonth)} ج` : `${m.daysInMonth} j`;

                      const handleMonthLayout = (e: any) => {
                        const { x, width } = e.nativeEvent.layout;
                        monthPositions.current[m.monthIndex] = { x, width };
                        if (m.monthIndex === hijri.monthIndex) {
                          setTimeout(() => scrollToActiveMonth(false), 20);
                        }
                      };

                      const pillContent = (
                        <>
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
                        </>
                      );

                      if (isSelected) {
                        return (
                          <GoldBorderCard
                            key={m.monthIndex}
                            borderWidth={1.5}
                            borderRadius={10}
                            angle="diagonal"
                            innerBackgroundColor={theme.cardAlt}
                            onLayout={handleMonthLayout}
                          >
                            <TouchableOpacity
                              style={styles.concordanceMonthPillContent}
                              onPress={() => {
                                const d = makeCalendarDate(
                                  m.startDate.getUTCFullYear(),
                                  m.startDate.getUTCMonth() + 1,
                                  m.startDate.getUTCDate()
                                );
                                selectDate(d);
                              }}
                              activeOpacity={0.75}
                            >
                              {pillContent}
                            </TouchableOpacity>
                          </GoldBorderCard>
                        );
                      }

                      return (
                        <TouchableOpacity
                          key={m.monthIndex}
                          style={[
                            styles.concordanceMonthPill,
                            { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                          ]}
                          onLayout={handleMonthLayout}
                          onPress={() => {
                            const d = makeCalendarDate(
                              m.startDate.getUTCFullYear(),
                              m.startDate.getUTCMonth() + 1,
                              m.startDate.getUTCDate()
                            );
                            selectDate(d);
                          }}
                          activeOpacity={0.75}
                        >
                          {pillContent}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                {/* Ruban 2 : Concordance Année par Année */}
                {concordanceMode === 'year' && (
                  <ScrollView
                    ref={yearScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[styles.concordanceScroll, isRTL && { flexDirection: 'row-reverse' }]}
                  >
                    {yearsOverview.map((item) => {
                      const isSelected = item.isSelected;
                      const yearStr = language === 'ar' ? `${toArabicDigits(item.year)} هـ` : `${item.year} AH`;
                      const daysStr = language === 'ar' ? `${toArabicDigits(item.totalDays)} يوماً` : `${item.totalDays} jours`;

                      const handleYearLayout = (e: any) => {
                        const { x, width } = e.nativeEvent.layout;
                        yearPositions.current[item.year] = { x, width };
                        if (item.isSelected) {
                          setTimeout(() => scrollToActiveYear(false), 20);
                        }
                      };

                      const yearContent = (
                        <>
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
                            {language === 'ar' ? toArabicDigits(item.gregSpan) : item.gregSpan}
                          </Text>
                        </>
                      );

                      if (isSelected) {
                        return (
                          <GoldBorderCard
                            key={item.year}
                            borderWidth={1.5}
                            borderRadius={10}
                            angle="diagonal"
                            innerBackgroundColor={theme.cardAlt}
                            onLayout={handleYearLayout}
                          >
                            <TouchableOpacity
                              style={styles.concordanceYearPillContent}
                              onPress={() => {
                                const d = makeCalendarDate(
                                  item.anchorDate.getUTCFullYear(),
                                  item.anchorDate.getUTCMonth() + 1,
                                  item.anchorDate.getUTCDate()
                                );
                                selectDate(d);
                              }}
                              activeOpacity={0.75}
                            >
                              {yearContent}
                            </TouchableOpacity>
                          </GoldBorderCard>
                        );
                      }

                      return (
                        <TouchableOpacity
                          key={item.year}
                          style={[
                            styles.concordanceYearPill,
                            { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                          ]}
                          onLayout={handleYearLayout}
                          onPress={() => {
                            selectDate(item.anchorDate);
                          }}
                          activeOpacity={0.75}
                        >
                          {yearContent}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            )}
          </>
        );
      })()}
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
    marginBottom: 8,
  },
  badge: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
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
  navBtnContent: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateJumpBtn: {
    height: 28,
    minWidth: 28,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  todayBadgeContent: {
    height: 28,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  stepIndicatorPill: {
    height: 28,
    paddingHorizontal: 7,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingHorizontal: 4,
    marginVertical: -2,
    textAlign: 'center',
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
    marginBottom: 10,
  },
  stripHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stripTitle: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  weekBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  weekBadgeText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  stripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  stripPill: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    position: 'relative',
  },
  stripPillGoldWrapper: {
    flex: 1,
    minWidth: 0,
  },
  stripPillGoldContent: {
    flex: 1,
    minWidth: 0,
  },
  stripPillInner: {
    alignItems: 'center',
    paddingVertical: 7,
    width: '100%',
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
  modeToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modeActionBtn: {
    height: 28,
    paddingHorizontal: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeActionText: {
    fontSize: 10.5,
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
  concordanceMonthPillContent: {
    paddingHorizontal: 10,
    paddingVertical: 6,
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
  concordanceYearPillContent: {
    paddingHorizontal: 10,
    paddingVertical: 6,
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
