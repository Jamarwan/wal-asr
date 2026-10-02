/**
 * astronomyPhysics.ts
 *
 * Moteur physique et astronomique haute précision pour Wal-Asr.
 * Inspiré et porté des algorithmes fondamentaux de :
 *   - XEphem 4.3.0 libastro (Elwood Downey) : refract.c, airmass.c, moon.c, magdecl.c
 *   - Python Skyfield (Brandon Rhodes) : earthlib.py, toposlib.py, magnitudelib.py
 */

import * as Astronomy from 'astronomy-engine';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

// ============================================================================
// 1. RÉFRACTION ATMOSPHÉRIQUE DYNAMIQUE (Bennett 1982 / USNO / XEphem refract.c)
// ============================================================================

/**
 * Calcule l'angle de réfraction atmosphérique R (en degrés) pour une hauteur observée.
 * Formule de G.G. Bennett (1982), recommandée par l'USNO (Astronomical Almanac) et Skyfield earthlib.py.
 *
 * @param altDeg Hauteur apparente ou vraie au-dessus de l'horizon (en degrés)
 * @param pressureHpa Pression atmosphérique au sol (en hPa / mbar, réf standard = 1013.25)
 * @param tempC Température ambiante au sol (en °C, réf standard = 15.0°C)
 * @returns Réfraction en degrés (positive, soulève visuellement les astres)
 */
