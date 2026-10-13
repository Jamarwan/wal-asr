import * as Astronomy from 'astronomy-engine';
import { SupportedLanguage, toArabicDigits, getWindDirectionLabel } from './i18n/translations';

export interface StarCatalogItem {
  key: string;
  name: { fr: string; ar: string; en: string };
  constellation: { fr: string; ar: string; en: string };
  ra: number;
  dec: number;
  mag: number;
  distLy: number;
}

export const BRIGHT_STARS: StarCatalogItem[] = [
  { key: 'sirius', name: { fr: 'Sirius', ar: 'الشعرى اليمانية', en: 'Sirius' }, constellation: { fr: 'Grand Chien', ar: 'الكلب الأكبر', en: 'Canis Major' }, ra: 6.75, dec: -16.72, mag: -1.46, distLy: 8.6 },
  { key: 'canopus', name: { fr: 'Canopus', ar: 'سهيل', en: 'Canopus' }, constellation: { fr: 'Carène', ar: 'القاعدة', en: 'Carina' }, ra: 6.40, dec: -52.70, mag: -0.74, distLy: 310 },
  { key: 'arcturus', name: { fr: 'Arcturus', ar: 'السماك الرامح', en: 'Arcturus' }, constellation: { fr: 'Bouvier', ar: 'العوّاء', en: 'Boötes' }, ra: 14.26, dec: 19.18, mag: -0.05, distLy: 36.7 },
  { key: 'vega', name: { fr: 'Véga', ar: 'النسر الواقع', en: 'Vega' }, constellation: { fr: 'Lyre', ar: 'القيثارة', en: 'Lyra' }, ra: 18.62, dec: 38.78, mag: 0.03, distLy: 25.0 },
  { key: 'capella', name: { fr: 'Capella', ar: 'العيوق', en: 'Capella' }, constellation: { fr: 'Cocher', ar: 'ممسك الأعنة', en: 'Auriga' }, ra: 5.28, dec: 46.00, mag: 0.08, distLy: 42.9 },
  { key: 'rigel', name: { fr: 'Rigel', ar: 'رجل الجوزاء', en: 'Rigel' }, constellation: { fr: 'Orion', ar: 'الجبار', en: 'Orion' }, ra: 5.24, dec: -8.20, mag: 0.13, distLy: 860 },
  { key: 'procyon', name: { fr: 'Procyon', ar: 'الشعرى الشامية', en: 'Procyon' }, constellation: { fr: 'Petit Chien', ar: 'الكلب الأصغر', en: 'Canis Minor' }, ra: 7.65, dec: 5.22, mag: 0.34, distLy: 11.4 },
  { key: 'betelgeuse', name: { fr: 'Bételgeuse', ar: 'إبط الجوزاء', en: 'Betelgeuse' }, constellation: { fr: 'Orion', ar: 'الجبار', en: 'Orion' }, ra: 5.92, dec: 7.41, mag: 0.50, distLy: 548 },
  { key: 'altair', name: { fr: 'Altaïr', ar: 'النسر الطائر', en: 'Altair' }, constellation: { fr: 'Aigle', ar: 'العقاب', en: 'Aquila' }, ra: 19.84, dec: 8.87, mag: 0.77, distLy: 16.7 },
  { key: 'aldebaran', name: { fr: 'Aldébaran', ar: 'الدبران', en: 'Aldebaran' }, constellation: { fr: 'Taureau', ar: 'الثور', en: 'Taurus' }, ra: 4.60, dec: 16.51, mag: 0.85, distLy: 65.3 },
  { key: 'antares', name: { fr: 'Antarès', ar: 'قلب العقرب', en: 'Antares' }, constellation: { fr: 'Scorpion', ar: 'العقرب', en: 'Scorpius' }, ra: 16.49, dec: -26.43, mag: 0.96, distLy: 550 },
  { key: 'spica', name: { fr: 'Spica', ar: 'السماك الأعزل', en: 'Spica' }, constellation: { fr: 'Vierge', ar: 'العذراء', en: 'Virgo' }, ra: 13.42, dec: -11.16, mag: 0.98, distLy: 250 },
  { key: 'pollux', name: { fr: 'Pollux', ar: 'رأس التوأم المؤخر', en: 'Pollux' }, constellation: { fr: 'Gémeaux', ar: 'التوأمان', en: 'Gemini' }, ra: 7.76, dec: 28.03, mag: 1.14, distLy: 33.8 },
  { key: 'fomalhaut', name: { fr: 'Fomalhaut', ar: 'فم الحوت', en: 'Fomalhaut' }, constellation: { fr: 'Poisson Austral', ar: 'الحوت الجنوبي', en: 'Piscis Austrinus' }, ra: 22.96, dec: -29.62, mag: 1.17, distLy: 25.1 },
  { key: 'deneb', name: { fr: 'Deneb', ar: 'ذنب الدجاجة', en: 'Deneb' }, constellation: { fr: 'Cygne', ar: 'الدجاجة', en: 'Cygnus' }, ra: 20.69, dec: 45.28, mag: 1.25, distLy: 2615 },
  { key: 'regulus', name: { fr: 'Régulus', ar: 'قلب الأسد', en: 'Regulus' }, constellation: { fr: 'Lion', ar: 'الأسد', en: 'Leo' }, ra: 10.14, dec: 11.97, mag: 1.36, distLy: 79.3 },
  { key: 'polaris', name: { fr: 'Polaire', ar: 'نجم الجدي', en: 'Polaris' }, constellation: { fr: 'Petite Ourse', ar: 'الدب الأصغر', en: 'Ursa Minor' }, ra: 2.53, dec: 89.26, mag: 1.98, distLy: 433 },
];

