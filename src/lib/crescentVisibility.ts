import * as Astronomy from 'astronomy-engine';
import { calculateMoonLimbOrientation } from './astronomyPhysics';
import { utcOffsetSecondsAt } from './timeZoneUtils';
import { KAABA_LAT, KAABA_LNG, KAABA_ELEVATION } from './compass/qiblaMath';

export interface CrescentVisibilityResult {
  title: string;
  isVisible: boolean;
  statusText: string;
  altitudeDeg: number;
  altitudeStr: string;
  elongationDeg: number;
  elongationStr: string;
  lagMinutes: number;
  lagMinutesStr: string;
  criterionText: string;
  criterionKey: string;
  isCrescentWindow: boolean;
  crescentTiltDeg: number;
  crescentTiltStr: string;
  atmosphericExtinctionNote?: string;

  // Données astrophysiques détaillées pour le rapport d'observation
  rawAltitude: number;
  rawElongation: number;
  rawLagMinutes: number;
  sunsetDate: Date;
  moonsetDate: Date | null;
  conjunctionDate: Date | null;
  ageHours: number;
  isBornBeforeSunset: boolean;
  qDeg: number;
  etaDeg: number;
  chiDeg: number;
  danjonPassed: boolean;
  odehZone: 'A' | 'B' | 'C' | 'D';

  // Provenance / reproductibilité
  observerLat: number;
  observerLon: number;
  observerElevationM: number;
  atmosphereApplied: boolean;
  /** Marge V = ARCV − ARCV_Odeh(W) avant pénalité atmosphérique (null si critère non évalué). */
  odehV: number | null;
}

export interface CrescentAtmosphericContext {
  aod550?: number;
  visibilityM?: number;
  dustUgM3?: number;
}

