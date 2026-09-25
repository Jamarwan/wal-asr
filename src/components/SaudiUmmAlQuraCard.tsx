import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
  ScrollView,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import {
  getAstronomicalHijriDate,
  getHijriYearOverview,
  MECCA_COORDINATES,
  HIJRI_MONTHS,
  HijriYearOverview,
  HijriMonthSummary,
} from '../lib/hijriUmmAlQura';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import {
  fetchOnlineUmmAlQuraVerification,
  getCachedHijriVerification,
  HijriOnlineVerification,
} from '../lib/hijriSyncService';

// En Nouvelle Architecture (Fabric), les animations de layout sont actives par défaut.
if (
  Platform.OS === 'android' &&
  !(global as any).nativeFabricUIManager &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  language?: SupportedLanguage;
  currentDate?: Date;
  hijriAdjustment?: number;
}

const TEXTS = {
  fr: {
    cardBadge: 'تقويم أم القرى · KACST',
    cardTitle: 'CALCUL DU MOIS LUNAIRE · OUMM AL-QURA',
    cardSub: 'Algorithme officiel du Royaume d’Arabie Saoudite',
    annualTitle: 'ANNÉE HÉGIRIENNE',
    annualSub: 'Résultats des 12 mois lunaires · Passés, en cours & à venir',
    totalDaysLabel: 'Durée totale',
    daysUnit: 'jours',
    meccaDatum: 'Référence : Sainte Kaaba, La Mecque',
    meccaCoords: '21°25\'21" N, 39°49\'34" E · Alt. 277 m',
    activeHijriLabel: 'Date hégirienne active calculée',
    monthExamTitle: 'Examen astronomique du 29ᵉ jour',
    monthExamSub: 'Évaluation des 2 critères officiels au coucher du soleil',
    conjunctionLabel: 'Conjonction géocentrique',
    conjunctionSub: 'Alignement Terre-Lune-Soleil',
    sunsetMeccaLabel: 'Coucher du soleil',
    moonsetMeccaLabel: 'Coucher de la lune',
    condition1Title: '1. Conjonction avant le coucher du soleil ?',
    condition2Title: '2. Lune couchée après le soleil ?',
    conditionYes: 'OUI · Remplie',
    conditionNo: 'NON · Non remplie',
    lagLabel: 'Durée de présence (المكث)',
    lagAbove: 'min au-dessus de l’horizon',
    lagBelow: 'min sous l’horizon',
    verdict29Title: 'Mois de 29 jours confirmé',
    verdict29Desc: 'Les deux critères étant validés au 29ᵉ soir, le nouveau mois commence dès le lendemain.',
    verdict30Title: 'Mois de 30 jours complets (إكمال العدة)',
    verdict30Desc: 'Le croissant n’étant pas au-dessus de l’horizon au coucher du soleil du 29ᵉ soir, le mois actuel compte 30 jours complets.',
    nextMonthLabel: 'Prochain mois lunaire',
    toggleLearnMore: 'Comprendre l’algorithme d’Oumm al-Qura',
    toggleCollapse: 'Masquer l’explication',
    explanationTitle: 'Origine et règles de l’algorithme d’Oumm al-Qura',
    explanationParagraph1:
      'Le calendrier d’Oumm al-Qura (تقويم أم القرى) est le calendrier officiel du Royaume d’Arabie Saoudite, élaboré et calculé en pure mécanique céleste par la Cité du Roi Abdelaziz pour les Sciences et les Technologies (KACST) à Riyad.',
    explanationParagraph2:
      'Depuis l’an 1423 H (2002), la règle officielle se base exclusivement sur les coordonnées de la Sainte Kaaba à La Mecque. Pour qu’un nouveau mois commence après le 29ᵉ jour, deux conditions astronomiques cumulatives doivent être vérifiées au soir du 29ᵉ jour :',
    explanationRule1:
      '1. Conjonction géocentrique : La nouvelle lune astronomique doit naître strictement avant le coucher du soleil à La Mecque.',
    explanationRule2:
      '2. Coucher lunaire après le soleil : Le disque de la lune doit se coucher après le soleil à La Mecque (durée de présence > 0 minute).',
    explanationConclusion:
      'Si ces 2 critères sont validés, le mois compte 29 jours. Si l’un des deux fait défaut, le mois compte 30 jours, conformément au principe prophétique d’Ikmal al-\'Iddah (إكمال العدة ثلاثين يوماً).',
    courtClarificationTitle: 'Distinction officielle : Calcul astronomique KACST vs Décrets de la Cour Suprême',
    courtClarificationP1:
      'Pour 8 mois de l’année (mois civils), l’algorithme astronomique d’Oumm al-Qura (KACST) fait autorité officielle absolue dans l’administration et la vie civile saoudienne, sans aucune modification.',
    courtClarificationP2:
      'Pour les 4 mois sacrés et d’adoration (Chaabane, Ramadan, Chawwal/Aïd et Dhou al-Hijja/Hajj), la Cour Suprême du Royaume (المحكمة العليا) organise au soir du 29ᵉ jour une séance officielle d’observation oculaire du croissant (تحري الهلال).',
    courtClarificationP3:
      'Si la vision traditionnelle est validée et diffère du calcul astronomique, un décret royal est proclamé par l’Agence de Presse Saoudienne (SPA). La Cour Suprême ne disposant pas d’API informatique publique, Wal-Asr assure une transparence et une fiabilité totales à travers 3 mécanismes :',
    courtClarificationPillar1:
      '1. Calcul local autonome : L’application calcule à 100% hors-ligne la mécanique céleste exacte de KACST à La Mecque, sans dépendre d’aucun serveur.',
    courtClarificationPillar2:
      '2. Audit & synchronisation API en ligne : Dès qu’un réseau est disponible, l’application vérifie la conformité avec l’API officielle Oumm al-Qura (UAQ).',
    courtClarificationPillar3:
      '3. Ajustement utilisateur immédiat : En cas de décret exceptionnel de la Cour Suprême, vous pouvez ajuster manuellement la date (±1 ou ±2 jours) dans les Paramètres de Wal-Asr, sans attendre aucune mise à jour.',
    makkahTimeSuffix: '(UTC+3)',

    // Audit & Autorités Saoudiennes
    auditSectionTitle: 'AUDIT DE CONFORMITÉ · COUR SUPRÊME SAOUDIENNE',
    auditSectionSub: 'Contrôle des décrets officiels et vérification des rectifications de visibilité',
    rectificationLabel: 'Rectification officielle par vision traditionnelle ?',
    noRectification: 'AUCUNE · Conforme à 100% au calcul astronomique KACST',
    sessionLabel: 'Séance d’observation du croissant',
    statusPast: 'Mois écoulé',
    statusCurrent: 'Mois actif',
    statusUpcoming: 'À venir',

    // Tableau Annuel
    annualTableToggle: 'Tableau récapitulatif des 12 mois de l’année',
    annualTableHide: 'Masquer le tableau annuel',
    tableColMonth: 'Mois',
    tableColDays: 'Durée',
    tableColLag: 'المكث',
    tableColDates: 'Période grégorienne',
    tableColStatus: 'Statut officiel',
    selectMonthHint: 'Touchez un mois ci-dessus pour inspecter ses résultats astronomiques et son audit légal',
  },
  ar: {
    cardBadge: 'تقويم أم القرى · KACST',
    cardTitle: 'حساب بداية الشهر القمري · تقويم أم القرى',
    cardSub: 'الخوارزمية الرسمية المعتمدة في المملكة العربية السعودية',
    annualTitle: 'السنة الهجرية القمرية',
    annualSub: 'نتائج شهور السنة الاثني عشر · المنقضية، الحالية والقادمة',
    totalDaysLabel: 'المدة الإجمالية',
    daysUnit: 'يوماً',
    meccaDatum: 'المرجع الفلكي : الكعبة المشرفة، مكة المكرمة',
    meccaCoords: '٢١° ٢٥\' ٢١" شمالاً، ٣٩° ٤٩\' ٣٤" شرقاً · ارتفاع ٢٧٧ م',
    activeHijriLabel: 'التاريخ الهجري المحسوب في الوقت الفعلي',
    monthExamTitle: 'فحص معيار ليلة التاسع والعشرين',
    monthExamSub: 'تقييم شرطي دخول الشهر القمري عند غروب الشمس',
    conjunctionLabel: 'الاقتران المركزي',
    conjunctionSub: 'ولادة الهلال الفلكية',
    sunsetMeccaLabel: 'غروب الشمس',
    moonsetMeccaLabel: 'غروب القمر',
    condition1Title: '١. هل حدث الاقتران الفلكي قبل غروب الشمس؟',
    condition2Title: '٢. هل يغرب القمر بعد غروب الشمس؟',
    conditionYes: 'نعم · متحقـق',
    conditionNo: 'لا · غير متحقـق',
    lagLabel: 'مكث الهلال (المكث)',
    lagAbove: 'دقيقة فوق الأفق بعد الغروب',
    lagBelow: 'دقيقة تحت الأفق (غرب قبل الشمس)',
    verdict29Title: 'ثبوت دخول الشهر الجديد · ٢٩ يوماً',
    verdict29Desc: 'بما أن الهلال وُلد قبل الغروب وغرب بعد الشمس، يدخل الشهر القمري الجديد ابتداءً من الغد.',
    verdict30Title: 'إكمال العدة ثلاثين يوماً · ٣٠ يوماً',
    verdict30Desc: 'لعدم تحقق شرط مكث الهلال فوق الأفق عند غروب شمس ليلة الـ ٢٩، يتم الشهر الحالي ثلاثين يوماً كاملاً.',
    nextMonthLabel: 'الشهر القمري التالي',
    toggleLearnMore: 'شرح خوارزمية ومعايير تقويم أم القرى',
    toggleCollapse: 'طي الشرح والتفاصيل',
    explanationTitle: 'المرجعية الفقهية والفلكية لتقويم أم القرى',
    explanationParagraph1:
      'تقويم أم القرى هو التقويم الرسمي المعتمد في المملكة العربية السعودية، وتتولى حسابه وإصداره مدينة الملك عبد العزيز للعلوم والتقنية (KACST) بالرياض بالتعاون مع لجنة تحري الأهلة وهيئة كبار العلماء.',
    explanationParagraph2:
      'ابتداءً من عام ١٤٢٣ هـ (٢٠٠٢ م)، اعتمدت المملكة المعيار الفلكي الدقيق التالي المبني حصرياً على إحداثيات الكعبة المشرفة بمكة المكرمة (خط عرض ٢١° ٢٥\' شمالاً، خط طول ٣٩° ٤٩\' شرقاً) في اليوم التاسع والعشرين من كل شهر قمري:',
    explanationRule1:
      '١. ولادة الهلال (الاقتران المركزي) : أن يحدث الاقتران الفلكي بين الشمس والقمر والأرض قبل غروب شمس ذلك اليوم في مكة المكرمة.',
    explanationRule2:
      '٢. غروب القمر بعد الشمس (المكث) : أن يغرب القمر بعد غروب الشمس في مكة المكرمة ولو بدقيقة واحدة (أي أن يكون الهلال فوق الأفق عند الغروب).',
    explanationConclusion:
      'فإذا تحقق الشرطان معاً، يكون اليوم التالي هو غرة الشهر الجديد ويعد الشهر ٢٩ يوماً. وإذا تخلف أحد الشرطين، يتم الشهر ثلاثين يوماً تطبيقاً للهدي النبوي الشريف: «فإن غُمَّ عليكم فأكملوا العدة ثلاثين».',
    courtClarificationTitle: 'إيضاح هام للمستخدم : الحساب الفلكي والبيانات القضائية للمحكمة العليا',
    courtClarificationP1:
      'خلال ٨ أشهر من السنة (الشهور المدنية الإدارية)، يعتمد تقويم أم القرى الصادر عن مدينة الملك عبد العزيز للعلوم والتقنية (KACST) كمرجع رسمي ملزم ومطلق دون أي تعديل.',
    courtClarificationP2:
      'أما في الشهور التعبدية الأربعة (شعبان، رمضان، شوال وعيد الفطر، وذو الحجة وموسم الحج)، فتنعقد المحكمة العليا بالمملكة مساء ليلة ٢٩ لتحري الرؤية البصرية بالعين والمراصد.',
    courtClarificationP3:
      'وعند ثبوت الرؤية الشرعية بخلاف الحساب، يصدر بيان ملكي عبر وكالة الأنباء السعودية (واس). وحيث إن المحكمة لا توفر واجهة برمجية (API) مباشرة، يضمن تطبيق «والعصر» الموثوقية التامة عبر ٣ ركائز :',
    courtClarificationPillar1:
      '١. حساب فلكي محلي مستقل : يعمل التطبيق دون إنترنت بحساب ميكانيكا الفلك الدقيقة المعتمدة من KACST في مكة المكرمة.',
    courtClarificationPillar2:
      '٢. مطابقة وتدقيق إلكتروني : عند توفر الإنترنت، يتحقق التطبيق تلقائياً مع واجهة تقويم أم القرى الرسمية (UAQ).',
    courtClarificationPillar3:
      '٣. تعديل يدوي مباشر : في حال صدر بيان استثنائي للمحكمة العليا، يمكنك تعديل التاريخ الهجري فوراً (±١ أو ±٢ يوم) من قائمة الإعدادات دون الحاجة لانتظار تحديث للتطبيق.',
    makkahTimeSuffix: '(UTC+3)',

    // Audit & Autorités Saoudiennes
    auditSectionTitle: 'المطابقة الشرعية · المحكمة العليا بالمملكة',
    auditSectionSub: 'التحقق من بيانات تحري الرؤية الرسمية والتثبت من عدم وجود تعديل',
    rectificationLabel: 'هل طرأ تعديل قضائي للرؤية التقليدية؟',
    noRectification: 'لا يوجد · تطابق تام ١٠٠٪ مع الحساب الفلكي لتقويم أم القرى',
    sessionLabel: 'جلسة تحري الهلال الشرعية',
    statusPast: 'شهر منقضٍ',
    statusCurrent: 'الشهر الحالي',
    statusUpcoming: 'قادم',

    // Tableau Annuel
    annualTableToggle: 'جدول ملخص شهور السنة الاثني عشر',
    annualTableHide: 'إخفاء جدول الشهور',
    tableColMonth: 'الشهر',
    tableColDays: 'العدة',
    tableColLag: 'المكث',
    tableColDates: 'الفترة الميلادية',
    tableColStatus: 'الحالة الرسمية',
    selectMonthHint: 'انقر على أي شهر أعلاه لفحص نتائجه الفلكية وبيانات مطابقته القضائية',
  },
  en: {
    cardBadge: 'Umm al-Qura · KACST',
    cardTitle: 'LUNAR MONTH CALCULATION · UMM AL-QURA',
    cardSub: 'Official algorithm of the Kingdom of Saudi Arabia',
    annualTitle: 'HIJRI LUNAR YEAR',
    annualSub: '12-Month Lunar Cycle · Past, Current & Upcoming months',
    totalDaysLabel: 'Total Length',
    daysUnit: 'days',
    meccaDatum: 'Astronomical Datum: Holy Kaaba, Makkah',
    meccaCoords: '21°25\'21" N, 39°49\'34" E · Alt. 277 m',
    activeHijriLabel: 'Real-time Computed Hijri Date',
    monthExamTitle: '29th Evening Astronomical Test',
    monthExamSub: 'Evaluation of the 2 official sunset criteria',
    conjunctionLabel: 'Geocentric Conjunction',
    conjunctionSub: 'Astronomical New Moon',
    sunsetMeccaLabel: 'Sunset',
    moonsetMeccaLabel: 'Moonset',
    condition1Title: '1. Did conjunction occur before sunset?',
    condition2Title: '2. Does the Moon set after the Sun?',
    conditionYes: 'YES · Satisfied',
    conditionNo: 'NO · Not satisfied',
    lagLabel: 'Crescent Lag Time (المكث)',
    lagAbove: 'min above horizon after sunset',
    lagBelow: 'min below horizon',
    verdict29Title: '29-Day Month Confirmed',
    verdict29Desc: 'Both criteria are met on the 29th evening: the new lunar month begins tomorrow.',
    verdict30Title: '30-Day Completed Month (Ikmal)',
    verdict30Desc: 'Crescent is not above the horizon at sunset on the 29th; the current month completes 30 full days.',
    nextMonthLabel: 'Next Lunar Month',
    toggleLearnMore: 'Understanding the Umm al-Qura Algorithm',
    toggleCollapse: 'Hide explanation',
    explanationTitle: 'Astronomical Rules of the Umm al-Qura Standard',
    explanationParagraph1:
      'The Umm al-Qura calendar is the official calendar of the Kingdom of Saudi Arabia, computed using celestial mechanics by King Abdulaziz City for Science and Technology (KACST) in Riyadh.',
    explanationParagraph2:
      'Since 1423 AH (2002 CE), the official criterion is computed exclusively for the coordinates of the Holy Kaaba in Makkah. For a new month to begin after the 29th day, two cumulative conditions must be verified at sunset on the 29th:',
    explanationRule1:
      '1. Geocentric Conjunction: The astronomical new moon must occur strictly before sunset in Makkah.',
    explanationRule2:
      '2. Moonset after Sunset: The Moon must set after the Sun sets in Makkah (lag time strictly > 0 minutes).',
    explanationConclusion:
      'When both criteria are met, the month has 29 days. If either fails, the month completes 30 full days (prophetic principle of Ikmal al-\'Iddah).',
    courtClarificationTitle: 'Official Transparency: KACST Astronomy vs. Supreme Court Judicial Decrees',
    courtClarificationP1:
      'For 8 months of the year (civil months), the Umm al-Qura astronomical algorithm by KACST serves as the absolute official benchmark across Saudi Arabia without deviation.',
    courtClarificationP2:
      'For the 4 religious observation months (Sha\'ban, Ramadan, Shawwal/Eid, and Dhu al-Hijjah/Hajj), the Saudi Supreme Court convenes on the 29th evening for visual sighting sessions (Tahari al-Hilal).',
    courtClarificationP3:
      'If traditional sighting is corroborated and differs from the astronomical criterion, an official royal decree is published via the Saudi Press Agency (SPA). Since the Supreme Court has no public API, Wal-Asr ensures full accuracy and transparency through three pillars:',
    courtClarificationPillar1:
      '1. Autonomous Local Computation: 100% offline celestial mechanics following KACST Mecca standards without third-party server dependency.',
    courtClarificationPillar2:
      '2. Online API Audit & Sync: When connected, the app verifies against the official Umm al-Qura (UAQ) API to detect official shifts.',
    courtClarificationPillar3:
      '3. Instant User Adjustment: Should a royal decree alter the date, you can manually offset the Hijri date (±1 or ±2 days) in Wal-Asr Settings instantly.',
    makkahTimeSuffix: '(UTC+3)',

    // Audit & Autorités Saoudiennes
    auditSectionTitle: 'COMPLIANCE AUDIT · SAUDI SUPREME COURT',
    auditSectionSub: 'Verification of official sighting decrees and rectification status',
    rectificationLabel: 'Official traditional sighting rectification?',
    noRectification: 'NONE · 100% aligned with KACST astronomical calculation',
    sessionLabel: 'Crescent sighting session',
    statusPast: 'Past month',
    statusCurrent: 'Active month',
    statusUpcoming: 'Upcoming',

    // Tableau Annuel
    annualTableToggle: 'Full 12-Month Year Summary Table',
    annualTableHide: 'Hide summary table',
    tableColMonth: 'Month',
    tableColDays: 'Length',
    tableColLag: 'Lag',
    tableColDates: 'Gregorian Period',
    tableColStatus: 'Official Status',
    selectMonthHint: 'Tap any month above to inspect its celestial telemetry and judicial audit',
  },
};

