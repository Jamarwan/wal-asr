import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  Modal,
  StatusBar,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { PrayerItem, PrayerSummary, formatTimeRemaining, getPrayerTimesForLocation } from '../lib/prayerService';
import { formatHijriUmmAlQura } from '../lib/hijri';
import {
  AppSettings,
  AdhanSoundConfig,
  NotificationPrayerKey,
  saveSettings,
} from '../lib/settingsService';
import { requestNotificationPermission } from '../notifications/prayerNotifications';
import { getTranslation, toArabicDigits } from '../lib/i18n/translations';
import { AstroLottie } from './AstroLottie';
import { HeaderDatePill } from './HeaderDatePill';
import { GoldBorderCard } from './GoldBorderCard';
import { AstronomyFiqhConcordanceCard } from './AstronomyFiqhConcordanceCard';
import { ReligiousStudiesCard } from './ReligiousStudiesCard';
import {
  getLocationCalendarDate,
  getLocationDateParts,
  utcOffsetSecondsAt,
} from '../lib/timeZoneUtils';

export type PrayerScheduleMode = 'day' | 'week' | 'month' | 'year';

export type NotificationState = 'adhan' | 'system' | 'off';

export function getPrayerNotificationState(
  prayerKey: string,
  settings?: AppSettings
): NotificationState {
  if (!settings?.adhanAudio) return 'off';
  const isEnabled = !!(settings.adhanAudio as any)[prayerKey];
  if (!isEnabled) return 'off';

  if (prayerKey === 'sunrise' || prayerKey === 'middleOfTheNight') {
    return 'system';
  }

  const chosenSound =
    settings.adhanAudio.prayerSounds?.[prayerKey as NotificationPrayerKey] ||
    (prayerKey === 'fajr' ? settings.adhanAudio.fajrSoundType : undefined) ||
    (prayerKey === 'lastThirdOfTheNight' ? 'system_default' : undefined) ||
    settings.adhanAudio.soundType ||
    'makkah';

  if (chosenSound === 'system_default' || chosenSound === 'beep') {
    return 'system';
  }
  return 'adhan';
}

const getBellIconName = (state: NotificationState): keyof typeof Ionicons.glyphMap => {
  switch (state) {
    case 'adhan':
      return 'notifications'; // Cloche pleine = Adhan
    case 'system':
      return 'notifications-outline'; // Cloche contour = Tonalité courte / bip
    case 'off':
    default:
      return 'notifications-off-outline'; // Cloche barrée = Désactivé
  }
};

const getBellIconColor = (
  state: NotificationState,
  isNext: boolean,
  isDark: boolean,
  theme: any
): string => {
  switch (state) {
    case 'adhan':
      return theme.gold; // Or Wal-Asr rayonnant
    case 'system':
      return isDark ? theme.emeraldLight : theme.emerald; // Émeraude / Bleu pétrole du thème
    case 'off':
    default:
      return theme.textMuted; // Muted / grisé discret
  }
};

const getBellA11yLabel = (prayerId: string, state: NotificationState): string => {
  const pName =
    prayerId === 'middleOfTheNight'
      ? 'Milieu de la nuit'
      : prayerId === 'lastThirdOfTheNight'
      ? 'Dernier tiers (Tahajjud)'
      : prayerId;
  switch (state) {
    case 'adhan':
      return `${pName} : Adhan complet actif. Appuyez pour passer en rappel sonore discret.`;
    case 'system':
      return `${pName} : Rappel sonore discret actif. Appuyez pour désactiver.`;
    case 'off':
    default:
      return `${pName} : Rappel désactivé. Appuyez pour activer l'Adhan.`;
  }
};

const getPrayerLottieName = (
  id: string
): 'sunrise' | 'sunset' | 'moonrise' | 'moonset' | 'clear-day' | 'clear-night' => {
  switch (id) {
    case 'fajr':
      return 'sunrise';
    case 'sunrise':
      return 'clear-day';
    case 'dhuhr':
      return 'clear-day';
    case 'asr':
      return 'clear-day';
    case 'maghrib':
      return 'sunset';
    case 'isha':
      return 'clear-night';
    default:
      return 'clear-day';
  }
};

const getPrayerBubbleStyle = (
  _id: string, _isNext: boolean, _isDark: boolean, _theme: any
) => ({});

interface Props {
  prayers: PrayerItem[];
  lat?: number;
  lon?: number;
  settings?: AppSettings;
  prayerSummary?: PrayerSummary;
  cityName?: string;
  hijriFormatted?: string;
  timeZone?: string;
  utcOffsetSeconds?: number;
  onSaveSettings?: (p: Partial<AppSettings>) => void;
  scrollRef?: React.RefObject<ScrollView | null>;
}

const DAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const DAYS_FULL = [
  'Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi',
];
const MONTHS_FULL = [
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

export function PrayerTimesList({
  prayers,
  lat = 14.739,
  lon = -17.440,
  settings,
  prayerSummary,
  cityName,
  hijriFormatted,
  timeZone,
  utcOffsetSeconds = 0,
  onSaveSettings,
  scrollRef,
}: Props) {
  const { theme, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isLandscape = width > height;

  const lang = settings?.language || 'fr';
  const t = getTranslation(lang);
  const isRTL = t.isRTL;

  const daysShort = lang === 'ar' ? DAYS_SHORT_AR : lang === 'en' ? DAYS_SHORT_EN : DAYS_SHORT;
  const daysFull = lang === 'ar' ? DAYS_FULL_AR : lang === 'en' ? DAYS_FULL_EN : DAYS_FULL;
  const monthsFull = lang === 'ar' ? MONTHS_FULL_AR : lang === 'en' ? MONTHS_FULL_EN : MONTHS_FULL;

  const offsetMinutesAt = (date: Date) => utcOffsetSecondsAt(timeZone, date.getTime(), utcOffsetSeconds) / 60;
  const makeCalendarDate = (year: number, month: number, day: number) =>
    getLocationCalendarDate(year, month, day, timeZone, utcOffsetSeconds);
  const [mode, setMode] = useState<PrayerScheduleMode>('day');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isLandscapeModalVisible, setIsLandscapeModalVisible] = useState(false);
  const selectedParts = getLocationDateParts(selectedDate, timeZone, utcOffsetSeconds);
  const selectedYear = selectedParts.year;
  const selectedMonth = selectedParts.month - 1;

  const toggleForceLandscape = () => {
    setIsLandscapeModalVisible(!isLandscapeModalVisible);
  };

  const handleToggleNotification = (prayerKey: string) => {
    if (!settings?.adhanAudio) return;

    const currentState = getPrayerNotificationState(prayerKey, settings);
    let nextState: NotificationState;

    if (prayerKey === 'sunrise' || prayerKey === 'middleOfTheNight') {
      nextState = currentState === 'off' ? 'system' : 'off';
    } else {
      if (currentState === 'adhan') {
        nextState = 'system';
      } else if (currentState === 'system') {
        nextState = 'off';
      } else {
        nextState = 'adhan';
      }
    }

    const isEnabled = nextState !== 'off';
    const updatedAdhanAudio: AdhanSoundConfig = {
      ...settings.adhanAudio,
      [prayerKey]: isEnabled,
      prayerSounds: {
        ...(settings.adhanAudio.prayerSounds || {}),
        [prayerKey]:
          nextState === 'system'
            ? 'system_default'
            : prayerKey === 'fajr'
            ? settings.adhanAudio.fajrSoundType || 'fajr_makkah'
            : settings.adhanAudio.soundType || 'makkah',
      },
    };

    if (isEnabled) {
      requestNotificationPermission().catch(() => {});
    }

    saveSettings({ adhanAudio: updatedAdhanAudio });
    if (onSaveSettings) {
      onSaveSettings({ adhanAudio: updatedAdhanAudio });
    }
  };

  const getRemainingForPrayer = (pDate: Date) => {
    const ms = Math.max(0, pDate.getTime() - Date.now());
    return formatTimeRemaining(ms, lang);
  };

  const formattedRemaining = useMemo(() => {
    if (!prayerSummary) return null;
    return formatTimeRemaining(prayerSummary.timeRemainingMs, lang);
  }, [prayerSummary, lang]);

  // Helper to compute prayers for any given date
  const computeTimes = useMemo(() => {
    return (d: Date) => {
      return getPrayerTimesForLocation(
        lat,
        lon,
        d,
        settings?.calculationMethod,
        settings?.madhab,
        settings?.offsets,
        settings?.highLatitudeRule,
        settings?.polarCircleResolution,
        offsetMinutesAt(d),
        { language: lang },
        timeZone
      );
    };
  }, [lat, lon, settings, timeZone, utcOffsetSeconds, lang]);

  // 1. WEEK DATA: 7 consecutive days starting from Monday of the selected week
  const weekData = useMemo(() => {
    const base = getLocationDateParts(selectedDate, timeZone, utcOffsetSeconds);
    const day = new Date(Date.UTC(base.year, base.month - 1, base.day)).getUTCDay();
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    const mondayUtc = new Date(Date.UTC(base.year, base.month - 1, base.day + diffToMonday));
    const today = new Date();
    const todayParts = getLocationDateParts(today, timeZone, utcOffsetSeconds);
    const list = [];
    for (let i = 0; i < 7; i++) {
      const currentUtc = new Date(Date.UTC(mondayUtc.getUTCFullYear(), mondayUtc.getUTCMonth(), mondayUtc.getUTCDate() + i));
      const year = currentUtc.getUTCFullYear();
      const month = currentUtc.getUTCMonth();
      const dayOfMonth = currentUtc.getUTCDate();
      const d = makeCalendarDate(year, month + 1, dayOfMonth);
      const weekday = currentUtc.getUTCDay();
      const times = computeTimes(d);
      const hijri = formatHijriUmmAlQura(d, lang, settings?.hijriAdjustment, timeZone, utcOffsetSeconds);
      const isDayToday = dayOfMonth === todayParts.day && month + 1 === todayParts.month && year === todayParts.year;
      const isFriday = weekday === 5;

      list.push({
        date: d,
        dayName: daysShort[weekday],
        dayFullName: daysFull[weekday],
        dayNum: dayOfMonth,
        monthShort: monthsFull[month].slice(0, 4),
        hijriDay: hijri.day,
        hijriMonth: hijri.monthName,
        isToday: isDayToday,
        isFriday,
        isWhiteDay: hijri.isWhiteDay,
        times,
      });
    }
    return list;
  }, [selectedDate, computeTimes, daysShort, daysFull, monthsFull, timeZone, utcOffsetSeconds, lang, settings?.hijriAdjustment]);

  // 2. MONTH DATA: All days of selected month
  const monthData = useMemo(() => {
    const { year, month: monthValue } = getLocationDateParts(selectedDate, timeZone, utcOffsetSeconds);
    const month = monthValue - 1;
    const daysCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const today = new Date();
    const todayParts = getLocationDateParts(today, timeZone, utcOffsetSeconds);
    const list = [];
    for (let day = 1; day <= daysCount; day++) {
      const d = makeCalendarDate(year, month + 1, day);
      const weekday = new Date(Date.UTC(year, month, day)).getUTCDay();
      const times = computeTimes(d);
      const hijri = formatHijriUmmAlQura(d, lang, settings?.hijriAdjustment, timeZone, utcOffsetSeconds);
      const isDayToday = day === todayParts.day && month + 1 === todayParts.month && year === todayParts.year;
      const isFriday = weekday === 5;

      list.push({
        date: d,
        dayNum: day,
        dayName: daysShort[weekday],
        dayFullName: daysFull[weekday],
        hijriDay: hijri.day,
        hijriMonth: hijri.monthName,
        isToday: isDayToday,
        isFriday,
        isWhiteDay: hijri.isWhiteDay,
        fajr: times.fajr,
        sunrise: times.sunrise,
        dhuhr: times.dhuhr,
        asr: times.asr,
        maghrib: times.maghrib,
        isha: times.isha,
      });
    }
    return list;
  }, [selectedDate, computeTimes, daysShort, daysFull, timeZone, utcOffsetSeconds, lang, settings?.hijriAdjustment]);

  // 3. YEAR DATA: 12 months overview
  const yearData = useMemo(() => {
    const { year } = getLocationDateParts(selectedDate, timeZone, utcOffsetSeconds);
    return monthsFull.map((name, monthIndex) => {
      const firstDay = makeCalendarDate(year, monthIndex + 1, 1);
      const midDay = makeCalendarDate(year, monthIndex + 1, 15);
      const lastDay = makeCalendarDate(year, monthIndex + 2, 0);

      const firstTimes = computeTimes(firstDay);
      const lastTimes = computeTimes(lastDay);
      const hijriMid = formatHijriUmmAlQura(midDay, lang, settings?.hijriAdjustment, timeZone, utcOffsetSeconds);
      const lastParts = getLocationDateParts(lastDay, timeZone, utcOffsetSeconds);

      return {
        monthIndex,
        name,
        daysCount: lastParts.day,
        hijriMonth: hijriMid.monthName,
        fajrSpan: `${firstTimes.fajr} → ${lastTimes.fajr}`,
        maghribSpan: `${firstTimes.maghrib} → ${lastTimes.maghrib}`,
      };
    });
  }, [selectedDate, computeTimes, monthsFull, timeZone, utcOffsetSeconds, lang, settings?.hijriAdjustment]);

  // Navigation handlers
  const shiftWeek = (delta: number) => {
    const p = getLocationDateParts(selectedDate, timeZone, utcOffsetSeconds);
    const next = new Date(Date.UTC(p.year, p.month - 1, p.day + delta * 7));
    setSelectedDate(makeCalendarDate(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate()));
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(selectedYear, selectedMonth + delta, 1));
    setSelectedDate(makeCalendarDate(next.getUTCFullYear(), next.getUTCMonth() + 1, 1));
  };

  const shiftYear = (delta: number) => {
    setSelectedDate(makeCalendarDate(selectedYear + delta, selectedMonth + 1, 1));
  };

  // Reusable Full Table View (used both inline and in landscape modal)
  const renderTableView = (data: typeof monthData | typeof weekData, title: string, subtitle: string) => {
    return (
      <View style={[styles.tableCardWrapper, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={[styles.tableHeaderSection, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={isRTL ? { alignItems: 'flex-end' } : {}}>
            <Text style={[styles.tableHeroTitle, { color: theme.textPrimary }]}>{title}</Text>
            <Text style={[styles.tableHeroSub, { color: theme.textMuted }]}>{subtitle}</Text>
          </View>
          <View style={[styles.tableLegendRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.legendItem, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.legendDot, { backgroundColor: theme.emerald }]} />
              <Text style={[styles.legendText, { color: theme.textMuted }]}>
                {isRTL ? 'اليوم' : lang === 'en' ? 'Today' : "Aujourd'hui"}
              </Text>
            </View>
            <View style={[styles.legendItem, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.legendDot, { backgroundColor: theme.gold }]} />
              <Text style={[styles.legendText, { color: theme.textMuted }]}>
                {isRTL ? 'الجمعة / البيض' : lang === 'en' ? "Jumu'ah / White Days" : "Jumu'ah / Blanc"}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView horizontal={!isLandscape} showsHorizontalScrollIndicator={true}>
          <View style={{ minWidth: isLandscape ? '100%' : 680 }}>
            {/* Table Header Row */}
            <View style={[styles.gridHeaderRow, isRTL && { flexDirection: 'row-reverse' }, { backgroundColor: theme.cardAlt, borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.thCell, { width: 110, textAlign: isRTL ? 'right' : 'left', paddingHorizontal: 10, color: theme.textSecondary }]}>
                {t.tableDateCol}
              </Text>
              <Text style={[styles.thCell, { width: 95, textAlign: isRTL ? 'right' : 'left', color: theme.gold }]}>
                {t.tableHijriCol}
              </Text>
              <Text style={[styles.thCell, { color: theme.textSecondary }]}>{isRTL ? 'الفجر' : 'Fajr'}</Text>
              <Text style={[styles.thCell, { color: theme.textSecondary }]}>{isRTL ? 'الشروق' : lang === 'en' ? 'Sunrise' : 'Chourouq'}</Text>
              <Text style={[styles.thCell, { color: theme.textSecondary }]}>{isRTL ? 'الظهر' : lang === 'en' ? 'Dhuhr' : 'Dhouhr'}</Text>
              <Text style={[styles.thCell, { color: theme.textSecondary }]}>{isRTL ? 'العصر' : 'Asr'}</Text>
              <Text style={[styles.thCell, { color: theme.textSecondary }]}>{isRTL ? 'المغرب' : 'Maghrib'}</Text>
              <Text style={[styles.thCell, { color: theme.textSecondary }]}>{isRTL ? 'العشاء' : lang === 'en' ? 'Isha' : 'Icha'}</Text>
            </View>

            {/* Table Body Rows */}
            <ScrollView style={{ maxHeight: isLandscape ? height - 160 : 420 }} nestedScrollEnabled>
              {data.map((row: any, idx: number) => {
                const isEven = idx % 2 === 0;
                const isRowToday = row.isToday;
                const isRowFriday = row.isFriday;
                const fajr = row.times ? row.times.fajr : row.fajr;
                const sunrise = row.times ? row.times.sunrise : row.sunrise;
                const dhuhr = row.times ? row.times.dhuhr : row.dhuhr;
                const asr = row.times ? row.times.asr : row.asr;
                const maghrib = row.times ? row.times.maghrib : row.maghrib;
                const isha = row.times ? row.times.isha : row.isha;

                return (
                  <View
                    key={idx}
                    style={[
                      styles.gridBodyRow,
                      isRTL && { flexDirection: 'row-reverse' },
                      {
                        backgroundColor: isRowToday
                          ? (isDark ? 'rgba(15, 77, 68, 0.45)' : 'rgba(15, 77, 68, 0.15)')
                          : isEven
                          ? 'transparent'
                          : (isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'),
                        borderBottomColor: theme.cardBorder,
                      },
                      isRowToday && (isRTL ? { borderRightWidth: 3, borderRightColor: theme.borderGold } : { borderLeftWidth: 3, borderLeftColor: theme.borderGold }),
                    ]}
                  >
                    <View style={[styles.tdCellBox, { width: 110, paddingHorizontal: 10, alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                      <Text
                        style={[
                          styles.tdDayName,
                          { color: isRowToday ? theme.emerald : theme.textPrimary },
                          isRowFriday && { color: theme.gold, fontWeight: '800' },
                        ]}
                      >
                        {row.dayName} {isRTL ? toArabicDigits(row.dayNum) : row.dayNum}
                      </Text>
                      {row.monthShort && (
                        <Text style={[styles.tdSubDate, { color: theme.textMuted }]}>{row.monthShort}</Text>
                      )}
                    </View>

                    <View style={[styles.tdCellBox, { width: 95, alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                      <Text
                        style={[
                          styles.tdHijri,
                          { color: row.isWhiteDay ? theme.gold : theme.textSecondary },
                          row.isWhiteDay && { fontWeight: '700' },
                        ]}
                      >
                        {isRTL ? toArabicDigits(row.hijriDay) : row.hijriDay} {row.hijriMonth?.slice(0, 7) || 'AH'}
                      </Text>
                    </View>

                    <Text style={[styles.tdTime, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(fajr) : fajr}</Text>
                    <Text style={[styles.tdTime, { color: theme.textMuted }]}>{isRTL ? toArabicDigits(sunrise) : sunrise}</Text>
                    <Text style={[styles.tdTime, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(dhuhr) : dhuhr}</Text>
                    <Text style={[styles.tdTime, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(asr) : asr}</Text>
                    <Text style={[styles.tdTime, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(maghrib) : maghrib}</Text>
                    <Text style={[styles.tdTime, { color: theme.textPrimary }]}>{isRTL ? toArabicDigits(isha) : isha}</Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </ScrollView>
      </View>
    );
  };

  const modalModeLabel = isRTL
    ? (mode === 'week' ? 'أسبوعي' : mode === 'month' ? 'شهري' : 'سنوي')
    : lang === 'en'
    ? (mode === 'week' ? 'Weekly' : mode === 'month' ? 'Monthly' : 'Annual')
    : (mode === 'week' ? 'Hebdomadaire' : mode === 'month' ? 'Mensuel' : 'Annuel');

  const displayCity = cityName || (lang === 'ar' ? 'الموقع الحالي' : lang === 'en' ? 'Current location' : 'Position actuelle');

  return (
    <View style={styles.card}>
      {/* Top Header: Ville & Date Hégirienne */}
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
        <HeaderDatePill
          hijriFormatted={hijriFormatted}
          language={lang}
          timeZone={timeZone}
          utcOffsetSeconds={utcOffsetSeconds}
        />
      </View>

      {/* Header with Title and Mode Switcher */}
      <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[{ flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t.prayerListTitle.toUpperCase()}</Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textMuted }]}>
            {mode === 'day'
              ? t.dailyViewSub
              : mode === 'week'
              ? t.weeklyViewSub
              : mode === 'month'
              ? t.monthlyViewSub
              : t.annualViewSub}
          </Text>
        </View>

        {/* View Mode Segmented Controls */}
        <GoldBorderCard
          borderWidth={1.5}
          borderRadius={14}
          angle="diagonal"
          innerBackgroundColor={theme.badgeBg}
        >
          <View
            style={[
              styles.modeSwitcher,
              isRTL && { flexDirection: 'row-reverse' },
              { backgroundColor: 'transparent', borderWidth: 0 },
            ]}
          >
          {[
            { key: 'day', label: t.viewDay },
            { key: 'week', label: t.viewWeek },
            { key: 'month', label: t.viewMonth },
            { key: 'year', label: t.viewYear },
          ].map((m) => {
            const isActive = mode === m.key;
            return (
              <TouchableOpacity
                key={m.key}
                style={[
                  styles.modeBtn,
                  isActive && {
                    backgroundColor: '#f2e7d2',
                  },
                ]}
                onPress={() => setMode(m.key as PrayerScheduleMode)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    {
                      color: isActive
                        ? theme.badgeBg
                        : '#f2e7d2',
                    },
                    isActive && { fontWeight: '800' },
                  ]}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </GoldBorderCard>
    </View>

      {/* Auto Orientation Hint & Landscape Button */}
      {mode !== 'day' && (
        <View
          style={[
            styles.orientationBanner,
            isRTL && { flexDirection: 'row-reverse' },
            { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
          ]}
        >
          <View
            style={[
              styles.orientationHintContainer,
              isRTL && { flexDirection: 'row-reverse' },
            ]}
          >
            <Ionicons name="phone-landscape-outline" size={16} color={theme.emerald} style={{ flexShrink: 0 }} />
            <Text
              style={[styles.orientationHint, { color: theme.textMuted }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {isLandscape ? t.landscapeActive : t.landscapeHint}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.landscapeBtn,
              isRTL && { flexDirection: 'row-reverse' },
              { backgroundColor: theme.cardAlt, borderColor: theme.borderGold },
            ]}
            onPress={toggleForceLandscape}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="arrow-expand-all" size={13} color={theme.gold} />
            <Text style={[styles.landscapeBtnText, { color: theme.gold }]}>
              {t.landscapeTableBtn}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 1. DAILY VIEW */}
      {mode === 'day' && (
        <View style={styles.list}>
          {prayers.map((p) => {
            const isNext = p.isNext;
            const isPassed = p.passed;
            const remainingText = formattedRemaining || getRemainingForPrayer(p.date);
            const notifState = getPrayerNotificationState(p.id, settings);

            const rowInner = (
              <View style={[styles.itemRowInner, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.itemLeft, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View
                    style={[
                      styles.iconBubble,
                      getPrayerBubbleStyle(p.id, isNext, isDark, theme),
                      isPassed && !isNext && { opacity: 0.65 },
                    ]}
                  >
                    <AstroLottie
                      name={getPrayerLottieName(p.id)}
                      size={32}
                      isDark={isNext || isDark}
                    />
                  </View>
                  <View style={isRTL ? { alignItems: 'flex-end' } : {}}>
                    <Text
                      style={[
                        styles.nameEn,
                        { color: theme.textPrimary },
                        isPassed && { color: theme.textMuted },
                        isNext && { color: isDark ? theme.emeraldLight : theme.emerald, fontWeight: '800' },
                      ]}
                    >
                      {isRTL ? p.nameAr : p.name}
                    </Text>
                    <Text
                      style={[
                        styles.nameAr,
                        { color: theme.textMuted },
                        isNext && { color: isDark ? theme.emeraldLight : theme.emerald },
                      ]}
                    >
                      {isRTL ? p.name : p.nameAr}
                    </Text>
                  </View>
                </View>

                {/* Colonne droite : Heure + Cloche en première ligne, Badge sous l'heure en deuxième ligne */}
                <View
                  style={[
                    styles.itemRight,
                    isRTL ? { alignItems: 'flex-start' } : { alignItems: 'flex-end' },
                  ]}
                >
                  <View style={[styles.timeRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <TouchableOpacity
                      style={styles.bellBtn}
                      onPress={() => handleToggleNotification(p.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      activeOpacity={0.65}
                      accessibilityLabel={getBellA11yLabel(p.id, notifState)}
                    >
                      <Ionicons
                        name={getBellIconName(notifState)}
                        size={16}
                        color={getBellIconColor(notifState, isNext, isDark, theme)}
                        style={notifState === 'off' ? { opacity: 0.45 } : undefined}
                      />
                    </TouchableOpacity>

                    <Text
                      style={[
                        styles.timeText,
                        { color: theme.textPrimary },
                        isPassed && { color: theme.textMuted },
                        isNext && {
                          color: isDark ? theme.emeraldLight : theme.emerald,
                          fontFamily: 'Outfit_700Bold',
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {isRTL ? toArabicDigits(p.time) : p.time}
                    </Text>
                  </View>

                  {/* Badge en 2ème ligne sous l'heure, aligné en face du nom arabe */}
                  {isNext && (
                    <View
                      style={[
                        styles.badgeRow,
                        isRTL ? { alignItems: 'flex-start' } : { alignItems: 'flex-end' },
                      ]}
                    >
                      <GoldBorderCard
                        borderWidth={1}
                        borderRadius={999}
                        angle="diagonal"
                        innerBackgroundColor={theme.badgeBg}
                      >
                        <View
                          style={[
                            styles.remainingBadge,
                            isRTL && { flexDirection: 'row-reverse' },
                          ]}
                        >
                          <Ionicons
                            name="time-outline"
                            size={10.5}
                            color="#f2e7d2"
                          />
                          <Text
                            style={[
                              styles.remainingBadgeText,
                              {
                                color: '#f2e7d2',
                                fontWeight: '800',
                              },
                            ]}
                          >
                            {remainingText}
                          </Text>
                        </View>
                      </GoldBorderCard>
                    </View>
                  )}
                </View>
              </View>
            );

            if (isNext) {
              return (
                <GoldBorderCard
                  key={p.id}
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={theme.cardAlt}
                >
                  {rowInner}
                </GoldBorderCard>
              );
            }

            return (
              <View
                key={p.id}
                style={[
                  styles.itemRow,
                  {
                    backgroundColor: theme.cardAlt,
                    borderColor: theme.cardBorder,
                    borderWidth: 1,
                  },
                ]}
              >
                {rowInner}
              </View>
            );
          })}

          {/* Repères nocturnes : 2 sous-cartes avec contours or Wal-Asr */}
          {prayerSummary?.middleOfTheNight && prayerSummary?.lastThirdOfTheNight && (() => {
            const midnightState = getPrayerNotificationState('middleOfTheNight', settings);
            const tahajjudState = getPrayerNotificationState('lastThirdOfTheNight', settings);

            return (
              <View style={[styles.nightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                {/* Sous-carte 1 : Milieu de la nuit */}
                <View
                  style={[
                    styles.nightSubCard,
                    { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                    isRTL && { alignItems: 'flex-end' },
                  ]}
                >
                  <View style={[styles.nightCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="moon-outline" size={13} color={theme.textMuted} />
                    <Text
                      style={[styles.nightCardTitle, { color: theme.textMuted }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {isRTL ? 'منتصف الليل' : lang === 'en' ? 'Midnight' : 'Milieu de la nuit'}
                    </Text>
                  </View>
                  <View style={[styles.nightCardBottomRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={[styles.nightCardTime, { color: theme.textPrimary }]}>
                      {isRTL ? toArabicDigits(prayerSummary.middleOfTheNight) : prayerSummary.middleOfTheNight}
                    </Text>
                    <TouchableOpacity
                      style={styles.nightBellBtn}
                      onPress={() => handleToggleNotification('middleOfTheNight')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      activeOpacity={0.65}
                      accessibilityLabel={getBellA11yLabel('middleOfTheNight', midnightState)}
                    >
                      <Ionicons
                        name={getBellIconName(midnightState)}
                        size={15}
                        color={getBellIconColor(midnightState, false, isDark, theme)}
                        style={midnightState === 'off' ? { opacity: 0.45 } : undefined}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Sous-carte 2 : Dernier 1/3 (Tahajjud) */}
                <GoldBorderCard
                  borderWidth={1.5}
                  borderRadius={16}
                  angle="diagonal"
                  innerBackgroundColor={theme.cardAlt}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <View
                    style={[
                      styles.nightSubCardContent,
                      isRTL && { alignItems: 'flex-end' },
                    ]}
                  >
                    <View style={[styles.nightCardHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Ionicons name="sparkles-outline" size={13} color={isDark ? theme.emeraldLight : theme.emerald} />
                      <Text
                        style={[styles.nightCardTitle, { color: isDark ? theme.emeraldLight : theme.emerald }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {isRTL ? 'الثلث الأخير (التهجد)' : lang === 'en' ? 'Last 1/3 (Tahajjud)' : 'Dernier 1/3 (Tahajjud)'}
                      </Text>
                    </View>
                    <View style={[styles.nightCardBottomRow, isRTL && { flexDirection: 'row-reverse' }]}>
                      <Text style={[styles.nightCardTime, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
                        {isRTL ? toArabicDigits(prayerSummary.lastThirdOfTheNight) : prayerSummary.lastThirdOfTheNight}
                      </Text>
                      <TouchableOpacity
                        style={styles.nightBellBtn}
                        onPress={() => handleToggleNotification('lastThirdOfTheNight')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        activeOpacity={0.65}
                        accessibilityLabel={getBellA11yLabel('lastThirdOfTheNight', tahajjudState)}
                      >
                        <Ionicons
                          name={getBellIconName(tahajjudState)}
                          size={15}
                          color={getBellIconColor(tahajjudState, false, isDark, theme)}
                          style={tahajjudState === 'off' ? { opacity: 0.45 } : undefined}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </GoldBorderCard>
              </View>
            );
          })()}

          {/* CTA Dépliable : Concordance Astronomie & Fiqh Canonique */}
          <AstronomyFiqhConcordanceCard
            lat={lat}
            lon={lon}
            date={selectedDate}
            cityName={cityName}
            language={lang}
            settings={settings}
            utcOffsetMinutes={offsetMinutesAt(selectedDate)}
            timeZone={timeZone}
            scrollRef={scrollRef}
          />

          {/* CTA Dépliable : Études & Documentation */}
          <ReligiousStudiesCard
            language={lang}
            scrollRef={scrollRef}
          />
        </View>
      )}

      {/* 2. WEEKLY VIEW TABLE */}
      {mode === 'week' && (
        <View style={styles.scheduleContainer}>
          {/* Week Navigator */}
          <View style={[styles.navBar, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={10}
              angle="diagonal"
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity style={styles.arrowBtn} onPress={() => shiftWeek(isRTL ? 1 : -1)}>
                <Feather name={isRTL ? "chevron-right" : "chevron-left"} size={16} color={theme.gold} />
              </TouchableOpacity>
            </GoldBorderCard>
            <View style={styles.navLabelBox}>
              <Text style={[styles.navTitle, { color: theme.textPrimary }]}>
                {isRTL
                  ? `أسبوع ${toArabicDigits(weekData[0]?.dayNum)} إلى ${toArabicDigits(weekData[6]?.dayNum)} ${weekData[6]?.monthShort}`
                  : `Semaine du ${weekData[0]?.dayNum} au ${weekData[6]?.dayNum} ${weekData[6]?.monthShort}`}
              </Text>
              <Text style={[styles.navSub, { color: theme.textMuted }]}>
                {isRTL ? toArabicDigits(selectedYear) : selectedYear} {isRTL ? '–' : '·'} {isRTL ? '٧ أيام شرعية' : '7 jours canoniques'}
              </Text>
            </View>
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={10}
              angle="diagonal"
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity style={styles.arrowBtn} onPress={() => shiftWeek(isRTL ? -1 : 1)}>
                <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={16} color={theme.gold} />
              </TouchableOpacity>
            </GoldBorderCard>
          </View>

          {renderTableView(
            weekData,
            isRTL ? 'جدول الأسبوع' : `Tableau Hebdomadaire`,
            isRTL
              ? `من ${toArabicDigits(weekData[0]?.dayNum)} إلى ${toArabicDigits(weekData[6]?.dayNum)} ${weekData[6]?.monthShort}`
              : `Semaine du ${weekData[0]?.dayNum} au ${weekData[6]?.dayNum} ${weekData[6]?.monthShort}`
          )}
        </View>
      )}

      {/* 3. MONTHLY VIEW TABLE */}
      {mode === 'month' && (
        <View style={styles.scheduleContainer}>
          {/* Month Navigator */}
          <View style={[styles.navBar, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={10}
              angle="diagonal"
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity style={styles.arrowBtn} onPress={() => shiftMonth(isRTL ? 1 : -1)}>
                <Feather name={isRTL ? "chevron-right" : "chevron-left"} size={16} color={theme.gold} />
              </TouchableOpacity>
            </GoldBorderCard>
            <View style={styles.navLabelBox}>
              <Text style={[styles.navTitle, { color: theme.textPrimary }]}>
                {monthsFull[selectedMonth]} {isRTL ? toArabicDigits(selectedYear) : selectedYear}
              </Text>
              <Text style={[styles.navSub, { color: theme.textMuted }]}>
                {isRTL ? `${toArabicDigits(monthData.length)} يوماً · تقويم أم القرى` : `${monthData.length} jours · Concordance Oumm al-Qura`}
              </Text>
            </View>
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={10}
              angle="diagonal"
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity style={styles.arrowBtn} onPress={() => shiftMonth(isRTL ? -1 : 1)}>
                <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={16} color={theme.gold} />
              </TouchableOpacity>
            </GoldBorderCard>
          </View>

          {renderTableView(
            monthData,
            isRTL ? `إمساكية شهر ${monthsFull[selectedMonth]} ${toArabicDigits(selectedYear)}` : `Calendrier de ${monthsFull[selectedMonth]} ${selectedYear}`,
            isRTL ? `${toArabicDigits(monthData.length)} يوماً · مواقيت الصلاة الدقيقة` : `${monthData.length} jours · Horaires précis de prière`
          )}
        </View>
      )}

      {/* 4. ANNUAL VIEW */}
      {mode === 'year' && (
        <View style={styles.scheduleContainer}>
          {/* Year Navigator */}
          <View style={[styles.navBar, isRTL && { flexDirection: 'row-reverse' }]}>
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={10}
              angle="diagonal"
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity style={styles.arrowBtn} onPress={() => shiftYear(isRTL ? 1 : -1)}>
                <Feather name={isRTL ? "chevron-right" : "chevron-left"} size={16} color={theme.gold} />
              </TouchableOpacity>
            </GoldBorderCard>
            <View style={styles.navLabelBox}>
              <Text style={[styles.navTitle, { color: theme.textPrimary }]}>
                {isRTL ? `عام ${toArabicDigits(selectedYear)}` : `Année ${selectedYear}`}
              </Text>
              <Text style={[styles.navSub, { color: theme.textMuted }]}>
                {isRTL ? 'إمساكية الـ ١٢ شهراً الفلكية والشرعية' : 'Tableau des 12 mois astronomiques & islamiques'}
              </Text>
            </View>
            <GoldBorderCard
              borderWidth={1.5}
              borderRadius={10}
              angle="diagonal"
              innerBackgroundColor={theme.cardAlt}
            >
              <TouchableOpacity style={styles.arrowBtn} onPress={() => shiftYear(isRTL ? -1 : 1)}>
                <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={16} color={theme.gold} />
              </TouchableOpacity>
            </GoldBorderCard>
          </View>

          {/* 12 Months Grid */}
          <View style={styles.yearGrid}>
            {yearData.map((m) => (
              <TouchableOpacity
                key={m.monthIndex}
                style={[
                  styles.yearCard,
                  { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder },
                  selectedMonth === m.monthIndex && {
                    borderColor: theme.borderGold,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => {
                  setSelectedDate(makeCalendarDate(selectedYear, m.monthIndex + 1, 1));
                  setMode('month');
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.yearCardTop, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.yearMonthName, { color: theme.textPrimary }]}>
                    {m.name}
                  </Text>
                  <Text style={[styles.yearHijriBadge, { color: theme.gold }]}>
                    {m.hijriMonth.slice(0, 10)}
                  </Text>
                </View>

                <View style={[styles.yearSpanRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.yearSpanLabel, { color: theme.textMuted }]}>{isRTL ? 'الفجر :' : 'Fajr :'}</Text>
                  <Text style={[styles.yearSpanVal, { color: theme.textSecondary }]}>{isRTL ? toArabicDigits(m.fajrSpan) : m.fajrSpan}</Text>
                </View>

                <View style={[styles.yearSpanRow, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.yearSpanLabel, { color: theme.textMuted }]}>{isRTL ? 'المغرب :' : 'Maghrib :'}</Text>
                  <Text style={[styles.yearSpanVal, { color: theme.textSecondary }]}>{isRTL ? toArabicDigits(m.maghribSpan) : m.maghribSpan}</Text>
                </View>

                <View style={[styles.yearCardBottom, isRTL && { alignItems: 'flex-start' }]}>
                  <Text style={[styles.yearCardLink, { color: theme.emerald }]}>
                    {isRTL ? '← فتح جدول الشهر' : 'Ouvrir le tableau du mois →'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* FULLSCREEN LANDSCAPE MODAL TABLE */}
      <Modal
        visible={isLandscapeModalVisible}
        transparent={false}
        animationType="fade"
        onRequestClose={toggleForceLandscape}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={isDark ? '#0D131A' : '#F8FAFC'} />
        <View
          style={[
            styles.modalLandscapeContainer,
            {
              backgroundColor: isDark ? '#0D131A' : '#F8FAFC',
              paddingTop: Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20),
            },
          ]}
        >
          {/* Modal Header */}
          <View style={[styles.modalLandscapeHeader, isRTL && { flexDirection: 'row-reverse' }, { borderBottomColor: theme.cardBorder }]}>
            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, marginRight: 8 }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="calendar-sharp" size={20} color={theme.emerald} />
              <View style={{ flex: 1, ...(isRTL ? { alignItems: 'flex-end' } : {}) }}>
                <Text style={[styles.modalTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                  {isRTL
                    ? `وَالْعَصْرِ · جدول الصلوات (${modalModeLabel})`
                    : lang === 'en'
                    ? `Wal-asr · Prayer Schedule (${modalModeLabel})`
                    : `Wal-asr · Tableau des Prières (${modalModeLabel})`}
                </Text>
                <Text style={[styles.modalSub, { color: theme.textMuted }]} numberOfLines={1}>
                  {isRTL
                    ? 'عرض أفقي فائق الدقة · إحداثيات الموقع متصلة'
                    : lang === 'en'
                    ? 'High-Precision Landscape View · GPS Connected'
                    : 'Orientation Paysage Haute Précision · Coordonnées GPS actives'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={toggleForceLandscape}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="close" size={22} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Modal Content */}
          <View style={{ flex: 1, padding: 12 }}>
            {mode === 'week' &&
              renderTableView(
                weekData,
                isRTL ? `جدول الأسبوع بكامل الشاشة` : `Tableau Hebdomadaire Plein Écran`,
                isRTL
                  ? `أسبوع ${toArabicDigits(weekData[0]?.dayNum)} إلى ${toArabicDigits(weekData[6]?.dayNum)} ${weekData[6]?.monthShort} ${toArabicDigits(selectedYear)}`
                  : `Semaine du ${weekData[0]?.dayNum} au ${weekData[6]?.dayNum} ${weekData[6]?.monthShort} ${selectedYear}`
              )}
            {(mode === 'month' || mode === 'day' || mode === 'year') &&
              renderTableView(
                monthData,
                isRTL ? `إمساكية شهر ${monthsFull[selectedMonth]} ${toArabicDigits(selectedYear)}` : `Calendrier de ${monthsFull[selectedMonth]} ${selectedYear}`,
                isRTL ? `${toArabicDigits(monthData.length)} يوماً · عرض بانورامي شامل` : `${monthData.length} jours · Vue Panoramique`
              )}
          </View>
        </View>
      </Modal>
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
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionSubtitle: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 1,
  },
  modeSwitcher: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 2,
    borderWidth: 1,
  },
  modeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
  },
  modeBtnText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  orientationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 12,
    gap: 8,
  },
  orientationHintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  orientationHint: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    flex: 1,
  },
  landscapeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
  },
  landscapeBtnText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  list: {
    gap: 10,
  },
  itemRowInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  itemRow: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBubble: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameEn: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  nameAr: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 1,
  },
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgeRow: {
    marginTop: 3,
  },
  bellBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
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
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  remainingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
  },
  remainingBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  scheduleContainer: {
    gap: 10,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    marginBottom: 4,
  },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabelBox: {
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  navSub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 1,
  },
  tableCardWrapper: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    overflow: 'hidden',
  },
  tableHeaderSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tableHeroTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tableHeroSub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  tableLegendRow: {
    flexDirection: 'row',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  gridHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderRadius: 8,
    borderBottomWidth: 1,
  },
  thCell: {
    width: 78,
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    textAlign: 'center',
  },
  gridBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  tdCellBox: {
    justifyContent: 'center',
  },
  tdDayName: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  tdSubDate: {
    fontSize: 9.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  tdHijri: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  tdTime: {
    width: 78,
    textAlign: 'center',
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  yearCard: {
    width: '48.5%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  yearCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  yearMonthName: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  yearHijriBadge: {
    fontSize: 9.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  yearSpanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  yearSpanLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  yearSpanVal: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  yearCardBottom: {
    marginTop: 4,
    alignItems: 'flex-end',
  },
  yearCardLink: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  modalLandscapeContainer: {
    flex: 1,
  },
  modalLandscapeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 10.5,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nightRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  nightSubCardContent: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 4,
  },
  nightSubCard: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
  },
  nightCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nightCardTitle: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  nightCardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 2,
  },
  nightBellBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nightCardTime: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
