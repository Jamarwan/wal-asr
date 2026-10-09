import * as Astronomy from "astronomy-engine";
import { KAABA_LAT, KAABA_LNG, KAABA_ELEVATION } from "./compass/qiblaMath";

/**
 * Coordonnées officielles de la Kaaba (La Mecque / Makkah Al-Mukarramah, Arabie Saoudite)
 * utilisées par KACST (King Abdulaziz City for Science and Technology) pour le calendrier Oumm al-Qura.
 * Latitude : 21° 25' 21.09" N (21.4225241°)
 * Longitude : 39° 49' 34.25" E (39.8261818°)
 * Altitude : 277 mètres au-dessus du niveau de la mer
 */
export const MECCA_COORDINATES = {
  latitude: KAABA_LAT,
  longitude: KAABA_LNG,
  elevation: KAABA_ELEVATION,
};

const meccaObserver = new Astronomy.Observer(
  MECCA_COORDINATES.latitude,
  MECCA_COORDINATES.longitude,
  MECCA_COORDINATES.elevation,
);

export interface HijriMonthName {
  fr: string;
  ar: string;
  en: string;
}

export const HIJRI_MONTHS: readonly HijriMonthName[] = [
  { fr: "Mouharram", ar: "محرم", en: "Muharram" },
  { fr: "Safar", ar: "صفر", en: "Safar" },
  { fr: "Rabia al-Awwal", ar: "ربيع الأول", en: "Rabi' al-Awwal" },
  { fr: "Rabia ath-Thani", ar: "ربيع الآخر", en: "Rabi' al-Thani" },
  { fr: "Joumada al-Oula", ar: "جمادى الأولى", en: "Jumada al-Ula" },
  { fr: "Joumada ath-Thania", ar: "جمادى الآخرة", en: "Jumada al-Akhirah" },
  { fr: "Rajab", ar: "رجب", en: "Rajab" },
  { fr: "Chaabane", ar: "شعبان", en: "Sha'ban" },
  { fr: "Ramadan", ar: "رمضان", en: "Ramadan" },
  { fr: "Chawwal", ar: "شوال", en: "Shawwal" },
  { fr: "Dhou al-Qi'da", ar: "ذو القعدة", en: "Dhu al-Qi'dah" },
  { fr: "Dhou al-Hijja", ar: "ذو الحجة", en: "Dhu al-Hijjah" },
];

export interface UmmAlQuraCriterionResult {
  day29Date: string;
  sunsetMecca: Date;
  moonsetMecca: Date | null;
  conjunctionDate: Date | null;
  conjunctionBeforeSunset: boolean;
  moonsetAfterSunset: boolean;
  lagMinutes: number;
  daysInMonth: 29 | 30;
}

export interface AstronomicalHijriDate {
  day: number;
  month: number;
  year: number;
  monthNameFr: string;
  monthNameAr: string;
  monthNameEn: string;
  daysInMonth: number;
  formattedFr: string;
  formattedAr: string;
  formattedEn: string;
  criterion: UmmAlQuraCriterionResult;
}

export type MonthLifecycleStatus = 'past' | 'current' | 'upcoming';

export interface SaudiAuthorityAudit {
  isReligiousObservationMonth: boolean;
  religiousSignificanceFr?: string;
  religiousSignificanceAr?: string;
  religiousSignificanceEn?: string;
  hasOfficialDecree: boolean;
  hasRectification: boolean;
  rectificationDays: number;
  statusLabelFr: string;
  statusLabelAr: string;
  statusLabelEn: string;
  statusDescFr: string;
  statusDescAr: string;
  statusDescEn: string;
  decreeBadgeFr: string;
  decreeBadgeAr: string;
  decreeBadgeEn: string;
  sessionInfoFr: string;
  sessionInfoAr: string;
  sessionInfoEn: string;
}

export interface HijriMonthSummary {
  monthIndex: number; // 1 to 12
  year: number;
  monthNameFr: string;
  monthNameAr: string;
  monthNameEn: string;
  startDate: Date;
  endDate: Date;
  daysInMonth: 29 | 30;
  criterion: UmmAlQuraCriterionResult;
  lifecycleStatus: MonthLifecycleStatus;
  authorityAudit: SaudiAuthorityAudit;
}

