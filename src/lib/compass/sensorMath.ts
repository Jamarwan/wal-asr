import { normalizeHeadingDeg } from './qiblaMath';

/** Shortest signed angle from `from` to `to`, in (-180, 180]. */
export function shortestAngleDiff(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

/**
 * Calcule un coefficient de lissage alpha adaptatif selon l'écart angulaire.
 * - Écart minuscule (< 0.25°) : quasi-statique (deadband) pour éliminer le tremblement de repos (jitter).
 * - Ajustement fin (< 3.0°) : lissage soyeux pour la stabilisation d'alignement.
 * - Mouvement normal (< 15.0°) : suivi fluide et réactif.
 * - Rotation rapide (>= 15.0°) : rattrapage instantané sans aucun retard (lag).
 */
export function adaptiveAlpha(deltaDeg: number): number {
  const absDelta = Math.abs(deltaDeg);
  if (absDelta < 0.25) return 0.03;
  if (absDelta < 3.0) return 0.12;
  if (absDelta < 15.0) return 0.28;
  return 0.65;
}

/**
 * Lisse le cap en utilisant la différence angulaire circulaire la plus courte
 * et un coefficient alpha dynamique adaptatif.
 */
export function smoothHeadingAdaptive(current: number, target: number): number {
  const diff = shortestAngleDiff(current, target);
  const alpha = adaptiveAlpha(diff);
  return normalizeHeadingDeg(current + diff * alpha);
}

/** Score recent heading samples on stability — 100 = perfectly still, 0 = chaotic. */
export function stabilityScoreFromHeadings(headings: number[]): number {
  if (headings.length < 4) return 65;
  let sumSin = 0;
  let sumCos = 0;
  for (const h of headings) {
    const r = (h * Math.PI) / 180;
    sumSin += Math.sin(r);
    sumCos += Math.cos(r);
  }
  const meanAngle = (Math.atan2(sumSin, sumCos) * 180) / Math.PI;
  const mean = normalizeHeadingDeg(meanAngle);
  let varSum = 0;
  for (const h of headings) {
    const d = shortestAngleDiff(mean, h);
    varSum += d * d;
  }
  const std = Math.sqrt(varSum / headings.length);
  return Math.min(100, Math.max(0, 100 - std * 6));
}

/** Combine field strength and stability into a single 0-100 signal score. */
export function combineSignal(field: number, stability: number): number {
  return Math.round(field * 0.5 + stability * 0.5);
}
