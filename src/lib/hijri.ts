/**
 * Calendrier Hégirien officiel d'Oumm al-Qura (KACST, Arabie Saoudite)
 * Moteur astronomique de mécanique céleste en temps réel à La Mecque
 * dupliqué du projet YO (packages/utils/src/hijriUmmAlQura.ts).
 */

import { toArabicDigits } from './i18n/translations';
import { getLocationDateParts } from './timeZoneUtils';
import {
  getAstronomicalHijriDate,
  formatHijriUmmAlQuraAstronomical,
  checkMeccaUmmAlQuraCriterion,
  getHijriYearOverview,
  HIJRI_MONTHS,
  MECCA_COORDINATES,
  YEAR_ANCHORS,
  AstronomicalHijriDate,
  UmmAlQuraCriterionResult,
  HijriYearOverview,
  HijriMonthSummary,
  SaudiAuthorityAudit,
  MonthLifecycleStatus,
} from './hijriUmmAlQura';

export {
  getAstronomicalHijriDate,
  formatHijriUmmAlQuraAstronomical,
  checkMeccaUmmAlQuraCriterion,
  getHijriYearOverview,
  HIJRI_MONTHS,
  MECCA_COORDINATES,
  YEAR_ANCHORS,
};
export type {
  AstronomicalHijriDate,
  UmmAlQuraCriterionResult,
  HijriYearOverview,
  HijriMonthSummary,
  SaudiAuthorityAudit,
  MonthLifecycleStatus,
};

export interface HijriDateInfo {
  day: number;
  monthName: string;
  monthNameAr: string;
  monthIndex: number;
  year: number;
  formatted: string;
  formattedAr: string;
  isWhiteDay: boolean; // Ayyam al-Bid (13, 14, 15)
  whiteDayIndex: number | null; // 1, 2, or 3
  isSacredMonth: boolean;
  isFriday: boolean;
  specialEvent?: string;
  specialEventAr?: string;
  criterion?: UmmAlQuraCriterionResult;
}

export const HIJRI_MONTHS_AR = [
  'المحرّم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوّال',
  'ذو القعدة',
  'ذو الحجة',
];

