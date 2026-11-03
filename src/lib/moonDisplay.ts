// Source UNIQUE de vérité pour l'affichage de la Lune (photo NASA) : quelle frame, quelle rotation.
// Utilisé par MoonNasaImage, le dôme céleste, les cartes, l'AOD… — plus aucune formule 90/270 ailleurs.
import * as Astronomy from 'astronomy-engine';
import { calculateMoonLimbOrientation } from './astronomyPhysics';
import { pickMoonFrame, moonImageRotation } from './moonFrameMath';
import { MOON_FRAME_DATA_SOURCE } from './moonFrameData';

export interface MoonView {
  /** Numéro de la photo NASA à afficher (1..236) : MOON_FRAMES[frameNumber] dans moonFrameMap.ts */
  frameNumber: number;
  /** Rotation horaire à appliquer à la photo, en degrés [-180, 180[ (rotate() SVG/CSS). */
  rotationDeg: number;
  /** Fraction éclairée réelle (0..1). */
  fraction: number;
  /** Lune croissante (true) ou décroissante (false). */
  isWaxing: boolean;
  /** Angle de phase MoonPhase (0 = nouvelle lune, 180 = pleine lune), 0..360. */
  moonPhaseDeg: number;
  /** Direction voulue du limbe éclairé dans le ciel local : angle horaire depuis le zénith (0..360). */
  limbClockAngleDeg: number;
  /** Angle parallactique η (0..360). */
  parallacticAngleDeg: number;
  /** Angle du limbe éclairé q par rapport au Nord céleste (Meeus Ch. 48). */
  brightLimbAngleDeg: number;
  /** Angle du limbe éclairé χ = q − η par rapport au zénith local (Meeus Ch. 48). */
  zenithLimbAngleDeg: number;
  /** 'measured' une fois scripts/measure-moon-frames.py exécuté, sinon 'analytic' (ancienne approximation 90°/270°). */
  dataSource: 'measured' | 'analytic';
}

let cacheKey = '';
let cacheValue: MoonView | null = null;

/**
 * Vue de la Lune pour un instant et un observateur donnés (mémoïsée à la seconde).
 */
export function getMoonView(date: Date, lat: number, lon: number): MoonView {
  const second = Math.floor(date.getTime() / 1000);
  const key = `${second}|${lat.toFixed(3)}|${lon.toFixed(3)}`;
  if (key === cacheKey && cacheValue) return cacheValue;

  const moonPhaseDeg = Astronomy.MoonPhase(date); // 0..360, 0 = nouvelle lune
  const fraction = Astronomy.Illumination(Astronomy.Body.Moon, date).phase_fraction;
  const isWaxing = moonPhaseDeg < 180;
  const limb = calculateMoonLimbOrientation(date, lat, lon);
  const frameNumber = pickMoonFrame(fraction, isWaxing);

  const value: MoonView = {
    frameNumber,
    rotationDeg: moonImageRotation(limb.rotationDeg, frameNumber),
    fraction,
    isWaxing,
    moonPhaseDeg,
    limbClockAngleDeg: limb.rotationDeg,
    parallacticAngleDeg: limb.parallacticAngleDeg,
    brightLimbAngleDeg: limb.brightLimbAngleDeg,
    zenithLimbAngleDeg: limb.zenithLimbAngleDeg,
    dataSource: MOON_FRAME_DATA_SOURCE,
  };
  cacheKey = key;
  cacheValue = value;
  return value;
}