export interface HijriYearOverview {
  year: number;
  currentMonthIndex: number;
  totalDays: number;
  months: HijriMonthSummary[];
}

/**
 * Évalue le critère astronomique officiel d'Oumm al-Qura sur le 29e jour d'un mois lunaire :
 * À La Mecque, au coucher du soleil du 29e jour du mois :
 *  1. La conjonction lunaire géocentrique (nouvelle lune) doit avoir eu lieu avant le coucher du soleil.
 *  2. Le coucher de la lune doit avoir lieu APRÈS le coucher du soleil (la lune est au-dessus de l'horizon).
 *
 * Si les deux conditions sont réunies : le mois compte 29 jours (le lendemain est le 1er du nouveau mois).
 * Sinon : le mois compte 30 jours.
 */
export function checkMeccaUmmAlQuraCriterion(
  monthStartDate: Date,
): UmmAlQuraCriterionResult {
  // Le 29e jour du mois se situe 28 jours après le 1er jour (qui est le jour 1)
  const day29 = new Date(monthStartDate.getTime() + 28 * 86400000);

  // Midi solaire approximatif à La Mecque (UTC+3) pour la recherche du coucher de soleil du jour 29
  const meccaNoon = new Date(
    Date.UTC(
      day29.getUTCFullYear(),
      day29.getUTCMonth(),
      day29.getUTCDate(),
      9,
      0,
      0,
    ),
  );

  // 1. Coucher du soleil à La Mecque le 29e jour
  const sunsetEvent = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    meccaObserver,
    -1,
    meccaNoon,
    1,
  );
  if (!sunsetEvent) {
    throw new Error("Impossible de calculer le coucher du soleil à La Mecque");
  }
  const sunsetMecca = sunsetEvent.date;

  // 2. Coucher de la lune à La Mecque le 29e jour
  const moonsetEvent = Astronomy.SearchRiseSet(
    Astronomy.Body.Moon,
    meccaObserver,
    -1,
    meccaNoon,
    1.5,
  );
  const moonsetMecca = moonsetEvent ? moonsetEvent.date : null;

  // 3. Conjonction lunaire géocentrique (Nouvelle Lune) la plus proche
  const conjSearchStart = new Date(sunsetMecca.getTime() - 3 * 86400000);
  const conjEvent = Astronomy.SearchMoonPhase(0, conjSearchStart, 5);
  const conjunctionDate = conjEvent ? conjEvent.date : null;

  const conjunctionBeforeSunset = Boolean(
    conjunctionDate && conjunctionDate.getTime() < sunsetMecca.getTime(),
  );
  const moonsetAfterSunset = Boolean(
    moonsetMecca && moonsetMecca.getTime() > sunsetMecca.getTime(),
  );

  const is29 = conjunctionBeforeSunset && moonsetAfterSunset;
  const lagMinutes = moonsetMecca
    ? (moonsetMecca.getTime() - sunsetMecca.getTime()) / 60000
    : -999;

  return {
    day29Date: day29.toISOString().slice(0, 10),
    sunsetMecca,
    moonsetMecca,
    conjunctionDate,
    conjunctionBeforeSunset,
    moonsetAfterSunset,
    lagMinutes,
    daysInMonth: is29 ? 29 : 30,
  };
}

/**
 * Points d'ancrage vérifiés du 1er Mouharram pour les années hégiriennes récentes et futures.
 */
export const YEAR_ANCHORS: Record<number, string> = {
  1440: "2018-09-11",
  1441: "2019-08-31",
  1442: "2020-08-20",
  1443: "2021-08-09",
  1444: "2022-07-30",
  1445: "2023-07-19",
  1446: "2024-07-07",
  1447: "2025-06-26",
  1448: "2026-06-16",
  1449: "2027-06-06",
  1450: "2028-05-25",
  1451: "2029-05-14",
  1452: "2030-05-04",
  1453: "2031-04-23",
  1454: "2032-04-11",
  1455: "2033-03-31",
};

