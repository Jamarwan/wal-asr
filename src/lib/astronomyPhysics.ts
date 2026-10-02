/**
 * astronomyPhysics.ts
 *
 * Moteur physique et astronomique haute précision pour Wal-Asr.
 * Formules physiques de référence :
 *   - Réfraction atmosphérique : G.G. Bennett (1982), USNO Astronomical Almanac
 *   - Masse d'air optique : Kasten & Young (1989), continue de 90° à l'horizon (X = 37.9)
 *   - Extinction atmosphérique : Loi de Beer-Lambert (Rayleigh + AOD 550nm CAMS)
 *   - Orientation du croissant : Jean Meeus (Astronomical Algorithms chap. 48) & XEphem moon.c
 *   - Déclinaison magnétique : World Magnetic Model (NOAA / WMM) via geomagnetism
 *   - Visibilité atmosphérique : Loi de Koschmieder (V = 3.912 / beta_ext) avec gonflement hygroscopique f(RH)
 */

import * as Astronomy from 'astronomy-engine';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const geomag = require('geomagnetism');

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

// ============================================================================
// 1. RÉFRACTION ATMOSPHÉRIQUE DYNAMIQUE (Bennett 1982 / USNO)
// ============================================================================

/**
 * Calcule l'angle de réfraction atmosphérique R (en degrés) pour une hauteur observée.
 * Formule de G.G. Bennett (1982), recommandée par l'USNO (Astronomical Almanac).
 *
 * @param altDeg Hauteur au-dessus de l'horizon (en degrés)
 * @param pressureHpa Pression atmosphérique au sol (en hPa / mbar, réf standard = 1013.25)
 * @param tempC Température ambiante au sol (en °C, réf standard = 15.0°C)
 * @returns Réfraction en degrés (positive, soulève visuellement les astres)
 */
export function calculateAtmosphericRefraction(
  altDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  if (altDeg < -2.0 || altDeg > 89.95) return 0;

  // Hauteur bornée pour l'argument cotangente de Bennett (évite singularité sous -4.4°)
  const hClamped = Math.max(-0.5, altDeg);
  const cotanArg = (hClamped + 7.31 / (hClamped + 4.4)) * DEG2RAD;
  const r0 = 0.016667 / Math.tan(cotanArg);

  // Correction barométrique et thermométrique (densité de l'air)
  const factor = (0.28 * pressureHpa) / (tempC + 273.15);
  let r = r0 * factor;

  // Atténuation progressive et continue sous l'horizon entre -0.5° et -2.0°
  if (altDeg < -0.5) {
    const taper = Math.max(0, (altDeg - (-2.0)) / 1.5);
    r *= taper;
  }

  return Math.max(0, r);
}

/**
 * Calcule l'angle de réfraction atmosphérique en minutes d'arc (arcmin).
 */
export function getAtmosphericRefraction(
  altDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  return calculateAtmosphericRefraction(altDeg, pressureHpa, tempC) * 60;
}

/**
 * Convertit une hauteur vraie géométrique en hauteur apparente observée à l'œil nu.
 * Applique la réfraction atmosphérique de Bennett avec atténuation sous l'horizon.
 */
export function getApparentAltitude(
  trueAltDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  if (trueAltDeg < -2.0) return trueAltDeg;
  let alt = trueAltDeg;
  for (let i = 0; i < 4; i++) {
    const r = calculateAtmosphericRefraction(alt, pressureHpa, tempC);
    const nextAlt = trueAltDeg + r;
    if (Math.abs(nextAlt - alt) < 1e-4) break;
    alt = nextAlt;
  }
  return alt;
}

/**
 * Convertit une hauteur apparente observée en hauteur vraie géométrique.
 */
export function getTrueAltitude(
  apparentAltDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  const r = calculateAtmosphericRefraction(apparentAltDeg, pressureHpa, tempC);
  return apparentAltDeg - r;
}

// ============================================================================
// 2. MASSE D'AIR OPTIQUE RELATIVE (Kasten & Young 1989)
// ============================================================================

/**
 * Calcule la masse d'air optique relative X traversée par les rayons lumineux.
 * Formule standard de Kasten & Young (1989), valide et continue du zénith jusqu'à l'horizon.
 * X = 1.0 au zénith (90°), 10.3 à 5°, 22.5 à 1.5°, 37.9 à 0° (horizon).
 *
 * @param apparentAltDeg Hauteur apparente de l'astre (en degrés)
 * @returns Masse d'air sans dimension (1.0 à 38.0)
 */
