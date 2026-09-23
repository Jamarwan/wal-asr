import React from "react";
import Svg, {
  Circle,
  Path,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";

export interface MoonPhaseIconProps {
  /**
   * Code textuel de la phase ("NEW_MOON", "WAXING_CRESCENT", "FIRST_QUARTER", etc.).
   */
  code?: string | null;
  /**
   * Angle de phase astronomique brut en degrés (0..360) issu d'Astronomy Engine.
   * 0° = Nouvelle lune, 90° = 1er quartier, 180° = Pleine lune, 270° = Dernier quartier.
   */
  phaseAngle?: number | null;
  /**
   * Pourcentage d'illumination (0..100) de la lune.
   */
  moonFraction?: number | null;
  /** Taille en pixels (défaut: 18) */
  size?: number;
  /** Thème sombre ou clair */
  isDark?: boolean;
}

/**
 * Retourne l'angle canonique (0..360) pour les codes de phase usuels.
 */
export function getCanonicalPhaseAngle(code?: string | null): number {
  switch (code) {
    case "NEW_MOON":
      return 0;
    case "WAXING_CRESCENT":
      return 45;
    case "FIRST_QUARTER":
      return 90;
    case "WAXING_GIBBOUS":
      return 135;
    case "FULL_MOON":
      return 180;
    case "WANING_GIBBOUS":
      return 225;
    case "LAST_QUARTER":
    case "THIRD_QUARTER":
      return 270;
    case "WANING_CRESCENT":
      return 315;
    default:
      return 180;
  }
}

function isWaningCode(code?: string | null): boolean {
  return (
    code === "WANING_GIBBOUS" ||
    code === "LAST_QUARTER" ||
    code === "THIRD_QUARTER" ||
    code === "WANING_CRESCENT"
  );
}

/**
 * Résout l'angle astronomique de la phase (0..360) avec fallback sur le pourcentage ou le code.
 */
export function resolvePhaseAngle(
  phaseAngle?: number | null,
  moonFraction?: number | null,
  code?: string | null,
): number {
  if (phaseAngle != null && Number.isFinite(phaseAngle)) {
    return ((phaseAngle % 360) + 360) % 360;
  }

  if (moonFraction != null && Number.isFinite(moonFraction)) {
    const f = Math.max(0, Math.min(100, moonFraction)) / 100;
    // fraction = (1 - cos(elongation)) / 2 => elongation = acos(1 - 2f)
    const elongationDeg =
      Math.acos(Math.max(-1, Math.min(1, 1 - 2 * f))) * (180 / Math.PI);
    const waning = isWaningCode(code);
    return waning ? 360 - elongationDeg : elongationDeg;
  }

  return getCanonicalPhaseAngle(code);
}

/**
 * Génère le tracé SVG (chemin `d`) de la partie éclairée de la lune
 * selon l'angle de phase et le terminateur géométrique.
 *
 * Repère : viewBox 0 0 24 24, centre (12, 12), rayon R = 9.5.
 */
export function getMoonTerminatorPath(angle: number, R = 9.5): string | null {
  const normAngle = ((angle % 360) + 360) % 360;

  // Nouvelle lune quasi-totale (< 2.5° ou > 357.5°) : aucun tracé éclairé
  if (normAngle <= 2.5 || normAngle >= 357.5) {
    return null;
  }

  // Pleine lune quasi-totale (177.5°..182.5°) : disque plein
  if (normAngle >= 177.5 && normAngle <= 182.5) {
    return "FULL";
  }

  const rad = (normAngle * Math.PI) / 180;
  const rx = Math.abs(Math.cos(rad)) * R;
  const isWaxing = normAngle < 180;
  const isCrescent = normAngle < 90 || normAngle > 270;

  const topY = (12 - R).toFixed(2);
  const botY = (12 + R).toFixed(2);
  const rStr = R.toFixed(2);

  // Pour les quartiers exacts (rx ~ 0), une ligne droite évite les artefacts d'arc
  const returnArc =
    rx < 0.08
      ? `L 12 ${topY}`
      : `A ${rx.toFixed(2)} ${rStr} 0 0 ${
          isWaxing ? (isCrescent ? 0 : 1) : isCrescent ? 1 : 0
        } 12 ${topY}`;

  if (isWaxing) {
    // Croissante : partie éclairée à droite
    // Arc circulaire de haut en bas le long du bord droit (sweep 1) puis terminateur
    return `M 12 ${topY} A ${rStr} ${rStr} 0 0 1 12 ${botY} ${returnArc} Z`;
  } else {
    // Décroissante : partie éclairée à gauche
    // Arc circulaire de haut en bas le long du bord gauche (sweep 0) puis terminateur
    return `M 12 ${topY} A ${rStr} ${rStr} 0 0 0 12 ${botY} ${returnArc} Z`;
  }
}

// ── Palette Meteocons fill ────────────────────────────────────────────────────
// Lit part  : gradient #86c3db → #72b9d5 + stroke #72b9d5  (bleu-gris Meteocons)
// Dark disk : #e2e8f0 (light) / #3a4a5c (dark)
// ─────────────────────────────────────────────────────────────────────────────

const GRAD_ID = "mcMoonGrad";
const GRAD_TOP = "#86c3db";
const GRAD_BOT = "#72b9d5";
const STROKE   = "#72b9d5";

/**
 * Icône vectorielle dynamique pour les phases de la lune.
 * Style visuel Meteocons fill — gradient bleu-gris sur la partie éclairée,
 * fond gris-bleu pour la partie sombre.
 * Toute la logique de terminateur astronomique est conservée.
 */
export function MoonPhaseIcon({
  code,
  phaseAngle,
  moonFraction,
  size = 18,
  isDark = false,
}: MoonPhaseIconProps) {
  const darkDisk = isDark ? "#3a4a5c" : "#e2e8f0";

  const resolvedAngle = resolvePhaseAngle(phaseAngle, moonFraction, code);
  const path = getMoonTerminatorPath(resolvedAngle);

  const gradDef = (
    <Defs>
      <LinearGradient
        id={GRAD_ID}
        x1="12" y1="2.5" x2="12" y2="21.5"
        gradientUnits="userSpaceOnUse"
      >
        <Stop offset="0" stopColor={GRAD_TOP} />
        <Stop offset="1" stopColor={GRAD_BOT} />
      </LinearGradient>
    </Defs>
  );

  // Cas 1 : Pleine lune — disque complet avec gradient Meteocons
  if (path === "FULL") {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {gradDef}
        <Circle
          cx="12" cy="12" r="9.5"
          fill={`url(#${GRAD_ID})`}
          stroke={STROKE}
          strokeWidth="0.8"
        />
      </Svg>
    );
  }

  // Cas 2 : Nouvelle lune — disque sombre
  if (path === null) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle
          cx="12" cy="12" r="9.5"
          fill={darkDisk}
          stroke={STROKE}
          strokeWidth="0.8"
        />
      </Svg>
    );
  }

  // Cas 3 : Phase intermédiaire (croissant, quartier, gibbeuse)
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {gradDef}
      {/* Fond sombre */}
      <Circle
        cx="12" cy="12" r="9.5"
        fill={darkDisk}
        stroke={STROKE}
        strokeWidth="0.8"
      />
      {/* Partie éclairée — gradient bleu-gris Meteocons */}
      <Path d={path} fill={`url(#${GRAD_ID})`} />
    </Svg>
  );
}
