/**
 * astronomyPhysics.ts
 *
 * Moteur physique et astronomique pour Wal-Asr.
 * Algorithmes inspirés de XEphem libastro (refract.c, airmass.c, moon.c) et de Skyfield.
 *
 * Conventions (importantes) :
 *  - Toutes les hauteurs sont en degrés.
 *  - "vraie" = géométrique (sans atmosphère) ; "apparente" = observée (réfractée).
 *  - La réfraction de Bennett (1982) prend une hauteur APPARENTE en entrée.
 *  - La masse d'air prend une hauteur APPARENTE (Kasten & Young 1989).
 */

import * as Astronomy from 'astronomy-engine';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Interpolation lisse (0 pour x<=e0, 1 pour x>=e1). */
export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// ============================================================================
// 0. VALEURS ATMOSPHÉRIQUES PAR DÉFAUT (source unique pour tous les fichiers)
// ============================================================================

export const DEFAULT_ATMOSPHERE = {
  pressureHpa: 1013.25,
  tempC: 25,
  cloudCoverPct: 0,
  humidityPct: 65,
  visibilityM: 25000,
  aerosolOpticalDepth: 0.15,
  dustUgM3: 20,
} as const;

/** Épaisseur optique Rayleigh au zénith à 550 nm. */
export const RAYLEIGH_OPTICAL_DEPTH_550 = 0.098;
/** AOD d'un ciel pur de référence : en dessous, aucune extinction aérosol supplémentaire n'est rendue. */
export const CLEAN_AIR_AOD = 0.12;
/** Coefficient d'extinction de base (mag / masse d'air) d'un ciel pur : Rayleigh + aérosols de référence. */
export const BASE_EXTINCTION_MAG_PER_AIRMASS = 1.0857 * (RAYLEIGH_OPTICAL_DEPTH_550 + CLEAN_AIR_AOD);

/**
 * Nébulosité effective (%) : maximum de la couverture totale et des couches basse / moyenne / haute.
 * Source unique pour la palette, les nuages, l'atténuation des astres, le paysage et l'indice d'observation.
 */
export function getEffectiveCloudCover(w?: {
  cloudCoverPct?: number;
  cloudCoverLowPct?: number;
  cloudCoverMidPct?: number;
  cloudCoverHighPct?: number;
} | null): number {
  if (!w) return DEFAULT_ATMOSPHERE.cloudCoverPct;
  return Math.max(
    w.cloudCoverPct ?? DEFAULT_ATMOSPHERE.cloudCoverPct,
    w.cloudCoverLowPct ?? 0,
    w.cloudCoverMidPct ?? 0,
    w.cloudCoverHighPct ?? 0
  );
}

// ============================================================================
// 1. RÉFRACTION ATMOSPHÉRIQUE (Bennett 1982, hauteur apparente)
// ============================================================================

/**
 * Réfraction R (en degrés) pour une hauteur APPARENTE.
 * R(arcmin) = cot(h + 7.31 / (h + 4.4)) × (P / 1010) × (283 / (273 + T))
 *
 * Au-dessous de -1.5° la formule est évaluée à -1.5° puis atténuée en douceur
 * jusqu'à 0 à -3° (pas de saut brutal dans les dégradés de ciel).
 */
export function calculateAtmosphericRefraction(
  altDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  const P = clamp(pressureHpa, 500, 1100);
  const T = clamp(tempC, -40, 60);

  const h = Math.min(altDeg, 90);
  if (h > 89.9) return 0; // la formule devient négative tout près du zénith

  const hEval = Math.max(h, -1.5);
  const arcmin = 1 / Math.tan((hEval + 7.31 / (hEval + 4.4)) * DEG2RAD);

  // 1 à -1.5°, 0 à -3° (atténuation douce)
  const fadeFactor = h >= -1.5 ? 1 : smoothstep(-3.0, -1.5, h);

  const factor = (P / 1010) * (283 / (273 + T));
  return Math.max(0, (arcmin / 60) * factor * fadeFactor);
}