export interface PlanetCatalogItem {
  key: string;
  body: Astronomy.Body;
  color: string;
  name: { fr: string; ar: string; en: string };
}

export const PLANET_TARGETS: PlanetCatalogItem[] = [
  { key: 'mercury', body: Astronomy.Body.Mercury, color: '#94A3B8', name: { fr: 'Mercure', ar: 'عطارد', en: 'Mercury' } },
  { key: 'venus', body: Astronomy.Body.Venus, color: '#FCD34D', name: { fr: 'Vénus', ar: 'الزهرة', en: 'Venus' } },
  { key: 'mars', body: Astronomy.Body.Mars, color: '#EF4444', name: { fr: 'Mars', ar: 'المريخ', en: 'Mars' } },
  { key: 'jupiter', body: Astronomy.Body.Jupiter, color: '#FB923C', name: { fr: 'Jupiter', ar: 'المشتري', en: 'Jupiter' } },
  { key: 'saturn', body: Astronomy.Body.Saturn, color: '#FDE047', name: { fr: 'Saturne', ar: 'زحل', en: 'Saturn' } },
  { key: 'uranus', body: Astronomy.Body.Uranus, color: '#67E8F9', name: { fr: 'Uranus', ar: 'أورانوس', en: 'Uranus' } },
  { key: 'neptune', body: Astronomy.Body.Neptune, color: '#38BDF8', name: { fr: 'Neptune', ar: 'نبتون', en: 'Neptune' } },
  { key: 'pluto', body: Astronomy.Body.Pluto, color: '#C084FC', name: { fr: 'Pluton', ar: 'بلوتو', en: 'Pluto' } },
];

// Canevas de projection normalisé (Falak 360°)
export const VB = 340;
export const CX = VB / 2;
export const CY = VB / 2;
export const R_HORIZON = 135;

export interface VisibleBodyItem {
  id: string;
  key: string;
  type: 'moon' | 'planet' | 'star' | 'sun';
  name: string;
  categoryOrConstellation: string;
  altitude: number;
  altitudeFormatted: string;
  azimuth: number;
  azimuthFormatted: string;
  directionLabel: string;
  magnitude: number;
  mag: number;
  magnitudeFormatted: string;
  color: string;
  // Stereographic projection for SkyMapView
  x: number;
  y: number;
  dotR: number;
  label?: string;
  illum?: number;
  illumStr?: string;
  illuminationPct?: number;
  illuminationStr?: string;
  labelX?: number;
  labelY?: number;
  distLy?: number;
}

export interface CelestialSkyResult {
  allVisible: VisibleBodyItem[];
  planetsAndMoon: VisibleBodyItem[];
  stars: VisibleBodyItem[];
  moon: VisibleBodyItem | null;
  sun: VisibleBodyItem | null;
  countTotal: number;
}

