/**
 * Great-circle WGS84 geodesic calculation toward the Holy Kaaba in Makkah.
 * Coordonnées géodésiques WGS84 officielles et altitude de la Sainte Kaaba (La Mecque).
 * Précision millimétrique (7 décimales ≈ 1,1 cm) :
 * Latitude  : 21° 25' 21.09" N = 21.4225241°
 * Longitude : 39° 49' 34.25" E = 39.8261818°
 * Altitude  : 277 mètres au-dessus du niveau moyen de la mer (cour du Masjid al-Haram).
 */
export const KAABA_LAT = 21.4225241;
export const KAABA_LNG = 39.8261818;
export const KAABA_LON = KAABA_LNG; // Alias pour cohérence inter-modules
export const KAABA_ELEVATION = 277;

export const KAABA_COORDINATES = {
  latitude: KAABA_LAT,
  longitude: KAABA_LNG,
  elevation: KAABA_ELEVATION,
} as const;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Initial great-circle bearing from (latitude, longitude) toward the Kaaba,
 * in degrees clockwise from true geographic north (0–360°).
 */
export function qiblaBearingFrom(latitude: number, longitude: number): number {
  const phi1 = toRad(latitude);
  const phi2 = toRad(KAABA_LAT);
  const deltaLambda = toRad(KAABA_LNG - longitude);
  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
  let theta = toDeg(Math.atan2(y, x));
  theta = (theta + 360) % 360;
  return theta;
}

export function normalizeHeadingDeg(deg: number): number {
  let d = deg % 360;
  if (d < 0) {
    d += 360;
  }
  return d;
}

/**
 * Great-circle distance from (latitude, longitude) to the Holy Kaaba in kilometers.
 * Uses the Haversine formula on a mean Earth radius of 6371.0 km.
 */
export function distanceToKaabaKm(latitude: number, longitude: number): number {
  const R = 6371.0;
  const phi1 = toRad(latitude);
  const phi2 = toRad(KAABA_LAT);
  const deltaPhi = toRad(KAABA_LAT - latitude);
  const deltaLambda = toRad(KAABA_LNG - longitude);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export { calculateMagneticDeclination, magneticToTrueHeading } from '../astronomyPhysics';


