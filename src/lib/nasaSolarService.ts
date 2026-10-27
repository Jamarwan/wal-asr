import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Astronomy from 'astronomy-engine';

export interface EpicFrame {
  identifier: string;
  image: string;
  date: string;
  lat: number;
  lon: number;
  region: string;
  thumbUrl: string;
  hdUrl: string;
}

export interface NasaSolarPayload {
  frames: EpicFrame[];
  lastFetched: number;
  sdoContinuumUrl: string;
  sdoAia171Url: string;
}

const CACHE_KEY = '@walasr_nasa_solar_v1';

/**
 * URLs de flux direct NASA SDO avec renouvellement automatique de cache toutes les 15 minutes
 */
export function getLatestSdoUrl(channel: 'continuum' | 'aia171' | 'aia304'): string {
  const t = Math.floor(Date.now() / (15 * 60 * 1000));
  const base = channel === 'continuum'
    ? 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_HMIIC.jpg'
    : channel === 'aia171'
    ? 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0171.jpg'
    : 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0304.jpg';
  return `${base}?t=${t}`;
}

// URLs de flux direct NASA SDO (mis à jour en continu par le Goddard Space Flight Center en 1024px HD)
export const NASA_SDO_URLS = {
  get continuum() { return getLatestSdoUrl('continuum'); },
  get aia171() { return getLatestSdoUrl('aia171'); },
  get aia304() { return getLatestSdoUrl('aia304'); },
};

/**
 * Détermine le continent / océan principal sous le zénith solaire sans angle mort
 */
export function getSubSolarRegion(lat: number, lon: number): string {
  // Normalisation longitude (-180 à +180)
  let normLon = lon;
  while (normLon > 180) normLon -= 360;
  while (normLon < -180) normLon += 360;

  // Régions continentales
  if (normLon >= 34 && normLon <= 62 && lat >= 12 && lat <= 34) {
    return 'Péninsule Arabique & Proche-Orient';
  }
  if (normLon >= -18 && normLon <= 52 && lat >= -35 && lat <= 37) {
    return 'Continent Africain';
  }
  if (normLon >= -10 && normLon <= 42 && lat >= 36 && lat <= 72) {
    return 'Europe & Méditerranée';
  }
  if (normLon >= 60 && normLon <= 145 && lat >= -10 && lat <= 55) {
    return 'Asie & Sous-continent Indien';
  }
  if (normLon >= 110 && normLon <= 180 && lat >= -50 && lat <= 0) {
    return 'Océanie & Pacifique Sud';
  }
  if (normLon >= -170 && normLon <= -50 && lat >= 15 && lat <= 75) {
    return 'Amérique du Nord';
  }
  if (normLon >= -82 && normLon <= -34 && lat >= -56 && lat <= 13) {
    return 'Amérique du Sud';
  }

  // Océans
  if (normLon >= -65 && normLon <= 20) {
    return 'Océan Atlantique';
  }
  if (normLon > 20 && normLon < 110 && lat <= 30) {
    return 'Océan Indien';
  }
  return 'Océan Pacifique';
}

/**
 * Calcul rigoureux de l'angle parallactique solaire (q)
 * Indique l'orientation du grand cercle horaire par rapport au zénith local.
 */
export function calculateSolarParallacticAngle(
  latitudeDeg: number,
  declinationDeg: number,
  hourAngleHours: number
): number {
  const phi = (latitudeDeg * Math.PI) / 180;
  const delta = (declinationDeg * Math.PI) / 180;
  const H = (hourAngleHours * 15 * Math.PI) / 180;

  const sinH = Math.sin(H);
  const cosH = Math.cos(H);
  const tanPhi = Math.tan(phi);
  const cosDelta = Math.cos(delta);
  const sinDelta = Math.sin(delta);

  const numerator = sinH;
  const denominator = tanPhi * cosDelta - sinDelta * cosH;

  const qRad = Math.atan2(numerator, denominator);
  return (qRad * 180) / Math.PI;
}

export function getSolarAxisNodeLongitude(date: Date = new Date()): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  return 73.6667 + 1.3958333 * ((jd - 2396758) / 36525);
}