export function formatHijriUmmAlQura(
  date: Date = new Date(),
  locale: string = 'fr',
  adjustmentDays: number = 0,
  timeZone?: string,
  fallbackOffsetSeconds: number = -date.getTimezoneOffset() * 60
): HijriDateInfo {
  const civilDate = getLocationDateParts(date, timeZone, fallbackOffsetSeconds);
  const adjustedCivilDate = new Date(Date.UTC(
    civilDate.year,
    civilDate.month - 1,
    civilDate.day + adjustmentDays,
    12
  ));
  const adjustedDate = new Date(Date.UTC(
    adjustedCivilDate.getUTCFullYear(),
    adjustedCivilDate.getUTCMonth(),
    adjustedCivilDate.getUTCDate(),
    12
  ));
  const dayOfWeek = adjustedCivilDate.getUTCDay(); // 0 = dimanche, 5 = vendredi dans le calendrier du lieu
  const isFriday = dayOfWeek === 5;
  const isEn = locale === 'en';
  const isAr = locale === 'ar';

  try {
    // 1. Priorité absolue : Algorithme astronomique officiel d'Arabie Saoudite (Oumm al-Qura)
    const astro = getAstronomicalHijriDate(adjustedDate);
    const day = astro.day;
    const monthIndex = astro.month;
    const year = astro.year;
    const monthNameAr = astro.monthNameAr;
    const monthName = isAr ? astro.monthNameAr : isEn ? (astro.monthNameEn || astro.monthNameFr) : astro.monthNameFr;
    const formatted = isAr ? astro.formattedAr : isEn ? (astro.formattedEn || `${day} ${monthName} ${year} AH`) : astro.formattedFr;
    const formattedAr = astro.formattedAr;

    const isSacredMonth = [1, 7, 11, 12].includes(monthIndex);
    const isWhiteDay = day === 13 || day === 14 || day === 15;
    const whiteDayIndex = day === 13 ? 1 : day === 14 ? 2 : day === 15 ? 3 : null;

    let specialEvent: string | undefined;
    let specialEventAr: string | undefined;

    if (monthIndex === 9) {
      specialEvent = isEn ? 'Holy Month of Ramadan Fasting' : 'Mois sacré du Jeûne de Ramadan';
      specialEventAr = 'شهر رمضان المبارك';
    } else if (monthIndex === 12 && day === 9) {
      specialEvent = isEn ? 'Day of Arafah (Hajj)' : "Jour d'Arafah (Hajj)";
      specialEventAr = 'يوم عرفة المبارك';
    } else if (monthIndex === 12 && day === 10) {
      specialEvent = isEn ? 'Eid al-Adha (Feast of Sacrifice)' : 'Aïd al-Adha (Fête du Sacrifice)';
      specialEventAr = 'عيد الأضحى المبارك';
    } else if (monthIndex === 10 && day === 1) {
      specialEvent = 'Eid al-Fitr';
      specialEventAr = 'عيد الفطر المبارك';
    } else if (monthIndex === 1 && day === 10) {
      specialEvent = isEn ? 'Day of Ashura' : "Jour d'Achoura";
      specialEventAr = 'يوم عاشوراء';
    } else if (isWhiteDay) {
      specialEvent = isEn
        ? `${whiteDayIndex === 1 ? '1st' : whiteDayIndex === 2 ? '2nd' : '3rd'} White Day (Ayyam al-Bid) · Sunnah Fasting`
        : `${whiteDayIndex}ᵉ Jour Blanc (Ayyām al-Bīḍ) · Jeûne Sunnah`;
      specialEventAr = 'من الأيام البيض · صيام سنة مستحب';
    } else if (isFriday) {
      specialEvent = isEn
        ? "Blessed Friday · Salat Al-Jumu'ah & Surah Al-Kahf"
        : "Vendredi béni · Salat Al-Jumu'ah & Sourate Al-Kahf";
      specialEventAr = 'يوم الجمعة المبارك · صلاة الجمعة وقراءة الكهف';
    } else if (dayOfWeek === 1 || dayOfWeek === 4) {
      specialEvent = isEn
        ? 'Recommended Sunnah Fasting (Mon & Thu)'
        : 'Jeûne prophétique recommandé (Lundi & Jeudi)';
      specialEventAr = 'صيام الإثنين والخميس سنة مؤكدة';
    }

    return {
      day,
      monthName,
      monthNameAr,
      monthIndex,
      year,
      formatted,
      formattedAr,
      isWhiteDay,
      whiteDayIndex,
      isSacredMonth,
      isFriday,
      specialEvent,
      specialEventAr,
      criterion: astro.criterion,
    };
  } catch (err) {
    // 2. Second fallback : Intl islamic-umalqura
    try {
      const intlLocale = isAr
        ? 'ar-SA-u-ca-islamic-umalqura'
        : isEn
        ? 'en-US-u-ca-islamic-umalqura'
        : 'fr-FR-u-ca-islamic-umalqura';

      const dtf = new Intl.DateTimeFormat(intlLocale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: timeZone ?? 'UTC',
      });
      const parts = dtf.formatToParts(adjustedDate);
      let day = 1;
      let monthName = '';
      let year = 1448;

      for (const p of parts) {
        if (p.type === 'day') day = parseInt(p.value, 10) || 1;
        if (p.type === 'month') monthName = p.value;
        if (p.type === 'year') year = parseInt(p.value, 10) || 1448;
      }

      const dtfAr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: timeZone ?? 'UTC',
      });
      const formattedAr = toArabicDigits(dtfAr.format(adjustedDate));
      const formatted = isAr ? formattedAr : `${day} ${monthName} ${year} AH`;

      return {
        day,
        monthName,
        monthNameAr: HIJRI_MONTHS_AR[3]!,
        monthIndex: 4,
        year,
        formatted,
        formattedAr,
        isWhiteDay: day === 13 || day === 14 || day === 15,
        whiteDayIndex: day === 13 ? 1 : day === 14 ? 2 : day === 15 ? 3 : null,
        isSacredMonth: false,
        isFriday,
      };
    } catch {
      return {
        day: 13,
        monthName: 'Rabia ath-Thani',
        monthNameAr: 'ربيع الآخر',
        monthIndex: 4,
        year: 1448,
        formatted: '13 Rabia ath-Thani 1448 AH',
        formattedAr: '١٣ ربيع الآخر ١٤٤٨ هـ',
        isWhiteDay: true,
        whiteDayIndex: 1,
        isSacredMonth: false,
        isFriday,
      };
    }
  }
}

/** Années hégiriennes pour lesquelles le 1er Mouharram est ancré (YEAR_ANCHORS) : bornes de la conversion inverse. */
export function getHijriConversionRange(): { min: number; max: number } {
  const ys = Object.keys(YEAR_ANCHORS).map(Number);
  return { min: Math.min(...ys), max: Math.max(...ys) };
}

/** Nombre de jours (29 ou 30) du mois hégirien donné (Oumm al-Qura), ou null hors des années prises en charge. */
export function getHijriMonthLength(year: number, month: number): number | null {
  const m = getHijriYearMonths(year)?.[month - 1];
  return m ? m.daysInMonth : null;
}

function getHijriYearMonths(year: number): HijriMonthSummary[] | null {
  const anchor = YEAR_ANCHORS[year];
  if (!anchor) return null;
  try {
    const ov = getHijriYearOverview(new Date(anchor + 'T12:00:00Z'));
    return ov.year === year ? ov.months : null;
  } catch {
    return null;
  }
}

/**
 * Conversion inverse : date hégirienne (Oumm al-Qura) → date grégorienne.
 * Retourne un instant UTC à midi (AAAA-MM-JJ du calendrier grégorien), ou null si la date n'existe pas
 * (mois hors 1–12, jour hors du mois, année non prise en charge).
 */
export function hijriToGregorian(year: number, month: number, day: number): Date | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  const months = getHijriYearMonths(year);
  const m = months?.[month - 1];
  if (!m || day < 1 || day > m.daysInMonth) return null;
  return new Date(m.startDate.getTime() + (day - 1) * 86400000);
}

/** Plage de dates grégoriennes prise en charge par la conversion (du 1er Mouharram ancré au dernier jour de la dernière année ancrée). */
export function getSupportedGregorianRange(): { start: Date; end: Date } {
  const { min, max } = getHijriConversionRange();
  const start = hijriToGregorian(min, 1, 1)!;
  const end = hijriToGregorian(max, 12, getHijriMonthLength(max, 12) ?? 29)!;
  return { start, end };
}