export function computeCelestialSky(
  lat: number,
  lon: number,
  date: Date = new Date(),
  language: SupportedLanguage = 'fr',
  elevation: number = 0
): CelestialSkyResult {
  const isRTL = language === 'ar';
  const obs = new Astronomy.Observer(lat, lon, elevation);

  // 1. Étoiles visibles
  const stars: VisibleBodyItem[] = [];
  for (const s of BRIGHT_STARS) {
    try {
      const h = Astronomy.Horizon(date, obs, s.ra, s.dec, 'normal');
      if (h.altitude > 0) {
        const r = ((90 - h.altitude) / 90) * R_HORIZON;
        const theta = (h.azimuth * Math.PI) / 180;
        const x = CX + r * Math.sin(theta);
        const y = CY - r * Math.cos(theta);
        const dotR = Math.max(1.3, Math.min(5.2, 4.4 - s.mag * 0.95));
        const name = s.name[language] || s.name.fr;
        const constellation = s.constellation[language] || s.constellation.fr;
        const dir = getWindDirectionLabel(h.azimuth, 'short', language);

        const altRound = Math.round(h.altitude * 10) / 10;
        const azRound = Math.round(h.azimuth);
        const altStr = `+${altRound.toFixed(1)}°`;
        const azStr = `${azRound}°`;
        const magStr = `${s.mag > 0 ? '+' : ''}${s.mag.toFixed(1)}`;

        stars.push({
          id: `star-${s.key}`,
          key: s.key,
          type: 'star',
          name,
          categoryOrConstellation: constellation,
          altitude: altRound,
          altitudeFormatted: isRTL ? toArabicDigits(altStr) : altStr,
          azimuth: azRound,
          azimuthFormatted: isRTL ? toArabicDigits(azStr) : azStr,
          directionLabel: dir,
          magnitude: s.mag,
          mag: s.mag,
          magnitudeFormatted: isRTL ? toArabicDigits(magStr) : magStr,
          color: '#F8FAFC',
          x,
          y,
          dotR,
          label: name,
          distLy: s.distLy,
        });
      }
    } catch {}
  }

  // 2. Planètes visibles
  const planets: VisibleBodyItem[] = [];
  for (const p of PLANET_TARGETS) {
    try {
      const eq = Astronomy.Equator(p.body, date, obs, true, true);
      const h = Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal');
      if (h.altitude > 0) {
        const r = ((90 - h.altitude) / 90) * R_HORIZON;
        const theta = (h.azimuth * Math.PI) / 180;
        const x = CX + r * Math.sin(theta);
        const y = CY - r * Math.cos(theta);
        const name = p.name[language] || p.name.fr;
        const dir = getWindDirectionLabel(h.azimuth, 'short', language);

        let mag = 0;
        try {
          const illum = Astronomy.Illumination(p.body, date);
          mag = Math.round(illum.mag * 10) / 10;
        } catch {}

        const altRound = Math.round(h.altitude * 10) / 10;
        const azRound = Math.round(h.azimuth);
        const altStr = `+${altRound.toFixed(1)}°`;
        const azStr = `${azRound}°`;
        const magStr = `${mag > 0 ? '+' : ''}${mag.toFixed(1)}`;

        const category = language === 'ar' ? 'كوكب' : language === 'en' ? 'Planet' : 'Planète';

        planets.push({
          id: `planet-${p.key}`,
          key: p.key,
          type: 'planet',
          name,
          categoryOrConstellation: category,
          altitude: altRound,
          altitudeFormatted: isRTL ? toArabicDigits(altStr) : altStr,
          azimuth: azRound,
          azimuthFormatted: isRTL ? toArabicDigits(azStr) : azStr,
          directionLabel: dir,
          magnitude: mag,
          mag,
          magnitudeFormatted: isRTL ? toArabicDigits(magStr) : magStr,
          color: p.color,
          x,
          y,
          dotR: 4.5,
          label: name,
        });
      }
    } catch {}
  }

  // 3. Lune
  let moon: VisibleBodyItem | null = null;
  try {
    const eqM = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
    const hM = Astronomy.Horizon(date, obs, eqM.ra, eqM.dec, 'normal');
    const illumM = Astronomy.Illumination(Astronomy.Body.Moon, date);
    if (hM.altitude > 0) {
      const r = ((90 - hM.altitude) / 90) * R_HORIZON;
      const theta = (hM.azimuth * Math.PI) / 180;
      const mx = CX + r * Math.sin(theta);
      const my = CY - r * Math.cos(theta);
      const pct = illumM.phase_fraction * 100;
      let illumStr = Math.round(pct).toString();
      if (pct >= 99.95) illumStr = '100';
      else if (pct >= 99.0) illumStr = pct.toFixed(1);
      else if (pct > 0 && pct < 1.0) illumStr = pct.toFixed(1);

      // Anti-collision label positioning
      const hasNeighborBelow =
        planets.some((p) => p.y >= my - 6 && Math.hypot(p.x - mx, p.y - my) < 32) ||
        stars.some((s) => s.y >= my - 6 && Math.hypot(s.x - mx, s.y - my) < 26);

      const labelAbove = hasNeighborBelow && my > 45;
      const labelY = labelAbove ? my - 17 : my + 19;
      const labelX = Math.max(CX - R_HORIZON + 30, Math.min(CX + R_HORIZON - 30, mx));

      const dir = getWindDirectionLabel(hM.azimuth, 'short', language);
      const altRound = Math.round(hM.altitude * 10) / 10;
      const azRound = Math.round(hM.azimuth);
      const altStr = `+${altRound.toFixed(1)}°`;
      const azStr = `${azRound}°`;
      const moonName = language === 'ar' ? 'القمر' : language === 'en' ? 'Moon' : 'Lune';
      const category = language === 'ar' ? 'قمر طبيعي' : language === 'en' ? 'Natural Satellite' : 'Satellite naturel';
      const magFormatted = `${illumStr}% ${language === 'ar' ? 'إضاءة' : language === 'en' ? 'illum.' : 'éclat'}`;

      moon = {
        id: 'moon',
        key: 'moon',
        type: 'moon',
        name: moonName,
        categoryOrConstellation: category,
        altitude: altRound,
        altitudeFormatted: isRTL ? toArabicDigits(altStr) : altStr,
        azimuth: azRound,
        azimuthFormatted: isRTL ? toArabicDigits(azStr) : azStr,
        directionLabel: dir,
        magnitude: illumM.mag,
        mag: illumM.mag,
        magnitudeFormatted: isRTL ? toArabicDigits(magFormatted) : magFormatted,
        color: '#F2E6C1',
        x: mx,
        y: my,
        dotR: 6.5,
        label: `${moonName} (${illumStr}%)`,
        illum: pct,
        illumStr,
        illuminationPct: pct,
        illuminationStr: illumStr,
        labelX,
        labelY,
      };
    }
  } catch {}

  // 4. Soleil (si au-dessus de l'horizon)
  let sun: VisibleBodyItem | null = null;
  try {
    const eqS = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
    const hS = Astronomy.Horizon(date, obs, eqS.ra, eqS.dec, 'normal');
    if (hS.altitude > 0) {
      const r = ((90 - hS.altitude) / 90) * R_HORIZON;
      const theta = (hS.azimuth * Math.PI) / 180;
      const sx = CX + r * Math.sin(theta);
      const sy = CY - r * Math.cos(theta);
      const dir = getWindDirectionLabel(hS.azimuth, 'short', language);
      const altRound = Math.round(hS.altitude * 10) / 10;
      const azRound = Math.round(hS.azimuth);
      const altStr = `+${altRound.toFixed(1)}°`;
      const azStr = `${azRound}°`;
      const sunName = language === 'ar' ? 'الشمس' : language === 'en' ? 'Sun' : 'Soleil';
      const category = language === 'ar' ? 'نجم مركزي' : language === 'en' ? 'Central Star' : 'Étoile centrale';

      sun = {
        id: 'sun',
        key: 'sun',
        type: 'sun',
        name: sunName,
        categoryOrConstellation: category,
        altitude: altRound,
        altitudeFormatted: isRTL ? toArabicDigits(altStr) : altStr,
        azimuth: azRound,
        azimuthFormatted: isRTL ? toArabicDigits(azStr) : azStr,
        directionLabel: dir,
        magnitude: -26.7,
        mag: -26.7,
        magnitudeFormatted: isRTL ? toArabicDigits('-26.7') : '-26.7',
        color: '#FBBF24',
        x: sx,
        y: sy,
        dotR: 8,
        label: sunName,
      };
    }
  } catch {}

  // Planètes et Lune regroupées
  const planetsAndMoon: VisibleBodyItem[] = [];
  if (moon) planetsAndMoon.push(moon);
  if (sun) planetsAndMoon.push(sun);
  planetsAndMoon.push(...planets);
  planetsAndMoon.sort((a, b) => b.altitude - a.altitude);

  // Étoiles triées par altitude décroissante
  stars.sort((a, b) => b.altitude - a.altitude);

  // Tous les astres visibles réunis et triés par altitude décroissante (du zénith vers l'horizon)
  const allVisible: VisibleBodyItem[] = [
    ...(moon ? [moon] : []),
    ...(sun ? [sun] : []),
    ...planets,
    ...stars,
  ];
  allVisible.sort((a, b) => b.altitude - a.altitude);

  const total = allVisible.length;

  return {
    allVisible,
    planetsAndMoon,
    stars,
    moon,
    sun,
    countTotal: total,
  };
}