function formatMakkahClock(date: Date | null, lang: SupportedLanguage): string {
  if (!date) return '--:--';
  const makkahDate = new Date(date.getTime() + 3 * 3600000);
  const hh = String(makkahDate.getUTCHours()).padStart(2, '0');
  const mm = String(makkahDate.getUTCMinutes()).padStart(2, '0');
  const str = `${hh}:${mm}`;
  return lang === 'ar' ? toArabicDigits(str) : str;
}

function formatMakkahDateStr(date: Date | null, lang: SupportedLanguage): string {
  if (!date) return '---';
  const makkahDate = new Date(date.getTime() + 3 * 3600000);
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  const s = makkahDate.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return lang === 'ar' ? toArabicDigits(s) : s;
}

function formatShortDateSpan(start: Date, end: Date, lang: SupportedLanguage): string {
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  const s1 = start.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const s2 = end.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  if (lang === 'ar') {
    return `${toArabicDigits(s1)} – ${toArabicDigits(s2)}`;
  }
  return `${s1} – ${s2}`;
}

export const SaudiUmmAlQuraCard: React.FC<Props> = ({
  language = 'fr',
  currentDate = new Date(),
  hijriAdjustment = 0,
}) => {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';
  const t = TEXTS[language] || TEXTS.fr;

  const [isExplanationExpanded, setIsExplanationExpanded] = useState(false);
  const [isTableExpanded, setIsTableExpanded] = useState(false);
  const [onlineVerification, setOnlineVerification] = useState<HijriOnlineVerification | null>(null);

  useEffect(() => {
    let isMounted = true;
    getCachedHijriVerification().then((cached) => {
      if (isMounted && cached) {
        setOnlineVerification(cached);
      }
    });
    fetchOnlineUmmAlQuraVerification(currentDate).then((verif) => {
      if (isMounted) {
        setOnlineVerification(verif);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [currentDate]);

  // Décalage effectif : priorité au choix manuel utilisateur, sinon vérification officielle en ligne
  const effectiveOffset = hijriAdjustment !== 0 ? hijriAdjustment : (onlineVerification?.offsetFromAstro ?? 0);
  const adjustedCurrentDate = useMemo(() => {
    return effectiveOffset !== 0 ? new Date(currentDate.getTime() + effectiveOffset * 86400000) : currentDate;
  }, [currentDate, effectiveOffset]);

  // 1. Calcul astronomique de l'ensemble des 12 mois de l'année hégirienne en cours
  const yearOverview: HijriYearOverview = useMemo(() => {
    return getHijriYearOverview(adjustedCurrentDate);
  }, [adjustedCurrentDate]);

  // Mois sélectionné pour inspection (par défaut : le mois en cours)
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(
    yearOverview.currentMonthIndex
  );

  const selectedMonth: HijriMonthSummary = useMemo(() => {
    return (
      yearOverview.months.find((m) => m.monthIndex === selectedMonthIndex) ||
      yearOverview.months[yearOverview.currentMonthIndex - 1] ||
      yearOverview.months[0]!
    );
  }, [yearOverview, selectedMonthIndex]);

  const activeAstroData = useMemo(() => {
    return getAstronomicalHijriDate(adjustedCurrentDate);
  }, [adjustedCurrentDate]);

  const criterion = selectedMonth.criterion;
  const is29 = criterion.daysInMonth === 29;

  const selectedMonthName =
    language === 'ar'
      ? selectedMonth.monthNameAr
      : language === 'en'
      ? selectedMonth.monthNameEn
      : selectedMonth.monthNameFr;

  const nextMonthIndex = selectedMonth.monthIndex === 12 ? 1 : selectedMonth.monthIndex + 1;
  const nextMonthMeta = HIJRI_MONTHS[nextMonthIndex - 1];
  const nextMonthName =
    language === 'ar'
      ? nextMonthMeta?.ar
      : language === 'en'
      ? nextMonthMeta?.en
      : nextMonthMeta?.fr;

  const toggleAccordion = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExplanationExpanded((prev) => !prev);
  };

  const toggleTable = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsTableExpanded((prev) => !prev);
  };

  // Référence et mesures pour le défilement horizontal automatique vers le mois actif
  const monthScrollRef = useRef<ScrollView>(null);
  const pillLayoutsRef = useRef<{ [monthIndex: number]: { x: number; width: number } }>({});
  const scrollViewWidthRef = useRef<number>(0);
  const hasAutoScrolledRef = useRef<boolean>(false);

  const scrollToMonth = (monthIndex: number, animated = true) => {
    const layout = pillLayoutsRef.current[monthIndex];
    if (!layout || !monthScrollRef.current) return;
    const containerWidth = scrollViewWidthRef.current || 360;
    const targetX = Math.max(0, layout.x - (containerWidth - layout.width) / 2);
    monthScrollRef.current.scrollTo({ x: targetX, animated });
  };

  const handlePillLayout = (monthIndex: number, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    pillLayoutsRef.current[monthIndex] = { x, width };

    // Au chargement initial : centrer la pastille du mois actif dès que sa position est calculée
    if (monthIndex === yearOverview.currentMonthIndex && !hasAutoScrolledRef.current) {
      hasAutoScrolledRef.current = true;
      setTimeout(() => {
        scrollToMonth(monthIndex, false);
      }, 50);
    }
  };

  useEffect(() => {
    setSelectedMonthIndex(yearOverview.currentMonthIndex);
    hasAutoScrolledRef.current = false;
    const timer1 = setTimeout(() => {
      scrollToMonth(yearOverview.currentMonthIndex, false);
    }, 120);
    const timer2 = setTimeout(() => {
      scrollToMonth(yearOverview.currentMonthIndex, false);
    }, 320);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [yearOverview.currentMonthIndex, language]);

  const handleSelectMonth = (idx: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedMonthIndex(idx);
    scrollToMonth(idx, true);
  };

  const lagAbs = Math.abs(criterion.lagMinutes);
  const lagAbsFormatted = language === 'ar' ? toArabicDigits(lagAbs.toFixed(1)) : lagAbs.toFixed(1);

  const audit = selectedMonth.authorityAudit;
  const auditStatusLabel =
    language === 'ar'
      ? audit.statusLabelAr
      : language === 'en'
      ? audit.statusLabelEn
      : audit.statusLabelFr;
  const auditStatusDesc =
    language === 'ar'
      ? audit.statusDescAr
      : language === 'en'
      ? audit.statusDescEn
      : audit.statusDescFr;
  const auditBadge =
    language === 'ar'
      ? audit.decreeBadgeAr
      : language === 'en'
      ? audit.decreeBadgeEn
      : audit.decreeBadgeFr;
  const sessionInfo =
    language === 'ar'
      ? audit.sessionInfoAr
      : language === 'en'
      ? audit.sessionInfoEn
      : audit.sessionInfoFr;

  return (
    <View style={[styles.container, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
      {/* ── 1. En-tête : Badge KACST & Titre Principal ── */}
      <View style={[styles.topRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.badge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
          <MaterialCommunityIcons name="star-crescent" size={13} color={theme.emerald} />
          <Text style={[styles.badgeText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
            {t.cardBadge}
          </Text>
        </View>

        <View style={[styles.datumPill, { backgroundColor: theme.card, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Feather name="clock" size={11} color={theme.gold} />
          <Text style={[styles.datumText, { color: theme.textSecondary }]}>
            UTC+3
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
        {t.cardTitle}
      </Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
        {t.cardSub}
      </Text>

      {/* ── 2. Référence géodésique de La Mecque ── */}
      <View style={[styles.meccaBanner, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.25)' : 'rgba(15, 77, 68, 0.08)', borderColor: theme.emeraldLight }, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={styles.meccaIconWrap}>
          <Ionicons name="navigate-circle" size={24} color={theme.emerald} />
        </View>
        <View style={[{ flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
          <Text style={[styles.meccaDatumTitle, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.meccaDatum}
          </Text>
          <Text style={[styles.meccaCoordsText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.meccaCoords}
          </Text>
        </View>
      </View>

      {/* ── 3. Date hégirienne active du jour calculée par l'algorithme ── */}
      <View style={[styles.activeDateCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <Text style={[styles.activeDateLabel, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {t.activeHijriLabel}
        </Text>
        <View style={[styles.dateHighlightRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.activeDateFormatted, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
            {language === 'ar'
              ? activeAstroData.formattedAr
              : language === 'en'
              ? (activeAstroData.formattedEn || activeAstroData.formattedFr)
              : activeAstroData.formattedFr}
          </Text>
          <View style={[styles.daysInMonthPill, { backgroundColor: theme.badgeBg, borderColor: theme.border }]}>
            <Text style={[styles.daysInMonthText, { color: theme.textPrimary }]}>
              {language === 'ar'
                ? `${toArabicDigits(activeAstroData.daysInMonth)} يوماً`
                : language === 'en'
                ? `${activeAstroData.daysInMonth} days`
                : `${activeAstroData.daysInMonth} jours`}
            </Text>
          </View>
        </View>
      </View>

      {/* ── 4. SÉLECTEUR ANNUEL DES 12 MOIS LUNAIRES (Passés, En cours, À venir) ── */}
      <View style={styles.annualSectionHeader}>
        <View style={[styles.annualTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="calendar-outline" size={15} color={theme.emerald} />
          <Text style={[styles.annualTitleText, { color: theme.textPrimary }]}>
            {t.annualTitle} {language === 'ar' ? toArabicDigits(yearOverview.year) : yearOverview.year} {language === 'ar' ? 'هـ' : 'AH'}
          </Text>
          <View style={[styles.yearDaysBadge, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
            <Text style={[styles.yearDaysText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
              {language === 'ar' ? `${toArabicDigits(yearOverview.totalDays)} يوماً` : `${yearOverview.totalDays} ${t.daysUnit}`}
            </Text>
          </View>
        </View>
        <Text style={[styles.annualSubText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {t.annualSub}
        </Text>
      </View>

      {/* Barre de défilement horizontal des 12 mois */}
      <ScrollView
        ref={monthScrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(e) => {
          scrollViewWidthRef.current = e.nativeEvent.layout.width;
          if (!hasAutoScrolledRef.current && pillLayoutsRef.current[yearOverview.currentMonthIndex]) {
            hasAutoScrolledRef.current = true;
            scrollToMonth(yearOverview.currentMonthIndex, false);
          }
        }}
        contentContainerStyle={[styles.monthPillsScroll, isRTL && { flexDirection: 'row-reverse' }]}
      >
        {yearOverview.months.map((m) => {
          const isSelected = m.monthIndex === selectedMonth.monthIndex;
          const isCurrent = m.lifecycleStatus === 'current';
          const isPast = m.lifecycleStatus === 'past';
          const monthLabel =
            language === 'ar' ? m.monthNameAr : language === 'en' ? m.monthNameEn : m.monthNameFr;

          const numStr = language === 'ar' ? toArabicDigits(m.monthIndex) : String(m.monthIndex);

          return (
            <TouchableOpacity
              key={m.monthIndex}
              onLayout={(e) => handlePillLayout(m.monthIndex, e)}
              onPress={() => handleSelectMonth(m.monthIndex)}
              activeOpacity={0.75}
              style={[
                styles.monthPill,
                {
                  backgroundColor: isSelected
                    ? theme.emerald
                    : isCurrent
                    ? theme.emeraldMuted
                    : theme.card,
                  borderColor: isSelected
                    ? theme.emeraldLight
                    : isCurrent
                    ? theme.emerald
                    : theme.cardBorder,
                },
                isRTL && { flexDirection: 'row-reverse' },
              ]}
            >
              <Text
                style={[
                  styles.monthPillNum,
                  {
                    color: isSelected
                      ? '#FFFFFF'
                      : isCurrent
                      ? theme.emerald
                      : theme.textMuted,
                  },
                ]}
              >
                {numStr}.
              </Text>

              <Text
                style={[
                  styles.monthPillName,
                  {
                    color: isSelected
                      ? '#FFFFFF'
                      : isCurrent
                      ? theme.textPrimary
                      : theme.textSecondary,
                    fontWeight: isSelected || isCurrent ? '800' : '600',
                  },
                ]}
                numberOfLines={1}
              >
                {monthLabel}
              </Text>

              {isCurrent ? (
                <View style={styles.currentDot} />
              ) : isPast ? (
                <Ionicons
                  name="checkmark-circle"
                  size={12}
                  color={isSelected ? '#FFFFFF' : '#10B981'}
                />
              ) : m.authorityAudit.isReligiousObservationMonth ? (
                <MaterialCommunityIcons
                  name="star-crescent"
                  size={11}
                  color={isSelected ? '#FFFFFF' : theme.gold}
                />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ── 5. CARTE DU MOIS SÉLECTIONNÉ : Télémétrie astronomique ── */}
      <View style={[styles.selectedMonthHeaderCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={[styles.selectedMonthTopRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[{ flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
            <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.selectedMonthTitle, { color: theme.emerald }]}>
                {selectedMonthName}
              </Text>
              <Text style={[styles.selectedMonthYear, { color: theme.textSecondary }]}>
                {language === 'ar' ? toArabicDigits(selectedMonth.year) : selectedMonth.year} {language === 'ar' ? 'هـ' : 'AH'}
              </Text>
            </View>
            <Text style={[styles.selectedMonthSpan, { color: theme.textMuted }]}>
              {formatShortDateSpan(selectedMonth.startDate, selectedMonth.endDate, language)} (
              {language === 'ar'
                ? `${toArabicDigits(selectedMonth.daysInMonth)} يوماً`
                : language === 'en'
                ? `${selectedMonth.daysInMonth} days`
                : `${selectedMonth.daysInMonth} jours`}
              )
            </Text>
          </View>

          {/* Badge de cycle : Écoulé / En cours / À venir */}
          <View
            style={[
              styles.cycleBadge,
              {
                backgroundColor:
                  selectedMonth.lifecycleStatus === 'current'
                    ? theme.emeraldMuted
                    : selectedMonth.lifecycleStatus === 'past'
                    ? 'rgba(16, 185, 129, 0.12)'
                    : 'rgba(59, 130, 246, 0.12)',
                borderColor:
                  selectedMonth.lifecycleStatus === 'current'
                    ? theme.emerald
                    : selectedMonth.lifecycleStatus === 'past'
                    ? '#10B981'
                    : '#3B82F6',
              },
            ]}
          >
            <Text
              style={{
                fontSize: 10.5,
                fontWeight: '800',
                color:
                  selectedMonth.lifecycleStatus === 'current'
                    ? theme.emerald
                    : selectedMonth.lifecycleStatus === 'past'
                    ? '#10B981'
                    : '#3B82F6',
              }}
            >
              {selectedMonth.lifecycleStatus === 'current'
                ? t.statusCurrent
                : selectedMonth.lifecycleStatus === 'past'
                ? t.statusPast
                : t.statusUpcoming}
            </Text>
          </View>
        </View>

        {/* Note religieuse si mois sacré (Ramadan, Hajj, etc.) */}
        {selectedMonth.authorityAudit.religiousSignificanceFr && (
          <View style={[styles.religiousNoticeBox, { backgroundColor: isDark ? 'rgba(217, 119, 6, 0.15)' : 'rgba(245, 158, 11, 0.10)', borderColor: theme.gold }, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialCommunityIcons name="star-crescent" size={13} color={theme.gold} />
            <Text style={[styles.religiousNoticeText, { color: isDark ? '#FDE68A' : '#B45309', textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar'
                ? selectedMonth.authorityAudit.religiousSignificanceAr
                : language === 'en'
                ? selectedMonth.authorityAudit.religiousSignificanceEn
                : selectedMonth.authorityAudit.religiousSignificanceFr}
            </Text>
          </View>
        )}
      </View>

      {/* Télémétrie astronomique du 29ᵉ jour */}
      <View style={[styles.examHeader, isRTL && { flexDirection: 'row-reverse' }]}>
        <Feather name="activity" size={14} color={theme.emerald} />
        <Text style={[styles.examTitle, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
          {t.monthExamTitle}
        </Text>
      </View>
      <Text style={[styles.examSub, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
        {t.monthExamSub} · {formatMakkahDateStr(criterion.sunsetMecca, language)}
      </Text>

      {/* Grille 2x2 des 4 mesures astronomiques */}
      <View style={styles.metricsGrid}>
        {/* Conjonction */}
        <View style={[styles.metricCell, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.metricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="sparkles" size={13} color={theme.gold} />
            <Text style={[styles.metricCellLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={1}>
              {t.conjunctionLabel}
            </Text>
          </View>
          <Text style={[styles.metricCellValue, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {formatMakkahClock(criterion.conjunctionDate, language)}
          </Text>
        </View>

        {/* Coucher du soleil */}
        <View style={[styles.metricCell, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.metricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
            <Feather name="sunset" size={13} color={theme.gold} />
            <Text style={[styles.metricCellLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={1}>
              {t.sunsetMeccaLabel}
            </Text>
          </View>
          <Text style={[styles.metricCellValue, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {formatMakkahClock(criterion.sunsetMecca, language)}
          </Text>
        </View>

        {/* Coucher de la lune */}
        <View style={[styles.metricCell, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.metricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
            <Feather name="moon" size={13} color={theme.cyan} />
            <Text style={[styles.metricCellLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={1}>
              {t.moonsetMeccaLabel}
            </Text>
          </View>
          <Text style={[styles.metricCellValue, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {formatMakkahClock(criterion.moonsetMecca, language)}
          </Text>
        </View>

        {/* Durée du séjour sur l'horizon (المكث) */}
        <View style={[styles.metricCell, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.metricCellTop, isRTL && { flexDirection: 'row-reverse' }]}>
            <Feather name="clock" size={13} color={criterion.lagMinutes > 0 ? theme.emerald : '#EF4444'} />
            <Text style={[styles.metricCellLabel, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]} numberOfLines={1}>
              {t.lagLabel}
            </Text>
          </View>
          <Text style={[styles.metricCellValue, { color: criterion.lagMinutes > 0 ? theme.emerald : '#EF4444', textAlign: isRTL ? 'right' : 'left' }]}>
            {criterion.lagMinutes > 0 ? `+${lagAbsFormatted}` : `-${lagAbsFormatted}`} {language === 'ar' ? 'د' : 'min'}
          </Text>
        </View>
      </View>

      {/* ── 6. Les 2 Conditions d'Oumm al-Qura ── */}
      <View style={[styles.conditionsBox, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        {/* Condition 1 */}
        <View style={[styles.conditionRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons
            name={criterion.conjunctionBeforeSunset ? 'checkmark-circle' : 'close-circle'}
            size={18}
            color={criterion.conjunctionBeforeSunset ? '#10B981' : '#EF4444'}
          />
          <Text style={[styles.conditionText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.condition1Title}
          </Text>
          <View style={[styles.condPill, { backgroundColor: criterion.conjunctionBeforeSunset ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)' }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: criterion.conjunctionBeforeSunset ? '#10B981' : '#EF4444' }}>
              {criterion.conjunctionBeforeSunset ? t.conditionYes : t.conditionNo}
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.cardBorder }]} />

        {/* Condition 2 */}
        <View style={[styles.conditionRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons
            name={criterion.moonsetAfterSunset ? 'checkmark-circle' : 'close-circle'}
            size={18}
            color={criterion.moonsetAfterSunset ? '#10B981' : '#EF4444'}
          />
          <Text style={[styles.conditionText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.condition2Title}
          </Text>
          <View style={[styles.condPill, { backgroundColor: criterion.moonsetAfterSunset ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)' }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: criterion.moonsetAfterSunset ? '#10B981' : '#EF4444' }}>
              {criterion.moonsetAfterSunset ? t.conditionYes : t.conditionNo}
            </Text>
          </View>
        </View>
      </View>

      {/* ── 7. Verdict officiel KACST pour le mois ── */}
      <View
        style={[
          styles.verdictCard,
          {
            backgroundColor: is29 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
            borderColor: is29 ? theme.emerald : theme.gold,
          },
        ]}
      >
        <View style={[styles.verdictHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons
            name={is29 ? 'shield-checkmark' : 'time'}
            size={20}
            color={is29 ? theme.emerald : theme.gold}
          />
          <Text style={[styles.verdictTitle, { color: is29 ? theme.emerald : theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
            {is29 ? t.verdict29Title : t.verdict30Title}
          </Text>
        </View>
        <Text style={[styles.verdictDesc, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
          {is29 ? t.verdict29Desc : t.verdict30Desc}
        </Text>

        <View style={[styles.nextMonthRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.nextMonthLabel, { color: theme.textSecondary }]}>
            {t.nextMonthLabel} :
          </Text>
          <Text style={[styles.nextMonthValue, { color: theme.emerald }]}>
            {language === 'ar' ? `١ ${nextMonthName}` : language === 'en' ? `1st ${nextMonthName}` : `1er ${nextMonthName}`}
          </Text>
        </View>
      </View>

      {/* ── 8. CONTRÔLE DE CONFORMITÉ & AUDIT DE LA COUR SUPRÊME SAOUDIENNE ── */}
      <View style={[styles.auditCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={[styles.auditHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="shield-checkmark" size={17} color={theme.emerald} />
          <View style={[{ flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={[styles.auditTitle, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.auditSectionTitle}
            </Text>
            <Text style={[styles.auditSub, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.auditSectionSub}
            </Text>
          </View>
          <View style={[styles.auditBadgePill, { backgroundColor: theme.emeraldMuted, borderColor: theme.emerald }]}>
            <Text style={[styles.auditBadgePillText, { color: isDark ? theme.emeraldLight : theme.emerald }]}>
              {auditBadge}
            </Text>
          </View>
        </View>

        {/* Détail du statut d'alignement avec la Cour Suprême */}
        <View style={[styles.auditStatusRow, { backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.03)' }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons
            name={
              selectedMonth.lifecycleStatus === 'past'
                ? 'checkmark-done-circle'
                : selectedMonth.lifecycleStatus === 'current'
                ? 'radio-button-on'
                : 'time-outline'
            }
            size={18}
            color={selectedMonth.lifecycleStatus === 'upcoming' ? theme.gold : theme.emerald}
          />
          <View style={[{ flex: 1 }, isRTL && { alignItems: 'flex-end' }]}>
            <Text style={[styles.auditStatusTitle, { color: selectedMonth.lifecycleStatus === 'upcoming' ? theme.gold : theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
              {auditStatusLabel}
            </Text>
            <Text style={[styles.auditStatusDesc, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              {auditStatusDesc}
            </Text>
          </View>
        </View>

        {/* Évaluation explicite de la rectification */}
        <View style={[styles.rectificationBox, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.rectificationLabel, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.rectificationLabel}
          </Text>
          <Text style={[styles.rectificationValue, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.noRectification}
          </Text>
        </View>

        {/* Audit en ligne officiel avec l'API UAQ */}
        <View style={[styles.rectificationBox, { marginTop: 4 }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.rectificationLabel, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {language === 'ar' ? 'التدقيق مع تقويم أم القرى الرسمي (API) :' : language === 'en' ? 'Official UAQ API Audit:' : 'Vérification en direct API UAQ :'}
          </Text>
          <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons
              name={
                onlineVerification?.status === 'verified_match'
                  ? 'checkmark-circle'
                  : onlineVerification?.status === 'official_offset_applied'
                  ? 'alert-circle'
                  : 'cloud-offline-outline'
              }
              size={13}
              color={
                onlineVerification?.status === 'verified_match'
                  ? '#10B981'
                  : onlineVerification?.status === 'official_offset_applied'
                  ? theme.gold
                  : theme.textMuted
              }
            />
            <Text
              style={[
                styles.rectificationValue,
                {
                  color:
                    onlineVerification?.status === 'verified_match'
                      ? '#10B981'
                      : onlineVerification?.status === 'official_offset_applied'
                      ? theme.gold
                      : theme.textMuted,
                  fontSize: 10.5,
                },
              ]}
            >
              {onlineVerification?.status === 'verified_match'
                ? (language === 'ar' ? 'متطابق وموثق (٠ يوم)' : language === 'en' ? 'Verified Match (0 d)' : 'Conforme et validé (0 j)')
                : onlineVerification?.status === 'official_offset_applied'
                ? (language === 'ar' ? `تعديل رسمي (${onlineVerification.offsetFromAstro} يوم)` : language === 'en' ? `Official Decree (${onlineVerification.offsetFromAstro} d)` : `Décret actif (${onlineVerification.offsetFromAstro > 0 ? '+' : ''}${onlineVerification.offsetFromAstro} j)`)
                : (language === 'ar' ? 'الحساب الفلكي المحلي KACST' : language === 'en' ? 'Local KACST Mechanics' : 'Mécanique KACST autonome')}
            </Text>
          </View>
        </View>

        {hijriAdjustment !== 0 && (
          <View style={[styles.rectificationBox, { marginTop: 4 }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.rectificationLabel, { color: theme.gold, textAlign: isRTL ? 'right' : 'left' }]}>
              {language === 'ar' ? 'تعديل المستخدم اليدوي :' : language === 'en' ? 'User Manual Offset:' : 'Ajustement manuel appliqué :'}
            </Text>
            <Text style={[styles.rectificationValue, { color: theme.gold, fontSize: 10.5 }]}>
              {hijriAdjustment > 0 ? `+${hijriAdjustment}` : hijriAdjustment} {language === 'ar' ? 'يوم' : language === 'en' ? 'day(s)' : 'jour(s)'}
            </Text>
          </View>
        )}

        {/* Télémétrie de la séance d'observation au 29e jour */}
        <View style={[styles.sessionRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Feather name="eye" size={12} color={theme.emerald} />
          <Text style={[styles.sessionText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {sessionInfo}
          </Text>
        </View>
      </View>

      {/* ── 9. TABLEAU RÉCAPITULATIF DES 12 MOIS DE L'ANNÉE (Dépliable) ── */}
      <TouchableOpacity
        style={[styles.tableToggleBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}
        onPress={toggleTable}
        activeOpacity={0.8}
      >
        <Ionicons name="grid-outline" size={15} color={theme.emerald} />
        <Text style={[styles.tableToggleText, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
          {isTableExpanded ? t.annualTableHide : t.annualTableToggle}
        </Text>
        <Feather name={isTableExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={theme.emerald} />
      </TouchableOpacity>

      {isTableExpanded && (
        <View style={[styles.yearTableCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.selectMonthHintText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.selectMonthHint}
          </Text>

          {/* En-tête du tableau */}
          <View style={[styles.tableHeaderRow, { borderBottomColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.thColMonth, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.tableColMonth}
            </Text>
            <Text style={[styles.thColDays, { color: theme.textMuted }]}>{t.tableColDays}</Text>
            <Text style={[styles.thColLag, { color: theme.textMuted }]}>{t.tableColLag}</Text>
            <Text style={[styles.thColStatus, { color: theme.textMuted, textAlign: isRTL ? 'left' : 'right' }]}>
              {t.tableColStatus}
            </Text>
          </View>

          {/* Lignes des 12 mois */}
          {yearOverview.months.map((m) => {
            const isSelected = m.monthIndex === selectedMonth.monthIndex;
            const isCurrent = m.lifecycleStatus === 'current';
            const mLabel =
              language === 'ar' ? m.monthNameAr : language === 'en' ? m.monthNameEn : m.monthNameFr;
            const numStr = language === 'ar' ? toArabicDigits(m.monthIndex) : String(m.monthIndex);
            const daysStr = language === 'ar' ? `${toArabicDigits(m.daysInMonth)} ي` : `${m.daysInMonth} j`;
            const lagVal = m.criterion.lagMinutes;
            const lagStr =
              language === 'ar'
                ? `${lagVal > 0 ? '+' : ''}${toArabicDigits(lagVal.toFixed(0))} د`
                : `${lagVal > 0 ? '+' : ''}${lagVal.toFixed(0)}m`;

            return (
              <TouchableOpacity
                key={m.monthIndex}
                onPress={() => handleSelectMonth(m.monthIndex)}
                activeOpacity={0.7}
                style={[
                  styles.tableRow,
                  {
                    backgroundColor: isSelected
                      ? theme.emeraldMuted
                      : isCurrent
                      ? (isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.05)')
                      : 'transparent',
                    borderBottomColor: theme.cardBorder,
                  },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <View style={[styles.tdColMonth, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={[styles.tdMonthNum, { color: theme.textMuted }]}>{numStr}.</Text>
                  <Text
                    style={[
                      styles.tdMonthName,
                      {
                        color: isSelected ? theme.emerald : theme.textPrimary,
                        fontWeight: isSelected || isCurrent ? '800' : '600',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {mLabel}
                  </Text>
                </View>

                <Text style={[styles.tdColDays, { color: theme.textPrimary }]}>{daysStr}</Text>

                <Text
                  style={[
                    styles.tdColLag,
                    { color: lagVal > 0 ? theme.emerald : '#EF4444' },
                  ]}
                >
                  {lagStr}
                </Text>

                <View style={[styles.tdColStatus, isRTL && { alignItems: 'flex-start' }]}>
                  <View
                    style={[
                      styles.tableStatusPill,
                      {
                        backgroundColor:
                          m.lifecycleStatus === 'current'
                            ? theme.emeraldMuted
                            : m.lifecycleStatus === 'past'
                            ? 'rgba(16, 185, 129, 0.12)'
                            : 'rgba(59, 130, 246, 0.12)',
                        borderColor:
                          m.lifecycleStatus === 'current'
                            ? theme.emerald
                            : m.lifecycleStatus === 'past'
                            ? '#10B981'
                            : '#3B82F6',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 9.5,
                        fontWeight: '700',
                        color:
                          m.lifecycleStatus === 'current'
                            ? theme.emerald
                            : m.lifecycleStatus === 'past'
                            ? '#10B981'
                            : '#3B82F6',
                      }}
                    >
                      {m.lifecycleStatus === 'current'
                        ? t.statusCurrent
                        : m.lifecycleStatus === 'past'
                        ? t.statusPast
                        : t.statusUpcoming}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* ── 10. ACCORDÉON EXPLICATIF DE L'ALGORITHME ── */}
      <TouchableOpacity
        style={[styles.accordionBtn, { backgroundColor: theme.card, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}
        onPress={toggleAccordion}
        activeOpacity={0.8}
      >
        <Ionicons name="book-outline" size={16} color={theme.emerald} />
        <Text style={[styles.accordionBtnText, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
          {isExplanationExpanded ? t.toggleCollapse : t.toggleLearnMore}
        </Text>
        <Feather name={isExplanationExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={theme.emerald} />
      </TouchableOpacity>

      {isExplanationExpanded && (
        <View style={[styles.explanationContainer, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.expTitle, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.explanationTitle}
          </Text>
          <Text style={[styles.expP, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.explanationParagraph1}
          </Text>
          <Text style={[styles.expP, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
            {t.explanationParagraph2}
          </Text>

          <View style={[styles.expRuleBox, { backgroundColor: theme.cardAlt, borderColor: theme.emerald }]}>
            <Text style={[styles.expRule, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.explanationRule1}
            </Text>
            <Text style={[styles.expRule, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left', marginTop: 6 }]}>
              {t.explanationRule2}
            </Text>
          </View>

          <Text style={[styles.expP, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left', marginTop: 8 }]}>
            {t.explanationConclusion}
          </Text>

          {/* ── Section de clarification transparente : Cour Suprême vs Calcul KACST ── */}
          <View style={[styles.courtClarificationCard, { backgroundColor: isDark ? 'rgba(15, 77, 68, 0.2)' : 'rgba(15, 77, 68, 0.06)', borderColor: theme.emerald }]}>
            <View style={[styles.courtClarificationHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialCommunityIcons name="scale-balance" size={18} color={theme.emerald} />
              <Text style={[styles.courtClarificationTitle, { color: theme.emerald, textAlign: isRTL ? 'right' : 'left' }]}>
                {t.courtClarificationTitle}
              </Text>
            </View>

            <Text style={[styles.expP, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.courtClarificationP1}
            </Text>
            <Text style={[styles.expP, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.courtClarificationP2}
            </Text>
            <Text style={[styles.expP, { color: theme.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              {t.courtClarificationP3}
            </Text>

            <View style={[styles.courtPillarsBox, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <Text style={[styles.courtPillarText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
                {t.courtClarificationPillar1}
              </Text>
              <Text style={[styles.courtPillarText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left', marginTop: 8 }]}>
                {t.courtClarificationPillar2}
              </Text>
              <Text style={[styles.courtPillarText, { color: theme.textPrimary, textAlign: isRTL ? 'right' : 'left', marginTop: 8 }]}>
                {t.courtClarificationPillar3}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 14,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    gap: 10,
    marginBottom: 24,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  datumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  datumText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: -4,
  },
  meccaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  meccaIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  meccaDatumTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  meccaCoordsText: {
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  activeDateCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 2,
    gap: 6,
  },
  activeDateLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  dateHighlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activeDateFormatted: {
    fontSize: 15,
    fontWeight: '900',
    flex: 1,
  },
  daysInMonthPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  daysInMonthText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // Section Annuelle
  annualSectionHeader: {
    marginTop: 10,
    gap: 2,
  },
  annualTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  annualTitleText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  yearDaysBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  yearDaysText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  annualSubText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  monthPillsScroll: {
    paddingVertical: 6,
    gap: 8,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  monthPillNum: {
    fontSize: 11,
    fontWeight: '700',
  },
  monthPillName: {
    fontSize: 11.5,
  },
  currentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },

  // Carte du mois sélectionné
  selectedMonthHeaderCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
    gap: 6,
  },
  selectedMonthTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedMonthTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  selectedMonthYear: {
    fontSize: 12,
    fontWeight: '700',
  },
  selectedMonthSpan: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  cycleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  religiousNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 7,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
  },
  religiousNoticeText: {
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
  },

  // Télémétrie
  examHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  examTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  examSub: {
    fontSize: 10.5,
    marginTop: -6,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  metricCell: {
    width: '48%',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
  },
  metricCellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  metricCellLabel: {
    fontSize: 10,
    fontWeight: '600',
    flex: 1,
  },
  metricCellValue: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  conditionsBox: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    marginTop: 4,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'space-between',
  },
  conditionText: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
  },
  condPill: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  verdictCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    marginTop: 4,
    gap: 6,
  },
  verdictHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verdictTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  verdictDesc: {
    fontSize: 11.5,
    lineHeight: 17,
  },
  nextMonthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.15)',
  },
  nextMonthLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  nextMonthValue: {
    fontSize: 12,
    fontWeight: '800',
  },

  // Audit de la Cour Suprême
  auditCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
    gap: 8,
  },
  auditHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  auditTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  auditSub: {
    fontSize: 10,
    marginTop: 1,
  },
  auditBadgePill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  auditBadgePillText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  auditStatusRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 9,
    borderRadius: 8,
  },
  auditStatusTitle: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  auditStatusDesc: {
    fontSize: 10.5,
    lineHeight: 15,
    marginTop: 2,
  },
  rectificationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
    flexWrap: 'wrap',
    gap: 4,
  },
  rectificationLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  rectificationValue: {
    fontSize: 11,
    fontWeight: '800',
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  sessionText: {
    fontSize: 10,
    fontWeight: '500',
    flex: 1,
  },

  // Tableau récapitulatif annuel
  tableToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  tableToggleText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    marginHorizontal: 8,
  },
  yearTableCard: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
    gap: 4,
  },
  selectMonthHintText: {
    fontSize: 10,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  thColMonth: {
    flex: 3,
    fontSize: 10.5,
    fontWeight: '700',
  },
  thColDays: {
    flex: 1.2,
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  thColLag: {
    flex: 1.2,
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  thColStatus: {
    flex: 2,
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'right',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 6,
    borderBottomWidth: 0.5,
  },
  tdColMonth: {
    flex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tdMonthNum: {
    fontSize: 11,
    fontWeight: '600',
    width: 18,
  },
  tdMonthName: {
    fontSize: 11.5,
    flex: 1,
  },
  tdColDays: {
    flex: 1.2,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  tdColLag: {
    flex: 1.2,
    fontSize: 10.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  tdColStatus: {
    flex: 2,
    alignItems: 'flex-end',
  },
  tableStatusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },

  // Accordéon explicatif
  accordionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  accordionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    marginHorizontal: 8,
  },
  explanationContainer: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
    gap: 8,
  },
  expTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  expP: {
    fontSize: 11.5,
    lineHeight: 18,
  },
  expRuleBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginVertical: 4,
  },
  expRule: {
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 17,
  },
  courtClarificationCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
    gap: 8,
  },
  courtClarificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  courtClarificationTitle: {
    fontSize: 12,
    fontWeight: '800',
    flex: 1,
  },
  courtPillarsBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  courtPillarText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600',
  },
});