/** Réfraction en minutes d'arc (hauteur APPARENTE en entrée). ~34' à 0° en conditions standard. */
export function getAtmosphericRefraction(
  altDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  return calculateAtmosphericRefraction(altDeg, pressureHpa, tempC) * 60;
}

/**
 * Hauteur vraie (géométrique) -> hauteur apparente (observée).
 * Point fixe : apparente = vraie + R(apparente).
 */
export function getApparentAltitude(
  trueAltDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  let app = trueAltDeg;
  for (let i = 0; i < 8; i++) {
    const next = trueAltDeg + calculateAtmosphericRefraction(app, pressureHpa, tempC);
    if (Math.abs(next - app) < 1e-5) {
      app = next;
      break;
    }
    app = next;
  }
  return app;
}

/** Hauteur apparente -> hauteur vraie (géométrique). */
export function getTrueAltitude(
  apparentAltDeg: number,
  pressureHpa: number = 1013.25,
  tempC: number = 15.0
): number {
  return apparentAltDeg - calculateAtmosphericRefraction(apparentAltDeg, pressureHpa, tempC);
}

// ============================================================================
// 2. MASSE D'AIR OPTIQUE (Kasten & Young 1989, hauteur apparente)
// ============================================================================

/**
 * X = 1 / ( sin h + 0.50572 · (h + 6.07995)^-1.6364 )   (h en degrés, apparente)
 * ≈ 1.0 au zénith, 2.0 à 30°, 10.3 à 5°, 22.4 à 1.5°, 37.9 à l'horizon.
 * Valable jusqu'à l'horizon (contrairement au polynôme de Hardie, limité à ~80° de distance zénithale).
 * Les hauteurs négatives sont ramenées à 0° (valeur max ≈ 37.9).
 */
export function calculateOpticalAirmass(apparentAltDeg: number): number {
  const h = clamp(apparentAltDeg, 0, 90);
  const x = 1 / (Math.sin(h * DEG2RAD) + 0.50572 * Math.pow(h + 6.07995, -1.6364));
  return Math.max(1, x);
}

/** Alias conservé pour compatibilité. */
export const opticalAirmass = calculateOpticalAirmass;

// ============================================================================
// 3. DÉPRESSION DE L'HORIZON
// ============================================================================

/**
 * Dépression de l'horizon due à l'altitude de l'observateur.
 * Géométrique : acos(R / (R + h)) ≈ 0.0321° · √h (h en mètres).
 * Avec réfraction terrestre moyenne (option) : ≈ 0.0293° · √h (1.76' · √h).
 */
export function calculateHorizonDip(
  elevationMeters: number,
  withTerrestrialRefraction: boolean = false
): number {
  if (elevationMeters <= 0) return 0;
  const R = 6371000 / (withTerrestrialRefraction ? 1 - 1 / 6 : 1);
  return Math.acos(R / (R + elevationMeters)) * RAD2DEG;
}

// ============================================================================
// 4. EXTINCTION ATMOSPHÉRIQUE
// ============================================================================

export interface AtmosphericExtinction {
  airmass: number;
  rayleighOpticalDepth: number;
  aerosolOpticalDepth: number;
  totalTransmission: number; // 0.0 (opaque) à 1.0 (pur)
  totalExtinctionMag: number; // 1.0857 * tau
  /**
   * Rougeoiement lié au trajet optique (0 = ciel bleu, 1 = rouge intense).
   * Ne contient PAS la brume de poussière elle-même (à traiter séparément).
   */
  sunsetWarmthFactor: number;
}

/**
 * @param altDeg hauteur APPARENTE du soleil ou de la lune
 * @param aod550 épaisseur optique des aérosols à 550 nm
 * @param dustUgM3 concentration de poussières (µg/m³)
 */