export function calculateOpticalAirmass(apparentAltDeg: number): number {
  if (apparentAltDeg >= 90.0) return 1.0;
  const h = Math.max(0.0, apparentAltDeg);
  // Kasten & Young (1989) : X = 1 / (sin(h) + 0.50572 * (h + 6.07995)^(-1.6364))
  const denom = Math.sin(h * DEG2RAD) + 0.50572 * Math.pow(h + 6.07995, -1.6364);
  const x = 1.0 / denom;
  return Math.min(38.0, Math.max(1.0, x));
}

// ============================================================================
// 3. DÉPRESSION GÉODÉSIQUE DE L'HORIZON (Dip of Horizon)
// ============================================================================

/**
 * Calcule l'angle de dépression géométrique de l'horizon dû à l'altitude de l'observateur.
 * theta = arccos( R / (R + h) ) en degrés
 *
 * @param elevationMeters Altitude au-dessus du niveau de la mer (en mètres)
 * @returns Angle de dépression en degrés (positif)
 */
export function calculateHorizonDip(elevationMeters: number): number {
  if (elevationMeters <= 0) return 0;
  const R = 6371000;
  const ratio = R / (R + elevationMeters);
  if (ratio >= 1.0) return 0;
  return Math.acos(ratio) * RAD2DEG;
}

// ============================================================================
// 4. TRANSMISSION ET EXTINCTION ATMOSPHÉRIQUE (Beer-Lambert & AOD)
// ============================================================================

export interface AtmosphericExtinction {
  airmass: number;
  rayleighOpticalDepth: number;
  aerosolOpticalDepth: number;
  totalTransmission: number; // 0.0 (opaque) à 1.0 (pur)
  totalExtinctionMag: number; // Extinction en magnitudes (1.0857 * tau)
  sunsetWarmthFactor: number; // 0.0 (bleu standard) à 1.0 (rougeoiement naturel intense)
}

/**
 * Calcule l'extinction atmosphérique et le réchauffement des teintes du ciel
 * en combinant la masse d'air (Kasten & Young 1989) et les aérosols réels (CAMS).
 *
 * @param altDeg Hauteur du soleil ou de la lune (degrés)
 * @param aod550 Épaisseur optique des aérosols à 550nm (typique: 0.05 ciel pur, 0.25 moyen, >0.6 brume sèche/Harmattan)
 * @param dustUgM3 Concentration de poussières désertiques en suspension (ug/m3)
 */
export function calculateAtmosphericExtinction(
  altDeg: number,
  aod550: number = 0.15,
  dustUgM3: number = 20
): AtmosphericExtinction {
  const airmass = calculateOpticalAirmass(Math.max(0, altDeg));

  // Épaisseur optique Rayleigh standard au zénith à 550nm ~ 0.098
  const tauRayleigh = 0.098;

  // AOD effectif intégrant la charge en poussières désertiques
  const effectiveAod = Math.max(aod550, (dustUgM3 / 250) * 0.5);

  // Épaisseur optique totale le long de la ligne de visée
  const totalOpticalDepth = (tauRayleigh + effectiveAod) * airmass;

  // Loi de Beer-Lambert : I / I0 = exp(-tau * X)
  const transmission = Math.exp(-Math.min(10, totalOpticalDepth));

  // Extinction en magnitudes : Delta_m = 1.0857 * tau
  const totalExtinctionMag = Number((1.0857 * totalOpticalDepth).toFixed(2));

  // Facteur de réchauffement naturel du coucher de soleil (recalibré sur X = 38 à l'horizon)
  const airmassComponent = Math.min(1.0, Math.max(0, (airmass - 1.0) / 37.0));
  const warmth = Math.min(1.0, airmassComponent * 0.75 + Math.min(0.25, effectiveAod * 0.5));

  return {
    airmass,
    rayleighOpticalDepth: tauRayleigh,
    aerosolOpticalDepth: effectiveAod,
    totalTransmission: transmission,
    totalExtinctionMag,
    sunsetWarmthFactor: warmth,
  };
}

// ============================================================================
// 5. ORIENTATION DU CROISSANT LUNAIRE (Meeus chap. 48 / XEphem moon.c)
// ============================================================================

export interface MoonLimbOrientation {
  parallacticAngleDeg: number;  // Angle parallactique eta (degrés)
  brightLimbAngleDeg: number;   // Angle de position du limbe éclairé q (repère équatorial, antihoraire depuis N)
  zenithLimbAngleDeg: number;   // Angle zénithal chi = q - eta (antihoraire depuis Zénith)
  rotationDeg: number;          // Angle de rotation horaire pour affichage SVG (-chi ou 360 - chi)
}

/**
 * Calcule l'angle d'orientation exact du limbe éclairé et des cornes du croissant lunaire.
 * Formules de Jean Meeus (Astronomical Algorithms chap. 48) et XEphem libastro/moon.c.
 *
 * @param date Date et heure
 * @param lat Latitude observateur (degrés)
 * @param lon Longitude observateur (degrés)
 */
