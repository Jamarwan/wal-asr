// Maths pures (aucune dépendance React / astronomy-engine) du choix et de l'orientation des photos NASA de la Lune.
import {
  MOON_FRAME_COUNT,
  MOON_FRAME_FRACTION,
  MOON_FRAME_WAXING,
  MOON_FRAME_LIMB_CW,
} from './moonFrameData';

/** Ramène un angle dans [-180, 180[. */
export function normalizeSigned180(deg: number): number {
  const d = ((deg % 360) + 360) % 360;
  return d >= 180 ? d - 360 : d;
}

/**
 * Choisit la photo dont la fraction éclairée MESURÉE est la plus proche de la fraction réelle,
 * parmi les photos du même côté (croissante / décroissante). Retourne le numéro de frame (1..236).
 */
export function pickMoonFrame(fraction: number, isWaxing: boolean): number {
  const f = Math.max(0, Math.min(1, Number.isFinite(fraction) ? fraction : 0));
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < MOON_FRAME_COUNT; i++) {
    if (MOON_FRAME_WAXING[i] !== isWaxing) continue;
    const dist = Math.abs(MOON_FRAME_FRACTION[i] - f);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  if (best < 0) {
    // Aucun cadre de ce côté (jeu de données incomplet) : plus proche tous côtés confondus.
    for (let i = 0; i < MOON_FRAME_COUNT; i++) {
      const dist = Math.abs(MOON_FRAME_FRACTION[i] - f);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
  }
  return best + 1;
}

/**
 * Rotation horaire (en degrés, [-180, 180[) à appliquer à la photo `frameNumber` pour que son limbe éclairé
 * pointe vers `desiredLimbClockAngleDeg` (angle horaire depuis le haut = rotationDeg de calculateMoonLimbOrientation).
 */
export function moonImageRotation(desiredLimbClockAngleDeg: number, frameNumber: number): number {
  const i = Math.max(1, Math.min(MOON_FRAME_COUNT, Math.round(frameNumber))) - 1;
  return normalizeSigned180(desiredLimbClockAngleDeg - MOON_FRAME_LIMB_CW[i]);
}
