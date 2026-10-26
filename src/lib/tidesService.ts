/**
 * tidesService.ts — Service de calcul astronomique des marées inspiré de Falak (فلك).
 *
 * Principes astronomiques :
 * - Les marées sont générées par l'attraction gravitationnelle de la Lune (et secondairement du Soleil).
 * - Les marées hautes coïncident approximativement avec le passage de la Lune au méridien local
 *   (culmination / transit supérieur, heure sidérale 0h) et son passage sous l'horizon opposé
 *   (nadir / transit inférieur, heure sidérale 12h) — environ deux pleines mers par jour lunaire (~24h50m).
 * - Les marées basses surviennent à mi-chemin entre deux marées hautes (~6h12m d'écart).
 * - L'amplitude dépend de la syzygie Soleil-Lune :
 *   • Nouvelle & Pleine Lune : forces conjointes => Marées de vives-eaux (fort coefficient).
 *   • Premiers & Derniers quartiers : forces en quadrature => Marées de mortes-eaux (faible coefficient).
 *   • Effet du périgée : amplifié en 1/d³ quand la Lune est au plus près de la Terre.
 *
 * Note d'honnêteté astronomique :
 * Ceci est une estimation astronomique locale fondée sur la mécanique céleste Soleil-Lune
 * (horaires de bascule et coefficient relatif 20-120), ne tenant pas compte des profils bathymétriques
 * côtiers et des constantes harmoniques de surcote/décote d'un port spécifique.
 */

import * as Astronomy from 'astronomy-engine';
import { SupportedLanguage, toArabicDigits } from './i18n/translations';
import { DEFAULT_LOCATION } from './defaultLocation';

const MEAN_MOON_AU = 0.002569;

export type TideType = 'spring' | 'neap' | 'intermediate';
export type TideState = 'rising' | 'falling';

export interface TideEvent {
  type: 'high' | 'low';
  time: Date;
  timeFormatted: string;
  dayLabel: string;
  isNext: boolean;
}

export interface TidesData {
  coefficient: number; // 20 à 120 (échelle marine standard)
  fillPct: number; // 0% à 100% pour la jauge
  type: TideType;
  typeLabel: string;
  state: TideState;
  stateLabel: string;
  nextEvent: {
    type: 'high' | 'low';
    typeLabel: string;
    time: Date;
    timeFormatted: string;
    dayLabel: string;
    countdownText: string;
  } | null;
  highTides: TideEvent[];
  lowTides: TideEvent[];
  nextSpringDate: Date | null;
  nextSpringFormatted: string | null;
  nextSpringTypeLabel: string | null;
}

function formatTideTime(date: Date, lang: SupportedLanguage): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const str = `${hh}:${mm}`;
  return lang === 'ar' ? toArabicDigits(str) : str;
}

function formatDayLabel(eventDate: Date, nowDate: Date, lang: SupportedLanguage): string {
  const isSameDay =
    eventDate.getDate() === nowDate.getDate() &&
    eventDate.getMonth() === nowDate.getMonth() &&
    eventDate.getFullYear() === nowDate.getFullYear();

  if (isSameDay) {
    if (lang === 'ar') return 'اليوم';
    if (lang === 'en') return 'Today';
    return 'Auj.';
  }

  const tomorrow = new Date(nowDate.getTime() + 86400000);
  const isTomorrow =
    eventDate.getDate() === tomorrow.getDate() &&
    eventDate.getMonth() === tomorrow.getMonth() &&
    eventDate.getFullYear() === tomorrow.getFullYear();

  if (isTomorrow) {
    if (lang === 'ar') return 'غداً';
    if (lang === 'en') return 'Tom.';
    return 'Dem.';
  }

  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  return eventDate.toLocaleDateString(locale, { weekday: 'short' });
}