export function calculateMoonLimbOrientation(
  date: Date,
  lat: number,
  lon: number
): MoonLimbOrientation {
  const obs = new Astronomy.Observer(lat, lon, 0);

  // Coordonnées équatoriales topocentriques du Soleil et de la Lune à la date exacte (ofdate = true)
  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
  const moonEq = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);

  const alphaSun = sunEq.ra * 15 * DEG2RAD; // RA en radians
  const deltaSun = sunEq.dec * DEG2RAD;     // Dec en radians
  const alphaMoon = moonEq.ra * 15 * DEG2RAD;
  const deltaMoon = moonEq.dec * DEG2RAD;

  // 1. Angle de position du limbe éclairé (q) dans le repère équatorial
  const deltaAlpha = alphaSun - alphaMoon;
  const numQ = Math.cos(deltaSun) * Math.sin(deltaAlpha);
  const denQ =
    Math.sin(deltaSun) * Math.cos(deltaMoon) -
    Math.cos(deltaSun) * Math.sin(deltaMoon) * Math.cos(deltaAlpha);
  const qRad = Math.atan2(numQ, denQ);
  const qDeg = ((qRad * RAD2DEG) % 360 + 360) % 360;

  // 2. Angle parallactique eta de la Lune (temps sidéral local ofdate)
  const lstHours = ((Astronomy.SiderealTime(date) + lon / 15) % 24 + 24) % 24;
  let haHours = (lstHours - moonEq.ra + 24) % 24;
  if (haHours > 12) haHours -= 24;
  const H = haHours * 15 * DEG2RAD; // Angle horaire en radians
  const phi = lat * DEG2RAD;

  const numEta = Math.sin(H);
  const denEta = Math.tan(phi) * Math.cos(deltaMoon) - Math.sin(deltaMoon) * Math.cos(H);
  const etaRad = Math.atan2(numEta, denEta);
  const etaDeg = ((etaRad * RAD2DEG) % 360 + 360) % 360;

  // 3. Angle zénithal chi = q - eta (mesuré antihoraire depuis le zénith local)
  const chiDeg = (qDeg - etaDeg + 360) % 360;

  // Pour la rotation SVG : rotate() est horaire, donc rotation = (360 - chi) % 360
  const rotationDeg = (360 - chiDeg) % 360;

  return {
    parallacticAngleDeg: etaDeg,
    brightLimbAngleDeg: qDeg,
    zenithLimbAngleDeg: chiDeg,
    rotationDeg,
  };
}

// ============================================================================
// 6. DÉCLINAISON MAGNÉTIQUE (World Magnetic Model NOAA / WMM)
// ============================================================================

/**
 * Calcule la déclinaison magnétique locale selon le World Magnetic Model (NOAA / WMM).
 * Déclinaison précise : Dakar ≈ -5.9°, Paris ≈ +2.0°, Riyad ≈ +3.1°, New York ≈ -12.5°
 *
 * @param lat Latitude en degrés (-90 à +90)
 * @param lon Longitude en degrés (-180 à +180)
 * @param dateOrYear Date ou année décimale (défaut = aujourd'hui)
 * @returns Déclinaison magnétique en degrés (+ = Est, - = Ouest)
 */
export function calculateMagneticDeclination(
  lat: number,
  lon: number,
  dateOrYear: Date | number = new Date()
): number {
  try {
    const d = typeof dateOrYear === 'number'
      ? new Date(dateOrYear, 0, 1)
      : dateOrYear;
    const model = geomag.model(d);
    const info = model.point([lat, lon]);
    return Number(info.decl.toFixed(2));
  } catch {
    return 0;
  }
}

/**
 * Corrige un cap issu du magnétomètre (Nord Magnétique) pour obtenir le cap par rapport au Nord Vrai.
 *
 * @param magneticHeading Cap brut 0-360° lu sur le capteur magnétique
 * @param declinationDeg Déclinaison magnétique calculée (+E / -O)
 */
export function magneticToTrueHeading(
  magneticHeading: number,
  declinationDeg: number
): number {
  return ((magneticHeading + declinationDeg + 360) % 360);
}

// ============================================================================
// 7. VISIBILITÉ ATMOSPHÉRIQUE PHYSIQUE (Loi de Koschmieder & Aérosols CAMS)
// ============================================================================