export function calculateCrescentVisibility(
  lat: number,
  lon: number,
  date: Date = new Date(),
  lang: string = 'fr',
  atmosphericContext?: CrescentAtmosphericContext,
  observerElevationM: number = 10
): CrescentVisibilityResult {
  const obs = new Astronomy.Observer(lat, lon, observerElevationM);

  // 1. Coucher du soleil du jour civil d'observation (29e jour hégirien)
  // Détermination de la date civile locale et du midi solaire à la longitude de l'observateur (100 % insensible au fuseau de l'appareil)
  const localSolarMs = date.getTime() + (lon / 15) * 3600000;
  const localSolarDate = new Date(localSolarMs);
  const obsYear = localSolarDate.getUTCFullYear();
  const obsMonth = localSolarDate.getUTCMonth();
  const obsDay = localSolarDate.getUTCDate();
  const observerNoonUtc = new Date(Date.UTC(obsYear, obsMonth, obsDay, 12, 0, 0) - (lon / 15) * 3600000);

  let sunsetEv = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, observerNoonUtc, 0.7);
  if (!sunsetEv) {
    sunsetEv = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, observerNoonUtc, -0.7);
  }
  const sunsetDate = sunsetEv ? sunsetEv.date : date;

  // 2. Conjonction géocentrique (Nouvelle Lune) la plus proche de sunsetDate
  const conjSearchStart = new Date(sunsetDate.getTime() - 3 * 86400000);
  const conjEvent = Astronomy.SearchMoonPhase(0, conjSearchStart, 6);
  const conjunctionDate = conjEvent ? conjEvent.date : null;

  // La conjonction doit avoir eu lieu avant le coucher du soleil pour qu'un nouveau croissant existe
  const isBornBeforeSunset = Boolean(
    conjunctionDate && conjunctionDate.getTime() < sunsetDate.getTime()
  );

  // Âge de la Lune au coucher du soleil
  const ageHours = isBornBeforeSunset && conjunctionDate
    ? (sunsetDate.getTime() - conjunctionDate.getTime()) / 3600000
    : (conjunctionDate ? (sunsetDate.getTime() - conjunctionDate.getTime()) / 3600000 : 0);
  const ageDays = Math.max(0, ageHours) / 24;
  const isCrescentWindow = isBornBeforeSunset && ageDays <= 3.0;

  // 3. Hauteur de la Lune au coucher du soleil
  const sunEquSunset = Astronomy.Equator(Astronomy.Body.Sun, sunsetDate, obs, true, true);
  const moonEquSunset = Astronomy.Equator(Astronomy.Body.Moon, sunsetDate, obs, true, true);
  const moonHorSunset = Astronomy.Horizon(sunsetDate, obs, moonEquSunset.ra, moonEquSunset.dec, 'normal');

  // Horizon standard : -50' (-0.8333°) tenant compte de la réfraction moyenne (34') et du demi-diamètre (16')
  const isMoonAboveHorizonAtSunset = moonHorSunset.altitude > -0.8333;

  // 4. Coucher de la lune et décalage (lag) en minutes
  let moonsetDate: Date | null = null;
  let rawLagMinutes = 0;

  if (isMoonAboveHorizonAtSunset) {
    // La Lune est au-dessus de l'horizon au coucher : elle se couche APRÈS le Soleil (recherche en avant)
    const nextMoonset = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, -1, sunsetDate, 1.0);
    moonsetDate = nextMoonset ? nextMoonset.date : null;
    rawLagMinutes = moonsetDate ? (moonsetDate.getTime() - sunsetDate.getTime()) / 60000 : 0;
  } else {
    // La Lune est sous l'horizon au coucher : elle s'est couchée AVANT le Soleil (recherche en arrière)
    const prevMoonset = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, -1, sunsetDate, -1.0);
    moonsetDate = prevMoonset ? prevMoonset.date : null;
    rawLagMinutes = moonsetDate ? (moonsetDate.getTime() - sunsetDate.getTime()) / 60000 : 0;
    if (rawLagMinutes > 0) rawLagMinutes = -Math.abs(rawLagMinutes);
    if (rawLagMinutes === 0) rawLagMinutes = -1;
  }

  const lagMinutes = Math.round(rawLagMinutes);

  // 5. Instant de meilleure visibilité (Best Time de Yallop / Odeh)
  // T_best = T_sunset + (4/9) * Lag uniquement si Lag > 0. Si la Lune est déjà sous l'horizon, on évalue au coucher du soleil.
  const bestTime = (lagMinutes > 0 && moonsetDate)
    ? new Date(sunsetDate.getTime() + (4 / 9) * (moonsetDate.getTime() - sunsetDate.getTime()))
    : sunsetDate;

  // 6. Géométrie topocentrique à l'instant optimal (ou au coucher du soleil si déjà couchée)
  const sunEqu = Astronomy.Equator(Astronomy.Body.Sun, bestTime, obs, true, true);
  const moonEqu = Astronomy.Equator(Astronomy.Body.Moon, bestTime, obs, true, true);
  const sunHor = Astronomy.Horizon(bestTime, obs, sunEqu.ra, sunEqu.dec, 'normal');
  const moonHor = Astronomy.Horizon(bestTime, obs, moonEqu.ra, moonEqu.dec, 'normal');

  const rawAltitude = moonHor.altitude;
  const altitudeDeg = Math.round(rawAltitude);
  const arcl = Astronomy.AngleBetween(sunEqu.vec, moonEqu.vec);
  const rawElongation = arcl;
  const elongationDeg = Math.round(rawElongation);

  // 7. Orientation du limbe et inclinaison des cornes (Meeus / XEphem moon.c)
  const limb = calculateMoonLimbOrientation(bestTime, lat, lon);
  const crescentTiltDeg = Math.round(limb.zenithLimbAngleDeg);
  const crescentTiltStr = `${crescentTiltDeg}°`;

  // 8. Impact de l'atmosphère réelle en ligne (CAMS AOD, poussières sahariennes, visibilité)
  let atmosphericExtinctionNote: string | undefined = undefined;
  const aod = atmosphericContext?.aod550 ?? 0.15;
  const dust = atmosphericContext?.dustUgM3 ?? 0;
  const vis = atmosphericContext?.visibilityM ?? 25000;
  const atmosphereApplied = [
    atmosphericContext?.aod550,
    atmosphericContext?.dustUgM3,
    atmosphericContext?.visibilityM,
  ].some((v) => typeof v === 'number' && Number.isFinite(v));
  let odehV: number | null = null;

  // 9. Critère Odeh (2004) & Visibilité
  let isVisible = false;
  let criterionKey = 'not_new_crescent';
  let odehZone: 'A' | 'B' | 'C' | 'D' = 'D';
  const danjonPassed = arcl >= 7.0;

  if (!isBornBeforeSunset) {
    criterionKey = 'not_new_crescent';
    isVisible = false;
    odehZone = 'D';
  } else if (lagMinutes <= 0 || !isMoonAboveHorizonAtSunset) {
    criterionKey = 'moonset_before_sunset';
    isVisible = false;
    odehZone = 'D';
  } else if (!danjonPassed) {
    // Limite physique de Danjon : sous 7°, le croissant est interrompu par les cratères lunaires
    criterionKey = 'odeh_d';
    isVisible = false;
    odehZone = 'D';
  } else {
    const arcv = moonHor.altitude - sunHor.altitude;
    const distKm = moonEqu.dist * 149597870.7;
    const sdArcmin = (1737.4 / distKm) * (180 / Math.PI) * 60;
    const w = sdArcmin * (1 - Math.cos((arcl * Math.PI) / 180));
    const v = arcv - (7.1651 - 6.3226 * w + 0.7319 * Math.pow(w, 2) - 0.1018 * Math.pow(w, 3));
    odehV = v;
    let vPenalty = 0;
    if (aod > 0.35 || dust > 50 || vis < 10000) {
      vPenalty = (aod > 0.35 ? (aod - 0.35) * 2.2 : 0) + (dust > 50 ? (dust - 50) / 75 : 0);
      if (lang === 'ar') {
        atmosphericExtinctionNote = 'عوالق جوية أو غبار صحراوي قد يعيق الرصد بالعين المجردة';
      } else if (lang === 'en') {
        atmosphericExtinctionNote = 'Atmospheric haze or Saharan dust may impede horizon sighting';
      } else {
        atmosphericExtinctionNote = 'Brume sèche / poussières en suspension : visibilité à l’horizon atténuée';
      }
    }

    const effectiveV = v - vPenalty;

    if (moonHor.altitude <= 0 || effectiveV < -0.96) {
      criterionKey = 'odeh_d';
      isVisible = false;
      odehZone = 'D';
    } else if (effectiveV < 2.0) {
      criterionKey = 'odeh_c';
      isVisible = false;
      odehZone = 'C';
    } else if (effectiveV < 5.65) {
      criterionKey = 'odeh_b';
      isVisible = true;
      odehZone = 'B';
    } else {
      criterionKey = 'odeh_a';
      isVisible = true;
      odehZone = 'A';
    }
  }

  const titles: Record<string, string> = {
    fr: 'Nouveau croissant\u00A0?',
    ar: 'هلال أول الشهر؟',
    en: 'New crescent?',
  };

  const statusMap: Record<string, { visible: string; not_visible: string }> = {
    fr: { visible: 'Observation possible ce soir', not_visible: 'Observation improbable ce soir' },
    ar: { visible: 'رؤيته ممكنة هذا المساء', not_visible: 'رؤيته غير متوقعة هذا المساء' },
    en: { visible: 'Sighting possible this evening', not_visible: 'Sighting unlikely this evening' },
  };

  const criteriaMap: Record<string, Record<string, string>> = {
    fr: {
      not_new_crescent: 'Pas un nouveau croissant',
      moonset_before_sunset: 'La Lune se couche avant le Soleil',
      odeh_a: 'Zone A — visible à l’œil nu',
      odeh_b: 'Zone B — aide optique, possiblement à l’œil nu',
      odeh_c: 'Zone C — aide optique uniquement',
      odeh_d: 'Zone D — non visible',
    },
    ar: {
      not_new_crescent: 'ليس هلالاً جديداً',
      moonset_before_sunset: 'يغيب القمر قبل الشمس',
      odeh_a: 'النطاق أ — يُرى بالعين المجردة',
      odeh_b: 'النطاق ب — يُرى بأداة، وربما بالعين المجردة',
      odeh_c: 'النطاق ج — يُرى بأداة فقط',
      odeh_d: 'النطاق د — غير مرئي',
    },
    en: {
      not_new_crescent: 'Not a new crescent',
      moonset_before_sunset: 'Moon sets before Sun',
      odeh_a: 'Zone A — naked eye visible',
      odeh_b: 'Zone B — optical aid, possibly naked eye',
      odeh_c: 'Zone C — optical aid only',
      odeh_d: 'Zone D — not visible',
    },
  };

  const currentLang = (lang === 'ar' || lang === 'en') ? lang : 'fr';

  return {
    title: titles[currentLang] || titles.fr,
    isVisible,
    statusText: isVisible ? statusMap[currentLang].visible : statusMap[currentLang].not_visible,
    altitudeDeg,
    altitudeStr: `${altitudeDeg}°`,
    elongationDeg,
    elongationStr: `${elongationDeg}°`,
    lagMinutes,
    lagMinutesStr: `${lagMinutes} min`,
    criterionText: criteriaMap[currentLang][criterionKey] || criteriaMap[currentLang].not_new_crescent,
    criterionKey,
    isCrescentWindow,
    crescentTiltDeg,
    crescentTiltStr,
    atmosphericExtinctionNote,
    rawAltitude,
    rawElongation,
    rawLagMinutes,
    sunsetDate,
    moonsetDate,
    conjunctionDate,
    ageHours,
    isBornBeforeSunset,
    qDeg: limb.brightLimbAngleDeg,
    etaDeg: limb.parallacticAngleDeg,
    chiDeg: limb.zenithLimbAngleDeg,
    danjonPassed,
    odehZone,
    observerLat: lat,
    observerLon: lon,
    observerElevationM,
    atmosphereApplied,
    odehV,
  };
}

