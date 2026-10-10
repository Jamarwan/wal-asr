/**
 * run-astronomy-audit.ts
 *
 * Moteur d'audit scientifique et astrophysique pour Wal-Asr.
 * Skill : walasr-astronomy-audit
 *
 * Exécute 24 bancs d'épreuve numériques, benchmarke la précision par rapport à astronomy-engine
 * et aux références de mécanique céleste (VSOP87, ELP2000-82B, Bennett 1982, Meeus, KACST),
 * et génère automatiquement le rapport d'audit Markdown complet.
 *
 * Usage :
 *   npx tsx --tsconfig scripts/audit/tsconfig.json .agents/skills/walasr-astronomy-audit/scripts/run-astronomy-audit.ts [--report] [--json]
 */

import * as fs from 'fs';
import * as path from 'path';
import * as Astronomy from 'astronomy-engine';

// Imports des modules coeur de Wal-Asr
import Coordinates from '../../../../src/lib/adhan/Coordinates';
import CalculationMethod from '../../../../src/lib/adhan/CalculationMethod';
import CalculationParameters from '../../../../src/lib/adhan/CalculationParameters';
import PrayerTimes from '../../../../src/lib/adhan/PrayerTimes';
import SunnahTimes from '../../../../src/lib/adhan/SunnahTimes';
import qibla from '../../../../src/lib/adhan/Qibla';
import { PolarCircleResolution } from '../../../../src/lib/adhan/PolarCircleResolution';
import HighLatitudeRule from '../../../../src/lib/adhan/HighLatitudeRule';
import { getPrayerTimesForLocation } from '../../../../src/lib/prayerService';
import {
  calculateAtmosphericRefraction,
  getAtmosphericRefraction,
  getApparentAltitude,
  getTrueAltitude,
  calculateOpticalAirmass,
  calculateHorizonDip,
  calculateAtmosphericExtinction,
  parallacticAngleDeg,
  calculateMoonLimbOrientation,
  calculateMagneticDeclination,
  calculatePhysicalVisibilityMeters,
  DEFAULT_ATMOSPHERE,
} from '../../../../src/lib/astronomyPhysics';
import { calculateEphemeris, isSunUp } from '../../../../src/lib/ephemeris';
import { calculateCrescentVisibility } from '../../../../src/lib/crescentVisibility';
import {
  checkMeccaUmmAlQuraCriterion,
  getAstronomicalHijriDate,
  MECCA_COORDINATES,
} from '../../../../src/lib/hijriUmmAlQura';
import { computeTaamudData } from '../../../../src/lib/taamudService';
import { calculateTides } from '../../../../src/lib/tidesService';
import {
  KAABA_LAT,
  KAABA_LNG,
  KAABA_ELEVATION,
  KAABA_COORDINATES,
  qiblaBearingFrom,
  distanceToKaabaKm,
} from '../../../../src/lib/compass/qiblaMath';
import { computeSkyBodies } from '../../../../src/lib/skyBodies';
import { computeCelestialSky } from '../../../../src/lib/celestialService';

export interface AuditCheck {
  module: string;
  id: string;
  title: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  summary: string;
  measuredValue?: number | string;
  expectedValue?: number | string;
  tolerance?: number | string;
}