export function calculateAtmosphericExtinction(
  altDeg: number,
  aod550: number = DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
  dustUgM3: number = DEFAULT_ATMOSPHERE.dustUgM3
): AtmosphericExtinction {
  const airmass = calculateOpticalAirmass(altDeg);

  const tauRayleigh = RAYLEIGH_OPTICAL_DEPTH_550; // zénith, 550 nm

  const effectiveAod = computeEffectiveAod(aod550, dustUgM3);

  const totalOpticalDepth = (tauRayleigh + effectiveAod) * airmass;
  const transmission = Math.exp(-Math.min(10, totalOpticalDepth));
  const totalExtinctionMag = Number((1.0857 * totalOpticalDepth).toFixed(2));

  // 0 pour X <= 2 (soleil haut), 1 à l'horizon (X ≈ 38)
  const pathTerm = clamp((airmass - 2) / (38 - 2), 0, 1);
  const aerosolTerm = Math.min(0.4, effectiveAod * 0.8) * Math.min(1, 0.25 + pathTerm);
  const warmth = Math.min(1, 0.6 * pathTerm + aerosolTerm * pathTerm);

  return {
    airmass,
    rayleighOpticalDepth: tauRayleigh,
    aerosolOpticalDepth: effectiveAod,
    totalTransmission: transmission,
    totalExtinctionMag,
    sunsetWarmthFactor: warmth,
  };
}

/**
 * AOD effectif de la colonne pour l'EXTINCTION optique (Soleil, Lune, étoiles).
 * L'AOD (colonne) inclut déjà les poussières ; la concentration de surface ne peut le relever
 * que de 30 % au plus (hauteur de couche inconnue). AOD absent (<= 0) : valeur par défaut.
 */
export function computeEffectiveAod(
  aod550: number = DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
  dustUgM3: number = DEFAULT_ATMOSPHERE.dustUgM3
): number {
  const base = aod550 > 0 ? aod550 : DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
  const fromDust = (Math.max(0, dustUgM3) / 250) * 0.5;
  return Math.max(base, Math.min(fromDust, base * 1.3));
}

// ============================================================================
// 4b. FACTEUR DE BRUME / AÉROSOLS / HARMATTAN (Partagé bannière & ciel)
// ============================================================================

/**
 * Facteur de brume minérale (0..1), pondéré par la visibilité réelle :
 * aucune brume visible au-dessus de ~18 km, plein effet sous ~4 km.
 */
export function computeDustFactor(
  dustUgM3: number,
  aod550: number,
  visibilityM: number = DEFAULT_ATMOSPHERE.visibilityM
): number {
  const raw = Math.min(1, Math.max(0, (dustUgM3 - 25) / 80) + Math.max(0, (aod550 - 0.25) * 1.5));
  const visFactor = clamp((18000 - visibilityM) / 14000, 0, 1);
  return raw * (0.2 + 0.8 * visFactor);
}

// ============================================================================
// 4c. LUNE LEVÉE (critère unique)
// ============================================================================

const MOON_RADIUS_KM = 1737.4;
const AU_KM = 149597870.7;

/** Demi-diamètre apparent moyen de la Lune (degrés) à distance moyenne (384 400 km). */
export const MOON_MEAN_SEMI_DIAMETER_DEG = 0.259;

/** Hauteur apparente du centre de la Lune au lever/coucher (bord supérieur au ras de l'horizon). */
export const MOON_RISE_ALTITUDE = -MOON_MEAN_SEMI_DIAMETER_DEG;

/** Demi-diamètre apparent de la Lune (degrés) selon sa distance topocentrique (UA). */
export function moonSemiDiameterDeg(distAu: number = 0.00257): number {
  return Math.asin(Math.min(1, MOON_RADIUS_KM / (distAu * AU_KM))) * RAD2DEG;
}

/**
 * « Lune levée » : bord supérieur au-dessus de l'horizon apparent (même critère que SearchRiseSet).
 * @param apparentAltDeg hauteur APPARENTE (réfractée) du centre
 * @param distAu distance topocentrique en UA (optionnelle, défaut: distance moyenne)
 */