/**
 * Sainte Kaaba uniquement : coordonnées et altitude (277 m) unifiées depuis qiblaMath.
 * `kaabaAtmosphere` ne doit provenir QUE d'une météo récupérée pour La Mecque ;
 * sans elle, aucun ajustement atmosphérique n'est appliqué.
 */
export function calculateKaabaCrescentVisibility(
  date: Date = new Date(),
  lang: string = 'fr',
  kaabaAtmosphere?: CrescentAtmosphericContext
): CrescentVisibilityResult {
  return calculateCrescentVisibility(
    KAABA_LAT,
    KAABA_LNG,
    date,
    lang,
    kaabaAtmosphere,
    KAABA_ELEVATION
  );
}

/** Âge maximal (2 h) au-delà duquel la météo de La Mecque n'ajuste plus le verdict. */
export const KAABA_WEATHER_MAX_AGE_MS = 2 * 60 * 60 * 1000;

export type KaabaWeatherStatus = 'fresh' | 'stale' | 'unavailable';

export interface KaabaWeatherAssessment {
  status: KaabaWeatherStatus;
  ageMinutes: number | null;
  atmosphere?: CrescentAtmosphericContext;
}

/**
 * Évalue la fraîcheur d'une météo de La Mecque. Une météo absente, simulée ou non datée est
 * « indisponible » ; au-delà de 2 h elle est « périmée » : dans les deux cas, aucun ajustement.
 */
