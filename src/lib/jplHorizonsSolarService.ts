import * as Astronomy from 'astronomy-engine';
import { getSubSolarRegion, calculateSolarParallacticAngle } from './nasaSolarService';

export interface JplHorizonsSolarData {
  // Coordonnées Équatoriales de la date (JPL DE440)
  rightAscensionHms: string;
  declinationDms: string;
  rightAscensionHours: number;
  declinationDeg: number;

  // Distance et Propagation
  distanceAU: string;
  distanceKmStr: string;
  distanceKmRaw: number;
  lightTimeStr: string;
  radialVelocityKmS: string;
  angularDiameterStr: string;

  // Sous-point Solaire Terrestre (Point de Zénith Solaire direct)
  subSolarLatDeg: number;
  subSolarLonDeg: number;
  subSolarCoordsStr: string;
  subSolarRegion: string;
  distanceToSubSolarKm: number;
  distanceToSubSolarStr: string;

  // Orientation Physique du Disque Solaire (JPL Horizons / Carrington)
  polePositionAngleDeg: number; // P: Angle de position du pôle nord solaire
  polePositionAngleStr: string;
  parallacticAngleDeg: number;  // q: Angle parallactique par rapport au zénith local
  parallacticAngleStr: string;
  heliographicLatDeg: number;   // B0: Latitude héliographique du centre du disque
  heliographicLatStr: string;
}

const SPEED_OF_LIGHT_KM_S = 299792.458;
const AU_KM = 149597870.7;
const SOLAR_RADIUS_KM = 696340.0;
const EARTH_RADIUS_KM = 6371.0;

