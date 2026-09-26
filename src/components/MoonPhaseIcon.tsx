import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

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
  switch (code?.toUpperCase()) {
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
  if (!code) return false;
  const c = code.toUpperCase();
  return (
    c.includes("WANING") ||
    c === "LAST_QUARTER" ||
    c === "THIRD_QUARTER"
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
    const elongationDeg =
      Math.acos(Math.max(-1, Math.min(1, 1 - 2 * f))) * (180 / Math.PI);
    const waning = isWaningCode(code);
    return waning ? 360 - elongationDeg : elongationDeg;
  }

  return getCanonicalPhaseAngle(code);
}

/**
 * Détermine si la lune est croissante (waxing = éclairée à droite)
 * ou décroissante (waning = éclairée à gauche).
 */
function determineWaxing(
  phaseAngle?: number | null,
  code?: string | null,
): boolean {
  if (phaseAngle != null && Number.isFinite(phaseAngle)) {
    const norm = ((phaseAngle % 360) + 360) % 360;
    return norm < 180;
  }
  if (code) {
    return !isWaningCode(code);
  }
  return true;
}

/**
 * Détermine la fraction éclairée f exacte (0.0 .. 1.0)
 */
function determineFraction(
  moonFraction?: number | null,
  phaseAngle?: number | null,
  code?: string | null,
): number {
  if (moonFraction != null && Number.isFinite(moonFraction)) {
    const raw = moonFraction > 1 ? moonFraction / 100 : moonFraction;
    return Math.max(0, Math.min(1, raw));
  }
  if (phaseAngle != null && Number.isFinite(phaseAngle)) {
    const norm = ((phaseAngle % 360) + 360) % 360;
    const rad = (norm * Math.PI) / 180;
    return (1 - Math.cos(rad)) / 2;
  }
  if (code) {
    switch (code.toUpperCase()) {
      case "NEW_MOON":
        return 0;
      case "WAXING_CRESCENT":
        return 0.25;
      case "FIRST_QUARTER":
        return 0.5;
      case "WAXING_GIBBOUS":
        return 0.75;
      case "FULL_MOON":
        return 1.0;
      case "WANING_GIBBOUS":
        return 0.75;
      case "LAST_QUARTER":
      case "THIRD_QUARTER":
        return 0.5;
      case "WANING_CRESCENT":
        return 0.25;
    }
  }
  return 0.5;
}

/**
 * Génère le tracé SVG de la partie éclairée selon la solution géométrique exacte de Falak :
 * - Vu de la Terre, le terminateur est un grand cercle projeté en demi-ellipse de demi-petit axe rx = r * |2f - 1|.
 * - f = 0.0  -> nouvelle lune
 * - f = 0.5  -> premier ou dernier quartier (ellipse dégénérée en segment vertical droit)
 * - f = 1.0  -> pleine lune
 */
export function getFalakMoonPath(
  fraction: number,
  isWaxing: boolean,
  size: number,
): {
  top: { x: number; y: number };
  bot: { x: number; y: number };
  c: number;
  r: number;
  rx: number;
  litPath: string | null | "FULL";
} {
  const f = Math.max(0, Math.min(1, fraction));
  const c = size / 2;
  // Rayon optimisé pour occuper harmonieusement le disque sans marge inutile de halo
  const r = size * 0.46;
  const top = { x: c, y: c - r };
  const bot = { x: c, y: c + r };
  const rx = r * Math.abs(2.0 * f - 1.0);

  if (f <= 0.004) {
    return { top, bot, c, r, rx, litPath: null };
  }
  if (f >= 0.996) {
    return { top, bot, c, r, rx, litPath: "FULL" };
  }

  // Semicercle extérieur : de haut en bas le long du bord éclairé
  // Croissante (waxing) : bord droit (sens horaire, sweep=1)
  // Décroissante (waning) : bord gauche (sens anti-horaire, sweep=0)
  const limbSweep = isWaxing ? 1 : 0;

  // Demi-ellipse du terminateur : du bas vers le haut
  // Croissant (f < 0.5) : bombe vers le bord éclairé
  // Gibbeuse (f > 0.5) : bombe dans la zone obscure
  let termSweep: number;
  if (isWaxing) {
    termSweep = f < 0.5 ? 0 : 1;
  } else {
    termSweep = f < 0.5 ? 1 : 0;
  }

  const rStr = r.toFixed(2);
  const rxStr = rx.toFixed(2);
  const topY = top.y.toFixed(2);
  const botY = bot.y.toFixed(2);
  const cStr = c.toFixed(2);

  // Pour les quartiers exacts (rx ~ 0), une ligne droite évite tout artefact SVG
  const returnLeg =
    rx < 0.06
      ? `L ${cStr} ${topY}`
      : `A ${rxStr} ${rStr} 0 0 ${termSweep} ${cStr} ${topY}`;

  const litPath =
    `M ${cStr} ${topY} ` +
    `A ${rStr} ${rStr} 0 0 ${limbSweep} ${cStr} ${botY} ` +
    `${returnLeg} Z`;

  return { top, bot, c, r, rx, litPath };
}

/**
 * Ancien helper maintenu pour compatibilité
 */
export function getMoonTerminatorPath(angle: number, R = 9.5): string | null {
  const norm = ((angle % 360) + 360) % 360;
  const isWaxing = norm < 180;
  const rad = (norm * Math.PI) / 180;
  const f = (1 - Math.cos(rad)) / 2;
  const size = R / 0.46;
  const res = getFalakMoonPath(f, isWaxing, size);
  if (res.litPath === "FULL") return "FULL";
  return res.litPath;
}

/**
 * Composant de Lune vectorielle astronomique en temps réel (Falak accurate Moon SVG).
 * Rendu épuré, net et précis du terminateur lunaire (sans halo superflu).
 */
export function MoonPhaseIcon({
  code,
  phaseAngle,
  moonFraction,
  size = 18,
  isDark = false,
}: MoonPhaseIconProps) {
  // Calculs astronomiques temps réel
  const isWaxing = determineWaxing(phaseAngle, code);
  const f = determineFraction(moonFraction, phaseAngle, code);
  const { c, r, litPath } = getFalakMoonPath(f, isWaxing, size);

  // Palette astronomique épurée et authentique
  const dark = isDark ? "#121828" : "#1a2238";
  const lit = "#f3ebd3";
  const edge = isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(0, 0, 0, 0.18)";
  const strokeWidth = Math.max(0.75, size * 0.012);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* 1. Disque côté nuit (base sombre) */}
      <Circle cx={c} cy={c} r={r} fill={dark} />

      {/* 2. Surface éclairée avec terminateur en demi-ellipse exacte */}
      {litPath === "FULL" ? (
        <Circle cx={c} cy={c} r={r} fill={lit} />
      ) : litPath ? (
        <Path d={litPath} fill={lit} />
      ) : null}

      {/* 3. Contour du limbe circulaire (toujours net et visible) */}
      <Circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke={edge}
        strokeWidth={strokeWidth}
      />
    </Svg>
  );
}