export function assessKaabaWeather(
  weather: {
    fetchedAt?: number;
    isSimulated?: boolean;
    aerosolOpticalDepth?: number;
    dustUgM3?: number;
    visibilityM?: number;
  } | null | undefined,
  nowMs: number = Date.now()
): KaabaWeatherAssessment {
  if (!weather || weather.isSimulated || typeof weather.fetchedAt !== 'number') {
    return { status: 'unavailable', ageMinutes: null };
  }
  const ageMs = Math.max(0, nowMs - weather.fetchedAt);
  const ageMinutes = Math.round(ageMs / 60000);
  if (ageMs > KAABA_WEATHER_MAX_AGE_MS) return { status: 'stale', ageMinutes };
  return {
    status: 'fresh',
    ageMinutes,
    atmosphere: {
      aod550: weather.aerosolOpticalDepth,
      dustUgM3: weather.dustUgM3,
      visibilityM: weather.visibilityM,
    },
  };
}

export interface CrescentReportTextParams {
  locationName: string;
  lat: number;
  lon: number;
  elevationM?: number;
  timezoneLabel?: string;
  offsetMinutes?: number;
  timeZone?: string;
  date: Date;
  hijriDay: number;
  hijriMonthName: string;
  hijriYear: number;
  result: CrescentVisibilityResult;
  lang?: string;
  /** 'kaaba' : rapport Kaaba uniquement (coordonnées/altitude/fuseau forcés, provenance, prudence). */
  mode?: 'local' | 'kaaba';
  /** Source météo réellement appliquée au calcul (Kaaba uniquement). */
  weatherSource?: 'makkah' | 'stale' | 'none';
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function formatUtcTime(d: Date | null): string {
  if (!d) return '--:--:--';
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
}

function formatLocalTime(d: Date | null, offsetMinutes: number = 0, timeZone?: string): string {
  if (!d) return '--:--:--';
  const offsetSeconds = utcOffsetSecondsAt(timeZone, d.getTime(), offsetMinutes * 60);
  const localDate = new Date(d.getTime() + offsetSeconds * 1000);
  return `${pad2(localDate.getUTCHours())}:${pad2(localDate.getUTCMinutes())}:${pad2(localDate.getUTCSeconds())}`;
}

function formatCoordinates(lat: number, lon: number): string {
  const latCard = lat >= 0 ? 'N' : 'S';
  const lonCard = lon >= 0 ? 'E' : 'O';
  const absLat = Math.abs(lat);
  const absLon = Math.abs(lon);
  const latDeg = Math.floor(absLat);
  const latMin = Math.floor((absLat - latDeg) * 60);
  const lonDeg = Math.floor(absLon);
  const lonMin = Math.floor((absLon - lonDeg) * 60);
  return `${latDeg}°${pad2(latMin)}' ${latCard}, ${lonDeg}°${pad2(lonMin)}' ${lonCard}`;
}

/**
 * Génère le texte intégral, rigoureux et structuré du rapport d'observation du Hilal.
 * En mode 'kaaba', le rapport ne contient que des données de la Sainte Kaaba.
 */
export function generateCrescentReportText(params: CrescentReportTextParams): string {
  if (params.mode !== 'kaaba') return buildReportText(params);

  const lang = params.lang === 'ar' || params.lang === 'en' ? params.lang : 'fr';
  const r = params.result;
  const hasWx = params.weatherSource === 'makkah' && r.atmosphereApplied;
  const caution = {
    fr: 'Prévision de modèle (critère d’Odeh), non une observation confirmée : la déclaration officielle du mois relève des autorités compétentes.',
    ar: 'تنبؤ نموذجي (معيار عودة) وليس رؤية مؤكدة؛ إعلان بداية الشهر من اختصاص الجهات الرسمية.',
    en: 'Model forecast (Odeh criterion), not a confirmed sighting: the official month declaration rests with the competent authorities.',
  }[lang];
  const isStale = params.weatherSource === 'stale';
  const atmo = {
    fr: hasWx ? 'Météo de La Mecque appliquée (pénalité aérosols/poussières/visibilité)' : isStale ? 'Météo de La Mecque trop ancienne (> 2 h) : aucun ajustement atmosphérique appliqué' : 'Météo de La Mecque indisponible : aucun ajustement atmosphérique appliqué',
    ar: hasWx ? 'طُبّقت أرصاد مكة المكرمة (أثر الهباء والغبار والرؤية)' : isStale ? 'أرصاد مكة المكرمة قديمة (> ساعتين): لم يُطبَّق أي تعديل جوي' : 'أرصاد مكة المكرمة غير متاحة: لم يُطبَّق أي تعديل جوي',
    en: hasWx ? 'Makkah weather applied (aerosol/dust/visibility penalty)' : isStale ? 'Makkah weather too old (> 2 h): no atmospheric adjustment applied' : 'Makkah weather unavailable: no atmospheric adjustment applied',
  }[lang];
  const headers = {
    fr: 'PROVENANCE & REPRODUCTIBILITÉ (Sainte Kaaba)',
    ar: 'المصدر وقابلية إعادة الحساب (الكعبة المشرفة)',
    en: 'PROVENANCE & REPRODUCIBILITY (Holy Kaaba)',
  }[lang];
  const labels = {
    fr: ['Site', 'Altitude', 'Instant de calcul (UTC)', 'Marge Odeh V', 'Atmosphère', 'Réserve'],
    ar: ['الموقع', 'الارتفاع', 'لحظة الحساب (UTC)', 'هامش عودة V', 'الغلاف الجوي', 'تنبيه'],
    en: ['Site', 'Elevation', 'Computation instant (UTC)', 'Odeh margin V', 'Atmosphere', 'Caveat'],
  }[lang];

  const base = buildReportText({
    ...params,
    lat: KAABA_LAT,
    lon: KAABA_LNG,
    elevationM: KAABA_ELEVATION,
    timeZone: 'Asia/Riyadh',
    timezoneLabel: 'UTC+3 (AST)',
    atmosphereText: atmo,
    cautionText: caution,
  });

  const provenance = [
    '',
    '────────────────────────────────────────',
    headers,
    `• ${labels[0]} : ${KAABA_LAT.toFixed(7)}, ${KAABA_LNG.toFixed(7)} (WGS84)`,
    `• ${labels[1]} : ${KAABA_ELEVATION} m`,
    `• ${labels[2]} : ${params.date.toISOString()}`,
    `• ${labels[3]} : ${r.odehV === null ? 'n/a' : r.odehV.toFixed(2)}`,
    `• ${labels[4]} : ${atmo}`,
    `• ${labels[5]} : ${caution}`,
  ].join('\n');

  return base + provenance;
}

function buildReportText(
  params: CrescentReportTextParams & { atmosphereText?: string; cautionText?: string }
): string {
  const {
    locationName,
    lat,
    lon,
    elevationM = 10,
    timezoneLabel = 'UTC+0',
    offsetMinutes = 0,
    timeZone,
    date,
    hijriDay,
    hijriMonthName,
    hijriYear,
    result,
    lang = 'fr',
    atmosphereText,
    cautionText,
  } = params;

  const coordsStr = formatCoordinates(lat, lon);
  const displayDate = timeZone ? date : new Date(date.getTime() + offsetMinutes * 60000);
  const dateStr = displayDate.toLocaleDateString(lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timeZone ?? 'UTC',
  });

