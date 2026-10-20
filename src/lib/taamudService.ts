import * as Astronomy from 'astronomy-engine';
import { KAABA_LAT, KAABA_LNG, KAABA_ELEVATION, qiblaBearingFrom } from './compass/qiblaMath';
import { SupportedLanguage, toArabicDigits } from './i18n/translations';
import {
  greatCircle,
  greatCircleToKaaba,
  angularDifferenceDeg,
  shadowLengthRatio,
  shadowMmPerMeter,
} from './taamudGeometry';

export * from './taamudGeometry';
export * from './taamudChartData';

export interface TaamudEvent {
  id: 'may' | 'july';
  titleFr: string;
  titleEn: string;
  titleAr: string;
  seasonLabelFr: string;
  seasonLabelEn: string;
  seasonLabelAr: string;
  targetYear: number;
  /** Jour du mois À LA MECQUE (UTC+3), cohérent avec makkahTimeStr. */
  dayNum: number;
  monthName: string;
  dayAndMonthStr: string;
  utcDate: Date;
  makkahTimeStr: string; // e.g. "12:18"
  localTimeStr: string; // heure murale du fuseau demandé (par défaut celui de l'appareil)
  /** Décalage du jour local par rapport au jour de La Mecque : -1 = la veille, 0 = même jour, +1 = le lendemain. */
  localDayOffset: number;
  /** Décalage UTC (minutes) utilisé pour localTimeStr. */
  localOffsetMinutes: number;
  formattedDateStr: string; // e.g. "28 Mai 2026" (date de La Mecque)
  kaabaSunAltitude: number; // e.g. 89.93° ~ 90°
  kaabaSunAltitudeDms: string; // e.g. "89°55'57\""
  /** Distance zénithale du Soleil à la Kaaba (°), non arrondie : 90° − hauteur. */
  zenithDistanceDeg: number;
  /** Longueur d'ombre, en millimètres par mètre de gnomon, à la Kaaba. */
  shadowMmPerMeter: number;
  solarDeclinationDeg: number; // e.g. 21.45°
  solarDeclinationDms: string; // e.g. "+21°27'04\""
  zenithOffsetDms: string; // e.g. "0°04'03\""
  userSunAltitude: number; // solar altitude from user's location
  userSunAzimuth: number; // solar azimuth from user's location
  userQiblaBearing: number; // geodesic bearing to Kaaba
  bearingDifference: number; // discrepancy |azimuth - qibla|
  userShadowBearing: number; // (userSunAzimuth + 180) % 360
  userDistanceKaabaKm?: number; // Geodesic distance to Kaaba (km)
  userDistanceKaabaDeg?: number; // Angular distance to Kaaba (0..180°)
  userShadowLengthRatio?: number; // Shadow length ratio (m per m)
  userShadowMmPerMeter?: number; // Physical shadow length in mm per 1m gnomon
  isSunUpAtUserLocation: boolean;
  countdownDays: number;
  isPassed: boolean;
}

export interface TaamudSummary {
  events: [TaamudEvent, TaamudEvent];
  selectedEvent: TaamudEvent;
  nextEvent: TaamudEvent;
  qiblaBearing: number;
}

const kaabaObserver = new Astronomy.Observer(KAABA_LAT, KAABA_LNG, KAABA_ELEVATION);

/** Degrés → « d°mm'ss" » avec report correct des 60" / 60' (59,6" ne devient plus « 60" »). */
export function formatDegreesToDMS(
  deg: number,
  isArabic: boolean = false,
  showSign: boolean = false
): string {
  const negative = deg < 0;
  const totalSeconds = Math.round(Math.abs(deg) * 3600);
  const d = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const sign = negative && totalSeconds > 0 ? '-' : showSign ? '+' : '';

  const mStr = m < 10 ? `0${m}` : `${m}`;
  const sStr = s < 10 ? `0${s}` : `${s}`;

  if (isArabic) {
    return `${sign}${toArabicDigits(d)}°${toArabicDigits(mStr)}'${toArabicDigits(sStr)}"`;
  }
  return `${sign}${d}°${mStr}'${sStr}"`;
}