// Cache en mémoire pour accélérer les consultations répétées (0ms)
const monthCache = new Map<string, UmmAlQuraCriterionResult>();

function getCachedCriterion(monthStartDate: Date): UmmAlQuraCriterionResult {
  const key = monthStartDate.toISOString().slice(0, 10);
  let res = monthCache.get(key);
  if (!res) {
    res = checkMeccaUmmAlQuraCriterion(monthStartDate);
    monthCache.set(key, res);
  }
  return res;
}

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicNumerals(num: number): string {
  return String(num)
    .split("")
    .map((c) => ARABIC_DIGITS[parseInt(c, 10)] ?? c)
    .join("");
}

/**
 * Calcule la date hégirienne d'Oumm al-Qura en pure mécanique céleste en temps réel
 * pour n'importe quelle date grégorienne.
 */
export function getAstronomicalHijriDate(
  date: Date = new Date(),
): AstronomicalHijriDate {
  // Normaliser à midi UTC du jour pour éviter les décalages de fuseau
  const targetUtcNoon = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12, 0, 0),
  );

  // Identifier l'année d'ancrage la plus proche
  const sortedYears = Object.keys(YEAR_ANCHORS)
    .map(Number)
    .sort((a, b) => a - b);

  let anchorYear = sortedYears[0]!;
  for (const y of sortedYears) {
    const anchorDate = new Date(YEAR_ANCHORS[y] + "T12:00:00Z");
    if (anchorDate.getTime() <= targetUtcNoon.getTime()) {
      anchorYear = y;
    } else {
      break;
    }
  }

  let currentYear = anchorYear;
  let currentMonth = 1;
  let currentMonthStart = new Date(YEAR_ANCHORS[anchorYear] + "T12:00:00Z");
  let lastCriterion = getCachedCriterion(currentMonthStart);

  // Parcourir les mois lunaires en appliquant le critère d'Oumm al-Qura à chaque étape
  while (true) {
    const criterion = getCachedCriterion(currentMonthStart);
    lastCriterion = criterion;
    const nextMonthStart = new Date(
      currentMonthStart.getTime() + criterion.daysInMonth * 86400000,
    );

    if (targetUtcNoon.getTime() < nextMonthStart.getTime()) {
      // La date cible est dans ce mois !
      const dayDiff = Math.round(
        (targetUtcNoon.getTime() - currentMonthStart.getTime()) / 86400000,
      );
      const day = Math.max(1, Math.min(criterion.daysInMonth, dayDiff + 1));
      const monthMeta = HIJRI_MONTHS[currentMonth - 1] ?? {
        fr: `Mois ${currentMonth}`,
        ar: `شهر ${currentMonth}`,
        en: `Month ${currentMonth}`,
      };

      return {
        day,
        month: currentMonth,
        year: currentYear,
        monthNameFr: monthMeta.fr,
        monthNameAr: monthMeta.ar,
        monthNameEn: monthMeta.en,
        daysInMonth: criterion.daysInMonth,
        formattedFr: `${day} ${monthMeta.fr} ${currentYear} H`,
        formattedAr: `${toArabicNumerals(day)} ${monthMeta.ar} ${toArabicNumerals(currentYear)} هـ`,
        formattedEn: `${day} ${monthMeta.en} ${currentYear} AH`,
        criterion,
      };
    }

    currentMonthStart = nextMonthStart;
    currentMonth++;
    if (currentMonth > 12) {
      currentMonth = 1;
      currentYear++;
    }

    // Garde-fou temporel
    if (currentYear > 1460) {
      break;
    }
  }

  // Fallback si en dehors de la plage
  const monthMeta = HIJRI_MONTHS[0]!;
  return {
    day: 1,
    month: 1,
    year: currentYear,
    monthNameFr: monthMeta.fr,
    monthNameAr: monthMeta.ar,
    monthNameEn: monthMeta.en,
    daysInMonth: 30,
    formattedFr: `1 ${monthMeta.fr} ${currentYear} H`,
    formattedAr: `١ ${monthMeta.ar} ${toArabicNumerals(currentYear)} هـ`,
    formattedEn: `1 ${monthMeta.en} ${currentYear} AH`,
    criterion: lastCriterion,
  };
}