/**
 * Calcule la visibilité horizontale atmosphérique réelle (en mètres)
 * selon la loi de Koschmieder (V = 3.912 / beta_ext), en intégrant :
 *  - L'épaisseur optique des aérosols (AOD à 550nm CAMS)
 *  - La concentration en poussières désertiques sahariennes (dust ug/m3) sans double comptage
 *  - Le gonflement hygroscopique des particules d'aérosols avec l'humidité relative f(RH)
 *  - Les phénomènes météorologiques obscurs (brouillard, brume, pluie, tempête de sable)
 *
 * @param rawVisibilityM Visibilité brute retournée par les modèles météorologiques (mètres)
 * @param aod550 Épaisseur optique des aérosols (0.05 à 1.5+)
 * @param dustUgM3 Concentration de poussière en suspension (ug/m3)
 * @param relativeHumidityPct Humidité relative (0 à 100%)
 * @param weatherCode Code météo WMO ou OWM
 * @returns Visibilité physique en mètres (dynamique, continue, non statique)
 */
export function calculatePhysicalVisibilityMeters(
  rawVisibilityM?: number | null,
  aod550: number = 0.15,
  dustUgM3: number = 20,
  relativeHumidityPct: number = 70,
  weatherCode: number = 800
): number {
  // 1. Phénomènes obscurs prioritaires
  // Brouillard dense / givrant (WMO 45, 48 / OWM 741)
  if (weatherCode === 741 || weatherCode === 45 || weatherCode === 48) {
    return Math.max(300, Math.min(1000, rawVisibilityM && rawVisibilityM < 1000 ? rawVisibilityM : 650));
  }
  // Brume / Mist (OWM 701 / WMO 10)
  if (weatherCode === 701 || weatherCode === 10) {
    return Math.max(1200, Math.min(4500, rawVisibilityM && rawVisibilityM < 5000 ? rawVisibilityM : 2800));
  }
  // Tempête de sable / poussière saharienne intense (OWM 751, 761 ou dust > 200 µg/m³)
  if (weatherCode === 751 || weatherCode === 761 || dustUgM3 > 200) {
    const betaDustIntense = (Math.max(200, dustUgM3) / 1000) * 0.85;
    const sandVis = Math.round((3.912 / (0.012 + betaDustIntense)) * 1000);
    return Math.max(300, Math.min(8000, sandVis));
  }

  // 2. Extinction optique de base (Rayleigh + Aérosols/Poussière sans double comptage)
  const betaRay = 0.012; // km^-1 diffusion Rayleigh moléculaire
  // L'AOD 550nm CAMS intègre déjà l'extinction verticale totale des aérosols et poussières
  const effectiveAod = Math.max(0.04, Math.max(aod550, (dustUgM3 / 250) * 0.5));
  const betaAero = effectiveAod / 2.2; // km^-1 échelle troposphérique standard

  // 3. Facteur de croissance hygroscopique f(RH) : à haute humidité (>60%),
  // les aérosols absorbent l'eau et diffusent considérablement plus la lumière
  let fRH = 1.0;
  if (relativeHumidityPct > 60) {
    const delta = (relativeHumidityPct - 60) / 40;
    fRH = 1.0 + 1.1 * Math.pow(delta, 1.8);
  }

  // 4. Extinction par précipitations (pluie / averse / bruine / orage - codes WMO et OWM)
  let betaPrecip = 0;
  const isRain =
    (weatherCode >= 500 && weatherCode <= 531) ||
    (weatherCode >= 61 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82);
  const isDrizzle =
    (weatherCode >= 300 && weatherCode < 400) ||
    (weatherCode >= 51 && weatherCode <= 57);
  const isStorm =
    (weatherCode >= 200 && weatherCode < 300) ||
    (weatherCode >= 95 && weatherCode <= 99);

  if (isRain) {
    betaPrecip = 0.35;
  } else if (isDrizzle) {
    betaPrecip = 0.18;
  } else if (isStorm) {
    betaPrecip = 0.65;
  }

  const betaTotal = betaRay + betaAero * fRH + betaPrecip;

  // 5. Loi de Koschmieder : Distance de visibilité météorologique (seuil de contraste 2%)
  const koschmiederKm = 3.912 / Math.max(0.02, betaTotal);
  let computedVisM = Math.round(koschmiederKm * 1000);

  // 6. Pondération si le modèle météo fournit une visibilité brute réaliste non saturée
  if (rawVisibilityM != null && rawVisibilityM > 0 && rawVisibilityM < 45000) {
    if (rawVisibilityM >= 24000) {
      computedVisM = Math.min(rawVisibilityM, computedVisM);
    } else {
      computedVisM = Math.round(rawVisibilityM * 0.55 + computedVisM * 0.45);
    }
  }

  // Bornage physique : entre 300m et 45 000m
  const finalM = Math.max(300, Math.min(45000, computedVisM));
  return Math.round(finalM / 100) * 100;
}