  const conjUtc = formatUtcTime(result.conjunctionDate);
  const conjLocal = formatLocalTime(result.conjunctionDate, offsetMinutes, timeZone);
  const sunsetUtc = formatUtcTime(result.sunsetDate);
  const sunsetLocal = formatLocalTime(result.sunsetDate, offsetMinutes, timeZone);
  const moonsetUtc = formatUtcTime(result.moonsetDate);
  const moonsetLocal = formatLocalTime(result.moonsetDate, offsetMinutes, timeZone);

  const rawAltStr = result.rawAltitude.toFixed(2);
  const rawElongStr = result.rawElongation.toFixed(2);
  const rawLagStr = result.rawLagMinutes.toFixed(1);

  const kbLang = lang === 'ar' || lang === 'en' ? lang : 'fr';
  const kaabaVerdictTable = {
    fr: {
      no: 'Selon le modèle, la conjonction n’a pas eu lieu avant le coucher du Soleil à La Mecque : pas de nouveau croissant attendu ce soir.',
      set: 'Selon le modèle, la Lune se couche avant le Soleil à La Mecque : observation non attendue ce soir.',
      yes: 'Selon le modèle d’Odeh, une observation est possible à La Mecque ; ce n’est pas une confirmation de visibilité effective.',
      none: 'Selon le modèle d’Odeh, l’observation n’est pas attendue à La Mecque (marge insuffisante).',
    },
    ar: {
      no: 'وفق النموذج لم يقع الاقتران قبل غروب الشمس في مكة المكرمة: لا يُتوقع هلال جديد هذا المساء.',
      set: 'وفق النموذج يغيب القمر قبل الشمس في مكة المكرمة: لا يُتوقع رصده هذا المساء.',
      yes: 'وفق نموذج عودة، الرؤية ممكنة في مكة المكرمة، وهذا ليس تأكيداً لرؤية فعلية.',
      none: 'وفق نموذج عودة، لا يُتوقع رصد الهلال في مكة المكرمة (هامش غير كافٍ).',
    },
    en: {
      no: 'Per the model, conjunction did not occur before sunset at Makkah: no new crescent expected this evening.',
      set: 'Per the model, the Moon sets before the Sun at Makkah: sighting not expected this evening.',
      yes: 'Per the Odeh model, a sighting is possible at Makkah; this is not confirmation of an actual sighting.',
      none: 'Per the Odeh model, a sighting is not expected at Makkah (insufficient margin).',
    },
  }[kbLang];
  const kaabaVerdict = result.criterionKey === 'not_new_crescent'
    ? kaabaVerdictTable.no
    : result.criterionKey === 'moonset_before_sunset'
    ? kaabaVerdictTable.set
    : result.isVisible
    ? kaabaVerdictTable.yes
    : kaabaVerdictTable.none;
  const atmoLine = (fallback: string) =>
    atmosphereText
      ? atmosphereText + (result.atmosphericExtinctionNote ? ` — ${result.atmosphericExtinctionNote}` : '')
      : result.atmosphericExtinctionNote || fallback;