function formatHMS(hours: number): string {
  const normalized = ((hours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  const s = ((normalized - h) * 60 - m) * 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${s.toFixed(1).padStart(4, '0')}s`;
}

function formatDMS(deg: number): string {
  const sign = deg < 0 ? '-' : '+';
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  const s = Math.round(((abs - d) * 60 - m) * 60);
  return `${sign}${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}

/**
 * Calcule la distance du Grand Cercle (Haversine) entre deux points terrestres (en km)
 */
function calculateGreatCircleDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

/**
 * Calcule les éphémérides solaires conformes à la norme JPL Horizons (DE440)
 * pour un observateur terrestre donné à un instant T.
 */
export function computeJplHorizonsSolarEphemeris(
  lat: number,
  lon: number,
  date: Date = new Date()
): JplHorizonsSolarData {
  const observer = new Astronomy.Observer(lat, lon, 0);

  // 1. Équateur de la date avec aberration astronomique complète
  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, date, observer, false, true);

  const rightAscensionHours = sunEq.ra;
  const declinationDeg = sunEq.dec;
  const distAu = sunEq.dist;
  const distKm = distAu * AU_KM;

  // 2. Vitesse radiale (dérivée temporelle sur dt = 60s)
  const dtSeconds = 60;
  const datePlus = new Date(date.getTime() + dtSeconds * 1000);
  const sunEqPlus = Astronomy.Equator(Astronomy.Body.Sun, datePlus, observer, false, true);
  const distKmPlus = sunEqPlus.dist * AU_KM;
  const radialVelocityKmS = (distKmPlus - distKm) / dtSeconds;

  // 3. Temps-lumière (Light-Time)
  const lightTimeSec = distKm / SPEED_OF_LIGHT_KM_S;
  const ltMin = Math.floor(lightTimeSec / 60);
  const ltSec = lightTimeSec % 60;
  const lightTimeStr = `${ltMin}m ${ltSec.toFixed(1)}s`;

  // 4. Diamètre angulaire apparent
  const angularDiameterRad = 2 * Math.asin(SOLAR_RADIUS_KM / distKm);
  const angularDiameterArcMin = (angularDiameterRad * 180 * 60) / Math.PI;
  const diamMin = Math.floor(angularDiameterArcMin);
  const diamSec = (angularDiameterArcMin - diamMin) * 60;
  const angularDiameterStr = `${diamMin}' ${diamSec.toFixed(1)}"`;

  // 5. Sous-point Solaire Terrestre (Zénith direct 90.0°)
  const siderealHours = Astronomy.SiderealTime(date);
  const sunGhaDeg = (siderealHours * 15 - sunEq.ra * 15 + 360) % 360;
  let subSolarLon = -sunGhaDeg;
  while (subSolarLon < -180) subSolarLon += 360;
  while (subSolarLon > 180) subSolarLon -= 360;
  const subSolarLat = declinationDeg;

  const latHem = subSolarLat >= 0 ? 'N' : 'S';
  const lonHem = subSolarLon >= 0 ? 'E' : 'W';
  const subSolarCoordsStr = `${Math.abs(subSolarLat).toFixed(2)}°${latHem}, ${Math.abs(subSolarLon).toFixed(2)}°${lonHem}`;
  const subSolarRegion = getSubSolarRegion(subSolarLat, subSolarLon);

  const distanceToSubSolarKm = calculateGreatCircleDistanceKm(lat, lon, subSolarLat, subSolarLon);
  const distanceToSubSolarStr = `${Math.round(distanceToSubSolarKm).toLocaleString('fr-FR')} km`;

  // 6. Orientation Physique du Pôle Nord Solaire (Carrington P)
  // Formule standard de l'angle de position P du pôle nord solaire par rapport au nord céleste
  const sunEcl = Astronomy.SunPosition(date);
  const lambdaDeg = sunEcl.elon;
  const obliquityDeg = 23.4392911; // Écliptique J2000 standard
  const lambdaRad = (lambdaDeg * Math.PI) / 180;
  const epsRad = (obliquityDeg * Math.PI) / 180;

  // P = arctan(-tan(eps) * cos(lambda))
  const polePosAngleRad = Math.atan(-Math.tan(epsRad) * Math.cos(lambdaRad));
  const polePosAngleDeg = (polePosAngleRad * 180) / Math.PI;

  // B0 (Latitude héliographique du centre du disque terrestre)
  // Inclinaison de l'axe de rotation du Soleil (I = 7.25°, nœud ascendant Omega = 75.76°)
  const sinB0 = Math.sin(((lambdaDeg - 75.76) * Math.PI) / 180) * Math.sin((7.25 * Math.PI) / 180);
  const heliographicLatDeg = (Math.asin(sinB0) * 180) / Math.PI;

  // 7. Angle Parallactique (q)
  const hourAngleHours = ((siderealHours + lon / 15 - sunEq.ra) % 24 + 24) % 24;
  const parallacticAngleDeg = calculateSolarParallacticAngle(lat, declinationDeg, hourAngleHours);

  return {
    rightAscensionHms: formatHMS(rightAscensionHours),
    declinationDms: formatDMS(declinationDeg),
    rightAscensionHours,
    declinationDeg,

    distanceAU: `${distAu.toFixed(6)} UA`,
    distanceKmStr: `${(distKm / 1_000_000).toFixed(3)} M km`,
    distanceKmRaw: distKm,
    lightTimeStr,
    radialVelocityKmS: `${radialVelocityKmS >= 0 ? '+' : ''}${radialVelocityKmS.toFixed(2)} km/s`,
    angularDiameterStr,

    subSolarLatDeg: Number(subSolarLat.toFixed(3)),
    subSolarLonDeg: Number(subSolarLon.toFixed(3)),
    subSolarCoordsStr,
    subSolarRegion,
    distanceToSubSolarKm: Math.round(distanceToSubSolarKm),
    distanceToSubSolarStr,

    polePositionAngleDeg: Number(polePosAngleDeg.toFixed(2)),
    polePositionAngleStr: `${polePosAngleDeg >= 0 ? '+' : ''}${polePosAngleDeg.toFixed(1)}°`,
    parallacticAngleDeg: Number(parallacticAngleDeg.toFixed(2)),
    parallacticAngleStr: `${parallacticAngleDeg >= 0 ? '+' : ''}${parallacticAngleDeg.toFixed(1)}°`,
    heliographicLatDeg: Number(heliographicLatDeg.toFixed(2)),
    heliographicLatStr: `${heliographicLatDeg >= 0 ? '+' : ''}${heliographicLatDeg.toFixed(1)}° (${heliographicLatDeg >= 0 ? 'Nord' : 'Sud'})`,
  };
}