export function isMoonUp(apparentAltDeg: number, distAu?: number): boolean {
  const semi = distAu !== undefined ? moonSemiDiameterDeg(distAu) : MOON_MEAN_SEMI_DIAMETER_DEG;
  return apparentAltDeg + semi > 0;
}

// ============================================================================
// 5. ANGLE PARALLACTIQUE & ORIENTATION DU CROISSANT
// ============================================================================

/**
 * Angle parallactique η (degrés, 0..360) d'un astre.
 * @param raHours ascension droite DE LA DATE (heures) — ex. Equator(..., ofdate=true)
 * @param decDeg déclinaison de la date (degrés)
 * La longitude est positive vers l'Est.
 */
export function parallacticAngleDeg(
  date: Date,
  latDeg: number,
  lonDeg: number,
  raHours: number,
  decDeg: number
): number {
  const lstHours = (((Astronomy.SiderealTime(date) + lonDeg / 15) % 24) + 24) % 24;
  let haDeg = (lstHours - raHours) * 15;
  haDeg = ((((haDeg + 180) % 360) + 360) % 360) - 180;

  const H = haDeg * DEG2RAD;
  const phi = latDeg * DEG2RAD;
  const dec = decDeg * DEG2RAD;

  const eta = Math.atan2(
    Math.sin(H),
    Math.tan(phi) * Math.cos(dec) - Math.sin(dec) * Math.cos(H)
  );
  return (((eta * RAD2DEG) % 360) + 360) % 360;
}

export interface MoonLimbOrientation {
  parallacticAngleDeg: number; // η
  brightLimbAngleDeg: number;  // q : angle de position du limbe éclairé, depuis le Nord céleste vers l'Est
  zenithLimbAngleDeg: number;  // χ = q − η : angle du limbe éclairé depuis le zénith local (sens anti-horaire à l'écran)
  /**
   * Rotation à appliquer à une icône dont le côté ÉCLAIRÉ pointe vers le HAUT quand rotation = 0,
   * en `rotate()` SVG/CSS (sens HORAIRE) : −χ.
   */
  rotationDeg: number;
}

/**
 * Orientation du croissant dans le ciel local (Meeus, Astronomical Algorithms ch. 48).
 */
export function calculateMoonLimbOrientation(
  date: Date,
  lat: number,
  lon: number
): MoonLimbOrientation {
  const obs = new Astronomy.Observer(lat, lon, 0);

  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
  const moonEq = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);

  const alphaSun = sunEq.ra * 15 * DEG2RAD;
  const deltaSun = sunEq.dec * DEG2RAD;
  const alphaMoon = moonEq.ra * 15 * DEG2RAD;
  const deltaMoon = moonEq.dec * DEG2RAD;

  // q : angle de position du limbe éclairé
  const dA = alphaSun - alphaMoon;
  const qRad = Math.atan2(
    Math.cos(deltaSun) * Math.sin(dA),
    Math.sin(deltaSun) * Math.cos(deltaMoon) -
    Math.cos(deltaSun) * Math.sin(deltaMoon) * Math.cos(dA)
  );
  const qDeg = (((qRad * RAD2DEG) % 360) + 360) % 360;

  // η : angle parallactique de la Lune
  const etaDeg = parallacticAngleDeg(date, lat, lon, moonEq.ra, moonEq.dec);

  // χ = q − η
  const chiDeg = (((qDeg - etaDeg) % 360) + 360) % 360;

  return {
    parallacticAngleDeg: etaDeg,
    brightLimbAngleDeg: qDeg,
    zenithLimbAngleDeg: chiDeg,
    rotationDeg: (360 - chiDeg) % 360,
  };
}