/**
 * Calcul astronomique de l'angle de position du pôle nord solaire (P)
 * Angle entre le Pôle Nord Céleste (équatorial) et le Pôle Nord de rotation du Soleil (Meeus chap. 29).
 * Varie entre -26.3° et +26.3° au cours de l'année.
 */
export function getSolarPPositionAngle(date: Date = new Date()): number {
  const K = getSolarAxisNodeLongitude(date);
  const I = 7.25;

  const sunPos = Astronomy.SunPosition(date);
  const lamRad = (sunPos.elon * Math.PI) / 180;
  const KRad = (K * Math.PI) / 180;
  const IRad = (I * Math.PI) / 180;
  const epsRad = (23.43928 * Math.PI) / 180;

  const x = Math.atan(-Math.cos(lamRad) * Math.tan(epsRad));
  const y = Math.atan(-Math.cos(lamRad - KRad) * Math.tan(IRad));
  return ((x + y) * 180) / Math.PI;
}

export const DEFAULT_EPIC_FRAMES: EpicFrame[] = [
  {
    identifier: "20261008000831",
    image: "epic_1b_20261008000831",
    date: "2026-10-08 00:03:42",
    lat: 3.03,
    lon: 170.6,
    region: "Océan Pacifique",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008000831.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008000831.jpg"
  },
  {
    identifier: "20261008015633",
    image: "epic_1b_20261008015633",
    date: "2026-10-08 01:51:44",
    lat: 3.03,
    lon: 143.59,
    region: "Océanie & Pacifique Sud",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008015633.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008015633.jpg"
  },
  {
    identifier: "20261008034435",
    image: "epic_1b_20261008034435",
    date: "2026-10-08 03:39:47",
    lat: 3.03,
    lon: 116.52,
    region: "Asie & Sous-continent Indien",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008034435.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008034435.jpg"
  },
  {
    identifier: "20261008053238",
    image: "epic_1b_20261008053238",
    date: "2026-10-08 05:27:49",
    lat: 3.0,
    lon: 89.48,
    region: "Asie & Sous-continent Indien",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008053238.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008053238.jpg"
  },
  {
    identifier: "20261008072040",
    image: "epic_1b_20261008072040",
    date: "2026-10-08 07:15:51",
    lat: 2.99,
    lon: 62.49,
    region: "Péninsule Arabique & Proche-Orient",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008072040.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008072040.jpg"
  },
  {
    identifier: "20261008090843",
    image: "epic_1b_20261008090843",
    date: "2026-10-08 09:03:54",
    lat: 2.95,
    lon: 35.43,
    region: "Péninsule Arabique & Proche-Orient",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008090843.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008090843.jpg"
  },
  {
    identifier: "20261008105645",
    image: "epic_1b_20261008105645",
    date: "2026-10-08 10:51:56",
    lat: 2.94,
    lon: 8.39,
    region: "Continent Africain",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008105645.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008105645.jpg"
  },
  {
    identifier: "20261008124448",
    image: "epic_1b_20261008124448",
    date: "2026-10-08 12:39:59",
    lat: 2.94,
    lon: -18.59,
    region: "Océan Atlantique",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008124448.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008124448.jpg"
  },
  {
    identifier: "20261008143250",
    image: "epic_1b_20261008143250",
    date: "2026-10-08 14:28:02",
    lat: 2.95,
    lon: -45.65,
    region: "Amérique du Sud",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008143250.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008143250.jpg"
  },
  {
    identifier: "20261008162053",
    image: "epic_1b_20261008162053",
    date: "2026-10-08 16:16:04",
    lat: 2.89,
    lon: -72.69,
    region: "Amérique du Sud",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008162053.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008162053.jpg"
  },
  {
    identifier: "20261008180855",
    image: "epic_1b_20261008180855",
    date: "2026-10-08 18:04:07",
    lat: 2.86,
    lon: -99.73,
    region: "Amérique du Nord",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008180855.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008180855.jpg"
  },
  {
    identifier: "20261008195658",
    image: "epic_1b_20261008195658",
    date: "2026-10-08 19:52:09",
    lat: 2.85,
    lon: -126.7,
    region: "Océan Pacifique",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008195658.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008195658.jpg"
  },
  {
    identifier: "20261008214500",
    image: "epic_1b_20261008214500",
    date: "2026-10-08 21:40:11",
    lat: 2.81,
    lon: -153.76,
    region: "Océan Pacifique",
    thumbUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/thumbs/epic_1b_20261008214500.jpg",
    hdUrl: "https://epic.gsfc.nasa.gov/archive/natural/2026/10/08/jpg/epic_1b_20261008214500.jpg"
  }
];