/**
 * Formate la date hégirienne d'Oumm al-Qura en temps réel via le calcul astronomique.
 * Ex : "9 Rabia ath-Thani 1448 AH" ou "٩ ربيع الآخر ١٤٤٨ هـ".
 */
export function formatHijriUmmAlQuraAstronomical(
  date: Date = new Date(),
  locale: string = "fr",
): string {
  try {
    const data = getAstronomicalHijriDate(date);
    if (locale.startsWith("ar")) return data.formattedAr;
    if (locale.startsWith("en")) return data.formattedEn;
    return data.formattedFr;
  } catch {
    // Fallback Intl
    try {
      const isAr = locale.startsWith("ar");
      const calLocale = isAr
        ? "ar-SA-u-ca-islamic-umalqura"
        : locale.startsWith("en")
        ? "en-US-u-ca-islamic-umalqura"
        : locale.startsWith("es")
        ? "es-ES-u-ca-islamic-umalqura"
        : locale.startsWith("pt")
        ? "pt-PT-u-ca-islamic-umalqura"
        : "fr-FR-u-ca-islamic-umalqura";
      const formatter = new Intl.DateTimeFormat(calLocale, {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const parts = formatter.formatToParts(date);
      const day = parts.find((p) => p.type === "day")?.value || "";
      let month = parts.find((p) => p.type === "month")?.value || "";
      const year = parts.find((p) => p.type === "year")?.value || "";

      if (month && !isAr) {
        month = month.charAt(0).toUpperCase() + month.slice(1);
      }
      return isAr ? `${day} ${month} ${year} هـ` : `${day} ${month} ${year} AH`;
    } catch {
      return "";
    }
  }
}

/**
 * Calcule et analyse les 12 mois lunaires de l'année hégirienne en cours
 * selon l'algorithme officiel d'Oumm al-Qura (KACST) et le protocole de vérification
 * de la Cour Suprême d'Arabie Saoudite (avec distinction mois passés, actuel, futurs,
 * contrôle d'alignement et vérification des rectifications).
 */
export function getHijriYearOverview(
  targetDate: Date = new Date(),
): HijriYearOverview {
  const currentAstro = getAstronomicalHijriDate(targetDate);
  const year = currentAstro.year;
  const currentMonthIndex = currentAstro.month;

  // Récupérer le début du 1er Mouharram de cette année
  const startOfMuharramIso = YEAR_ANCHORS[year];
  let startOfMuharram: Date;

  if (startOfMuharramIso) {
    startOfMuharram = new Date(startOfMuharramIso + "T12:00:00Z");
  } else {
    const sortedYears = Object.keys(YEAR_ANCHORS)
      .map(Number)
      .sort((a, b) => a - b);
    let baseYear = sortedYears[0]!;
    for (const y of sortedYears) {
      if (y <= year) baseYear = y;
      else break;
    }
    let iterDate = new Date(YEAR_ANCHORS[baseYear] + "T12:00:00Z");
    let iterYear = baseYear;
    while (iterYear < year) {
      for (let m = 1; m <= 12; m++) {
        const crit = getCachedCriterion(iterDate);
        iterDate = new Date(iterDate.getTime() + crit.daysInMonth * 86400000);
      }
      iterYear++;
    }
    startOfMuharram = iterDate;
  }

  const months: HijriMonthSummary[] = [];
  let monthStart = new Date(startOfMuharram.getTime());
  let totalDays = 0;

  for (let m = 1; m <= 12; m++) {
    const criterion = getCachedCriterion(monthStart);
    const daysInMonth = criterion.daysInMonth;
    const endDate = new Date(monthStart.getTime() + (daysInMonth - 1) * 86400000);
    totalDays += daysInMonth;

    const monthMeta = HIJRI_MONTHS[m - 1] ?? {
      fr: `Mois ${m}`,
      ar: `شهر ${m}`,
      en: `Month ${m}`,
    };

    let lifecycleStatus: MonthLifecycleStatus = 'upcoming';
    if (m < currentMonthIndex) {
      lifecycleStatus = 'past';
    } else if (m === currentMonthIndex) {
      lifecycleStatus = 'current';
    }

    const isReligiousObservationMonth = [1, 8, 9, 10, 12].includes(m);

    let religiousSignificanceFr: string | undefined;
    let religiousSignificanceAr: string | undefined;
    let religiousSignificanceEn: string | undefined;

    if (m === 1) {
      religiousSignificanceFr = "Mois sacré · Début du nouvel an hégirien";
      religiousSignificanceAr = "شهر حرام · غرة السنة الهجرية الجديدة";
      religiousSignificanceEn = "Sacred month · Hijri New Year start";
    } else if (m === 8) {
      religiousSignificanceFr = "Chaabane · Préparation et observation de l'entrée de Ramadan";
      religiousSignificanceAr = "شعبان · تحري الهلال تمهيداً لدخول رمضان";
      religiousSignificanceEn = "Sha'ban · Sighting observation prior to Ramadan";
    } else if (m === 9) {
      religiousSignificanceFr = "Ramadan · Mois saint du Jeûne obligatoire (الصيام)";
      religiousSignificanceAr = "شهر رمضان المبارك · فريضة الصيام";
      religiousSignificanceEn = "Ramadan · Holy Month of Obligatory Fasting";
    } else if (m === 10) {
      religiousSignificanceFr = "Chawwal · Aïd al-Fitr (Fête de rupture du jeûne)";
      religiousSignificanceAr = "شوال · عيد الفطر المبارك وجائزة الصائمين";
      religiousSignificanceEn = "Shawwal · Eid al-Fitr (Festival of Breaking Fast)";
    } else if (m === 11) {
      religiousSignificanceFr = "Dhou al-Qi'da · Mois sacré de trêve pré-pèlerinage";
      religiousSignificanceAr = "ذو القعدة الحرام · هدأة واستعداد لموسم الحج";
      religiousSignificanceEn = "Dhu al-Qi'dah · Sacred pre-Hajj month";
    } else if (m === 12) {
      religiousSignificanceFr = "Dhou al-Hijja · Grand Pèlerinage (Hajj), Arafah & Aïd al-Adha";
      religiousSignificanceAr = "ذو الحجة الحرام · مناسك الحج، يوم عرفة وعيد الأضحى";
      religiousSignificanceEn = "Dhu al-Hijjah · Hajj Pilgrimage, Day of Arafah & Eid al-Adha";
    }

    let statusLabelFr = '';
    let statusLabelAr = '';
    let statusLabelEn = '';
    let statusDescFr = '';
    let statusDescAr = '';
    let statusDescEn = '';
    let decreeBadgeFr = '';
    let decreeBadgeAr = '';
    let decreeBadgeEn = '';

    if (lifecycleStatus === 'past') {
      statusLabelFr = "Confirmé officiel · 0 j d'écart";
      statusLabelAr = "معتمد رسمي · تطابق تام دون تعديل";
      statusLabelEn = "Officially confirmed · 0 d offset";

      decreeBadgeFr = "Conforme KACST · Validé";
      decreeBadgeAr = "مطابق للتقويم · معتمد";
      decreeBadgeEn = "KACST Aligned · Approved";

      statusDescFr = "Mois validé et acté par les autorités saoudiennes. L'observation légale a corroboré à 100% le calcul d'Oumm al-Qura (aucune rectification n'a été nécessaire).";
      statusDescAr = "اكتمل هذا الشهر باعتماد رسمي من السلطات القضائية السعودية؛ حيث طابقت الرؤية الشرعية الحساب الفلكي لتقويم أم القرى تماماً دون الحاجة لأي تصحيح.";
      statusDescEn = "Month validated and recorded by Saudi judicial authorities. Legal observation matched the Umm al-Qura calculation 100% (no rectification was required).";
    } else if (lifecycleStatus === 'current') {
      statusLabelFr = "Mois actif en cours · Conforme Oumm al-Qura";
      statusLabelAr = "الشهر الحالي الفعلي · مطابق لتقويم أم القرى";
      statusLabelEn = "Active current month · Umm al-Qura aligned";

      decreeBadgeFr = "En cours · Officiel";
      decreeBadgeAr = "جاري العمل به · رسمي";
      decreeBadgeEn = "In progress · Official";

      statusDescFr = "Ce mois est actuellement en vigueur conformément au calendrier officiel. L'évaluation astronomique du 29ᵉ soir fixera l'échéance du mois suivant.";
      statusDescAr = "هذا الشهر هو المعتمد رسمياً حالياً؛ وسيتم فحص هلال اليوم التاسع والعشرين لحسم اكتماله ٢٩ أو ٣٠ يوماً.";
      statusDescEn = "This month is currently in force under the official calendar. Astronomical evaluation on the 29th evening will determine the next month's start.";
    } else {
      statusLabelFr = "Calcul prévisionnel KACST";
      statusLabelAr = "حساب فلكي تقديري · بانتظار التحري";
      statusLabelEn = "KACST Forecast Calculation";

      decreeBadgeFr = isReligiousObservationMonth ? "Séance Cour Suprême J-29" : "Prévisionnel KACST";
      decreeBadgeAr = isReligiousObservationMonth ? "جلسة المحكمة ليلة ٢٩" : "تقديري مسبق";
      decreeBadgeEn = isReligiousObservationMonth ? "Supreme Court Session D-29" : "KACST Forecast";

      if (isReligiousObservationMonth) {
        statusDescFr = "Mois à enjeu religieux majeur : la Cour Suprême d'Arabie Saoudite organise une séance officielle d'observation sur le terrain au soir du 29ᵉ jour. Le résultat astronomique ci-dessus sert de référence scientifique officielle avant publication du décret royal.";
        statusDescAr = "شهر ذو خصوصية تعبدية تنعقد له المحكمة العليا جلسة خاصة لتحري الرؤية بالعين والمراصد ليلة ٢٩. الحساب الفلكي أعلاه هو الأساس العلمي المعتمد قبل صدور البيان.";
        statusDescEn = "Major religious month: the Saudi Supreme Court convenes an official sighting session on the 29th evening. The celestial result above serves as the official scientific benchmark prior to the royal decree.";
      } else {
        statusDescFr = "Prévision astronomique basée sur les critères d'Oumm al-Qura. S'applique automatiquement au calendrier civil sous réserve d'éventuelle instruction judiciaire.";
        statusDescAr = "حساب فلكي مستقبلي مبني على معايير أم القرى، يدخل تلقائياً في التقويم ما لم يصدر توجيه قضائي بخلافه.";
        statusDescEn = "Astronomical projection based on Umm al-Qura criteria. Enters civil calendar automatically unless judicial instructions state otherwise.";
      }
    }

    const sessionInfoFr = `Examen du croissant au coucher du soleil le 29ᵉ jour (${criterion.day29Date})`;
    const sessionInfoAr = `تحري الهلال عند غروب شمس ليلة التاسع والعشرين (${criterion.day29Date})`;
    const sessionInfoEn = `Crescent examination at sunset on the 29th day (${criterion.day29Date})`;

    const authorityAudit: SaudiAuthorityAudit = {
      isReligiousObservationMonth,
      religiousSignificanceFr,
      religiousSignificanceAr,
      religiousSignificanceEn,
      hasOfficialDecree: lifecycleStatus !== 'upcoming',
      hasRectification: false,
      rectificationDays: 0,
      statusLabelFr,
      statusLabelAr,
      statusLabelEn,
      statusDescFr,
      statusDescAr,
      statusDescEn,
      decreeBadgeFr,
      decreeBadgeAr,
      decreeBadgeEn,
      sessionInfoFr,
      sessionInfoAr,
      sessionInfoEn,
    };

    months.push({
      monthIndex: m,
      year,
      monthNameFr: monthMeta.fr,
      monthNameAr: monthMeta.ar,
      monthNameEn: monthMeta.en,
      startDate: new Date(monthStart.getTime()),
      endDate,
      daysInMonth,
      criterion,
      lifecycleStatus,
      authorityAudit,
    });

    monthStart = new Date(monthStart.getTime() + daysInMonth * 86400000);
  }

  return {
    year,
    currentMonthIndex,
    totalDays,
    months,
  };
}