// ============================================================================
// 6. DÉCLINAISON MAGNÉTIQUE (WMM via `geomagnetism`, repli IGRF-13 degré 3)
// ============================================================================
//
// Principal : WMM via le paquet `geomagnetism`. Repli (paquet absent / date hors validité) :
// modèle tronqué au degré 3 (coefficients IGRF-13, époque 2020 + variation séculaire).
// Précision mesurée : erreur de 1 à 3° selon les villes (la troncature ignore les anomalies régionales).
// Pour une précision < 0.5°, préférer `trueHeading` d'expo-location (corrigé par l'OS
// avec le WMM) ou un vrai WMM2025 (paquet `geomagnetism`).

// [n, m, g, h, gDot, hDot] — nT et nT/an
const IGRF_COEFFS: Array<[number, number, number, number, number, number]> = [
  [1, 0, -29404.8, 0, 5.7, 0],
  [1, 1, -1450.9, 4652.5, 7.4, -25.9],
  [2, 0, -2499.6, 0, -11.0, 0],
  [2, 1, 2982.0, -2991.6, -7.0, -30.2],
  [2, 2, 1677.0, -734.6, -2.1, -22.4],
  [3, 0, 1363.2, 0, 2.2, 0],
  [3, 1, -2381.2, -82.1, -5.9, 6.0],
  [3, 2, 1236.2, 241.9, 3.1, -1.1],
  [3, 3, 525.7, -543.4, -12.0, 0.5],
];

/** Fonctions de Legendre de Schmidt (quasi-normalisées) et dérivées en θ, degrés 1..3. */
function schmidtLegendre(n: number, m: number, c: number, s: number): [number, number] {
  const r3 = Math.sqrt(3), r6 = Math.sqrt(6), r10 = Math.sqrt(10), r15 = Math.sqrt(15);
  switch (`${n}${m}`) {
    case '10': return [c, -s];
    case '11': return [s, c];
    case '20': return [(3 * c * c - 1) / 2, -3 * c * s];
    case '21': return [r3 * c * s, r3 * (c * c - s * s)];
    case '22': return [(r3 / 2) * s * s, r3 * s * c];
    case '30': return [(5 * c ** 3 - 3 * c) / 2, (-s * (15 * c * c - 3)) / 2];
    case '31': return [(r6 / 4) * s * (5 * c * c - 1), (r6 / 4) * (5 * c ** 3 - c - 10 * c * s * s)];
    case '32': return [(r15 / 2) * c * s * s, (r15 / 2) * (2 * s * c * c - s ** 3)];
    case '33': return [(r10 / 4) * s ** 3, (r10 / 4) * 3 * s * s * c];
    default: return [0, 0];
  }
}

/** Année décimale (ex. 2026.75). */
export function decimalYear(date: Date = new Date()): number {
  const y = date.getUTCFullYear();
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  return y + (date.getTime() - start) / (end - start);
}

