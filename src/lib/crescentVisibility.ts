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
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);

  // 1. Prochain coucher du soleil
  let sunsetEv = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, date, 1.2);
  if (!sunsetEv) {
    sunsetEv = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, startOfDay, 1.2);
  }
  const sunsetDate = sunsetEv ? sunsetEv.date : date;

  // 2. Âge de la Lune au coucher du soleil (jours depuis la dernière nouvelle lune)
  const prevNewMoon = Astronomy.SearchMoonQuarter(new Date(sunsetDate.getTime() - 32 * 86400000));
  let lastNewMoonDate = sunsetDate;
  let q = prevNewMoon;
  while (q && q.time.date < sunsetDate) {
    if (q.quarter === 0) lastNewMoonDate = q.time.date;
    q = Astronomy.NextMoonQuarter(q);
  }
  const ageDays = (sunsetDate.getTime() - lastNewMoonDate.getTime()) / 86400000;
  const isCrescentWindow = ageDays <= 3.0;

  // 3. Coucher de la lune après le coucher du soleil -> lag en minutes
  const moonsetEv = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, -1, sunsetDate, 1.2);
  const moonsetDate = moonsetEv ? moonsetEv.date : null;

  let lagMinutes = 0;
  let bestTime = sunsetDate;
  if (moonsetDate) {
    lagMinutes = Math.round((moonsetDate.getTime() - sunsetDate.getTime()) / 60000);
    bestTime = new Date(sunsetDate.getTime() + (4 / 9) * (moonsetDate.getTime() - sunsetDate.getTime()));
  }

  // 4. Géométrie topocentrique au "Best Time" de Yallop
  const sunEqu = Astronomy.Equator(Astronomy.Body.Sun, bestTime, obs, true, true);
  const moonEqu = Astronomy.Equator(Astronomy.Body.Moon, bestTime, obs, true, true);
  const sunHor = Astronomy.Horizon(bestTime, obs, sunEqu.ra, sunEqu.dec, 'normal');
  const moonHor = Astronomy.Horizon(bestTime, obs, moonEqu.ra, moonEqu.dec, 'normal');

  const altitudeDeg = Math.round(moonHor.altitude);
  const arcl = Astronomy.AngleBetween(sunEqu.vec, moonEqu.vec);
  const elongationDeg = Math.round(arcl);

  // 5. Orientation du limbe et inclinaison des cornes (Meeus / XEphem moon.c)
  const limb = calculateMoonLimbOrientation(bestTime, lat, lon);
  const crescentTiltDeg = Math.round(limb.zenithLimbAngleDeg);
  const crescentTiltStr = `${crescentTiltDeg}°`;

  // 6. Impact de l'atmosphère réelle en ligne (CAMS AOD, poussières sahariennes, visibilité)
  let atmosphericExtinctionNote: string | undefined = undefined;
  const aod = atmosphericContext?.aod550 ?? 0.15;
  const dust = atmosphericContext?.dustUgM3 ?? 0;
  const vis = atmosphericContext?.visibilityM ?? 25000;

  // 7. Critère Odeh (2004) & Visibilité
  let isVisible = false;
  let criterionKey = 'not_new_crescent';

  if (lagMinutes <= 0) {
    criterionKey = 'moonset_before_sunset';
    isVisible = false;
  } else if (!isCrescentWindow) {
    criterionKey = 'not_new_crescent';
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
