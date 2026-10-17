/**
 * Géométrie pure du Ta'āmud ash-Shams (sans React ni astronomy-engine) :
 * - Grand cercle et formule de Vincenty sphérique
 * - Projection cartographique azimutale équidistante (Postel)
 * - Physique gnomonique de l'ombre portée
 * - Écart angulaire circulaire
 */

import {
  KAABA_LAT,
  KAABA_LNG,
  KAABA_LON,
  KAABA_ELEVATION,
  KAABA_COORDINATES,
} from './compass/qiblaMath';

export { KAABA_LAT, KAABA_LNG, KAABA_LON, KAABA_ELEVATION, KAABA_COORDINATES };

const D = Math.PI / 180;

/** Rayon moyen géodésique de la Terre selon l'IUGG (R1 sur l'ellipsoïde WGS84). */
export const EARTH_RADIUS_KM = 6371.0088;

/**
 * Rayon (en degrés d'arc depuis le point sous-solaire) du disque terrestre où le Soleil est au-dessus de
 * l'horizon : 90° + 50' (réfraction standard 34' + demi-diamètre solaire 16' = 90,8333...°).
 */
export const DAYLIGHT_RADIUS_DEG = 90 + 50 / 60;

export interface GreatCircleInfo {
  /** Distance angulaire entre les deux points (0..180°). */
  angularDeg: number;
  /** Distance sur la sphère de rayon moyen 6371,0088 km. */
  distanceKm: number;
  /** Cap initial du point 1 vers le point 2 (0..360°, depuis le Nord vrai). */
  bearingDeg: number;
}

/**
 * Distance et cap initial de (lat1, lon1) vers (lat2, lon2).
 * Formule de Vincenty sphérique inconditionnellement stable sur tout le globe [0..180°].
 */
export function greatCircle(lat1: number, lon1: number, lat2: number, lon2: number): GreatCircleInfo {
  const p1 = lat1 * D;
  const p2 = lat2 * D;
  const dl = (lon2 - lon1) * D;

  const sinP1 = Math.sin(p1);
  const cosP1 = Math.cos(p1);
  const sinP2 = Math.sin(p2);
  const cosP2 = Math.cos(p2);
  const sinDl = Math.sin(dl);
  const cosDl = Math.cos(dl);

  // Terme commun à la distance et au cap initial
  const numBearing = sinDl * cosP2;
  const denBearing = cosP1 * sinP2 - sinP1 * cosP2 * cosDl;

  const y = Math.hypot(numBearing, denBearing);
  const x = sinP1 * sinP2 + cosP1 * cosP2 * cosDl;
  const c = Math.atan2(y, x);

  const bearing = (Math.atan2(numBearing, denBearing) / D + 360) % 360;

  return {
    angularDeg: c / D,
    distanceKm: c * EARTH_RADIUS_KM,
    bearingDeg: bearing,
  };
}

/**
 * Point du plan à la distance r du centre, dans la direction bearingDeg.
 * Repère écran standard : 0° = haut de l'écran (Nord), sens horaire.
 */
export function polarToXY(cx: number, cy: number, r: number, bearingDeg: number): { x: number; y: number } {
  return {
    x: cx + r * Math.sin(bearingDeg * D),
    y: cy - r * Math.cos(bearingDeg * D),
  };
}

/**
 * Rayon, sur une carte azimutale équidistante (Postel), d'un point à angularDeg du centre.
 * 0° = centre, 180° = bord extérieur de la carte (antipode).
 */
export function azimuthalRadius(angularDeg: number, mapRadiusPx: number): number {
  return (Math.max(0, Math.min(180, angularDeg)) / 180) * mapRadiusPx;
}

/**
 * Longueur d'ombre (en millimètres) par mètre de gnomon pour une distance zénithale donnée.
 * Renvoie Infinity si le Soleil est sur ou sous l'horizon (z >= 90°).
 */
export function shadowMmPerMeter(zenithDistanceDeg: number): number {
  if (zenithDistanceDeg >= 90) return Infinity;
  return Math.tan(Math.max(0, zenithDistanceDeg) * D) * 1000;
}

/**
 * Ratio longueur d'ombre / hauteur du gnomon pour une hauteur du Soleil donnée.
 * Renvoie Infinity si le Soleil est couché (sunAltitudeDeg <= 0).
 */
export function shadowLengthRatio(sunAltitudeDeg: number): number {
  if (sunAltitudeDeg <= 0) return Infinity;
  return 1 / Math.tan(sunAltitudeDeg * D);
}

/**
 * Écart angulaire minimal entre deux caps circulaires (0..180°).
 * Insensible au franchissement du Nord (ex. 1° vs 359° = 2°).
 */
export function angularDifferenceDeg(a: number, b: number): number {
  return Math.abs((((a - b) % 360) + 540) % 360 - 180);
}

/**
 * Calcule la distance de grand cercle et le cap initial (Qibla) vers la Sainte Kaaba
 * à partir des coordonnées officielles WGS84 de qiblaMath.
 */
export function greatCircleToKaaba(userLat: number, userLon: number): GreatCircleInfo {
  return greatCircle(userLat, userLon, KAABA_LAT, KAABA_LNG);
}

/**
 * Calcule la position d'un point (lat, lon) sur une carte azimutale équidistante (Postel)
 * centrée sur la Sainte Kaaba (La Mecque, zénith solaire du Ta'amud).
 */
export function projectToKaabaAzimuthalMap(
  userLat: number,
  userLon: number,
  cx: number,
  cy: number,
  mapRadiusPx: number
): { x: number; y: number; angularDeg: number; distanceKm: number; bearingDeg: number } {
  const fromKaaba = greatCircle(KAABA_LAT, KAABA_LNG, userLat, userLon);
  const r = azimuthalRadius(fromKaaba.angularDeg, mapRadiusPx);
  const pt = polarToXY(cx, cy, r, fromKaaba.bearingDeg);
  return {
    x: pt.x,
    y: pt.y,
    angularDeg: fromKaaba.angularDeg,
    distanceKm: fromKaaba.distanceKm,
    bearingDeg: fromKaaba.bearingDeg,
  };
}
