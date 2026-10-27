import * as Astronomy from 'astronomy-engine';
import {
  getSubSolarRegion,
  calculateSolarParallacticAngle,
  getSolarAxisNodeLongitude,
  getSolarPPositionAngle,
} from './nasaSolarService';

export interface SolarEphemerisData {
  // Coordonnées topocentriques équatoriales vraies de la date.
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
const SOLAR_RADIUS_KM = 695700.0;
const EARTH_RADIUS_KM = 6371.0;

function formatHMS(hours: number): string {
  const tenthsOfSecond = Math.round((((hours % 24) + 24) % 24) * 36000) % 864000;
  const h = Math.floor(tenthsOfSecond / 36000);
  const m = Math.floor((tenthsOfSecond % 36000) / 600);
  const s = (tenthsOfSecond % 600) / 10;
  return `${h}h ${String(m).padStart(2, '0')}m ${s.toFixed(1).padStart(4, '0')}s`;
}

function formatDMS(deg: number): string {
  const sign = deg < 0 ? '-' : '+';
  const totalArcSeconds = Math.round(Math.abs(deg) * 3600);
  const d = Math.floor(totalArcSeconds / 3600);
  const m = Math.floor((totalArcSeconds % 3600) / 60);
  const s = totalArcSeconds % 60;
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
 * Calcule une éphéméride solaire avec Astronomy Engine pour un observateur et un instant donnés.
 * Astronomy Engine n'est pas JPL Horizons et n'utilise pas les éphémérides DE440.
 */
export function computeSolarEphemeris(
  lat: number,
  lon: number,
  date: Date = new Date()
): SolarEphemerisData {
  const observer = new Astronomy.Observer(lat, lon, 0);

  // 1. Coordonnées locales de date, cohérentes avec le temps sidéral apparent.
  const sunEq = Astronomy.Equator(Astronomy.Body.Sun, date, observer, true, true);
  const sunGeoVector = Astronomy.GeoVector(Astronomy.Body.Sun, date, true);
  const sunGeoVectorOfDate = Astronomy.RotateVector(
    Astronomy.Rotation_EQJ_EQD(date),
    sunGeoVector
  );
  const sunGeoEq = Astronomy.EquatorFromVector(sunGeoVectorOfDate);

  const rightAscensionHours = sunEq.ra;
  const declinationDeg = sunEq.dec;
  const distAu = sunGeoVector.Length();
  const distKm = distAu * AU_KM;

  // 2. Vitesse radiale géocentrique; une différence centrée élimine le biais avant/arrière.
  const halfIntervalSeconds = 30;
  const dateMinus = new Date(date.getTime() - halfIntervalSeconds * 1000);
  const datePlus = new Date(date.getTime() + halfIntervalSeconds * 1000);
  const distKmMinus = Astronomy.GeoVector(Astronomy.Body.Sun, dateMinus, true).Length() * AU_KM;
  const distKmPlus = Astronomy.GeoVector(Astronomy.Body.Sun, datePlus, true).Length() * AU_KM;
  const radialVelocityKmS = (distKmPlus - distKmMinus) / (2 * halfIntervalSeconds);

  // 3. Temps-lumière (Light-Time)
  const lightTimeSec = distKm / SPEED_OF_LIGHT_KM_S;
  const lightTimeTenths = Math.round(lightTimeSec * 10);
  const ltMin = Math.floor(lightTimeTenths / 600);
  const ltSec = (lightTimeTenths % 600) / 10;
  const lightTimeStr = `${ltMin}m ${ltSec.toFixed(1)}s`;

  // 4. Diamètre angulaire apparent
  const angularDiameterRad = 2 * Math.asin(SOLAR_RADIUS_KM / distKm);
  const angularDiameterArcMin = (angularDiameterRad * 180 * 60) / Math.PI;
  const diameterTenthsArcSec = Math.round(angularDiameterArcMin * 600);
  const diamMin = Math.floor(diameterTenthsArcSec / 600);
  const diamSec = (diameterTenthsArcSec % 600) / 10;
  const angularDiameterStr = `${diamMin}' ${diamSec.toFixed(1)}"`;

  // 5. Sous-point Solaire Terrestre (Zénith direct 90.0°)
  const siderealHours = Astronomy.SiderealTime(date);
  const sunGhaDeg = (siderealHours * 15 - sunGeoEq.ra * 15 + 360) % 360;
  let subSolarLon = -sunGhaDeg;
  while (subSolarLon < -180) subSolarLon += 360;
  while (subSolarLon > 180) subSolarLon -= 360;
  const subSolarLat = sunGeoEq.dec;

  const latHem = subSolarLat >= 0 ? 'N' : 'S';
  const lonHem = subSolarLon >= 0 ? 'E' : 'W';
  const subSolarCoordsStr = `${Math.abs(subSolarLat).toFixed(2)}°${latHem}, ${Math.abs(subSolarLon).toFixed(2)}°${lonHem}`;
  const subSolarRegion = getSubSolarRegion(subSolarLat, subSolarLon);

  const distanceToSubSolarKm = calculateGreatCircleDistanceKm(lat, lon, subSolarLat, subSolarLon);
  const distanceToSubSolarStr = `${Math.round(distanceToSubSolarKm).toLocaleString('fr-FR')} km`;

  // 6. Orientation Physique du Pôle Nord Solaire (Carrington P)
  // Formule complète de l'angle de position P du pôle nord solaire par rapport au nord céleste (Meeus chap. 29)
  const polePosAngleDeg = getSolarPPositionAngle(date);

  // B0 (latitude héliographique du centre du disque) avec le nœud de l'axe à l'époque.
  const sunEcl = Astronomy.SunPosition(date);
  const lambdaDeg = sunEcl.elon;
  const nodeLongitudeDeg = getSolarAxisNodeLongitude(date);
  const sinB0 =
    Math.sin(((lambdaDeg - nodeLongitudeDeg) * Math.PI) / 180) *
    Math.sin((7.25 * Math.PI) / 180);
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