  if (lang === 'ar') {
    const ageDesc = result.isBornBeforeSunset
      ? `وُلد الهلال قبل الغروب بـ ${Math.floor(result.ageHours)} س و ${Math.round((result.ageHours % 1) * 60)} د`
      : `لم يولد الهلال بعد (الاقتران بعد الغروب بـ ${Math.round(Math.abs(result.ageHours) * 60)} دقيقة)`;

    const verdictCanonique = result.criterionKey === 'not_new_crescent'
      ? 'استحالة الرؤية لعدم حدوث الاقتران المركزي قبل غروب الشمس. إكمال عدة الشهر ثلاثين يوماً وفقاً للضوابط الشرعية وتقويم أم القرى.'
      : result.criterionKey === 'moonset_before_sunset'
      ? 'استحالة الرؤية لغروب القمر قبل الشمس، بالرغم من ولادته الفلكية. إكمال عدة الشهر ثلاثين يوماً استناداً إلى هدي النبي ﷺ.'
      : result.isVisible
      ? 'إمكانية ثبوت الرؤية وفقاً لمعايير الفلك الشرعي (معيار عودة).'
      : 'الرؤية غير ممكنة لعدم استيفاء الشروط الفيزيائية والارتفاع الكافي.';

    return `﷽
تقرير رصد وتتبع هلال الشهر الهجري (تحري الرؤية)
مرصد والعصر الفلكي (Wal-Asr)
────────────────────────────────────────

📍 محطة الرصد والإحداثيات
• الموقع: ${locationName}
• الإحداثيات: ${coordsStr} (الارتفاع: ${elevationM}م)
• النطاق الزمني: ${timezoneLabel}

📅 التقويم الشرعي (مساء 29)
• التاريخ الميلادي: ${dateStr}
• التاريخ الهجري: ${hijriDay} ${hijriMonthName} ${hijriYear} هـ

⚡ الاقتران المركزي (ولادة الهلال)
• التوقيت العالمي (UTC): ${conjUtc} UTC
• التوقيت المحلي للمحطة: ${conjLocal}
• حالة الهلال عند الغروب: ${ageDesc}

🌇 أرصاد وقت الغروب (المغرب)
• غروب الشمس: ${sunsetLocal} (${sunsetUtc} UTC)
• غروب القمر: ${moonsetLocal} (${moonsetUtc} UTC)
• مكث الهلال بعد الغروب: ${result.lagMinutesStr} (الدقيق: ${rawLagStr} دقيقة)
• ارتفاع القمر عند الغروب: ${result.altitudeStr} (الحقيقي: ${rawAltStr}°)
• الاستطالة الزاوية عن الشمس: ${result.elongationStr} (الحقيقية: ${rawElongStr}°)
• ميلان قرني الهلال (Meeus/XEphem): ${result.crescentTiltStr} (χ = ${result.chiDeg.toFixed(1)}°)

🔬 التحليل الفيزيائي والظروف الجوية
• حد دانجون الفيزيائي (1932): ${result.danjonPassed ? 'محقق (≥ 7°)' : `غير محقق (${rawElongStr}° < 7.00° — انقطاع حافة الهلال)`}
• معيار عودة (2004): النطاق ${result.odehZone}
• الغلاف الجوي: ${atmoLine('ظروف رصد قياسية مستقرة')}

⚖ الحكم الفلكي والشرعي
• المعيار المعتمد: ${result.criterionText}
• حالة الرؤية: ${result.statusText}
• الخلاصة الفقهية: ${cautionText ? kaabaVerdict : verdictCanonique}

────────────────────────────────────────
✦ تم الاستخراج بدقة عبر تطبيق والعصر (Wal-Asr)
✦ محركات الحساب: astronomy-engine · astronomyPhysics (Bennett 1982, Meeus ch. 48, XEphem moon.c)`;
  }