function formatCountdown(msDiff: number, lang: SupportedLanguage): string {
  if (msDiff <= 0) {
    return lang === 'ar' ? 'الآن' : lang === 'en' ? 'Now' : 'Maint.';
  }

  const totalMinutes = Math.round(msDiff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  if (lang === 'ar') {
    if (hours === 0) return `خلال ${toArabicDigits(mins)} د`;
    return `خلال ${toArabicDigits(hours)} س و ${toArabicDigits(mins)} د`;
  }
  if (lang === 'en') {
    if (hours === 0) return `in ${mins}m`;
    return `in ${hours}h ${mins}m`;
  }
  if (hours === 0) return `dans ${mins} mn`;
  return `dans ${hours}h ${mins.toString().padStart(2, '0')}mn`;
}

function formatNextSpringDate(date: Date, lang: SupportedLanguage): string {
  try {
    const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
    const weekday = date.toLocaleDateString(locale, { weekday: 'short' });
    const day = date.getDate();
    const month = date.toLocaleDateString(locale, { month: 'short' });
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const time = `${hh}:${mm}`;

    if (lang === 'ar') {
      return `${weekday} ${toArabicDigits(day)} ${month} الساعة ${toArabicDigits(time)}`;
    }
    if (lang === 'en') {
      return `${weekday}, ${month} ${day} at ${time}`;
    }
    const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    return `${capWeekday} ${day} ${month} à ${time}`;
  } catch {
    return date.toLocaleDateString();
  }
}

export function calculateTides(
  lat: number = DEFAULT_LOCATION.lat,
  lon: number = DEFAULT_LOCATION.lon,
  date: Date = new Date(),
  lang: SupportedLanguage = 'fr'
): TidesData {
  const obs = new Astronomy.Observer(lat, lon, 0);
  const nowMs = date.getTime();
  const searchStart = new Date(nowMs - 14 * 3600 * 1000);

  // 1. Calcul des marées hautes (transits lunaires supérieur et inférieur)
  const highDates: Date[] = [];
  let curUpper = searchStart;
  for (let i = 0; i < 5; i++) {
    const ev = Astronomy.SearchHourAngle(Astronomy.Body.Moon, obs, 0, curUpper);
    if (ev?.time?.date) {
      highDates.push(ev.time.date);
      curUpper = new Date(ev.time.date.getTime() + 60000);
    }
  }

  let curLower = searchStart;
  for (let i = 0; i < 5; i++) {
    const ev = Astronomy.SearchHourAngle(Astronomy.Body.Moon, obs, 12, curLower);
    if (ev?.time?.date) {
      highDates.push(ev.time.date);
      curLower = new Date(ev.time.date.getTime() + 60000);
    }
  }

  // Tri chronologique et suppression d'éventuels doublons très proches (< 3 heures)
  highDates.sort((a, b) => a.getTime() - b.getTime());
  const uniqueHighs: Date[] = [];
  for (const h of highDates) {
    if (
      uniqueHighs.length === 0 ||
      h.getTime() - uniqueHighs[uniqueHighs.length - 1]!.getTime() > 3 * 3600 * 1000
    ) {
      uniqueHighs.push(h);
    }
  }

  // 2. Calcul des marées basses (à mi-chemin entre deux marées hautes consécutives)
  const lowDates: Date[] = [];
  for (let i = 0; i < uniqueHighs.length - 1; i++) {
    const midMs = (uniqueHighs[i]!.getTime() + uniqueHighs[i + 1]!.getTime()) / 2;
    lowDates.push(new Date(midMs));
  }

  // 3. Fusion et détermination de l'état actuel et de la prochaine marée
  const allEvents: { type: 'high' | 'low'; time: Date }[] = [
    ...uniqueHighs.map((t) => ({ type: 'high' as const, time: t })),
    ...lowDates.map((t) => ({ type: 'low' as const, time: t })),
  ].sort((a, b) => a.time.getTime() - b.time.getTime());

  let lastEvent: { type: 'high' | 'low'; time: Date } | null = null;
  let nextEv: { type: 'high' | 'low'; time: Date } | null = null;

  for (const ev of allEvents) {
    if (ev.time.getTime() <= nowMs) {
      lastEvent = ev;
    } else if (!nextEv) {
      nextEv = ev;
    }
  }

  // Si le dernier événement était basse mer => la marée est montante ; si haute mer => descendante
  const state: TideState = lastEvent
    ? lastEvent.type === 'low'
      ? 'rising'
      : 'falling'
    : nextEv?.type === 'high'
    ? 'rising'
    : 'falling';

  // 4. Amplitude & Coefficient (échelle 20-120 selon phase lunaire et distance périgée)
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
  const phasePct = Math.max(0, Math.min(100, illum.phase_fraction * 100));
  const springness = Math.abs(50 - phasePct) / 50; // 1 à la nouvelle/pleine lune, 0 aux quartiers

  const vec = Astronomy.GeoVector(Astronomy.Body.Moon, date, true);
  const distAu = Math.hypot(vec.x, vec.y, vec.z);
  const distFactor = distAu > 0 ? Math.pow(MEAN_MOON_AU / distAu, 3) : 1.0;

  const rawCoeff = Math.round(
    Math.max(0, Math.min(1, springness * distFactor)) * 80 + 20
  );
  const coefficient = Math.max(20, Math.min(120, rawCoeff));
  const fillPct = Math.max(0, Math.min(100, ((coefficient - 20) / (120 - 20)) * 100));

  let type: TideType = 'intermediate';
  if (springness >= 0.66) {
    type = 'spring';
  } else if (springness <= 0.33) {
    type = 'neap';
  }

  // 5. Prochaine vive-eau (prochaine syzygie : Nouvelle lune ou Pleine lune)
  let nextSpringDate: Date | null = null;
  let nextSpringType: 'new_moon' | 'full_moon' | null = null;
  try {
    let mq = Astronomy.SearchMoonQuarter(date);
    let attempts = 0;
    while (mq && mq.quarter !== 0 && mq.quarter !== 2 && attempts < 8) {
      mq = Astronomy.NextMoonQuarter(mq);
      attempts++;
    }
    if (mq?.time?.date) {
      nextSpringDate = mq.time.date;
      nextSpringType = mq.quarter === 0 ? 'new_moon' : 'full_moon';
    }
  } catch {
    nextSpringDate = null;
  }

  // 6. Labels traduits
  let typeLabel = 'Intermédiaire';
  if (type === 'spring') {
    typeLabel = lang === 'ar' ? 'مدّ كبير (عالي)' : lang === 'en' ? 'Spring tide' : 'Vive-eau';
  } else if (type === 'neap') {
    typeLabel = lang === 'ar' ? 'مدّ صغير (محاقي)' : lang === 'en' ? 'Neap tide' : 'Morte-eau';
  } else {
    typeLabel = lang === 'ar' ? 'متوسّط' : lang === 'en' ? 'Intermediate' : 'Intermédiaire';
  }

  const stateLabel =
    state === 'rising'
      ? lang === 'ar'
        ? 'مدّ صاعد'
        : lang === 'en'
        ? 'Rising'
        : 'Montante'
      : lang === 'ar'
      ? 'جزر هابط'
      : lang === 'en'
      ? 'Falling'
      : 'Descendante';

  // 7. Formatage de la prochaine marée
  let nextEventFormatted: TidesData['nextEvent'] = null;
  if (nextEv) {
    const diff = nextEv.time.getTime() - nowMs;
    const isHigh = nextEv.type === 'high';
    const evTypeLabel = isHigh
      ? lang === 'ar'
        ? 'المدّ'
        : lang === 'en'
        ? 'High tide'
        : 'Marée haute'
      : lang === 'ar'
      ? 'الجزر'
      : lang === 'en'
      ? 'Low tide'
      : 'Marée basse';

    nextEventFormatted = {
      type: nextEv.type,
      typeLabel: evTypeLabel,
      time: nextEv.time,
      timeFormatted: formatTideTime(nextEv.time, lang),
      dayLabel: formatDayLabel(nextEv.time, date, lang),
      countdownText: formatCountdown(diff, lang),
    };
  }

  // 8. Filtrage des marées pour l'affichage (récentes et à venir, 3 de chaque max)
  const windowStart = nowMs - 2 * 3600 * 1000;
  const filteredHighs = uniqueHighs
    .filter((t) => t.getTime() >= windowStart)
    .slice(0, 3)
    .map((t) => ({
      type: 'high' as const,
      time: t,
      timeFormatted: formatTideTime(t, lang),
      dayLabel: formatDayLabel(t, date, lang),
      isNext: nextEv?.type === 'high' && nextEv.time.getTime() === t.getTime(),
    }));

  const filteredLows = lowDates
    .filter((t) => t.getTime() >= windowStart)
    .slice(0, 3)
    .map((t) => ({
      type: 'low' as const,
      time: t,
      timeFormatted: formatTideTime(t, lang),
      dayLabel: formatDayLabel(t, date, lang),
      isNext: nextEv?.type === 'low' && nextEv.time.getTime() === t.getTime(),
    }));

  let nextSpringTypeLabel: string | null = null;
  if (nextSpringType) {
    if (nextSpringType === 'new_moon') {
      nextSpringTypeLabel =
        lang === 'ar' ? 'المحاق / قمر جديد' : lang === 'en' ? 'New Moon' : 'Nouvelle lune';
    } else {
      nextSpringTypeLabel =
        lang === 'ar' ? 'بدر / قمر مكتمل' : lang === 'en' ? 'Full Moon' : 'Pleine lune';
    }
  }

  return {
    coefficient,
    fillPct,
    type,
    typeLabel,
    state,
    stateLabel,
    nextEvent: nextEventFormatted,
    highTides: filteredHighs,
    lowTides: filteredLows,
    nextSpringDate,
    nextSpringFormatted: nextSpringDate ? formatNextSpringDate(nextSpringDate, lang) : null,
    nextSpringTypeLabel,
  };
}
