import React, { useState, useEffect, useMemo } from 'react';
import { AppState, AppStateStatus, View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Svg, {
  Path,
  Line,
  Rect,
  Circle,
  G,
  Text as SvgText,
  Image as SvgImage,
  Defs,
  ClipPath,
  LinearGradient as SvgLinearGradient,
  Stop as SvgStop,
} from 'react-native-svg';
import * as Astronomy from 'astronomy-engine';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { SupportedLanguage, toArabicDigits } from '../lib/i18n/translations';
import { MOON_FRAMES } from '../lib/moonFrameMap';
import { getMoonView } from '../lib/moonDisplay';
import { buildPolylinePath, PathPoint } from '../lib/skyPath';
import { BRIGHT_STARS } from '../lib/celestialService';
import { STAR_SPECTRA } from '../lib/starSpectra';
import { KAABA_COORDINATES } from '../lib/compass/qiblaMath';
import { computeTwilightEvent, horizonOf } from '../lib/celestialSphereService';

const CELESTIAL_PHOTOS: Record<string, any> = {
  sun: require('../assets/celestial/sun.png'),
  moon: require('../assets/celestial/moon.png'),
  mercury: require('../assets/celestial/mercury.png'),
  venus: require('../assets/celestial/venus.png'),
  mars: require('../assets/celestial/mars.png'),
  jupiter: require('../assets/celestial/jupiter.png'),
  saturn: require('../assets/celestial/saturn.png'),
  uranus: require('../assets/celestial/uranus.png'),
  neptune: require('../assets/celestial/neptune.png'),
  pluto: require('../assets/celestial/pluto.png'),
};

interface BodyConfig {
  key: string;
  body: Astronomy.Body;
  name: { fr: string; ar: string; en: string };
  size: { w: number; h: number };
  color: string;
}

const BODIES: BodyConfig[] = [
  { key: 'moon', body: Astronomy.Body.Moon, name: { fr: 'Lune', ar: 'القمر', en: 'Moon' }, size: { w: 26, h: 26 }, color: '#E2E8F0' },
  { key: 'sun', body: Astronomy.Body.Sun, name: { fr: 'Soleil', ar: 'الشمس', en: 'Sun' }, size: { w: 28, h: 28 }, color: '#FBBF24' },
  { key: 'saturn', body: Astronomy.Body.Saturn, name: { fr: 'Saturne', ar: 'زحل', en: 'Saturn' }, size: { w: 34, h: 18 }, color: '#FDE047' },
  { key: 'jupiter', body: Astronomy.Body.Jupiter, name: { fr: 'Jupiter', ar: 'المشتري', en: 'Jupiter' }, size: { w: 26, h: 26 }, color: '#FB923C' },
  { key: 'mars', body: Astronomy.Body.Mars, name: { fr: 'Mars', ar: 'المريخ', en: 'Mars' }, size: { w: 20, h: 20 }, color: '#EF4444' },
  { key: 'venus', body: Astronomy.Body.Venus, name: { fr: 'Vénus', ar: 'الزهرة', en: 'Venus' }, size: { w: 22, h: 22 }, color: '#FCD34D' },
  { key: 'mercury', body: Astronomy.Body.Mercury, name: { fr: 'Mercure', ar: 'عطارد', en: 'Mercury' }, size: { w: 18, h: 18 }, color: '#94A3B8' },
  { key: 'neptune', body: Astronomy.Body.Neptune, name: { fr: 'Neptune', ar: 'نبتون', en: 'Neptune' }, size: { w: 22, h: 22 }, color: '#38BDF8' },
  { key: 'uranus', body: Astronomy.Body.Uranus, name: { fr: 'Uranus', ar: 'أورانوس', en: 'Uranus' }, size: { w: 22, h: 22 }, color: '#67E8F9' },
  { key: 'pluto', body: Astronomy.Body.Pluto, name: { fr: 'Pluton', ar: 'بلوتو', en: 'Pluto' }, size: { w: 18, h: 18 }, color: '#C084FC' },
];

// Paramètres géométriques SVG (largeur 340, hauteur 540 — dôme fluide sans cassure)
// X : 170 = Sud (180°), 92 = Est (90°), 248 = Ouest (270°) ; échelle azimut : 78 px pour 90°
// Y : 510 = horizon (0°), 35 = zénith (90°)
const X_CENTER = 170;
const PX_PER_AZ_DEG = 78 / 90;
const Y_HORIZON = 510;
const PX_PER_ALT_DEG = 475 / 90;

const chartX = (azimuthDeg: number) => X_CENTER + (((azimuthDeg - 180 + 540) % 360) - 180) * PX_PER_AZ_DEG;
const chartY = (altitudeDeg: number) => Y_HORIZON - altitudeDeg * PX_PER_ALT_DEG;

function makeObserver(viewMode: 'local' | 'kaaba', lat: number, lon: number): Astronomy.Observer {
  return new Astronomy.Observer(lat, lon, viewMode === 'kaaba' ? KAABA_COORDINATES.elevation : 0);
}

// Échantillonnage fin et continu pour un dôme parfaitement arrondi au sommet
const PATH_TIME_OFFSETS_H: number[] = (() => {
  const offsets: number[] = [];
  for (let t = -7.5; t < -1.5; t += 0.1) offsets.push(t);
  for (let t = -1.5; t <= 1.5; t += 0.02) offsets.push(t);
  for (let t = 1.52; t <= 7.5; t += 0.1) offsets.push(t);
  return offsets;
})();

/**
 * Trajectoire diurne réelle d'un astre autour de son prochain passage au méridien.
 * Le chemin est COUPÉ sous l'horizon et quand l'azimut franchit 0°/360° (astre passant au nord du zénith).
 */
function computeDiurnalPath(body: Astronomy.Body, obs: Astronomy.Observer, ref: Date): string {
  try {
    const searchStart = new Date(ref.getTime() - 12 * 3600000);
    let transitTime = Astronomy.SearchHourAngle(body, obs, 0, searchStart).time.date;
    if (ref.getTime() - transitTime.getTime() > 12 * 3600000) {
      transitTime = Astronomy.SearchHourAngle(body, obs, 0, new Date(transitTime.getTime() + 3600000)).time.date;
    }
    const points: PathPoint[] = [];
    for (const tOffset of PATH_TIME_OFFSETS_H) {
      const sampleTime = new Date(transitTime.getTime() + tOffset * 3600000);
      const eq = Astronomy.Equator(body, sampleTime, obs, true, true);
      const h = horizonOf(sampleTime, obs, eq.ra, eq.dec);
      points.push({
        x: chartX(h.azimuth),
        y: chartY(Math.max(0, h.altitude)),
        visible: h.altitude >= -0.5,
      });
    }
    return buildPolylinePath(points);
  } catch (e) {
    return '';
  }
}

// Gradient dynamique Jour/Nuit base sur l altitude solaire
// sunAlt en degres : +90 (zenith) -> 0 (horizon) -> -18 (nuit astronomique)
function lerpHex(a: string, b: string, t: number): string {
  const parse = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl2 = Math.round(ab + (bb - ab) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl2.toString(16).padStart(2, '0')}`;
}

interface SkyGradient {
  top: string; mid: string; bot: string;
  starOpacity: number;
  textColor: string;
  accentColor: string;
  gridColor: string;
  gridOpacity: number;
  labelFill: string;
  labelStroke: string;
}

interface SkyKeyframe extends SkyGradient { alt: number }

const SKY_KEYFRAMES: SkyKeyframe[] = [
  { alt: 50, top: '#0d47a1', mid: '#1976d2', bot: '#90caf9', starOpacity: 0,
    textColor: '#082a5e', accentColor: '#01579b', gridColor: '#1565c0', gridOpacity: 0.28,
    labelFill: '#041a3a', labelStroke: '#ffffff' },
  { alt: 20, top: '#1565c0', mid: '#2196f3', bot: '#b3e5fc', starOpacity: 0,
    textColor: '#0d2a4f', accentColor: '#0277bd', gridColor: '#1976d2', gridOpacity: 0.30,
    labelFill: '#0a1e38', labelStroke: '#ffffff' },
  { alt: 6, top: '#1a4f8c', mid: '#4a97d0', bot: '#fce4a0', starOpacity: 0,
    textColor: '#1a3a5c', accentColor: '#0d5a9a', gridColor: '#1e6db5', gridOpacity: 0.32,
    labelFill: '#0f2438', labelStroke: '#ffffff' },
  { alt: 1, top: '#0f2044', mid: '#c0561a', bot: '#ff8c00', starOpacity: 0.04,
    textColor: '#f9c84a', accentColor: '#ff8c00', gridColor: '#e06010', gridOpacity: 0.42,
    labelFill: '#ffffff', labelStroke: '#5c1a00' },
  { alt: 0, top: '#0c1a3a', mid: '#8b2e0a', bot: '#e85c0a', starOpacity: 0.10,
    textColor: '#f5c040', accentColor: '#e85c0a', gridColor: '#b04010', gridOpacity: 0.42,
    labelFill: '#ffffff', labelStroke: '#000000' },
  { alt: -3, top: '#090f2a', mid: '#5a2050', bot: '#c04028', starOpacity: 0.20,
    textColor: '#e8b060', accentColor: '#c04028', gridColor: '#6b2a7a', gridOpacity: 0.40,
    labelFill: '#ffffff', labelStroke: '#000000' },
  { alt: -6, top: '#060a20', mid: '#2a1a48', bot: '#6a2030', starOpacity: 0.30,
    textColor: '#d4a020', accentColor: '#c0401a', gridColor: '#4a2a6a', gridOpacity: 0.38,
    labelFill: '#ffffff', labelStroke: '#000000' },
  { alt: -12, top: '#03070f', mid: '#07102a', bot: '#111838', starOpacity: 0.37,
    textColor: '#e8b820', accentColor: '#d4a010', gridColor: '#2a3a6a', gridOpacity: 0.35,
    labelFill: '#ffffff', labelStroke: '#000000' },
  { alt: -25, top: '#020608', mid: '#040a18', bot: '#060e22', starOpacity: 0.42,
    textColor: '#facc15', accentColor: '#fde047', gridColor: '#334155', gridOpacity: 0.34,
    labelFill: '#ffffff', labelStroke: '#000000' },
];

function lerpKeyframe(a: SkyKeyframe, b: SkyKeyframe, t: number): SkyGradient {
  const n = (x: number, y: number) => x + (y - x) * t;
  return {
    top: lerpHex(a.top, b.top, t), mid: lerpHex(a.mid, b.mid, t), bot: lerpHex(a.bot, b.bot, t),
    starOpacity: n(a.starOpacity, b.starOpacity),
    textColor: lerpHex(a.textColor, b.textColor, t),
    accentColor: lerpHex(a.accentColor, b.accentColor, t),
    gridColor: lerpHex(a.gridColor, b.gridColor, t),
    gridOpacity: n(a.gridOpacity, b.gridOpacity),
    labelFill: lerpHex(a.labelFill, b.labelFill, t),
    labelStroke: lerpHex(a.labelStroke, b.labelStroke, t),
  };
}

function getSkyGradient(sunAlt: number): SkyGradient {
  const kf = SKY_KEYFRAMES;
  if (sunAlt >= kf[0].alt) return kf[0];
  if (sunAlt <= kf[kf.length - 1].alt) return kf[kf.length - 1];
  for (let i = 0; i < kf.length - 1; i++) {
    const hi = kf[i]; const lo = kf[i + 1];
    if (sunAlt <= hi.alt && sunAlt >= lo.alt) {
      const t = (hi.alt - sunAlt) / (hi.alt - lo.alt);
      return lerpKeyframe(hi, lo, t);
    }
  }
  return kf[kf.length - 1];
}

function toDms(deg: number, isAlt: boolean = false): string {
  // Arrondi à la seconde d'arc AVANT découpage : évite « 60" » et un « -0°00'00" » parasite.
  const totalArcsec = Math.round(Math.abs(deg) * 3600);
  const d = Math.floor(totalArcsec / 3600);
  const m = Math.floor((totalArcsec % 3600) / 60);
  const sec = totalArcsec % 60;
  const sign = totalArcsec === 0 ? (isAlt ? '+' : '') : deg < 0 ? '-' : isAlt ? '+' : '';
  return `${sign}${d}\u00B0${m.toString().padStart(2, '0')}'${sec.toString().padStart(2, '0')}"`;
}

function formatCountdown(totalSec: number, language: string = 'fr'): string {
  if (totalSec <= 0) return language === 'ar' ? 'الآن' : 'Maintenant';
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const mUnit = language === 'fr' ? 'mn' : 'm';
  if (h > 0) {
    return `${h}h ${m.toString().padStart(2, '0')}${mUnit} ${s.toString().padStart(2, '0')}s`;
  }
  return `${m}${mUnit} ${s.toString().padStart(2, '0')}s`;
}

interface BodyEntry {
  key: string;
  body: Astronomy.Body;
  name: string;
  color: string;
  alt: number;
  az: number;
  altDms: string;
  azDms: string;
  rateAltStr: string;
  isRising: boolean;
  distStr: string;
  x: number;
  y: number;
  w: number;
  h: number;
  labelPlacement: 'top' | 'bottom' | 'left' | 'right';
}

interface StarEntry {
  key: string;
  name: string;
  constellation: string;
  alt: number;
  az: number;
  x: number;
  y: number;
  mag: number;
  distLy: number;
  coreR: number;
  haloR: number;
  glowR: number;
  spikeLen: number;
  coreColor: string;
  glowColor: string;
  tintColor: string;
  isSuper: boolean;
  opacity: number;
  labelPlacement: 'top' | 'bottom';
  labelX: number;
  labelY: number;
}

export interface CelestialMeridianSkyChartProps {
  lat: number;
  lon: number;
  cityName?: string;
  language?: SupportedLanguage;
  /** Passer false quand l'écran n'est pas visible (onglet inactif) : arrête l'horloge et les calculs. */
  isActive?: boolean;
}

export function CelestialMeridianSkyChart({
  lat,
  lon,
  cityName,
  language = 'fr',
  isActive = true,
}: CelestialMeridianSkyChartProps) {
  const { theme, isDark } = useTheme();
  const isRTL = language === 'ar';

  // Horloge 100% temps réel à la seconde (affichage, positions, vitesses, décompte)
  const [now, setNow] = useState<Date>(() => new Date());
  const [showNames, setShowNames] = useState(true);
  const [showPath, setShowPath] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'local' | 'kaaba'>('local');
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  const effectiveLat = viewMode === 'kaaba' ? KAABA_COORDINATES.latitude : lat;
  const effectiveLon = viewMode === 'kaaba' ? KAABA_COORDINATES.longitude : lon;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', setAppState);
    return () => subscription.remove();
  }, []);

  // Horloge calée sur la seconde réelle : chaque tick relit l'heure système (aucune dérive cumulée)
  // et tombe juste après le changement de seconde, donc l'affichage ne saute ni ne double une seconde.
  useEffect(() => {
    if (appState !== 'active' || !isActive) return;
    let timer: ReturnType<typeof setTimeout>;
    const secondNow = () => new Date(Math.floor(Date.now() / 1000) * 1000);
    const tick = () => {
      setNow(secondNow());
      timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    setNow(secondNow());
    timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    return () => clearTimeout(timer);
  }, [appState, isActive]);

  // ── Calculs par tranches de temps (pas à chaque seconde) ──
  // Transits : recalculés toutes les 10 s. Trajectoires diurnes : toutes les 60 s, et seulement si
  // « Afficher les chemins » est coché (la trajectoire réelle est fixe autour du transit).
  // Étoiles : conversion J2000 → équateur de la date toutes les 60 s (précession ≈ 0,37° depuis 2000).
  const transitBucket = Math.floor(now.getTime() / 10000);
  const minuteBucket = Math.floor(now.getTime() / 60000);

  const transits = useMemo(() => {
    const obs = makeObserver(viewMode, effectiveLat, effectiveLon);
    const ref = new Date(transitBucket * 10000);
    const out: Array<{ key: string; date: Date }> = [];
    for (const b of BODIES) {
      try {
        const t = Astronomy.SearchHourAngle(b.body, obs, 0, ref);
        out.push({ key: b.key, date: t.time.date });
      } catch (e) {}
    }
    return out;
  }, [effectiveLat, effectiveLon, viewMode, transitBucket]);

  const paths = useMemo(() => {
    if (!showPath) return { moonPathD: '', sunPathD: '' };
    const obs = makeObserver(viewMode, effectiveLat, effectiveLon);
    const ref = new Date(minuteBucket * 60000);
    return {
      moonPathD: computeDiurnalPath(Astronomy.Body.Moon, obs, ref),
      sunPathD: computeDiurnalPath(Astronomy.Body.Sun, obs, ref),
    };
  }, [effectiveLat, effectiveLon, viewMode, minuteBucket, showPath]);

  const starsOfDate = useMemo(() => {
    const time = new Date(minuteBucket * 60000);
    let rot: Astronomy.RotationMatrix | null = null;
    try {
      rot = Astronomy.Rotation_EQJ_EQD(time);
    } catch (e) {}
    return BRIGHT_STARS.map((s) => {
      if (!rot) return { ra: s.ra, dec: s.dec };
      try {
        const v = Astronomy.VectorFromSphere(new Astronomy.Spherical(s.dec, s.ra * 15, 1), time);
        const eq = Astronomy.EquatorFromVector(Astronomy.RotateVector(rot, v));
        return { ra: eq.ra, dec: eq.dec };
      } catch (e) {
        return { ra: s.ra, dec: s.dec };
      }
    });
  }, [minuteBucket]);

  // ── Calculs LÉGERS, refaits à chaque seconde ──
  const live = useMemo(() => {
    const obs = makeObserver(viewMode, effectiveLat, effectiveLon);
    const next1s = new Date(now.getTime() + 1000);

    const list: BodyEntry[] = [];

    for (const b of BODIES) {
      try {
        const eq0 = Astronomy.Equator(b.body, now, obs, true, true);
        const h0 = horizonOf(now, obs, eq0.ra, eq0.dec);

        const eq1 = Astronomy.Equator(b.body, next1s, obs, true, true);
        const h1 = horizonOf(next1s, obs, eq1.ra, eq1.dec);

        const rateAltArcsec = (h1.altitude - h0.altitude) * 3600;
        const isRising = rateAltArcsec >= 0;
        const rateAltStr = `${isRising ? '↗ +' : '↘ '}${rateAltArcsec.toFixed(1)}"/s`;

        const altDms = toDms(h0.altitude, true);
        const azDms = toDms(h0.azimuth, false);

        let distStr = '';
        if (b.key === 'moon') {
          const km = Math.round(eq0.dist * 149597870.7);
          distStr = isRTL
            ? `${toArabicDigits(km.toLocaleString('fr-FR'))} كم`
            : `${km.toLocaleString('fr-FR')} km`;
        } else {
          distStr = isRTL
            ? `${toArabicDigits(eq0.dist.toFixed(2))} و.ف`
            : `${eq0.dist.toFixed(2)} UA`;
        }

        list.push({
          key: b.key,
          body: b.body,
          name: b.name[language] || b.name.fr,
          color: b.color,
          alt: h0.altitude,
          az: h0.azimuth,
          altDms,
          azDms,
          rateAltStr,
          isRising,
          distStr,
          x: chartX(h0.azimuth),
          y: chartY(h0.altitude),
          w: b.size.w,
          h: b.size.h,
          labelPlacement: 'top',
        });
      } catch (e) {}
    }

    // Prochain passage au méridien (hors Soleil), recalculé à chaque seconde
    let nearestTransit: { name: string; seconds: number } | null = null;
    for (const tr of transits) {
      if (tr.key === 'sun') continue;
      const seconds = Math.round((tr.date.getTime() - now.getTime()) / 1000);
      if (seconds >= 0 && seconds <= 90000 && (!nearestTransit || seconds < nearestTransit.seconds)) {
        const cfg = BODIES.find((bb) => bb.key === tr.key);
        nearestTransit = { name: cfg ? cfg.name[language] || cfg.name.fr : tr.key, seconds };
      }
    }

    const visible = list.filter((item) => item.alt > 0 && item.x >= 14 && item.x <= 326 && item.y >= 15 && item.y <= 515);

    // Ajustement anti-collision des labels verticaux et latéraux (Lune, planètes)
    for (let i = 0; i < visible.length; i++) {
      for (let j = i + 1; j < visible.length; j++) {
        const a = visible[i];
        const b = visible[j];
        if (Math.abs(a.x - b.x) < 32 && Math.abs(a.y - b.y) < 28) {
          const isAMoon = a.key === 'moon';
          const isBMoon = b.key === 'moon';
          if (isAMoon || isBMoon) {
            const moon = isAMoon ? a : b;
            const other = isAMoon ? b : a;
            // La Lune reste en 'top' si proche de l'horizon pour ne pas descendre sous Y_HORIZON
            if (moon.y + 20 > Y_HORIZON) {
              moon.labelPlacement = 'top';
            }
            // L'autre astre en conjonction étroite est décalé latéralement pour ne pas barrer la Lune
            other.labelPlacement = other.x <= moon.x ? 'left' : 'right';
          } else {
            if (a.y > b.y) {
              a.labelPlacement = 'bottom';
              b.labelPlacement = 'top';
            } else {
              b.labelPlacement = 'bottom';
              a.labelPlacement = 'top';
            }
          }
        }
      }
    }

    // Altitude solaire pour piloter le réalisme optique diurne et crépusculaire
    const sunEntry = list.find((b) => b.key === 'sun');
    const sunAltitude = sunEntry ? sunEntry.alt : -90;

    // ── Étoiles visibles au-dessus de l'horizon ──
    const starList: StarEntry[] = [];

    for (let si = 0; si < BRIGHT_STARS.length; si++) {
      const s = BRIGHT_STARS[si];
      try {
        const sd = starsOfDate[si];
        const h0 = horizonOf(now, obs, sd.ra, sd.dec);
        if (h0.altitude > 0) {
          const x = chartX(h0.azimuth);
          const y = chartY(h0.altitude);

          if (x >= 14 && x <= 326 && y >= 15 && y <= 512) {
            // Réalisme optique :
            // 1. Plein jour (sunAltitude >= 0°) : les étoiles disparaissent (opacité = 0).
            // 2. Crépuscule (0° > sunAltitude > -12°) : émergence graduelle selon la magnitude de chaque étoile.
            // 3. Nuit noire (sunAltitude <= -12°) : opacité et rayonnement à 100%.
            let starOpacity = 0;
            if (sunAltitude < 0) {
              const altStart = Math.min(-0.5, -1.0 - (s.mag + 1.5) * 1.5);
              const altFull = -12.0;
              if (sunAltitude <= altFull) {
                starOpacity = 1.0;
              } else if (sunAltitude < altStart) {
                const t = (altStart - sunAltitude) / (altStart - altFull);
                starOpacity = Math.min(1.0, Math.max(0, 0.5 - 0.5 * Math.cos(t * Math.PI)));
              }
            }

            if (starOpacity <= 0.01) {
              continue;
            }

            const spec = STAR_SPECTRA[s.key] || {
              core: '#FFFFFF',
              glow: '#E2E8F0',
              tint: 'rgba(226, 232, 240, 0.35)',
              isSuperBright: false,
            };

            // Règle Mix Proximité & Magnitude :
            // 1. Proximité : plus l'étoile est proche (ex: Sirius 8.6 al), plus le point central est grand
            const logMin = Math.log(8.0);
            const logMax = Math.log(3000.0);
            const logD = Math.log(Math.max(8.0, s.distLy));
            const proximityNorm = Math.max(0, Math.min(1, (logMax - logD) / (logMax - logMin)));
            const coreR = 1.6 + 2.2 * proximityNorm; // 1.6px à 3.8px

            // 2. Magnitude visuelle : plus la magnitude est faible/négative, plus le halo rayonne
            const magWeight = Math.max(0, Math.min(1, (2.5 - s.mag) / 4.0));
            const glowR = coreR + 1.8 + 4.5 * magWeight;
            const haloR = coreR + 0.8 + 2.2 * magWeight;
            const isSuper = spec.isSuperBright || s.mag <= 0.6;
            const spikeLen = isSuper ? glowR * 1.35 : 0;

            const name = s.name[language] || s.name.fr;
            const constellation = s.constellation[language] || s.constellation.fr;

            starList.push({
              key: s.key,
              name,
              constellation,
              alt: h0.altitude,
              az: h0.azimuth,
              x,
              y,
              mag: s.mag,
              distLy: s.distLy,
              coreR,
              haloR,
              glowR,
              spikeLen,
              coreColor: spec.core,
              glowColor: spec.glow,
              tintColor: spec.tint,
              isSuper,
              opacity: starOpacity,
              labelPlacement: 'top',
              labelX: Math.max(24, Math.min(316, x)),
              labelY: y - glowR - 4,
            });
          }
        }
      } catch (e) {}
    }

    // Ajustement anti-collision des labels entre étoiles et planètes
    for (let i = 0; i < starList.length; i++) {
      const st = starList[i];
      // Anti-collision avec les planètes visibles
      for (const pl of visible) {
        if (Math.abs(st.x - pl.x) < 30 && Math.abs(st.y - pl.y) < 24) {
          if (st.y < pl.y) {
            st.labelPlacement = 'top';
            st.labelY = st.y - st.glowR - 4;
            pl.labelPlacement = 'bottom';
          } else {
            st.labelPlacement = 'bottom';
            st.labelY = st.y + st.glowR + 11;
            pl.labelPlacement = 'top';
          }
        }
      }
      // Anti-collision entre étoiles
      for (let j = i + 1; j < starList.length; j++) {
        const other = starList[j];
        if (Math.abs(st.x - other.x) < 26 && Math.abs(st.y - other.y) < 20) {
          if (st.y < other.y) {
            st.labelPlacement = 'top';
            st.labelY = st.y - st.glowR - 4;
            other.labelPlacement = 'bottom';
            other.labelY = other.y + other.glowR + 11;
          } else {
            st.labelPlacement = 'bottom';
            st.labelY = st.y + st.glowR + 11;
            other.labelPlacement = 'top';
            other.labelY = other.y - other.glowR - 4;
          }
        }
      }
    }

    // Cliché NASA de la phase lunaire et orientation physique, recalculés à la seconde.
    const moonView = getMoonView(now, effectiveLat, effectiveLon);

    return {
      visibleBodies: visible,
      visibleStars: starList,
      allBodiesList: list,
      nextTransit: nearestTransit,
      currentMoonPhoto: MOON_FRAMES[moonView.frameNumber],
      moonRotationDeg: moonView.rotationDeg,
      sunAltitude,
    };
  }, [effectiveLat, effectiveLon, viewMode, now, language, transits, starsOfDate]);

  const {
    visibleBodies,
    visibleStars,
    allBodiesList,
    nextTransit,
    currentMoonPhoto,
    moonRotationDeg,
    sunAltitude,
  } = live;
  const trajectoryPathD = paths.moonPathD;
  const sunTrajectoryPathD = paths.sunPathD;

  // La face sombre de la photo est noire et opaque : de jour, on atténue la photo pour qu'elle ne
  // forme pas un disque noir sur le ciel bleu (opacité 0.62 en plein jour → 1 à partir de -6°).
  const moonPhotoOpacity =
    sunAltitude >= 0 ? 0.62 : sunAltitude <= -6 ? 1 : 0.62 + 0.38 * (-sunAltitude / 6);

  // Seules les métriques du Soleil et de la Lune sont affichées (exactement comme l'application de référence)
  const telemetryBodies = useMemo(() => {
    const moon = allBodiesList.find((b) => b.key === 'moon');
    const sun = allBodiesList.find((b) => b.key === 'sun');
    return [moon, sun].filter(Boolean) as BodyEntry[];
  }, [allBodiesList]);

  // Gradient dynamique du ciel calculé depuis l'altitude solaire
  const skyGrad = getSkyGradient(sunAltitude);

  // Fuseau horaire d'affichage (Riyad pour la Kaaba, sinon fuseau local du téléphone)
  const effectiveTz = viewMode === 'kaaba' ? 'Asia/Riyadh' : undefined;

  // Statut crépusculaire dynamique recalculé à chaque seconde.
  // Le libellé n'évolue qu'à la minute : on le recalcule toutes les 10 s (deux recherches de
  // lever/coucher + la plage horaire sont trop coûteuses pour être refaites chaque seconde).
  const twilightEvent = useMemo(() => {
    return computeTwilightEvent(effectiveLat, effectiveLon, new Date(transitBucket * 10000), language, effectiveTz);
  }, [effectiveLat, effectiveLon, transitBucket, language, effectiveTz]);

  // Formatage de la date, heure et localisation
  const timeString = now.toLocaleTimeString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    ...(effectiveTz ? { timeZone: effectiveTz } : {}),
  });
  const dateString = now.toLocaleDateString(language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
    ...(effectiveTz ? { timeZone: effectiveTz } : {}),
  });

  const localButtonLabel = isRTL
    ? 'محلي'
    : (cityName && cityName.length <= 8 ? cityName : (language === 'en' ? 'Local' : 'Locale'));

  return (
    <View style={styles.container}>
      {/* ── 1. En-tête : Date, Heure et Sélecteur Vue Locale vs Sainte Kaaba ── */}
      <View style={[styles.singleLineHeader, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={[styles.headerDateTimeBox, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.headerDate, { color: theme.textSecondary }]} numberOfLines={1}>
            {isRTL ? toArabicDigits(dateString) : dateString}
          </Text>
          <Text style={[styles.headerSeparator, { color: theme.textMuted }]}>•</Text>
          <Text style={[styles.headerTime, { color: isDark ? theme.goldText : theme.gold }]} numberOfLines={1}>
            {isRTL ? toArabicDigits(timeString) : timeString}
          </Text>
        </View>

        {/* Sélecteur compact Vue Locale / Kaaba */}
        <View
          style={[
            styles.viewModeSelector,
            {
              backgroundColor: isDark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.06)',
              borderColor: isDark ? 'rgba(207, 174, 104, 0.35)' : 'rgba(177, 131, 54, 0.25)',
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.viewModeBtn,
              viewMode === 'local' && {
                backgroundColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.18)',
                borderColor: theme.gold,
                borderWidth: 0.5,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setViewMode('local');
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="location-sharp" size={11} color={viewMode === 'local' ? theme.gold : theme.textMuted} />
            <Text
              style={[
                styles.viewModeText,
                { color: viewMode === 'local' ? theme.gold : theme.textMuted },
                viewMode === 'local' && styles.viewModeTextActive,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {localButtonLabel}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.viewModeBtn,
              viewMode === 'kaaba' && {
                backgroundColor: isDark ? 'rgba(207, 174, 104, 0.25)' : 'rgba(177, 131, 54, 0.18)',
                borderColor: theme.gold,
                borderWidth: 0.5,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              setViewMode('kaaba');
            }}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: 10 }}>🕋</Text>
            <Text
              style={[
                styles.viewModeText,
                { color: viewMode === 'kaaba' ? theme.gold : theme.textMuted },
                viewMode === 'kaaba' && styles.viewModeTextActive,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {isRTL ? 'الكعبة المشرفة' : language === 'en' ? 'Holy Kaaba' : 'Ste Kaaba'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── 2. Conteneur de l'élément Ciel : Seul le ciel garde son rendu spatial dynamique ── */}
      <View style={[styles.chartWrapper, { borderColor: theme.cardBorder }]}>
        <Svg width="100%" height="100%" viewBox="0 0 340 540">
          <Defs>
            <SvgLinearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <SvgStop offset="0%" stopColor={skyGrad.top} stopOpacity="1" />
              <SvgStop offset="60%" stopColor={skyGrad.mid} stopOpacity="1" />
              <SvgStop offset="100%" stopColor={skyGrad.bot} stopOpacity="1" />
            </SvgLinearGradient>
            <ClipPath id="moonDiscClip">
              <Circle cx={0} cy={0} r={13} />
            </ClipPath>
          </Defs>

          {/* Ciel profond dynamique */}
          <Rect x="0" y="0" width="340" height="540" fill="url(#skyGrad)" rx="16" />

          {/* ── Graduations Y Altitude (10° à 90°) sur la gauche ── */}
          {[90, 80, 70, 60, 50, 40, 30, 20, 10].map((deg) => {
            const y = 510 - deg * (475 / 90);
            return (
              <G key={`alt-${deg}`}>
                {/* Libellé d'altitude blanc permanent */}
                <SvgText
                  x="24"
                  y={y + 3.5}
                  fontSize="10"
                  fontWeight="700"
                  fill="#FFFFFF"
                  textAnchor="end"
                >
                  {isRTL ? `${toArabicDigits(deg)}\u00B0` : `${deg}\u00B0`}
                </SvgText>
                {/* Encoche gauche */}
                <Line x1="28" y1={y} x2="34" y2={y} stroke="#FFFFFF" strokeWidth="1" opacity="0.75" />
                {/* Encoche droite */}
                <Line x1="306" y1={y} x2="312" y2={y} stroke="#FFFFFF" strokeWidth="1" opacity="0.75" />
                {/* Ligne pointillée horizontale */}
                <Line
                  x1="34"
                  y1={y}
                  x2="306"
                  y2={y}
                  stroke="#FFFFFF"
                  strokeDasharray="2,4"
                  strokeWidth="0.6"
                  opacity="0.35"
                />
              </G>
            );
          })}

          {/* ── Points Cardinaux X : E (90°), S (180°), O (270°) avec traductions ── */}
          <G fontSize="9" fontWeight="700" fill="#FFFFFF" textAnchor="middle">
            <SvgText x="92" y="18">
              {isRTL ? `ش (${toArabicDigits(90)}\u00B0)` : 'E (90\u00B0)'}
            </SvgText>
            <SvgText x="170" y="18" fill="#FDE047">
              {isRTL ? `ج (${toArabicDigits(180)}\u00B0)` : 'S (180\u00B0)'}
            </SvgText>
            <SvgText x="248" y="18">
              {isRTL ? `غ (${toArabicDigits(270)}\u00B0)` : language === 'en' ? 'W (270\u00B0)' : 'O (270\u00B0)'}
            </SvgText>
          </G>

          {/* Ligne Méridienne centrale verticale pointillée (S 180°) */}
          <Line
            x1="170" y1="22" x2="170" y2="510"
            stroke="#FDE047"
            strokeDasharray="3,3"
            strokeWidth="0.9"
            opacity="0.6"
          />

          {/* Cadre de référence en pointillés (10° à 80°, entre E 90° et O 270°) */}
          <Rect
            x="92" y="87.8" width="156" height="369.4"
            fill="none"
            stroke="#FFFFFF"
            strokeDasharray="3,3"
            strokeWidth="0.75"
            opacity="0.4"
          />

          {/* ── Trajectoire Réelle du Soleil (Pointillés Dorés) ── */}
          {showPath && sunTrajectoryPathD ? (
            <Path
              d={sunTrajectoryPathD}
              stroke={isDark ? '#F59E0B' : '#D97706'}
              strokeWidth="1.6"
              strokeDasharray="4,4"
              fill="none"
              strokeOpacity="0.75"
            />
          ) : null}

          {/* ── Trajectoire Réelle de la Lune (Trait Continu Blanc) ── */}
          {showPath && trajectoryPathD ? (
            <Path
              d={trajectoryPathD}
              stroke="#FFFFFF"
              strokeWidth="1.8"
              fill="none"
              strokeOpacity="1"
            />
          ) : null}

          {/* Ligne d'horizon inférieure (Alt = 0°) */}
          <Line x1="28" y1="510" x2="312" y2="510" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.75" />

          {/* ── 3. Étoiles réelles au-dessus de l'horizon (Mix Proximité & Magnitude, réalisme diurne absolu) ── */}
          {visibleStars.map((st) => {
            const isSelected = selectedKey === st.key;
            return (
              <G
                key={st.key}
                opacity={st.opacity}
                onPress={() => setSelectedKey(isSelected ? null : st.key)}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`${st.name}, ${language === 'en' ? 'star' : language === 'ar' ? 'نجم' : 'étoile'}${isSelected ? ', selected' : ''}`}
              >
                {/* Halo externe diffus de la couleur spectrale Harvard */}
                <Circle
                  cx={st.x}
                  cy={st.y}
                  r={st.glowR}
                  fill={st.tintColor}
                />

                {/* Halo interne concentré */}
                <Circle
                  cx={st.x}
                  cy={st.y}
                  r={st.haloR}
                  fill={st.glowColor}
                  opacity={0.65}
                />

                {/* Aigrettes de diffraction télescopique ✦ pour étoiles très brillantes */}
                {st.spikeLen > 0 && (
                  <G stroke={st.coreColor} strokeWidth={0.7} opacity={0.75}>
                    <Line x1={st.x - st.spikeLen} y1={st.y} x2={st.x + st.spikeLen} y2={st.y} />
                    <Line x1={st.x} y1={st.y - st.spikeLen} x2={st.x} y2={st.y + st.spikeLen} />
                  </G>
                )}

                {/* Cœur lumineux intense dont la dimension est proportionnelle à la proximité réelle (distance en années-lumière) */}
                <Circle
                  cx={st.x}
                  cy={st.y}
                  r={st.coreR}
                  fill={st.coreColor}
                />

                {/* Anneau doré indicateur si tapée */}
                {isSelected && (
                  <Circle
                    cx={st.x}
                    cy={st.y}
                    r={st.glowR + 4}
                    fill="none"
                    stroke="#FDE047"
                    strokeWidth={1}
                    strokeDasharray="2,2"
                  />
                )}

                {/* Nom de l'étoile : activable/désactivable avec la case 'Noms', exactement comme pour les planètes */}
                {showNames && (
                  <SvgText
                    x={st.labelX}
                    y={st.labelY}
                    fontSize="8.5"
                    fontWeight="600"
                    fill={skyGrad.labelStroke}
                    stroke={skyGrad.labelStroke}
                    strokeWidth="2.2"
                    textAnchor="middle"
                  >
                    {st.name}
                  </SvgText>
                )}
                {showNames && (
                  <SvgText
                    x={st.labelX}
                    y={st.labelY}
                    fontSize="8.5"
                    fontWeight="600"
                    fill={skyGrad.labelFill}
                    textAnchor="middle"
                  >
                    {st.name}
                  </SvgText>
                )}

                {/* Infobulle de distance si sélectionnée */}
                {isSelected && (
                  <G>
                    <Rect
                      x={Math.max(8, Math.min(242, st.x - 45))}
                      y={st.labelPlacement === 'bottom' ? st.y - 24 : st.y + st.glowR + 13}
                      width={90}
                      height={18}
                      rx={4}
                      fill="rgba(5, 12, 22, 0.92)"
                      stroke="#FDE047"
                      strokeWidth={0.8}
                    />
                    <SvgText
                      x={Math.max(8, Math.min(242, st.x - 45)) + 45}
                      y={st.labelPlacement === 'bottom' ? st.y - 12 : st.y + st.glowR + 25}
                      fontSize="8"
                      fontWeight="700"
                      fill="#FFFFFF"
                      textAnchor="middle"
                    >
                      {`${st.name} • ${st.distLy} al`}
                    </SvgText>
                  </G>
                )}
              </G>
            );
          })}

          {/* ── 4. Planètes & Corps célestes avec Libellés Lisibles dans le SVG (Alignement mathématique parfait) ── */}
          {[...visibleBodies].sort((a, b) => (a.key === 'moon' ? 1 : b.key === 'moon' ? -1 : 0)).map((item) => {
            const isMoon = item.key === 'moon';
            const photo = isMoon ? currentMoonPhoto : CELESTIAL_PHOTOS[item.key];
            let textX = item.x;
            let textY = item.y - item.h / 2 - 4;
            let textAnchor: 'middle' | 'start' | 'end' = 'middle';
            if (item.labelPlacement === 'bottom') {
              textY = item.y + item.h / 2 + 10;
            } else if (item.labelPlacement === 'left') {
              textX = item.x - item.w / 2 - 4;
              textY = item.y + 3;
              textAnchor = 'end';
            } else if (item.labelPlacement === 'right') {
              textX = item.x + item.w / 2 + 4;
              textY = item.y + 3;
              textAnchor = 'start';
            }
            return (
              <G
                key={item.key}
                onPress={() => setSelectedKey(item.key)}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${isRTL ? `الارتفاع ${toArabicDigits(item.altDms)}، السمت ${toArabicDigits(item.azDms)}` : language === 'en' ? `altitude ${item.altDms}, azimuth ${item.azDms}` : `altitude ${item.altDms}, azimut ${item.azDms}`}`}
              >
                {isMoon ? (
                  <G>
                    {/* Cliché NASA de la phase actuelle orienté en temps réel selon la Kaaba / Local */}
                    <G transform={`translate(${item.x}, ${item.y})`}>
                      <G transform={`rotate(${moonRotationDeg.toFixed(1)})`}>
                        <G clipPath="url(#moonDiscClip)">
                          <SvgImage
                            href={photo}
                            x={-item.w / 2}
                            y={-item.h / 2}
                            width={item.w}
                            height={item.h}
                            opacity={moonPhotoOpacity}
                            preserveAspectRatio="xMidYMid slice"
                          />
                        </G>
                      </G>
                    </G>
                    {/* Limbe lunaire délicatement souligné (lumière cendrée) */}
                    <Circle
                      cx={item.x}
                      cy={item.y}
                      r={item.w / 2}
                      stroke="#94A3B8"
                      strokeWidth="0.5"
                      strokeOpacity="0.35"
                      fill="none"
                    />
                  </G>
                ) : photo ? (
                  <SvgImage
                    href={photo}
                    x={item.x - item.w / 2}
                    y={item.y - item.h / 2}
                    width={item.w}
                    height={item.h}
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <Circle
                    cx={item.x}
                    cy={item.y}
                    r={item.w / 2}
                    fill={item.color}
                  />
                )}
                {showNames && (
                  <SvgText
                    x={textX} y={textY}
                    fontSize="10" fontWeight="700"
                    fill={skyGrad.labelStroke}
                    stroke={skyGrad.labelStroke}
                    strokeWidth="2.5"
                    textAnchor={textAnchor}
                  >
                    {item.name}
                  </SvgText>
                )}
                {showNames && (
                  <SvgText
                    x={textX} y={textY}
                    fontSize="10" fontWeight="700"
                    fill={skyGrad.labelFill}
                    textAnchor={textAnchor}
                  >
                    {item.name}
                  </SvgText>
                )}
              </G>
            );
          })}
        </Svg>
      </View>

      {/* ── 4. Barre d'outils : Noms & Afficher chemin avec cases à cocher fonctionnelles ── */}
      <View style={[styles.controlsBar, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }, isRTL && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity
          style={[styles.checkboxRow, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={() => setShowNames(!showNames)}
          activeOpacity={0.7}
        >
          <View style={[styles.checkboxBox, { borderColor: theme.borderGold }, showNames && { backgroundColor: theme.emerald }]}>
            {showNames && <Feather name="check" size={13} color="#FFFFFF" />}
          </View>
          <Text style={[styles.checkboxLabel, { color: theme.textPrimary }]}>
            {isRTL ? 'الأسماء' : language === 'en' ? 'Names' : 'Noms'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.checkboxRow, isRTL && { flexDirection: 'row-reverse' }]}
          onPress={() => setShowPath(!showPath)}
          activeOpacity={0.7}
        >
          <View style={[styles.checkboxBox, { borderColor: theme.borderGold }, showPath && { backgroundColor: theme.emerald }]}>
            {showPath && <Feather name="check" size={13} color="#FFFFFF" />}
          </View>
          <Text style={[styles.checkboxLabel, { color: theme.textPrimary }]}>
            {isRTL ? 'إظهار المسارات' : language === 'en' ? 'Show paths' : 'Afficher les chemins'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Bannière crépusculaire dynamique avec plage horaire à droite (identique à la carte Sphère 3D) ── */}
      {!!twilightEvent.nextEventLabel && (
        <View
          style={[
            styles.twilightBanner,
            {
              backgroundColor: isDark ? 'rgba(207, 174, 104, 0.12)' : 'rgba(177, 131, 54, 0.12)',
              borderColor: isDark ? 'rgba(207, 174, 104, 0.3)' : 'rgba(177, 131, 54, 0.35)',
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <View style={[styles.twilightBannerLeft, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="notifications-outline" size={13} color={theme.gold} />
            <Text style={[styles.twilightBannerText, { color: theme.gold }]} numberOfLines={1}>
              {twilightEvent.nextEventLabel}
            </Text>
          </View>
          {!!twilightEvent.nextEventTimeRange && (
            <Text style={[styles.twilightTimeRangeText, { color: isDark ? '#F8E8AC' : theme.gold }]}>
              {twilightEvent.nextEventTimeRange}
            </Text>
          )}
        </View>
      )}

      {/* ── 5. Métriques Dynamiques Temps Réel : Strictement Lune et Soleil ── */}
      <View style={[styles.telemetryCard, { backgroundColor: theme.cardAlt, borderColor: theme.cardBorder }]}>
        {telemetryBodies.map((b, idx) => {
            const isLast = idx === telemetryBodies.length - 1;
            const isMoon = b.key === 'moon';
            return (
              <View
                key={b.key}
                style={[
                  styles.telemetryRow,
                  { borderBottomColor: theme.line },
                  isLast && { borderBottomWidth: 0 },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                {/* Colonne Nom avec Icône PNG et Indicateur de Chemin */}
                <View style={[styles.telemetryLabelCol, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View
                    style={[
                      styles.telemetryIconContainer,
                      { backgroundColor: isMoon ? '#050D0A' : 'transparent', overflow: 'hidden', borderRadius: 10 },
                    ]}
                  >
                    <Image
                      source={isMoon ? (currentMoonPhoto || CELESTIAL_PHOTOS.moon) : CELESTIAL_PHOTOS.sun}
                      style={[
                        styles.telemetryIcon,
                        isMoon && {
                          transform: [{ rotate: `${moonRotationDeg.toFixed(1)}deg` }],
                        },
                      ]}
                      resizeMode="contain"
                    />
                  </View>
                  <Text style={[styles.telemetryName, { color: theme.textPrimary }]}>
                    {b.name}
                  </Text>
                  {isMoon ? (
                    <Svg width={20} height={6} viewBox="0 0 20 6">
                      <Line
                        x1={0}
                        y1={3}
                        x2={20}
                        y2={3}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    </Svg>
                  ) : (
                    <Svg width={20} height={6} viewBox="0 0 20 6">
                      <Line
                        x1={0}
                        y1={3}
                        x2={20}
                        y2={3}
                        stroke={isDark ? '#F59E0B' : '#D97706'}
                        strokeWidth={2}
                        strokeDasharray="4,3"
                        strokeLinecap="round"
                      />
                    </Svg>
                  )}
                </View>

                {/* Altitude dynamique */}
                <View style={styles.metricValCol}>
                  <Text style={[styles.telemetryVal, { color: isDark ? '#4ADE80' : '#15803D' }]}>
                    Alt: {isRTL ? toArabicDigits(b.altDms) : b.altDms}
                  </Text>
                  <Text style={[styles.rateSubtext, { color: b.isRising ? (isDark ? '#86EFAC' : '#16A34A') : (isDark ? '#FCA5A5' : '#DC2626') }]}>
                    {isRTL ? toArabicDigits(b.rateAltStr) : b.rateAltStr}
                  </Text>
                </View>

                {/* Azimut dynamique */}
                <View style={styles.metricValCol}>
                  <Text style={[styles.telemetryVal, { color: isDark ? '#38BDF8' : '#0284C7' }]}>
                    Az: {isRTL ? toArabicDigits(b.azDms) : b.azDms}
                  </Text>
                  <Text style={[styles.distSubtext, { color: theme.textMuted }]}>
                    {b.distStr}
                  </Text>
                </View>
              </View>
            );
          })}
      </View>

      {/* ── 6. Bannière d'alerte transit avec décompte live à la seconde ── */}
      {nextTransit && (
        <View
          style={[
            styles.transitBanner,
            {
              backgroundColor: theme.goldMuted,
              borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(217, 119, 6, 0.25)',
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
        >
          <Ionicons name="notifications" size={14} color={theme.gold} />
          <Text style={[styles.transitText, { color: isDark ? theme.goldText : theme.gold }]}>
            {isRTL
              ? `${nextTransit.name}: العبور العلوي خلال ${toArabicDigits(formatCountdown(nextTransit.seconds, language))}`
              : language === 'en'
              ? `${nextTransit.name}: Upper transit in ${formatCountdown(nextTransit.seconds, language)}`
              : `${nextTransit.name}: Transit supérieur dans ${formatCountdown(nextTransit.seconds, language)}`}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 12,
  },
  singleLineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    marginBottom: 8,
  },
  headerDateTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  headerDate: {
    fontSize: 11.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    flexShrink: 1,
  },
  headerSeparator: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 10,
    opacity: 0.6,
  },
  headerTime: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.3,
  },
  viewModeSelector: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 2,
    borderWidth: 1,
    gap: 2,
    flexShrink: 0,
  },
  viewModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 13,
    gap: 3,
  },
  viewModeText: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
  },
  viewModeTextActive: {
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  chartWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 340 / 540,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  checkboxBox: {
    width: 15,
    height: 15,
    borderRadius: 3.5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxLabel: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  telemetryCard: {
    marginTop: 6,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
  },
  telemetryLabelCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 96,
  },
  telemetryIconContainer: {
    width: 18,
    height: 18,
    borderRadius: 9,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryIcon: {
    width: 18,
    height: 18,
  },
  telemetryName: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  metricValCol: {
    alignItems: 'flex-start',
  },
  telemetryVal: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.2,
  },
  rateSubtext: {
    fontSize: 9,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  distSubtext: {
    fontSize: 9,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
  },
  transitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    marginTop: 8,
  },
  transitText: {
    flex: 1,
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginHorizontal: 8,
  },
  twilightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
    paddingVertical: 5.5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  twilightBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  twilightBannerText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    flexShrink: 1,
  },
  twilightTimeRangeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.3,
  },
});