function formatTwoDigits(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

type ZenithTransit = { date: Date; alt: number; dec: number };

// Le résultat ne dépend que de (année, mois, plage) : mis en cache pour les recalculs réactifs
const zenithCache = new Map<string, ZenithTransit>();

/**
 * Cherche le jour (et la seconde) où le Soleil culmine le plus près du zénith de la Sainte Kaaba.
 * Le minimum de distance zénithale est atteint au passage au méridien : |déclinaison − latitude| ≈ 0,0–0,06°.
 */
function findBestZenithTransit(
  year: number,
  monthIndex: number,
  startDay: number,
  endDay: number
): ZenithTransit {
  const cacheKey = `${year}-${monthIndex}-${startDay}-${endDay}`;
  const cached = zenithCache.get(cacheKey);
  if (cached) return cached;

  let best = { date: new Date(), alt: 0, dec: 0, diff: 999 };

  for (let d = startDay; d <= endDay; d++) {
    try {
      const dayStart = new Date(Date.UTC(year, monthIndex, d, 0, 0, 0));
      const transit = Astronomy.SearchHourAngle(
        Astronomy.Body.Sun,
        kaabaObserver,
        0.0,
        dayStart,
        +1
      );
      const eq = Astronomy.Equator(
        Astronomy.Body.Sun,
        transit.time.date,
        kaabaObserver,
        true,
        true
      );
      const diff = Math.abs(transit.hor.altitude - 90);
      if (diff < best.diff) {
        best = {
          date: transit.time.date,
          alt: transit.hor.altitude,
          dec: eq.dec,
          diff,
        };
      }
    } catch {
      // Repli sur l'heure attendue si la recherche astronomique échoue (non mis en cache)
      const fallbackDate =
        monthIndex === 4
          ? new Date(Date.UTC(year, 4, 28, 9, 18, 0))
          : new Date(Date.UTC(year, 6, 16, 9, 27, 0));
      return { date: fallbackDate, alt: 89.93, dec: 21.42 };
    }
  }

  const result = { date: best.date, alt: best.alt, dec: best.dec };
  zenithCache.set(cacheKey, result);
  return result;
}

/**
 * Calcule l'ensemble des données géodésiques et astronomiques des deux Ta'āmud annuels.
 *
 * @param referenceDate    date de référence (aujourd'hui par défaut)
 * @param userLat          latitude de l'observateur
 * @param userLon          longitude de l'observateur
 * @param language         langue d'affichage ('fr' | 'en' | 'ar')
 * @param targetYear       année cible optionnelle (par défaut : année courante ou prochaine si dépassée)
 * @param utcOffsetMinutes décalage UTC optionnel en minutes du fuseau d'affichage local
 */
export function computeTaamudData(
  referenceDate: Date = new Date(),
  userLat: number,
  userLon: number,
  language: SupportedLanguage = 'fr',
  targetYear?: number,
  utcOffsetMinutes?: number
): {
  events: [TaamudEvent, TaamudEvent];
  nextUpcomingId: 'may' | 'july';
  qiblaBearing: number;
} {
  const currentYear = referenceDate.getFullYear();
  const qibla = qiblaBearingFrom(userLat, userLon);
  const userObserver = new Astronomy.Observer(userLat, userLon, 100);

  // Si targetYear est fourni, on calcule cette année. Sinon : l'année en cours, ou la suivante
  // si les deux Ta'āmud de l'année en cours sont passés.
  let displayYear = targetYear !== undefined ? targetYear : currentYear;
  if (targetYear === undefined) {
    const julyCandidate = findBestZenithTransit(currentYear, 6, 14, 17);
    if (referenceDate.getTime() > julyCandidate.date.getTime()) {
      displayYear = currentYear + 1;
    }
  }

  const mayZenith = findBestZenithTransit(displayYear, 4, 26, 29);
  const julyZenith = findBestZenithTransit(displayYear, 6, 14, 17);

  function buildEvent(
    id: 'may' | 'july',
    zenith: ZenithTransit,
    year: number
  ): TaamudEvent {
    // Heure de La Mecque (AST = UTC+3, sans heure d'été)
    const makkahDate = new Date(zenith.date.getTime() + 3 * 3600 * 1000);
    // Affichage arrondi à la minute la plus proche (12:17:56 → 12:18), et non tronqué
    const roundedMs = Math.round(zenith.date.getTime() / 60000) * 60000;
    const makkahRounded = new Date(roundedMs + 3 * 3600 * 1000);
    const makkahTimeStr = `${formatTwoDigits(makkahRounded.getUTCHours())}:${formatTwoDigits(makkahRounded.getUTCMinutes())}`;

    // Heure locale du fuseau demandé (par défaut : appareil, à la date de l'événement)
    const localOffsetMinutes =
      utcOffsetMinutes !== undefined ? utcOffsetMinutes : -zenith.date.getTimezoneOffset();
    const localDate = new Date(zenith.date.getTime() + localOffsetMinutes * 60 * 1000);
    const localRounded = new Date(roundedMs + localOffsetMinutes * 60 * 1000);
    const localTimeStr = `${formatTwoDigits(localRounded.getUTCHours())}:${formatTwoDigits(localRounded.getUTCMinutes())}`;
    const dayKey = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const localDayOffset = Math.round((dayKey(localDate) - dayKey(makkahDate)) / 86400000);

    // Date À LA MECQUE (et non plus celle de l'appareil : à Hawaï, 09:18 UTC tombe la veille)
    const dayNum = makkahDate.getUTCDate();
    const monthNameFr = id === 'may' ? 'Mai' : 'Juillet';
    const monthNameEn = id === 'may' ? 'May' : 'July';
    const monthNameAr = id === 'may' ? 'مايو' : 'يوليو';
    const monthName = language === 'en' ? monthNameEn : language === 'ar' ? monthNameAr : monthNameFr;

    let formattedDateStr = `${dayNum} ${monthNameFr} ${year}`;
    let dayAndMonthStr = `${dayNum} ${monthNameFr}`;
    if (language === 'en') {
      formattedDateStr = `${monthNameEn} ${dayNum}, ${year}`;
      dayAndMonthStr = `${monthNameEn} ${dayNum}`;
    } else if (language === 'ar') {
      formattedDateStr = `${toArabicDigits(dayNum)} ${monthNameAr} ${toArabicDigits(year)}`;
      dayAndMonthStr = `${toArabicDigits(dayNum)} ${monthNameAr}`;
    }

    // Coordonnées solaires vues de l'utilisateur à l'instant exact du passage au zénith de la Kaaba
    let userAlt = 0;
    let userAz = 0;
    try {
      const eqUser = Astronomy.Equator(
        Astronomy.Body.Sun,
        zenith.date,
        userObserver,
        true,
        true
      );
      const horUser = Astronomy.Horizon(
        zenith.date,
        userObserver,
        eqUser.ra,
        eqUser.dec,
        'normal'
      );
      userAlt = horUser.altitude;
      userAz = (horUser.azimuth + 360) % 360;
    } catch {
      userAz = qibla;
      userAlt = 45;
    }

    const gc = greatCircleToKaaba(userLat, userLon);
    const bearingDifference = angularDifferenceDeg(userAz, qibla);
    const shadowBearing = (userAz + 180) % 360;
    const shadowRatio = shadowLengthRatio(userAlt);
    const shadowMm = shadowMmPerMeter(Math.max(0, 90 - userAlt));

    const diffMs = zenith.date.getTime() - referenceDate.getTime();
    const countdownDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    const isPassed = diffMs < 0;

    const zenithDistanceDeg = Math.max(0, 90 - zenith.alt);
    const kaabaShadowMm = shadowMmPerMeter(zenithDistanceDeg);

    return {
      id,
      titleFr: `${dayNum} ${monthNameFr} · ${id === 'may' ? 'Premier Ta’āmud' : 'Second Ta’āmud'}`,
      titleEn: `${monthNameEn} ${dayNum} · ${id === 'may' ? 'First Ta’āmud' : 'Second Ta’āmud'}`,
      titleAr: `${toArabicDigits(dayNum)} ${monthNameAr} · ${id === 'may' ? 'التعامد الأول' : 'التعامد الثاني'}`,
      seasonLabelFr:
        id === 'may'
          ? 'Vers le solstice d’été (Course ascendante)'
          : 'Retour du solstice d’été (Course descendante)',
      seasonLabelEn:
        id === 'may'
          ? 'Toward summer solstice (Ascending path)'
          : 'After summer solstice (Descending path)',
      seasonLabelAr:
        id === 'may'
          ? 'صعود الشمس نحو الانقلاب الصيفي'
          : 'هبوط الشمس بعد الانقلاب الصيفي',
      targetYear: year,
      dayNum,
      monthName,
      dayAndMonthStr,
      utcDate: zenith.date,
      makkahTimeStr,
      localTimeStr,
      localDayOffset,
      localOffsetMinutes,
      formattedDateStr,
      kaabaSunAltitude: Math.min(90, Number(zenith.alt.toFixed(2))),
      kaabaSunAltitudeDms: formatDegreesToDMS(zenith.alt, language === 'ar'),
      zenithDistanceDeg,
      shadowMmPerMeter: Number(kaabaShadowMm.toFixed(2)),
      solarDeclinationDeg: Number(zenith.dec.toFixed(2)),
      solarDeclinationDms: formatDegreesToDMS(zenith.dec, language === 'ar', true),
      zenithOffsetDms: formatDegreesToDMS(zenithDistanceDeg, language === 'ar'),
      userSunAltitude: Number(userAlt.toFixed(1)),
      userSunAzimuth: Number(userAz.toFixed(1)),
      userQiblaBearing: Number(qibla.toFixed(1)),
      bearingDifference: Number(bearingDifference.toFixed(2)),
      userShadowBearing: Number(shadowBearing.toFixed(1)),
      userDistanceKaabaKm: Number(gc.distanceKm.toFixed(1)),
      userDistanceKaabaDeg: Number(gc.angularDeg.toFixed(2)),
      userShadowLengthRatio: Number(shadowRatio.toFixed(2)),
      userShadowMmPerMeter: Number(shadowMm.toFixed(1)),
      isSunUpAtUserLocation: userAlt > 0,
      countdownDays,
      isPassed,
    };
  }

  const mayEvent = buildEvent('may', mayZenith, displayYear);
  const julyEvent = buildEvent('july', julyZenith, displayYear);

  let nextUpcomingId: 'may' | 'july' = 'may';
  if (!mayEvent.isPassed) {
    nextUpcomingId = 'may';
  } else if (!julyEvent.isPassed) {
    nextUpcomingId = 'july';
  } else {
    nextUpcomingId = 'may';
  }

  return {
    events: [mayEvent, julyEvent],
    nextUpcomingId,
    qiblaBearing: Number(qibla.toFixed(1)),
  };
}

/**
 * Retourne le texte dynamique explicatif du phénomène de Ta'āmud en fonction de la date actuelle :
 * - Si les événements de l'année en cours sont passés, affiche les dates à venir de l'année prochaine.
 * - Si le premier est passé et le second à venir, adapte la formulation (le prochain aura lieu le... après celui du...).
 * - Si les événements sont encore à venir cette année, affiche les dates de l'année en cours.
 * Les dates et heures sont celles de La Mecque.
 */
export function getDynamicTaamudExplanation(
  referenceDate: Date = new Date(),
  language: SupportedLanguage = 'fr'
): string {
  const curYear = referenceDate.getFullYear();
  const curData = computeTaamudData(referenceDate, KAABA_LAT, KAABA_LNG, language, curYear);
  const curMay = curData.events[0];
  const curJuly = curData.events[1];

  const formatTime = (t: string) => {
    if (language === 'fr') return t.replace(':', 'h');
    if (language === 'ar') return toArabicDigits(t);
    return t;
  };

  const formatDate = (dateStr: string) => {
    if (language === 'fr') return dateStr.toLowerCase();
    return dateStr;
  };

  // 1. Les deux événements de l'année en cours sont passés : on affiche les dates à venir de l'année prochaine
  if (curMay.isPassed && curJuly.isPassed) {
    const nextData = computeTaamudData(referenceDate, KAABA_LAT, KAABA_LNG, language, curYear + 1);
    const nMay = nextData.events[0];
    const nJuly = nextData.events[1];
    if (language === 'ar') {
      return `مرتين كل عام (التعامد القادم سيكون في ${formatDate(nMay.formattedDateStr)} الساعة ${formatTime(nMay.makkahTimeStr)} و${formatDate(nJuly.formattedDateStr)} الساعة ${formatTime(nJuly.makkahTimeStr)} بتوقيت مكة المكرمة)، تمر الشمس رأسياً فوق الكعبة المشرفة. في تلك اللحظة بالذات، في كامل نصف الأرض المضاء بالشمس، يكون ظل أي شاخص موازياً تماماً للاتجاه المعاكس للقبلة. فالزمان هنا يحدد القبلة مباشرة.`;
    }
    if (language === 'en') {
      return `Twice a year (the next occurrences will take place on ${formatDate(nMay.formattedDateStr)} at ${formatTime(nMay.makkahTimeStr)} and ${formatDate(nJuly.formattedDateStr)} at ${formatTime(nJuly.makkahTimeStr)} Mecca time), the Sun passes exactly at the zenith over the Holy Kaaba. At that precise instant in time, across the sunlit half of the Earth, the shadow of any vertical rod points exactly opposite to the Qibla. Time directly gives the Qibla.`;
    }
    return `Deux fois par an (les prochains auront lieu le ${formatDate(nMay.formattedDateStr)} à ${formatTime(nMay.makkahTimeStr)} et le ${formatDate(nJuly.formattedDateStr)} à ${formatTime(nJuly.makkahTimeStr)} heure de La Mecque), le soleil passe pile au zénith au-dessus de la St Kaaba. À cet instant précis dans le temps, dans toute la moitié de la Terre éclairée par le soleil, l’ombre de n’importe quel objet est exactement alignée avec la direction opposée de la Qibla. Le temps donne ici directement la Qibla.`;
  }

  // 2. Le premier est passé, le second est encore à venir cette année
  if (curMay.isPassed && !curJuly.isPassed) {
    if (language === 'ar') {
      return `مرتين كل عام (التعامد القادم سيكون في ${formatDate(curJuly.formattedDateStr)} الساعة ${formatTime(curJuly.makkahTimeStr)} بتوقيت مكة المكرمة، بعد حدوث تعامد ${formatDate(curMay.formattedDateStr)})، تمر الشمس رأسياً فوق الكعبة المشرفة. في تلك اللحظة بالذات، في كامل نصف الأرض المضاء بالشمس، يكون ظل أي شاخص موازياً تماماً للاتجاه المعاكس للقبلة. فالزمان هنا يحدد القبلة مباشرة.`;
    }
    if (language === 'en') {
      return `Twice a year (the next occurrence will take place on ${formatDate(curJuly.formattedDateStr)} at ${formatTime(curJuly.makkahTimeStr)} Mecca time, following the one on ${formatDate(curMay.formattedDateStr)}), the Sun passes exactly at the zenith over the Holy Kaaba. At that precise instant in time, across the sunlit half of the Earth, the shadow of any vertical rod points exactly opposite to the Qibla. Time directly gives the Qibla.`;
    }
    return `Deux fois par an (le prochain aura lieu le ${formatDate(curJuly.formattedDateStr)} à ${formatTime(curJuly.makkahTimeStr)} heure de La Mecque, après celui du ${formatDate(curMay.formattedDateStr)}), le soleil passe pile au zénith au-dessus de la St Kaaba. À cet instant précis dans le temps, dans toute la moitié de la Terre éclairée par le soleil, l’ombre de n’importe quel objet est exactement alignée avec la direction opposée de la Qibla. Le temps donne ici directement la Qibla.`;
  }

  // 3. Les deux sont encore à venir cette année
  if (language === 'ar') {
    return `مرتين كل عام (هذا العام في ${formatDate(curMay.formattedDateStr)} الساعة ${formatTime(curMay.makkahTimeStr)} و${formatDate(curJuly.formattedDateStr)} الساعة ${formatTime(curJuly.makkahTimeStr)} بتوقيت مكة المكرمة)، تمر الشمس رأسياً فوق الكعبة المشرفة. في تلك اللحظة بالذات، في كامل نصف الأرض المضاء بالشمس، يكون ظل أي شاخص موازياً تماماً للاتجاه المعاكس للقبلة. فالزمان هنا يحدد القبلة مباشرة.`;
  }
  if (language === 'en') {
    return `Twice a year (this year on ${formatDate(curMay.formattedDateStr)} at ${formatTime(curMay.makkahTimeStr)} and ${formatDate(curJuly.formattedDateStr)} at ${formatTime(curJuly.makkahTimeStr)} Mecca time), the Sun passes exactly at the zenith over the Holy Kaaba. At that precise instant in time, across the sunlit half of the Earth, the shadow of any vertical rod points exactly opposite to the Qibla. Time directly gives the Qibla.`;
  }
  return `Deux fois par an (cette année le ${formatDate(curMay.formattedDateStr)} à ${formatTime(curMay.makkahTimeStr)} et le ${formatDate(curJuly.formattedDateStr)} à ${formatTime(curJuly.makkahTimeStr)} heure de La Mecque), le soleil passe pile au zénith au-dessus de la St Kaaba. À cet instant précis dans le temps, dans toute la moitié de la Terre éclairée par le soleil, l’ombre de n’importe quel objet est exactement alignée avec la direction opposée de la Qibla. Le temps donne ici directement la Qibla.`;
}