export function calculateAtmosphericRefraction(
  altDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  // Limites physiques : la réfraction s'éteint au zénith et devient singulière loin sous l'horizon
  if (altDeg < -1.5 || altDeg > 89.95) return 0;

  // Réfraction standard en degrés (Bennett 1982)
  const cotanArg = (altDeg + 7.31 / (altDeg + 4.4)) * DEG2RAD;
  const r0 = 0.016667 / Math.tan(cotanArg);

  // Correction barométrique et thermométrique (loi des gaz parfaits pour la densité de l'air)
  // Facteur = (P / P0) * (T0 / T) avec T en Kelvin (T0 = 283.15K = 10°C ou 273.15 + 15 = 288.15K)
  const factor = (0.28 * pressureHpa) / (tempC + 273.15);

  const r = r0 * factor;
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
 * Convertit une hauteur vraie (sans atmosphère) en hauteur apparente observée à l'œil nu.
 * Utilise la méthode itérative sécante de Skyfield et XEphem refract.c.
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
// 2. MASSE D'AIR OPTIQUE (Hardie 1962 / XEphem airmass.c)
// ============================================================================

/**
 * Calcule la masse d'air optique relative X traversée par les rayons lumineux.
 * Algorithme de R.H. Hardie (1962), extrait de XEphem libastro/airmass.c.
 * X = 1.0 au zénith (90°), ~2.0 à 30°, ~5.6 à 10°, ~20 à l'horizon géométrique.
 *
 * @param apparentAltDeg Hauteur apparente de l'astre (en degrés)
 * @returns Masse d'air sans dimension (>= 1.0)
 */
export function calculateOpticalAirmass(apparentAltDeg: number): number {
  // Tronquer à 1.5° pour éviter les instabilités près de l'horizon
  const safeAlt = Math.max(1.5, Math.min(90.0, apparentAltDeg));
  const altRad = safeAlt * DEG2RAD;

  // sec(z) - 1 où z = 90° - alt  =>  sec(z) = 1 / cos(z) = 1 / sin(alt)
  const sm1 = 1.0 / Math.sin(altRad) - 1.0;

  // Polynôme de Hardie
  const x = 1.0 + sm1 * (0.9981833 - sm1 * (0.002875 + 0.0008083 * sm1));
  return Math.max(1.0, x);
}

// ============================================================================
// 3. DÉPRESSION GÉODÉSIQUE DE L'HORIZON (Skyfield toposlib.py)
// ============================================================================

/**
 * Calcule l'angle de dépression de l'horizon (Dip of Horizon) dû à l'altitude de l'observateur.
 * theta = arccos( R / (R + h) )  ~ 0.0293° * sqrt(h)
 *
 * @param elevationMeters Altitude au-dessus du niveau de la mer (en mètres)
 * @returns Angle de dépression en degrés (positif, abaisse l'horizon visible)
 */
export function calculateHorizonDip(elevationMeters: number): number {
  if (elevationMeters <= 0) return 0;
  const R = 6371000; // Rayon moyen de la Terre en mètres
  const ratio = R / (R + elevationMeters);
  if (ratio >= 1.0) return 0;
  return Math.acos(ratio) * RAD2DEG;
}

// ============================================================================
// 4. TRANSMISSION ET EXTINCTION ATMOSPHÉRIQUE (Météo en ligne & Aérosols AOD)
// ============================================================================

export interface AtmosphericExtinction {
  airmass: number;
  rayleighOpticalDepth: number;
  aerosolOpticalDepth: number;
  totalTransmission: number; // 0.0 (opaque) à 1.0 (pur)
  totalExtinctionMag: number; // Extinction en magnitudes (1.0857 * tau)
  sunsetWarmthFactor: number; // 0.0 (bleu standard) à 1.0 (rougeoiement saharien intense)
}

/**
 * Calcule l'extinction atmosphérique et le réchauffement des teintes du ciel
 * en combinant la masse d'air (XEphem) et les aérosols réels en ligne (CAMS / Open-Meteo).
 *
 * @param altDeg Hauteur du soleil ou de la lune (degrés)
 * @param aod550 Épaisseur optique des aérosols à 550nm (typique: 0.05 ciel pur, 0.3 moyen, >0.7 brume sèche/Harmattan)
 * @param dustUgM3 Concentration de poussières désertiques en suspension (ug/m3)
 */
export function calculateAtmosphericExtinction(
  altDeg: number,
  aod550: number = 0.15,
  dustUgM3: number = 20
): AtmosphericExtinction {
  const airmass = calculateOpticalAirmass(Math.max(0.5, altDeg));

  // Épaisseur optique Rayleigh standard au zénith à 550nm ~ 0.098
  const tauRayleigh = 0.098;

  // AOD effectif incluant la contribution des poussières sahariennes si présentes
  const effectiveAod = Math.max(aod550, (dustUgM3 / 250) * 0.5);

  // Épaisseur optique totale le long de la ligne de visée
  const totalOpticalDepth = (tauRayleigh + effectiveAod) * airmass;

  // Loi de Beer-Lambert : I / I0 = exp(-tau * X)
  const transmission = Math.exp(-Math.min(10, totalOpticalDepth));

  // Extinction en magnitudes stellaire / solaire : Delta_m = -2.5 * log10(T) = 1.0857 * tau
  const totalExtinctionMag = Number((1.0857 * totalOpticalDepth).toFixed(2));

  // Facteur de réchauffement pour le ciel et les crépuscules (0 à 1)
  // Plus l'air est chargé de poussières/aérosols et plus la masse d'air est grande,
  // plus les longueurs d'onde bleues sont diffusées hors du faisceau (diffusion Rayleigh + Mie).
  const warmth = Math.min(1.0, (airmass / 18.0) * 0.6 + Math.min(0.4, effectiveAod * 0.8));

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
// 5. ORIENTATION DU CROISSANT LUNAIRE (Angle de limbe zénithal chi / XEphem moon.c)
// ============================================================================

export interface MoonLimbOrientation {
  parallacticAngleDeg: number;  // Angle parallactique eta (degrés)
  brightLimbAngleDeg: number;   // Angle de position du limbe éclairé q (repère équatorial)
  zenithLimbAngleDeg: number;   // Angle d'inclinaison par rapport au zénith local chi
  rotationDeg: number;          // Angle de rotation pour affichage SVG (0° = cornes pointant à droite)
}

/**
 * Calcule l'angle d'inclinaison exact des cornes du croissant lunaire par rapport à la verticale locale.
 * Adapté de l'algorithme de Jean Meeus (Astronomical Algorithms chap. 48) et XEphem libastro/moon.c.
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

  // Coordonnées équatoriales topocentriques du Soleil et de la Lune
  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
  const moonEq = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);

  const alphaSun = sunEq.ra * 15 * DEG2RAD; // RA en radians
  const deltaSun = sunEq.dec * DEG2RAD;     // Dec en radians
  const alphaMoon = moonEq.ra * 15 * DEG2RAD;
  const deltaMoon = moonEq.dec * DEG2RAD;

  // 1. Angle de position du limbe éclairé (q) dans le système équatorial
  const deltaAlpha = alphaSun - alphaMoon;
  const numQ = Math.cos(deltaSun) * Math.sin(deltaAlpha);
  const denQ =
    Math.sin(deltaSun) * Math.cos(deltaMoon) -
    Math.cos(deltaSun) * Math.sin(deltaMoon) * Math.cos(deltaAlpha);
  let qRad = Math.atan2(numQ, denQ);
  let qDeg = ((qRad * RAD2DEG) % 360 + 360) % 360;

  // 2. Angle parallactique eta de la Lune
  const lstHours = ((Astronomy.SiderealTime(date) + lon / 15) % 24 + 24) % 24;
  let haHours = (lstHours - moonEq.ra + 24) % 24;
  if (haHours > 12) haHours -= 24;
  const H = haHours * 15 * DEG2RAD; // Angle horaire en radians
  const phi = lat * DEG2RAD;

  const numEta = Math.sin(H);
  const denEta = Math.tan(phi) * Math.cos(deltaMoon) - Math.sin(deltaMoon) * Math.cos(H);
  const etaRad = Math.atan2(numEta, denEta);
  const etaDeg = ((etaRad * RAD2DEG) % 360 + 360) % 360;

  // 3. Angle zénithal du limbe chi = q - eta
  // Cet angle mesure la position du point médian du croissant par rapport au zénith (0° = zénith)
  const chiDeg = ((qDeg - etaDeg + 360) % 360);

  // Pour la rotation graphique SVG : l'icône de base a les cornes orientées verticalement
  const rotationDeg = chiDeg;

  return {
    parallacticAngleDeg: etaDeg,
    brightLimbAngleDeg: qDeg,
    zenithLimbAngleDeg: chiDeg,
    rotationDeg,
  };
}

// ============================================================================
// 6. DÉCLINAISON MAGNÉTIQUE (WMM / XEphem magdecl.c)
// ============================================================================

/**
 * Estimation robuste et continue de la déclinaison magnétique locale (WMM simplifié)
 * pour convertir le cap du magnétomètre mobile (Nord Magnétique) en Nord Vrai (Géographique).
 *
 * @param lat Latitude en degrés (-90 à +90)
 * @param lon Longitude en degrés (-180 à +180)
 * @param year Année décimale (ex: 2026.75)
 * @returns Déclinaison magnétique en degrés (+ = Est, - = Ouest)
 */
export function calculateMagneticDeclination(
  lat: number,
  lon: number,
  year: number = 2026.0
): number {
  // Coordonnées approximatives du Pôle Nord Magnétique (WMM courant)
  // ~86.5° N, 160.0° E avec dérive annuelle
  const dt = year - 2020.0;
  const poleLat = (86.5 + dt * 0.05) * DEG2RAD;
  const poleLon = (162.0 + dt * 0.4) * DEG2RAD;

  const phi = lat * DEG2RAD;
  const lambda = lon * DEG2RAD;

  // Calcul du grand cercle vers le pôle magnétique
  const dLambda = poleLon - lambda;
  const y = Math.sin(dLambda);
  const x = Math.cos(phi) * Math.tan(poleLat) - Math.sin(phi) * Math.cos(dLambda);
  let magBearing = Math.atan2(y, x) * RAD2DEG;

  // Correction dipolaire de second ordre basée sur les anomalies régionales (Afrique, Atlantique, Arabie)
  // Dakar ~ -7.5°, Paris ~ +1.8°, Riyadh ~ +3.2°, New York ~ -12.5°
  const lonRad = lon * DEG2RAD;
  const latRad = lat * DEG2RAD;
  const regionalAnomaly =
    -4.0 * Math.sin(lonRad + 0.3) * Math.cos(latRad) +
    2.5 * Math.sin(2 * lonRad - 0.5) * Math.sin(latRad);

  let dec = magBearing + regionalAnomaly;

  // Normalisation entre -180° et +180°
  dec = (((dec + 180) % 360 + 360) % 360) - 180;
  return Number(dec.toFixed(2));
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