  if (lang === 'en') {
    const ageDesc = result.isBornBeforeSunset
      ? `Crescent born ${Math.floor(result.ageHours)}h ${Math.round((result.ageHours % 1) * 60)}m before sunset`
      : `Not born yet (conjunction occurs ${Math.round(Math.abs(result.ageHours) * 60)}m after sunset)`;

    const verdictCanonique = result.criterionKey === 'not_new_crescent'
      ? 'Sighting is impossible: geocentric conjunction occurs after sunset. Current month completes 30 days.'
      : result.criterionKey === 'moonset_before_sunset'
      ? 'Sighting is physically impossible: moon sets before sun. Current month completes 30 days.'
      : result.isVisible
      ? 'Sighting is possible according to Islamic astronomical criteria (Odeh model).'
      : 'Sighting is impossible due to insufficient altitude and elongation.';

    return `﷽
CRESCENT VISIBILITY OBSERVATION REPORT (HILAL)
Wal-Asr Celestial Observatory
────────────────────────────────────────

📍 OBSERVATION STATION & COORDINATES
• Location: ${locationName}
• Coordinates: ${coordsStr} (Elev. ${elevationM}m)
• Timezone: ${timezoneLabel}

📅 CALENDAR (EVENING OF 29TH)
• Civil Date: ${dateStr}
• Hijri Date: ${hijriDay} ${hijriMonthName} ${hijriYear} AH

⚡ GEOCENTRIC CONJUNCTION (NEW MOON)
• Universal Time (UTC): ${conjUtc} UTC
• Station Local Time: ${conjLocal}
• Moon Status at Sunset: ${ageDesc}

🌇 TWILIGHT EPHEMERIS (MAGHRIB)
• Sunset Time: ${sunsetLocal} (${sunsetUtc} UTC)
• Moonset Time: ${moonsetLocal} (${moonsetUtc} UTC)
• Moon Lag after Sunset: ${result.lagMinutesStr} (Exact: ${rawLagStr} min)
• Moon Altitude at Sunset: ${result.altitudeStr} (Exact: ${rawAltStr}°)
• Elongation from Sun (ARCL): ${result.elongationStr} (Exact: ${rawElongStr}°)
• Cusp Tilt (Meeus/XEphem): ${result.crescentTiltStr} (χ = ${result.chiDeg.toFixed(1)}°)

🔬 PHYSICAL ANALYSIS & MODEL
• Danjon Physical Limit (1932): ${result.danjonPassed ? 'Passed (≥ 7°)' : `Failed (${rawElongStr}° < 7.00° — cusp discontinuity)`}
• Odeh Visibility Model (2004): Zone ${result.odehZone}
• Atmosphere: ${atmoLine('Standard clear sky conditions')}

⚖ CANONICAL VERDICT (FIQH AL-FALAK)
• Official Criterion: ${result.criterionText}
• Sighting Status: ${result.statusText}
• Jurisprudential Verdict: ${cautionText ? kaabaVerdict : verdictCanonique}

────────────────────────────────────────
✦ Generated by Wal-Asr Astronomical Observatory
✦ Engines: astronomy-engine · astronomyPhysics (Bennett 1982, Meeus ch. 48, XEphem moon.c)`;
  }