/** Repli : déclinaison par IGRF-13 tronqué au degré 3 (erreur typique 1 à 3°). */
function igrf3Declination(lat: number, lon: number, year: number): number {
  const dt = year - 2020.0;

  // Latitude géodésique -> géocentrique (WGS84)
  const f = 1 / 298.257223563;
  const latRad = lat * DEG2RAD;
  const latGc = Math.atan((1 - f) * (1 - f) * Math.tan(latRad));
  const psi = latRad - latGc;

  const theta = Math.PI / 2 - latGc;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const phi = lon * DEG2RAD;

  let Br = 0; // radial (vers le haut)
  let Bt = 0; // vers le Sud (θ croissant)
  let Bp = 0; // vers l'Est

  for (const [n, m, g0, h0, gd, hd] of IGRF_COEFFS) {
    const g = g0 + gd * dt;
    const h = h0 + hd * dt;
    const [P, dP] = schmidtLegendre(n, m, c, s);
    const cm = Math.cos(m * phi);
    const sm = Math.sin(m * phi);
    // (a/r) = 1 en surface
    Br += (n + 1) * (g * cm + h * sm) * P;
    Bt -= (g * cm + h * sm) * dP;
    Bp += (m * (g * sm - h * cm) * P) / (s || 1e-9);
  }

  const Xgc = -Bt; // Nord (géocentrique)
  const Zgc = -Br; // vers le bas
  const Y = Bp;

  // Rotation vers le repère géodésique local
  const X = Xgc * Math.cos(psi) + Zgc * Math.sin(psi);

  return Number((Math.atan2(Y, X) * RAD2DEG).toFixed(2));
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
let geomag: any = null;
try {
  geomag = require('geomagnetism');
} catch {
  geomag = null;
}

const geomagModelCache = new Map<string, any>();

function yearToDate(year: number): Date {
  const y = Math.floor(year);
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  return new Date(start + (year - y) * (end - start));
}

/**
 * Déclinaison magnétique locale (degrés, + = Est, − = Ouest).
 * @param dateOrYear Date ou année décimale (défaut : maintenant)
 */
export function calculateMagneticDeclination(
  lat: number,
  lon: number,
  dateOrYear: Date | number = new Date()
): number {
  const date = typeof dateOrYear === 'number' ? yearToDate(dateOrYear) : dateOrYear;

  if (geomag) {
    try {
      const key = date.toISOString().slice(0, 10); // un modèle par jour
      let model = geomagModelCache.get(key);
      if (!model) {
        model = geomag.model(date);
        geomagModelCache.set(key, model);
        if (geomagModelCache.size > 4) {
          const firstKey = geomagModelCache.keys().next().value;
          if (firstKey) geomagModelCache.delete(firstKey);
        }
      }
      const decl = model.point([lat, lon]).decl;
      if (Number.isFinite(decl)) return Number(decl.toFixed(2));
    } catch {
      // repli ci-dessous
    }
  }
  return igrf3Declination(lat, lon, decimalYear(date));
}

/** Cap magnétique -> cap par rapport au Nord vrai. */
export function magneticToTrueHeading(magneticHeading: number, declinationDeg: number): number {
  return (((magneticHeading + declinationDeg) % 360) + 360) % 360;
}

// ============================================================================
// 7. VISIBILITÉ ATMOSPHÉRIQUE (Koschmieder)
// ============================================================================

const MIN_VISIBILITY_M = 300;
const MAX_VISIBILITY_M = 45000;

/**
 * Normalise un code météo : accepte OWM (200–804) ou WMO (0–99) et renvoie un code de type OWM.
 */
export function normalizeWeatherCode(code: number): number {
  if (code >= 100) return code; // déjà OWM
  if (code === 0 || code === 1) return 800;
  if (code === 2) return 802;
  if (code === 3) return 804;
  if (code === 45 || code === 48) return 741;
  if (code === 10) return 701;
  if (code >= 51 && code <= 57) return 300;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 500;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 600;
  if (code >= 95 && code <= 99) return 200;
  return 800;
}

/**
 * Visibilité horizontale physique (mètres).
 * β_total = β_Rayleigh + max(β_aérosols, β_poussière) × f(RH) + β_précipitations
 * V = 3.912 / β_total (seuil de contraste 2 %).
 */
export function calculatePhysicalVisibilityMeters(
  rawVisibilityM?: number | null,
  aod550: number = DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
  dustUgM3: number = DEFAULT_ATMOSPHERE.dustUgM3,
  relativeHumidityPct: number = DEFAULT_ATMOSPHERE.humidityPct,
  weatherCode: number = 800
): number {
  const code = normalizeWeatherCode(weatherCode);
  const raw = rawVisibilityM != null && rawVisibilityM > 0 ? rawVisibilityM : null;

  // 1. Phénomènes obscurs prioritaires
  if (code === 741) {
    return Math.round(clamp(raw !== null && raw < 1000 ? raw : 650, MIN_VISIBILITY_M, 1000) / 100) * 100;
  }
  if (code === 701) {
    return Math.round(clamp(raw !== null && raw < 5000 ? raw : 2800, 1200, 4500) / 100) * 100;
  }

  // 2. Extinction (km^-1)
  const betaRay = 0.012;
  const betaAero = Math.max(0.04, aod550) / 2.2; // AOD / hauteur d'échelle ~2.2 km
  const betaDust = (Math.max(0, dustUgM3) / 1000) * 0.85;
  const betaAerosols = Math.max(betaAero, betaDust); // l'AOD contient déjà les poussières

  // 3. Croissance hygroscopique
  let fRH = 1.0;
  if (relativeHumidityPct > 60) {
    fRH = 1.0 + 1.1 * Math.pow((relativeHumidityPct - 60) / 40, 1.8);
  }

  // 4. Précipitations
  let betaPrecip = 0;
  if (code >= 500 && code <= 531) betaPrecip = 0.35;
  else if (code >= 300 && code < 400) betaPrecip = 0.2;
  else if (code >= 200 && code < 300) betaPrecip = 0.65;
  else if (code >= 600 && code <= 622) betaPrecip = 0.3;

  // 5. Tempête de sable / poussière (OWM 731, 751, 761) : poussière dominante, plafonnée
  let betaTotal = betaRay + betaAerosols * fRH + betaPrecip;
  const isSandCode = code === 731 || code === 751 || code === 761;
  if (isSandCode) betaTotal = Math.max(betaTotal, 3.912 / 3.5); // visibilité <= 3.5 km

  // 6. Koschmieder
  let visM = Math.round((3.912 / Math.max(0.02, betaTotal)) * 1000);

  // 7. Fusion avec la visibilité du modèle météo
  if (raw !== null && raw < MAX_VISIBILITY_M) {
    if (raw >= 24000) {
      visM = Math.min(raw, visM); // valeur plafonnée du modèle : on garde la plus pessimiste
    } else {
      visM = Math.round(raw * 0.55 + visM * 0.45);
    }
  }

  return Math.round(clamp(visM, MIN_VISIBILITY_M, MAX_VISIBILITY_M) / 100) * 100;
}

// ============================================================================
// 8. SEEING OPTIQUE ATMOSPHÉRIQUE (Modèle Hufnagel-Valley multi-couches)
// ============================================================================

export interface PhysicalSeeingInputs {
  /** Température de surface (2m) en °C */
  tempSurfaceC?: number;
  /** Température à 850 hPa (~1 500 m) en °C */
  temp850hPaC?: number;
  /** Température à 500 hPa (~5 500 m) en °C */
  temp500hPaC?: number;
  /** Température à 200 hPa (~11 800 m, tropopause) en °C */
  temp200hPaC?: number;
  /** Vitesse du vent au sol (10m) en km/h */
  windSpeed10mKmh?: number;
  /** Vitesse du vent au niveau du jet stream (200 hPa) en km/h */
  windSpeed200hPaKmh?: number;
  /** Score empirique de substitution (0..100) en cas de profil incomplet */
  fallbackScore?: number;
}

export interface PhysicalSeeingResult {
  /** Seeing optique au zénith à λ=500 nm en secondes d'arc (arcsec) */
  seeingArcsec: number;
  /** Paramètre de cohérence de Fried r₀ en centimètres (cm) */
  friedParamCm: number;
  /** Vrai modèle physique multi-couche utilisé (true) ou repli empirique (false) */
  isPhysical: boolean;
}

/**
 * Calcule le seeing astronomique physique à partir du profil thermique vertical et du vent en altitude
 * (Modèle de turbulence optique Hufnagel-Valley HV 5/7 discrétisé en 3 couches).
 *
 * Couches :
 *  1. Couche limite de surface (0 - 1.5 km) : cisaillement du vent au sol et gradient thermique sol-850hPa
 *  2. Troposphère moyenne (1.5 - 8 km) : gradient vertical entre 850 et 500 hPa vs profil adiabatique
 *  3. Tropopause / Courant-Jet (8 - 14 km) : terme de Hufnagel proportionnel au carré du vent du jet stream (v_200hPa)
 *
 * Formule optique :
 *  r₀ = [ 0.423 · (2π / λ)² · ∫ C_n²(h) dh ]^(-3/5)
 *  ε₀ = 0.98 · λ / r₀  (≈ 0.101 / r₀  avec r₀ en mètres et ε₀ en arcsec à λ=500 nm)
 */
export function calculatePhysicalSeeingArcsec(inputs: PhysicalSeeingInputs): PhysicalSeeingResult {
  const {
    tempSurfaceC,
    temp850hPaC,
    temp500hPaC,
    temp200hPaC,
    windSpeed10mKmh = 10,
    windSpeed200hPaKmh,
    fallbackScore = 80,
  } = inputs;

  // Si le sondage vertical des températures est incomplet, repli transparent
  const hasSounding =
    tempSurfaceC != null &&
    temp850hPaC != null &&
    temp500hPaC != null &&
    temp200hPaC != null;

  if (!hasSounding) {
    const seeing = Number((0.8 + (100 - clamp(fallbackScore, 0, 100)) * 0.03).toFixed(1));
    const r0M = 0.101 / Math.max(0.1, seeing);
    return {
      seeingArcsec: seeing,
      friedParamCm: Number((r0M * 100).toFixed(1)),
      isPhysical: false,
    };
  }

  // Conversion des vitesses de vent en m/s
  const v10 = Math.max(0, windSpeed10mKmh) / 3.6;
  // Si le vent à 200 hPa n'est pas fourni, estimation statistique moyenne ~25 m/s (90 km/h)
  const v200 = windSpeed200hPaKmh != null ? Math.max(0, windSpeed200hPaKmh) / 3.6 : 25;

  // 1. Couche limite de surface (0 à 1.5 km) :
  // Gradient thermique observé (°C/km)
  const lapseRateBL = (tempSurfaceC - temp850hPaC) / 1.5;
  // Écart au profil adiabatique standard (~6.5 °C/km)
  const lapseDevBL = Math.abs(lapseRateBL - 6.5);
  // Intégrale Cn² couche limite (m^(1/3))
  const I_BL = 1.8e-13 * (1.0 + 0.05 * Math.pow(v10, 2) + 0.12 * Math.pow(Math.min(15, lapseDevBL), 1.4));

  // 2. Moyenne troposphère (1.5 à 8 km) :
  const lapseRateMid = (temp850hPaC - temp500hPaC) / 4.0;
  const lapseDevMid = Math.abs(lapseRateMid - 6.5);
  const I_mid = 1.0e-13 * (1.0 + 0.08 * Math.pow(Math.min(10, lapseDevMid), 1.2));

  // 3. Haute troposphère & Jet Stream (terme de Hufnagel à la tropopause ~200 hPa) :
  // Intégrale du pic de tropopause proportionnelle à v_jet²
  const I_tropo = 2.5e-15 * Math.pow(Math.max(5, v200), 2);

  // Intégrale optique totale C_n²
  const I_total = I_BL + I_mid + I_tropo;

  // Paramètre de Fried r₀ (mètres) à λ = 500 nm :
  // k² = (2π / 5e-7)² ≈ 1.579e14
  // 0.423 · k² ≈ 6.68e13
  const factor = 6.68e13 * I_total;
  const r0Meters = Math.pow(Math.max(1e-6, factor), -0.6);

  // Seeing au zénith (secondes d'arc) : ε₀ = 0.101 / r₀
  const rawSeeing = 0.101 / r0Meters;
  // Plafond physique entre 0.4" (sites exceptionnels comme Paranal) et 4.5" (très mauvaise turbulence)
  const seeingArcsec = Number(clamp(rawSeeing, 0.4, 4.5).toFixed(1));
  const friedParamCm = Number(clamp(r0Meters * 100, 2.0, 30.0).toFixed(1));

  return {
    seeingArcsec,
    friedParamCm,
    isPhysical: true,
  };
}