export const DEFAULT_PAYLOAD: NasaSolarPayload = {
  frames: DEFAULT_EPIC_FRAMES,
  lastFetched: 0,
  sdoContinuumUrl: NASA_SDO_URLS.continuum,
  sdoAia171Url: NASA_SDO_URLS.aia171,
};

let inMemoryCache: NasaSolarPayload = DEFAULT_PAYLOAD;

export function getInitialNasaSolarData(): NasaSolarPayload {
  return inMemoryCache || DEFAULT_PAYLOAD;
}

/**
 * Récupère les données NASA DSCOVR/EPIC et SDO avec stratégie de performance ultime :
 * 1. Retourne instantanément le cache mémoire / pré-chargé (0 ms).
 * 2. Rafraîchit en arrière-plan sans bloquer l'interface.
 */
export async function getNasaSolarData(forceRefresh = false): Promise<NasaSolarPayload> {
  // 1. Mémoire vive
  if (inMemoryCache && !forceRefresh && inMemoryCache.lastFetched > 0) {
    // Si le cache mémoire est déjà rafraîchi récemment (< 2h), on le renvoie
    const isFresh = Date.now() - inMemoryCache.lastFetched < 2 * 60 * 60 * 1000;
    if (isFresh) {
      return inMemoryCache;
    }
  }

  // 2. Cache persistant local
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed: NasaSolarPayload = JSON.parse(raw);
      if (parsed.frames && parsed.frames.length > 0) {
        inMemoryCache = parsed;
        const isFresh = Date.now() - parsed.lastFetched < 2 * 60 * 60 * 1000;
        if (isFresh && !forceRefresh) {
          return parsed;
        }
      }
    }
  } catch (err) {
    console.warn('[NasaSolarService] Erreur lecture cache:', err);
  }

  // 3. Appel réseau haute performance (NASA EPIC API) avec timeout tolérant de 25s
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    const response = await fetch('https://epic.gsfc.nasa.gov/api/natural', {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Wal-Asr Observatory)',
      },
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const items: any[] = await response.json();
      if (Array.isArray(items) && items.length > 0) {
        const frames: EpicFrame[] = items.map((item) => {
          const dateStr: string = item.date || '';
          const dateParts = dateStr.split(' ')[0]?.split('-') || ['2026', '10', '08'];
          const year = dateParts[0];
          const month = dateParts[1];
          const day = dateParts[2];
          const imgName: string = item.image;
          const coords = item.centroid_coordinates || {};
          const lat = coords.lat ?? 0;
          const lon = coords.lon ?? 0;

          return {
            identifier: item.identifier || imgName,
            image: imgName,
            date: dateStr,
            lat,
            lon,
            region: getSubSolarRegion(lat, lon),
            thumbUrl: `https://epic.gsfc.nasa.gov/archive/natural/${year}/${month}/${day}/thumbs/${imgName}.jpg`,
            hdUrl: `https://epic.gsfc.nasa.gov/archive/natural/${year}/${month}/${day}/jpg/${imgName}.jpg`,
          };
        });

        const payload: NasaSolarPayload = {
          frames,
          lastFetched: Date.now(),
          sdoContinuumUrl: NASA_SDO_URLS.continuum,
          sdoAia171Url: NASA_SDO_URLS.aia171,
        };

        inMemoryCache = payload;
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload)).catch(() => {});
        return payload;
      }
    }
  } catch (err) {
    console.warn('[NasaSolarService] Réseau indisponible ou timeout, utilisation cache par défaut:', err);
  }

  // Fallback garanti 100% sans jamais être null
  return inMemoryCache || DEFAULT_PAYLOAD;
}
