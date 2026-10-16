// Utilitaires purs (sans React) pour les cartes du ciel.

export interface PathPoint {
  x: number;
  y: number;
  /** false = astre sous l'horizon : le point n'est pas tracé et coupe la ligne. */
  visible: boolean;
}

/**
 * Construit un chemin SVG à partir d'échantillons.
 * Démarre un NOUVEAU sous-chemin (M) quand un point est invisible ou quand x saute de plus de `maxJumpPx`
 * entre deux échantillons : c'est ce qui arrive quand l'astre passe au nord du zénith et que son azimut
 * franchit 0° / 360° (le point passe d'un bord à l'autre de la carte — sans cela, une ligne horizontale
 * traverse tout le graphique).
 */
export function buildPolylinePath(points: PathPoint[], maxJumpPx: number = 100): string {
  let d = '';
  let prev: PathPoint | null = null;
  for (const p of points) {
    if (!p.visible) {
      prev = null;
      continue;
    }
    const cmd = prev !== null && Math.abs(p.x - prev.x) <= maxJumpPx ? 'L' : 'M';
    d += (d ? ' ' : '') + cmd + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    prev = p;
  }
  return d;
}

/**
 * Orientation de la Lune sur une carte du ciel centrée sur le ZÉNITH et vue « de dessus »
 * (nord en haut, EST À DROITE, comme VisibleCelestialBodiesCard).
 *
 * @param limbClockAngleDeg angle horaire du côté éclairé depuis le zénith dans le ciel réel (rotationDeg de
 *   calculateMoonLimbOrientation / MoonView.limbClockAngleDeg).
 * @returns angle HORAIRE (0..360°, depuis le haut de l'écran) vers lequel tourner un croissant dessiné
 *   « côté éclairé en haut ».
 *
 * Le zénith est dans la direction du centre de la carte. Une carte vue de dessus est l'image MIROIR du ciel
 * vu d'en bas : le sens de rotation s'inverse (d'où « − »).
 */
export function moonLitAngleOnZenithChart(
  markerX: number,
  markerY: number,
  centerX: number,
  centerY: number,
  limbClockAngleDeg: number
): number {
  const dx = centerX - markerX;
  const dy = centerY - markerY;
  const zenithClockDeg = Math.hypot(dx, dy) < 1e-6 ? 0 : (Math.atan2(dx, -dy) * 180) / Math.PI;
  return (((zenithClockDeg - limbClockAngleDeg) % 360) + 360) % 360;
}