export async function runAstronomyAudit(options: { generateReport?: boolean; jsonOutput?: boolean } = {}) {
  const auditChecks: AuditCheck[] = [];

  function recordCheck(
    module: string,
    id: string,
    title: string,
    status: 'PASS' | 'WARN' | 'FAIL',
    summary: string,
    measured?: number | string,
    expected?: number | string,
    tolerance?: number | string
  ) {
    const item: AuditCheck = {
      module,
      id,
      title,
      status,
      summary,
      measuredValue: measured,
      expectedValue: expected,
      tolerance,
    };
    auditChecks.push(item);
    const symbol = status === 'PASS' ? '✓ [PASS]' : status === 'WARN' ? '⚠ [WARN]' : '✗ [FAIL]';
    console.log(`${symbol} [${module}] ${id}: ${title} — ${summary}`);
  }

  console.log('================================================================');
  console.log('       AUDIT ASTRONOMIQUE EXHAUSTIF DU MOTEUR WAL-ASR           ');
  console.log('================================================================');

  // ---------------------------------------------------------------------------
  // 1. AUDIT ADHAN & CALCULS SOLAIRES / HORAIRES CANONIQUES
  // ---------------------------------------------------------------------------
  console.log('\n--- 1. Audit Adhan & Calculs Solaires / Horaires Canoniques ---');

  const testCities = [
    { name: 'Dakar', lat: 14.6937, lon: -17.4441, elevation: 22 },
    { name: 'La Mecque (Kaaba)', lat: KAABA_LAT, lon: KAABA_LNG, elevation: KAABA_ELEVATION },
    { name: 'Médine', lat: 24.4672, lon: 39.6112, elevation: 608 },
    { name: 'Le Caire', lat: 30.0444, lon: 31.2357, elevation: 23 },
    { name: 'Paris', lat: 48.8566, lon: 2.3522, elevation: 35 },
    { name: 'Londres', lat: 51.5074, lon: -0.1278, elevation: 11 },
    { name: 'New York', lat: 40.7128, lon: -74.006, elevation: 10 },
    { name: 'Tokyo', lat: 35.6762, lon: 139.6503, elevation: 40 },
    { name: 'Sydney', lat: -33.8688, lon: 151.2093, elevation: 19 },
    { name: 'Reykjavik (Haute latitude)', lat: 64.1466, lon: -21.9426, elevation: 15 },
    { name: 'Tromsø (Haute latitude)', lat: 69.6492, lon: 18.9553, elevation: 20 },
  ];

  const testDates = [
    new Date(2026, 2, 20, 12, 0, 0), // Équinoxe de printemps
    new Date(2026, 5, 21, 12, 0, 0), // Solstice d'été
    new Date(2026, 8, 22, 12, 0, 0), // Équinoxe d'automne
    new Date(2026, 11, 21, 12, 0, 0), // Solstice d'hiver
    new Date(2026, 9, 9, 12, 0, 0),  // Date courante de test
  ];

  let maxSunriseDevDeg = 0;
  let maxSunsetDevDeg = 0;
  let maxDhuhrTransitDiffMin = 0;

  for (const city of testCities.slice(0, 9)) {
    for (const d of testDates) {
      const coords = new Coordinates(city.lat, city.lon);
      const params = CalculationMethod.MuslimWorldLeague();
      const pt = new PrayerTimes(coords, d, params);

      const obs = new Astronomy.Observer(city.lat, city.lon, 0);

      // Sunrise géométrique sans atmosphère (-50')
      const sunSunriseEqu = Astronomy.Equator(Astronomy.Body.Sun, pt.sunrise, obs, true, true);
      const sunSunriseHor = Astronomy.Horizon(pt.sunrise, obs, sunSunriseEqu.ra, sunSunriseEqu.dec, undefined);
      const devSunrise = Math.abs(sunSunriseHor.altitude - (-50 / 60));
      if (devSunrise > maxSunriseDevDeg) maxSunriseDevDeg = devSunrise;

      // Sunset géométrique sans atmosphère (-50')
      const sunMaghribEqu = Astronomy.Equator(Astronomy.Body.Sun, pt.maghrib, obs, true, true);
      const sunMaghribHor = Astronomy.Horizon(pt.maghrib, obs, sunMaghribEqu.ra, sunMaghribEqu.dec, undefined);
      const devSunset = Math.abs(sunMaghribHor.altitude - (-50 / 60));
      if (devSunset > maxSunsetDevDeg) maxSunsetDevDeg = devSunset;

      // Dhuhr vs transit méridien (zawal avec sécurité +1 min)
      const transitEv = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0.0, new Date(pt.dhuhr.getTime() - 6 * 3600000), +1);
      if (transitEv) {
        const diffMin = (pt.dhuhr.getTime() - transitEv.time.date.getTime()) / 60000;
        const pureDiff = Math.abs(diffMin - 1.0);
        if (pureDiff > maxDhuhrTransitDiffMin) maxDhuhrTransitDiffMin = pureDiff;
      }
    }
  }

  recordCheck(
    'Adhan',
    'ADH-01',
    'Hauteur géométrique du Soleil au lever (Chourouq)',
    maxSunriseDevDeg <= 0.35 ? 'PASS' : 'WARN',
    `Écart max avec la hauteur standard (-0.8333°) : ${maxSunriseDevDeg.toFixed(3)}° (tolérance 0.35°)`,
    maxSunriseDevDeg,
    0.8333,
    0.35
  );

  recordCheck(
    'Adhan',
    'ADH-02',
    'Hauteur géométrique du Soleil au coucher (Maghrib)',
    maxSunsetDevDeg <= 0.35 ? 'PASS' : 'WARN',
    `Écart max avec la hauteur standard (-0.8333°) : ${maxSunsetDevDeg.toFixed(3)}° (tolérance 0.35°)`,
    maxSunsetDevDeg,
    0.8333,
    0.35
  );

  recordCheck(
    'Adhan',
    'ADH-03',
    'Midi solaire / Zawal pour Dhuhr vs transit méridien',
    maxDhuhrTransitDiffMin <= 1.5 ? 'PASS' : 'WARN',
    `Écart max entre Dhuhr (avec sécurité +1 min) et le transit vrai : ${maxDhuhrTransitDiffMin.toFixed(2)} min (tolérance 1.5 min)`,
    maxDhuhrTransitDiffMin,
    0,
    1.5
  );

  // Règle de l'Asr : Shafi (ombre=1x) vs Hanafi (ombre=2x)
  let asrShafiConsistent = true;
  let asrHanafiConsistent = true;
  for (const city of testCities.slice(0, 5)) {
    const coords = new Coordinates(city.lat, city.lon);
    const d = testDates[0];
    const ptShafi = new PrayerTimes(coords, d, CalculationMethod.MuslimWorldLeague());
    const paramsHanafi = CalculationMethod.MuslimWorldLeague();
    paramsHanafi.madhab = 'hanafi';
    const ptHanafi = new PrayerTimes(coords, d, paramsHanafi);

    if (ptHanafi.asr.getTime() <= ptShafi.asr.getTime()) asrHanafiConsistent = false;
    if (ptShafi.asr.getTime() <= ptShafi.dhuhr.getTime() || ptShafi.asr.getTime() >= ptShafi.maghrib.getTime()) {
      asrShafiConsistent = false;
    }
  }

  recordCheck(
    'Adhan',
    'ADH-04',
    'Cohérence de l\'ombre de l\'Asr (Shafi vs Hanafi)',
    asrShafiConsistent && asrHanafiConsistent ? 'PASS' : 'FAIL',
    asrShafiConsistent && asrHanafiConsistent
      ? 'Asr Shafi (ombre=1x) et Asr Hanafi (ombre=2x) strictement ordonnés et cohérents'
      : 'Incohérence détectée dans le calcul des ombres de l\'Asr'
  );

  // Haute latitude & cercle polaire (Tromsø)
  let polarTromsoOk = true;
  try {
    const coordsTromso = new Coordinates(69.6492, 18.9553);
    const summerDate = new Date(2026, 5, 21, 12, 0, 0);
    const winterDate = new Date(2026, 11, 21, 12, 0, 0);

    const paramsAqrab = CalculationMethod.MuslimWorldLeague();
    paramsAqrab.polarCircleResolution = PolarCircleResolution.AqrabBalad;
    paramsAqrab.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;

    const ptSummer = new PrayerTimes(coordsTromso, summerDate, paramsAqrab);
    const ptWinter = new PrayerTimes(coordsTromso, winterDate, paramsAqrab);

    if (isNaN(ptSummer.fajr.getTime()) || isNaN(ptSummer.dhuhr.getTime()) || isNaN(ptSummer.maghrib.getTime())) {
      polarTromsoOk = false;
    }
    if (isNaN(ptWinter.fajr.getTime()) || isNaN(ptWinter.dhuhr.getTime()) || isNaN(ptWinter.maghrib.getTime())) {
      polarTromsoOk = false;
    }
  } catch {
    polarTromsoOk = false;
  }

  recordCheck(
    'Adhan',
    'ADH-05',
    'Résolution du cercle polaire (Soleil de minuit & Nuit polaire)',
    polarTromsoOk ? 'PASS' : 'FAIL',
    polarTromsoOk
      ? 'AqrabBalad résout valablement le soleil de minuit et la nuit polaire sans NaN'
      : 'Échec de résolution lors des solstices en zone polaire'
  );

  // Horaires sunnah nocturnes
  const sunnahTest = new SunnahTimes(new PrayerTimes(new Coordinates(14.69, -17.44), testDates[0], CalculationMethod.MuslimWorldLeague()));
  const middleMs = sunnahTest.middleOfTheNight.getTime();
  const lastThirdMs = sunnahTest.lastThirdOfTheNight.getTime();
  const sunnahOk = middleMs < lastThirdMs;

  recordCheck(
    'Adhan',
    'ADH-06',
    'Horaires sunnah de la nuit (Milieu de la nuit < Dernier tiers)',
    sunnahOk ? 'PASS' : 'FAIL',
    `Milieu de la nuit (${sunnahTest.middleOfTheNight.toISOString().slice(11, 16)}) et Dernier tiers (${sunnahTest.lastThirdOfTheNight.toISOString().slice(11, 16)}) ordonnés chronologiquement`
  );

  // ---------------------------------------------------------------------------
  // 2. AUDIT DE LA PHYSIQUE ATMOSPHÉRIQUE (astronomyPhysics.ts)
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Audit de la Physique Atmosphérique (astronomyPhysics.ts) ---');

  const rHorizon = getAtmosphericRefraction(0, 1013.25, 15);
  const rZenith = getAtmosphericRefraction(90, 1013.25, 15);
  const rMinus35 = getAtmosphericRefraction(-3.5, 1013.25, 15);
  const rMinus5 = getAtmosphericRefraction(-5, 1013.25, 15);

  const rHorizonOk = rHorizon >= 33.0 && rHorizon <= 36.0;
  const rZenithOk = rZenith >= 0.0 && rZenith <= 0.01;
  const rAttenOk = rMinus5 === 0 && rMinus35 === 0;

  recordCheck(
    'Physics',
    'PHY-01',
    'Réfraction atmosphérique de Bennett à l\'horizon et au zénith',
    rHorizonOk && rZenithOk && rAttenOk ? 'PASS' : 'FAIL',
    `R(0°) = ${rHorizon.toFixed(2)}' (attendu ~34.5'), R(90°) = ${rZenith.toFixed(2)}', R(-5°) = ${rMinus5}' (atténué à 0)`
  );

  let maxRoundTripError = 0;
  for (const h of [-1.0, 0.0, 1.0, 5.0, 15.0, 45.0, 80.0]) {
    const app = getApparentAltitude(h, 1013.25, 15);
    const trueAgain = getTrueAltitude(app, 1013.25, 15);
    const err = Math.abs(trueAgain - h);
    if (err > maxRoundTripError) maxRoundTripError = err;
  }

  recordCheck(
    'Physics',
    'PHY-02',
    'Invertibilité Hauteur Vraie ⇄ Hauteur Apparente',
    maxRoundTripError < 0.005 ? 'PASS' : 'WARN',
    `Erreur max sur cycle aller-retour : ${maxRoundTripError.toExponential(3)}° (tolérance 0.005°)`
  );

  const airmassZenith = calculateOpticalAirmass(90);
  const airmassHorizon = calculateOpticalAirmass(0);
  const airmass30 = calculateOpticalAirmass(30);
  const airmassMinus5 = calculateOpticalAirmass(-5);

  const airmassOk =
    Math.abs(airmassZenith - 1.0) < 0.01 &&
    airmassHorizon > 36 &&
    airmassHorizon < 40 &&
    airmass30 < airmassHorizon &&
    airmassMinus5 === airmassHorizon;

  recordCheck(
    'Physics',
    'PHY-03',
    'Masse d\'air optique de Kasten & Young (1989)',
    airmassOk ? 'PASS' : 'FAIL',
    `X(90°) = ${airmassZenith.toFixed(3)}, X(30°) = ${airmass30.toFixed(2)}, X(0°) = ${airmassHorizon.toFixed(1)}, X(-5°) borné = ${airmassMinus5.toFixed(1)}`
  );

  const extZenith = calculateAtmosphericExtinction(90, 0.15, 20);
  const extHorizon = calculateAtmosphericExtinction(0, 0.15, 20);
  const extHaze = calculateAtmosphericExtinction(0, 0.8, 300);

  const extOk =
    extZenith.sunsetWarmthFactor >= 0 &&
    extZenith.sunsetWarmthFactor <= 0.05 &&
    extHorizon.sunsetWarmthFactor >= 0.5 &&
    extHaze.sunsetWarmthFactor > extHorizon.sunsetWarmthFactor &&
    !isNaN(extHorizon.totalTransmission);

  recordCheck(
    'Physics',
    'PHY-04',
    'Extinction optique et facteur de rougeoiement (Sunset warmth)',
    extOk ? 'PASS' : 'FAIL',
    `Warmth au zénith : ${extZenith.sunsetWarmthFactor.toFixed(2)}, à l'horizon : ${extHorizon.sunsetWarmthFactor.toFixed(2)}, brume saharienne : ${extHaze.sunsetWarmthFactor.toFixed(2)}`
  );

  const visClean = calculatePhysicalVisibilityMeters(null, 0.05, 10, 40, 800);
  const visDusty = calculatePhysicalVisibilityMeters(null, 0.6, 400, 40, 800);
  const visRain = calculatePhysicalVisibilityMeters(null, 0.2, 50, 95, 502);

  const visOk = visClean > 35000 && visDusty < 20000 && visRain < 12000;

  recordCheck(
    'Physics',
    'PHY-05',
    'Visibilité météorologique physique (Loi de Koschmieder)',
    visOk ? 'PASS' : 'FAIL',
    `Ciel pur : ${Math.round(visClean / 1000)} km, Tempête de poussière : ${Math.round(visDusty / 1000)} km, Pluie battante : ${Math.round(visRain / 1000)} km`
  );

  // ---------------------------------------------------------------------------
  // 3. AUDIT DE LA QIBLA ET GÉODÉSIQUES
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Audit de la Qibla et Géodésiques ---');

  const qiblaTestLocations = [
    { name: 'Dakar', lat: 14.6937, lon: -17.4441, expectedQibla: 74.3 },
    { name: 'Paris', lat: 48.8566, lon: 2.3522, expectedQibla: 119.2 },
    { name: 'Londres', lat: 51.5074, lon: -0.1278, expectedQibla: 118.9 },
    { name: 'New York', lat: 40.7128, lon: -74.006, expectedQibla: 58.5 },
    { name: 'Le Caire', lat: 30.0444, lon: 31.2357, expectedQibla: 136.2 },
    { name: 'Tokyo', lat: 35.6762, lon: 139.6503, expectedQibla: 293.0 },
    { name: 'Sydney', lat: -33.8688, lon: 151.2093, expectedQibla: 277.5 },
    { name: 'Pôle Nord (89.9° N, 0°)', lat: 89.9, lon: 0.0, expectedQibla: 140.2 },
  ];

  let maxQiblaDev = 0;
  for (const loc of qiblaTestLocations) {
    const bearingApp = qibla(new Coordinates(loc.lat, loc.lon));
    const bearingGeo = qiblaBearingFrom(loc.lat, loc.lon);
    const dev = Math.abs(bearingApp - loc.expectedQibla);
    const devNormalized = Math.min(dev, 360 - dev);
    if (devNormalized > maxQiblaDev) maxQiblaDev = devNormalized;
  }

  recordCheck(
    'Qibla',
    'QIB-01',
    'Gisement géodésique du grand cercle vers la Kaaba',
    maxQiblaDev <= 0.5 ? 'PASS' : 'WARN',
    `Écart max avec les valeurs géodésiques WGS84 vérifiées : ${maxQiblaDev.toFixed(2)}° (tolérance 0.5°)`,
    maxQiblaDev,
    0,
    0.5
  );

  const distDakar = distanceToKaabaKm(14.6937, -17.4441);
  const distParis = distanceToKaabaKm(48.8566, 2.3522);
  const distOk = distDakar > 5900 && distDakar < 6300 && distParis > 4300 && distParis < 4600;

  recordCheck(
    'Qibla',
    'QIB-02',
    'Distance géodésique de grand cercle (Haversine)',
    distOk ? 'PASS' : 'FAIL',
    `Dakar ⇄ La Mecque : ${distDakar} km, Paris ⇄ La Mecque : ${distParis} km`
  );

  const qiblaAtKaaba = qiblaBearingFrom(KAABA_LAT, KAABA_LNG);
  const qiblaAtAntipode = qiblaBearingFrom(-KAABA_LAT, (KAABA_LNG + 180) % 360 - 360);
  const singularitySafe = !isNaN(qiblaAtKaaba) && !isNaN(qiblaAtAntipode);

  recordCheck(
    'Qibla',
    'QIB-03',
    'Résistance aux singularités géométriques (Kaaba & Antipode)',
    singularitySafe ? 'PASS' : 'FAIL',
    `À la Kaaba : ${qiblaAtKaaba.toFixed(1)}°, À l'antipode exact : ${qiblaAtAntipode.toFixed(1)}° (aucun NaN ni crash)`
  );

  // ---------------------------------------------------------------------------
  // 4. AUDIT DE LA LUNE, PHASES & VISIBILITÉ DU CROISSANT
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Audit de la Lune, Phases & Visibilité du Croissant ---');

  let maxMoonFractionDev = 0;
  for (let m = 0; m < 12; m++) {
    const testD = new Date(2026, m, 15, 12, 0, 0);
    const moonPhase = Astronomy.MoonPhase(testD);
    const psiRad = moonPhase * (Math.PI / 180);
    const kFormula = (1 - Math.cos(psiRad)) / 2;
    const eph = calculateEphemeris(14.69, -17.44, testD, undefined, 0);
    const devK = Math.abs(eph.moonFraction / 100 - kFormula);
    if (devK > maxMoonFractionDev) maxMoonFractionDev = devK;
  }

  recordCheck(
    'Moon',
    'LUN-01',
    'Fraction éclairée lunaire vs angle de phase (k = (1 - cos ψ)/2)',
    maxMoonFractionDev < 0.01 ? 'PASS' : 'WARN',
    `Écart max observé : ${(maxMoonFractionDev * 100).toFixed(1)}% (tolérance 1%)`,
    maxMoonFractionDev,
    0,
    0.01
  );

  const mq = Astronomy.SearchMoonQuarter(new Date(2026, 9, 9));
  const moonQuarterFound = mq && mq.time && typeof mq.quarter === 'number';
  const quarterNames = ['Nouvelle lune (NEW_MOON)', 'Premier quartier (FIRST_QUARTER)', 'Pleine lune (FULL_MOON)', 'Dernier quartier (THIRD_QUARTER)'];

  recordCheck(
    'Moon',
    'LUN-02',
    'Recherche continue des phases majeures (SearchMoonQuarter)',
    moonQuarterFound ? 'PASS' : 'FAIL',
    `Prochaine phase majeure détectée : ${quarterNames[mq.quarter]} dans ${Math.round((mq.time.date.getTime() - Date.now()) / 86400000)} jours`
  );

  const limbSample = calculateMoonLimbOrientation(new Date(2026, 9, 9, 20, 0, 0), 14.69, -17.44);
  const limbOk =
    !isNaN(limbSample.parallacticAngleDeg) &&
    !isNaN(limbSample.brightLimbAngleDeg) &&
    !isNaN(limbSample.zenithLimbAngleDeg) &&
    limbSample.zenithLimbAngleDeg >= 0 &&
    limbSample.zenithLimbAngleDeg <= 360;

  recordCheck(
    'Moon',
    'LUN-03',
    'Orientation du croissant et angle zénithal du limbe (Meeus ch. 48)',
    limbOk ? 'PASS' : 'FAIL',
    `Angle parallactique η = ${limbSample.parallacticAngleDeg.toFixed(1)}°, Angle limbe q = ${limbSample.brightLimbAngleDeg.toFixed(1)}°, Angle zénithal χ = ${limbSample.zenithLimbAngleDeg.toFixed(1)}°`
  );

  const testHilalInstant = new Date('2026-10-10T10:40:00Z');
  const kaabaHilal = calculateCrescentVisibility(KAABA_LAT, KAABA_LNG, testHilalInstant, 'fr');
  const dakarHilal = calculateCrescentVisibility(14.6928, -17.4467, testHilalInstant, 'fr');

  const crescentOk =
    kaabaHilal.criterionKey === 'not_new_crescent' &&
    kaabaHilal.lagMinutes === -17 &&
    dakarHilal.criterionKey === 'moonset_before_sunset' &&
    dakarHilal.lagMinutes === -9 &&
    kaabaHilal.sunsetDate.toISOString().slice(0, 10) === '2026-10-10' &&
    dakarHilal.sunsetDate.toISOString().slice(0, 10) === '2026-10-10';

  recordCheck(
    'Moon',
    'LUN-04',
    'Modèle de visibilité du croissant islamique (Critère Odeh / Yallop)',
    crescentOk ? 'PASS' : 'FAIL',
    `29 Rabia II 1448 : La Mecque (Lag=${kaabaHilal.lagMinutes}m, ${kaabaHilal.criterionKey}) | Dakar (Lag=${dakarHilal.lagMinutes}m, ${dakarHilal.criterionKey})`
  );

  const uqCriterion = checkMeccaUmmAlQuraCriterion(new Date('2026-02-17T12:00:00Z'));
  const hijriSample = getAstronomicalHijriDate(new Date(2026, 9, 9, 12, 0, 0));
  const uqOk =
    uqCriterion &&
    uqCriterion.sunsetMecca instanceof Date &&
    (uqCriterion.daysInMonth === 29 || uqCriterion.daysInMonth === 30) &&
    hijriSample &&
    hijriSample.year > 1440;

  recordCheck(
    'Moon',
    'LUN-05',
    'Critère astronomique Oumm al-Qura (Conjonction & Coucher à La Mecque)',
    uqOk ? 'PASS' : 'FAIL',
    `Critère Mecque (Fév 2026) : Conjonction avant coucher = ${uqCriterion.conjunctionBeforeSunset}, Coucher lune après soleil = ${uqCriterion.moonsetAfterSunset}, Durée mois = ${uqCriterion.daysInMonth} j | Aujourd'hui : ${hijriSample.formattedFr}`
  );

  // ---------------------------------------------------------------------------
  // 5. AUDIT TA'AMUD ASH-SHAMS (ALIGNEMENT DU ZÉNITH DE LA KAABA)
  // ---------------------------------------------------------------------------
  console.log('\n--- 5. Audit Ta\'amud ash-Shams (Alignement Solaire du Zénith de la Kaaba) ---');

  const taamudData = computeTaamudData(new Date(2026, 0, 1), 14.6937, -17.4441, 'fr', 2026);
  const mayEv = taamudData.events[0];
  const julyEv = taamudData.events[1];

  const mayZenithAltDev = Math.abs(mayEv.kaabaSunAltitude - 90);
  const julyZenithAltDev = Math.abs(julyEv.kaabaSunAltitude - 90);
  const taamudZenithOk = mayZenithAltDev <= 0.1 && julyZenithAltDev <= 0.1;

  recordCheck(
    'Taamud',
    'TAM-01',
    'Culmination zénithale au-dessus de la Kaaba (Mai & Juillet)',
    taamudZenithOk ? 'PASS' : 'WARN',
    `Mai 2026 : Alt = ${mayEv.kaabaSunAltitude.toFixed(3)}° (${mayEv.zenithOffsetDms} du zénith), Juillet 2026 : Alt = ${julyEv.kaabaSunAltitude.toFixed(3)}° (${julyEv.zenithOffsetDms} du zénith)`,
    Math.max(mayZenithAltDev, julyZenithAltDev),
    0,
    0.1
  );

  const taamudAzimuthQiblaMatch = mayEv.bearingDifference <= 0.2;

  recordCheck(
    'Taamud',
    'TAM-02',
    'Concordance Azimut Solaire ⇄ Gisement de la Qibla lors du Ta\'amud',
    taamudAzimuthQiblaMatch ? 'PASS' : 'WARN',
    `À Dakar : Azimut solaire = ${mayEv.userSunAzimuth.toFixed(2)}°, Qibla = ${mayEv.userQiblaBearing.toFixed(2)}°, Écart = ${mayEv.bearingDifference.toFixed(3)}°`,
    mayEv.bearingDifference,
    0,
    0.2
  );

  // ---------------------------------------------------------------------------
  // 6. AUDIT DU SERVICE DES MARÉES (tidesService.ts)
  // ---------------------------------------------------------------------------
  console.log('\n--- 6. Audit du Service des Marées Gravitationnelles (tidesService.ts) ---');

  const tidesSpring = calculateTides(14.69, -17.44, new Date(2026, 2, 19, 12, 0, 0), 'fr');
  const tidesNeap = calculateTides(14.69, -17.44, new Date(2026, 2, 26, 12, 0, 0), 'fr');

  const tidesOk =
    tidesSpring.coefficient >= 75 &&
    tidesNeap.coefficient <= 65 &&
    tidesSpring.highTides.length > 0 &&
    tidesSpring.lowTides.length > 0;

  recordCheck(
    'Tides',
    'TID-01',
    'Modèle gravitationnel des marées (Vives-eaux vs Mortes-eaux)',
    tidesOk ? 'PASS' : 'WARN',
    `Nouvelle lune (Vives-eaux) : Coeff = ${tidesSpring.coefficient} (${tidesSpring.typeLabel}), Premier quartier (Mortes-eaux) : Coeff = ${tidesNeap.coefficient} (${tidesNeap.typeLabel})`
  );

  // ---------------------------------------------------------------------------
  // 7. AUDIT DE LA BANNIÈRE CÉLESTE & OBJETS DU CIEL (skyBodies.ts & celestialService.ts)
  // ---------------------------------------------------------------------------
  console.log('\n--- 7. Audit de la Bannière Céleste & Planètes (skyBodies.ts & celestialService.ts) ---');

  const skyBodies = computeSkyBodies(new Date(2026, 9, 9, 12, 0, 0), 14.6937, -17.4441);
  const skyBodiesNight = computeSkyBodies(new Date(2026, 9, 9, 23, 0, 0), 14.6937, -17.4441);

  const sunAltNoon = skyBodies.sun.alt;
  const sunAltMidnight = skyBodiesNight.sun.alt;

  const skyBodiesOk =
    skyBodies.sun.alt > 0 &&
    skyBodiesNight.sun.alt < 0 &&
    skyBodies.sun.x >= 0 &&
    skyBodies.sun.x <= 1470 &&
    skyBodies.sun.y >= 0 &&
    skyBodies.sun.y <= 500 &&
    !isNaN(skyBodies.sun.x) &&
    !isNaN(skyBodies.sun.y);

  recordCheck(
    'SkyBodies',
    'SKY-01',
    'Projection des coordonnées des astres sur le canevas vectoriel (1470×500)',
    skyBodiesOk ? 'PASS' : 'FAIL',
    `Midi : Hauteur Soleil = ${sunAltNoon.toFixed(1)}° (x=${skyBodies.sun.x.toFixed(0)}, y=${skyBodies.sun.y.toFixed(0)}), Nuit : Hauteur Soleil = ${sunAltMidnight.toFixed(1)}°`
  );

  const celestialSky = computeCelestialSky(14.6937, -17.4441, new Date(2026, 9, 9, 22, 0, 0), 'fr');
  const celestialOk =
    celestialSky.allVisible.length > 0 &&
    celestialSky.stars.length > 0 &&
    celestialSky.allVisible.every((b) => !isNaN(b.x) && !isNaN(b.y) && !isNaN(b.altitude));

  recordCheck(
    'Celestial',
    'SKY-02',
    'Catalogue planétaire et stellaire stéréographique (Falak 360°)',
    celestialOk ? 'PASS' : 'FAIL',
    `${celestialSky.allVisible.length} corps visibles calculés, étoiles identifiées = ${celestialSky.stars.length}, Lune = ${celestialSky.moon ? celestialSky.moon.name : 'absente'}`
  );

  // ---------------------------------------------------------------------------
  // SYNTHÈSE GLOBALE & GÉNÉRATION DE RAPPORT
  // ---------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log('                    SYNTHÈSE DE L\'AUDIT                         ');
  console.log('================================================================');

  const passCount = auditChecks.filter((c) => c.status === 'PASS').length;
  const warnCount = auditChecks.filter((c) => c.status === 'WARN').length;
  const failCount = auditChecks.filter((c) => c.status === 'FAIL').length;
  const totalCount = auditChecks.length;

  console.log(`TOTAL : ${totalCount} points d'audit examinés`);
  console.log(`  ✓ PASS : ${passCount}`);
  console.log(`  ⚠ WARN : ${warnCount}`);
  console.log(`  ✗ FAIL : ${failCount}`);
  console.log('================================================================\n');

  if (options.generateReport || process.argv.includes('--report')) {
    const reportDir = path.resolve(process.cwd(), 'reports');
    if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });

    const reportPath = path.join(reportDir, 'astronomical_audit_report.md');
    const nowIso = new Date().toISOString();

    let md = `# Rapport d'Audit Astronomique & Astrophysique — Wal-Asr\n\n`;
    md += `> **Date d'exécution** : ${nowIso}  \n`;
    md += `> **Auteur** : Antigravity AI Engine (Wal-Asr Astrophysics & System Audit)  \n`;
    md += `> **Résultat global** : ${passCount}/${totalCount} tests validés (${failCount === 0 ? 'SUCCÈS TOTAL' : 'ATTENTION REQUISE'})  \n\n`;
    md += `## 1. Matrice des Vérifications Numériques\n\n`;
    md += `| Domaine | ID | Titre | Statut | Résultat & Mesure |\n`;
    md += `| :--- | :---: | :--- | :---: | :--- |\n`;

    for (const c of auditChecks) {
      const badge = c.status === 'PASS' ? '✅ PASS' : c.status === 'WARN' ? '⚠️ WARN' : '❌ FAIL';
      md += `| **${c.module}** | \`${c.id}\` | ${c.title} | ${badge} | ${c.summary} |\n`;
    }

    md += `\n## 2. Harmonisation Géodésique de la Kaaba (WGS84)\n\n`;
    md += `- **Latitude** : \`${KAABA_LAT}°\` (21° 25' 21.09" N)\n`;
    md += `- **Longitude** : \`${KAABA_LNG}°\` (39° 49' 34.25" E)\n`;
    md += `- **Altitude** : \`${KAABA_ELEVATION} m\`\n`;
    md += `- **Précision** : Millimétrique (7 décimales ≈ 1,1 cm)\n`;

    fs.writeFileSync(reportPath, md, 'utf8');
    console.log(`Rapport d'audit généré avec succès dans : ${reportPath}`);
  }

  if (options.jsonOutput || process.argv.includes('--json')) {
    const jsonPath = path.resolve(process.cwd(), 'reports/astronomical_audit_report.json');
    fs.writeFileSync(jsonPath, JSON.stringify({ timestamp: new Date().toISOString(), passCount, warnCount, failCount, totalCount, checks: auditChecks }, null, 2), 'utf8');
  }

  return { passCount, warnCount, failCount, totalCount, auditChecks };
}

if (require.main === module) {
  runAstronomyAudit().catch((err) => {
    console.error('Erreur critique pendant l\'audit :', err);
    process.exit(1);
  });
}