  // Version Française (par défaut)
  const ageDesc = result.isBornBeforeSunset
    ? `Lune née ${Math.floor(result.ageHours)}h ${Math.round((result.ageHours % 1) * 60)}mn avant le coucher du Soleil`
    : `Lune pas encore née (conjonction ${Math.round(Math.abs(result.ageHours) * 60)} mn après le coucher du Soleil)`;

  const verdictCanonique = result.criterionKey === 'not_new_crescent'
    ? 'Impossibilité astronomique et canonique absolue : la conjonction n’a pas eu lieu avant le coucher du Soleil. Le mois comptera 30 jours conformément à la règle d’Oumm al-Qura.'
    : result.criterionKey === 'moonset_before_sunset'
    ? 'Impossibilité optique absolue : la Lune se couche avant le Soleil et se trouve sous l’horizon au crépuscule. Le mois comptera 30 jours conformément à la Sunnah (إكمال العدة).'
    : result.isVisible
    ? 'Observation optiquement possible selon les critères astronomiques (modèle d’Odeh).'
    : 'Observation impossible par manque de hauteur et d’élongation crépusculaire.';

  return `﷽
RAPPORT D'OBSERVATION DU CROISSANT (HILAL)
Observatoire Astronomique Wal-Asr
────────────────────────────────────────

📍 LIEU D'OBSERVATION & COORDONNÉES
• Station : ${locationName}
• Position : ${coordsStr} (Alt. ${elevationM}m)
• Fuseau horaire : ${timezoneLabel}

📅 CALENDRIER DU 29e JOUR
• Date civile : ${dateStr}
• Date hégirienne : ${hijriDay} ${hijriMonthName} ${hijriYear} H

⚡ ÉVÉNEMENT ASTRONOMIQUE PIVOT (CONJONCTION)
• Instant universel (UTC) : ${conjUtc} UTC
• Heure locale de la station : ${conjLocal}
• Statut de la Lune au Maghrib : ${ageDesc}

🌇 ÉPHÉMÉRIDES DU CRÉPUSCULE (MAGHRIB)
• Coucher du Soleil : ${sunsetLocal} (${sunsetUtc} UTC)
• Coucher de la Lune : ${moonsetLocal} (${moonsetUtc} UTC)
• Retard sur le Soleil (Lag) : ${result.lagMinutesStr} (Calculé : ${rawLagStr} min)
• Hauteur de la Lune (h) : ${result.altitudeStr} (Topocentrique : ${rawAltStr}°)
• Élongation solaire (ARCL) : ${result.elongationStr} (Géocentrique : ${rawElongStr}°)
• Inclinaison des cornes (Meeus/XEphem) : ${result.crescentTiltStr} (Limbe zénithal χ = ${result.chiDeg.toFixed(1)}°)

🔬 ANALYSE PHYSIQUE & MODÈLE D'ODEH
• Limite physique de Danjon (1932) : ${result.danjonPassed ? 'Respectée (≥ 7°)' : `Non respectée (${rawElongStr}° < 7.00° — croissant rompu)`}
• Modèle de visibilité d'Odeh (2004) : Zone ${result.odehZone}
• Atmosphère réelle : ${atmoLine('Conditions crépusculaires de référence (visibilité 25 km)')}

⚖ VERDICT CANONIQUE (FIQH AL-FALAK)
• Critère officiel : ${result.criterionText}
• Statut de visibilité : ${result.statusText}
• Conclusion jurisprudentielle : ${cautionText ? kaabaVerdict : verdictCanonique}

────────────────────────────────────────
✦ Observatoire Astronomique Wal-Asr (العَصْر)
✦ Moteurs de calcul : astronomy-engine · astronomyPhysics (Bennett 1982, Meeus ch. 48, XEphem moon.c)`;
}
