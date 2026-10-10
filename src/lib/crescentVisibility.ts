import * as Astronomy from 'astronomy-engine';
import { calculateMoonLimbOrientation } from './astronomyPhysics';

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
  isCrescentWindow: boolean;
  crescentTiltDeg: number;
  crescentTiltStr: string;
  atmosphericExtinctionNote?: string;
}

export function calculateCrescentVisibility(
  lat: number,
  lon: number,
  date: Date = new Date(),
  lang: string = 'fr',
  atmosphericContext?: { aod550?: number; visibilityM?: number; dustUgM3?: number }
): CrescentVisibilityResult {
  const obs = new Astronomy.Observer(lat, lon, 10);

  // 1. Coucher du soleil du jour civil d'observation (29e jour hégirien)
  const localMidday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  let sunsetEv = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, localMidday, 1.0);
  if (!sunsetEv) {
    sunsetEv = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, date, 1.2);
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
    : 0;
  const ageDays = ageHours / 24;
  const isCrescentWindow = isBornBeforeSunset && ageDays <= 3.0;

  // 3. Hauteur de la Lune au coucher du soleil
  const sunEquSunset = Astronomy.Equator(Astronomy.Body.Sun, sunsetDate, obs, true, true);
  const moonEquSunset = Astronomy.Equator(Astronomy.Body.Moon, sunsetDate, obs, true, true);
  const moonHorSunset = Astronomy.Horizon(sunsetDate, obs, moonEquSunset.ra, moonEquSunset.dec, 'normal');

  // Horizon standard : -50' (-0.8333°) tenant compte de la réfraction moyenne (34') et du demi-diamètre (16')
  const isMoonAboveHorizonAtSunset = moonHorSunset.altitude > -0.8333;

  // 4. Coucher de la lune et décalage (lag) en minutes
  let moonsetDate: Date | null = null;
  let lagMinutes = 0;

  if (isMoonAboveHorizonAtSunset) {
    // La Lune est au-dessus de l'horizon au coucher : elle se couche APRÈS le Soleil (recherche en avant)
    const nextMoonset = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, -1, sunsetDate, 1.0);
    moonsetDate = nextMoonset ? nextMoonset.date : null;
    lagMinutes = moonsetDate ? Math.round((moonsetDate.getTime() - sunsetDate.getTime()) / 60000) : 0;
  } else {
    // La Lune est sous l'horizon au coucher : elle s'est couchée AVANT le Soleil (recherche en arrière)
    const prevMoonset = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, -1, sunsetDate, -1.0);
    moonsetDate = prevMoonset ? prevMoonset.date : null;
    lagMinutes = moonsetDate ? Math.round((moonsetDate.getTime() - sunsetDate.getTime()) / 60000) : 0;
    if (lagMinutes > 0) lagMinutes = -Math.abs(lagMinutes);
    if (lagMinutes === 0) lagMinutes = -1;
  }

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

  const altitudeDeg = Math.round(moonHor.altitude);
  const arcl = Astronomy.AngleBetween(sunEqu.vec, moonEqu.vec);
  const elongationDeg = Math.round(arcl);

  // 7. Orientation du limbe et inclinaison des cornes (Meeus / XEphem moon.c)
  const limb = calculateMoonLimbOrientation(bestTime, lat, lon);
  const crescentTiltDeg = Math.round(limb.zenithLimbAngleDeg);
  const crescentTiltStr = `${crescentTiltDeg}°`;

  // 8. Impact de l'atmosphère réelle en ligne (CAMS AOD, poussières sahariennes, visibilité)
  let atmosphericExtinctionNote: string | undefined = undefined;
  const aod = atmosphericContext?.aod550 ?? 0.15;
  const dust = atmosphericContext?.dustUgM3 ?? 0;
  const vis = atmosphericContext?.visibilityM ?? 25000;

  // 9. Critère Odeh (2004) & Visibilité
  let isVisible = false;
  let criterionKey = 'not_new_crescent';

  if (!isBornBeforeSunset) {
    criterionKey = 'not_new_crescent';
    isVisible = false;
  } else if (lagMinutes <= 0 || !isMoonAboveHorizonAtSunset) {
    criterionKey = 'moonset_before_sunset';
    isVisible = false;
  } else if (arcl < 7.0) {
    // Limite physique de Danjon : sous 7°, le croissant est interrompu par les cratères lunaires
    criterionKey = 'odeh_d';
    isVisible = false;
  } else {
    const arcv = moonHor.altitude - sunHor.altitude;
    const distKm = moonEqu.dist * 149597870.7;
    const sdArcmin = (1737.4 / distKm) * (180 / Math.PI) * 60;
    const w = sdArcmin * (1 - Math.cos((arcl * Math.PI) / 180));
    const v = arcv - (7.1651 - 6.3226 * w + 0.7319 * Math.pow(w, 2) - 0.1018 * Math.pow(w, 3));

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
    } else if (effectiveV < 2.0) {
      criterionKey = 'odeh_c';
      isVisible = false;
    } else if (effectiveV < 5.65) {
      criterionKey = 'odeh_b';
      isVisible = true;
    } else {
      criterionKey = 'odeh_a';
      isVisible = true;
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
    isCrescentWindow,
    crescentTiltDeg,
    crescentTiltStr,
    atmosphericExtinctionNote,
  };
}
