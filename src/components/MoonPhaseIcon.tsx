import React, { useEffect, useMemo, useState } from "react";
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { getMoonPhaseInfo, moonLitPath } from "../lib/skyBodies";

// ── Interface ────────────────────────────────────────────────────────────────

export interface MoonPhaseIconProps {
  // --- Mode données externes (compatibilité existante) ---

  /** Code textuel de la phase ("NEW_MOON", "WAXING_CRESCENT", "FIRST_QUARTER", etc.). */
  code?: string | null;
  /**
   * Angle de phase astronomique brut en degrés (0..360) issu d'Astronomy Engine.
   * 0° = Nouvelle lune, 90° = 1er quartier, 180° = Pleine lune, 270° = Dernier quartier.
   */
  phaseAngle?: number | null;
  /** Fraction d'illumination (0..1 ou 0..100). */
  moonFraction?: number | null;
  /** Thème sombre ou clair (palette crème/nuit). */
  isDark?: boolean;

  // --- Mode temps réel (nécessite lat + lon) ---

  /** Latitude de l'observateur. Active le mode temps réel si fournie avec lon. */
  lat?: number;
  /** Longitude de l'observateur. */
  lon?: number;
  /**
   * Date affichée (défaut : maintenant, rafraîchie toutes les 60 s si lat/lon fournis
   * et que date n'est pas passée).
   */
  date?: Date;
  /**
   * false (défaut) : orientation « carte » — éclairé à droite si croissante,
   * gauche si décroissante (inversé dans l'hémisphère Sud).
   * true : inclinaison réelle dans le ciel local (comme sur la bannière).
   */
  skyOrientation?: boolean;

  // --- Apparence ---

  /** Taille en pixels (défaut : 18). */
  size?: number;
  /**
   * Couleur haute du dégradé de la surface éclairée.
   * En mode temps réel sans valeur : "#9ad7ee".
   * En mode données externes sans valeur : crème "#f3ebd3".
   */
  colorTop?: string;
  /** Couleur basse du dégradé. */
  colorBottom?: string;
}

// ── Helpers publics (réutilisables par d'autres composants) ──────────────────

/**
 * Retourne l'angle canonique (0..360) pour les codes de phase usuels.
 */
export function getCanonicalPhaseAngle(code?: string | null): number {
  switch (code?.toUpperCase()) {
    case "NEW_MOON":        return 0;
    case "WAXING_CRESCENT": return 45;
    case "FIRST_QUARTER":   return 90;
    case "WAXING_GIBBOUS":  return 135;
    case "FULL_MOON":       return 180;
    case "WANING_GIBBOUS":  return 225;
    case "LAST_QUARTER":
    case "THIRD_QUARTER":   return 270;
    case "WANING_CRESCENT": return 315;
    default:                return 180;
  }
}

function isWaningCode(code?: string | null): boolean {
  if (!code) return false;
  const c = code.toUpperCase();
  return c.includes("WANING") || c === "LAST_QUARTER" || c === "THIRD_QUARTER";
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
    const elongationDeg = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * f))) * (180 / Math.PI);
    return isWaningCode(code) ? 360 - elongationDeg : elongationDeg;
  }
  return getCanonicalPhaseAngle(code);
}

function determineWaxing(phaseAngle?: number | null, code?: string | null): boolean {
  if (phaseAngle != null && Number.isFinite(phaseAngle)) {
    return ((phaseAngle % 360) + 360) % 360 < 180;
  }
  if (code) return !isWaningCode(code);
  return true;
}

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
    return (1 - Math.cos((norm * Math.PI) / 180)) / 2;
  }
  if (code) {
    switch (code.toUpperCase()) {
      case "NEW_MOON":        return 0;
      case "WAXING_CRESCENT": return 0.25;
      case "FIRST_QUARTER":   return 0.5;
      case "WAXING_GIBBOUS":  return 0.75;
      case "FULL_MOON":       return 1.0;
      case "WANING_GIBBOUS":  return 0.75;
      case "LAST_QUARTER":
      case "THIRD_QUARTER":   return 0.5;
      case "WANING_CRESCENT": return 0.25;
    }
  }
  return 0.5;
}

/**
 * Génère le tracé SVG de la partie éclairée (géométrie exacte Falak).
 * - f = 0.0 → nouvelle lune
 * - f = 0.5 → quartier (ellipse dégénérée)
 * - f = 1.0 → pleine lune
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
  const r = size * 0.48;
  const top = { x: c, y: c - r };
  const bot = { x: c, y: c + r };
  const rx = r * Math.abs(2.0 * f - 1.0);

  if (f <= 0.004) return { top, bot, c, r, rx, litPath: null };
  if (f >= 0.996) return { top, bot, c, r, rx, litPath: "FULL" };

  const limbSweep = isWaxing ? 1 : 0;
  let termSweep: number;
  if (isWaxing) {
    termSweep = f < 0.5 ? 0 : 1;
  } else {
    termSweep = f < 0.5 ? 1 : 0;
  }

  const rStr   = r.toFixed(2);
  const rxStr  = rx.toFixed(2);
  const topY   = top.y.toFixed(2);
  const botY   = bot.y.toFixed(2);
  const cStr   = c.toFixed(2);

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
 * Helper de compatibilité : retourne le tracé SVG pour un angle de phase (0..360).
 */
export function getMoonTerminatorPath(angle: number, R = 9.5): string | null {
  const norm    = ((angle % 360) + 360) % 360;
  const isWaxing = norm < 180;
  const rad     = (norm * Math.PI) / 180;
  const f       = (1 - Math.cos(rad)) / 2;
  const size    = R / 0.46;
  const res     = getFalakMoonPath(f, isWaxing, size);
  if (res.litPath === "FULL") return "FULL";
  return res.litPath;
}

// ── Composant principal ───────────────────────────────────────────────────────

/**
 * Icône de Lune vectorielle astronomique.
 *
 * **Mode temps réel** (lat + lon fournis) :
 *   - Calcule phase, fraction et orientation via `skyBodies.ts` (Astronomy Engine).
 *   - Se rafraîchit toutes les 60 s (sauf si `date` est fixée).
 *   - Supporte l'hémisphère Sud et l'orientation ciel réel (`skyOrientation`).
 *   - Rendu : dégradé bleu configurable (`colorTop` / `colorBottom`).
 *
 * **Mode données externes** (compatibilité existante, sans lat/lon) :
 *   - Alimenté par `phaseAngle`, `moonFraction` ou `code`.
 *   - Palette crème/nuit selon `isDark`.
 */
export function MoonPhaseIcon({
  code,
  phaseAngle,
  moonFraction,
  isDark = false,
  lat,
  lon,
  date,
  skyOrientation = false,
  size = 18,
  colorTop,
  colorBottom,
}: MoonPhaseIconProps) {
  const [now, setNow] = useState(() => new Date());

  // Auto-refresh uniquement en mode temps réel sans date fixée
  useEffect(() => {
    if (lat == null || lon == null || date != null) return;
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [lat, lon, date]);

  const when = date ?? now;

  // ── Mode temps réel (lat + lon) ──────────────────────────────────────────
  const realtimeData = useMemo(() => {
    if (lat == null || lon == null) return null;
    const info  = getMoonPhaseInfo(when, lat, lon);
    const south = lat < 0;
    const rot   = skyOrientation
      ? info.skyRotationDeg
      : (info.waxing ? 90 : -90) * (south ? -1 : 1);
    // moonLitPath dessine l'éclairé vers le haut ; on tourne ensuite via <G rotation>
    const path  = moonLitPath(50, 50, 44, info.fraction);
    return { path, rotation: rot, fraction: info.fraction };
  }, [when.getTime(), lat, lon, skyOrientation]);

  if (realtimeData) {
    const { path, rotation, fraction } = realtimeData;
    const cTop = colorTop  ?? "#9ad7ee";
    const cBot = colorBottom ?? "#68aad6";
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        accessibilityLabel={`Lune éclairée à ${Math.round(fraction * 100)} %`}
      >
        <Defs>
          <LinearGradient id="wa-moon-grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={cTop} />
            <Stop offset="1" stopColor={cBot} />
          </LinearGradient>
        </Defs>
        {/* Côté nuit, très discret */}
        <Circle cx={50} cy={50} r={44} fill={cBot} opacity={0.18} />
        {path ? (
          <G rotation={rotation} originX={50} originY={50}>
            <Path d={path} fill="url(#wa-moon-grad)" />
          </G>
        ) : null}
      </Svg>
    );
  }

  // ── Mode données externes (compat. existante) ────────────────────────────
  const isWaxing    = determineWaxing(phaseAngle, code);
  const f           = determineFraction(moonFraction, phaseAngle, code);
  const { c, r, litPath } = getFalakMoonPath(f, isWaxing, size);

  const dark        = isDark ? "#121828" : "#1a2238";
  const lit         = colorTop ?? "#f3ebd3";
  const edge        = isDark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.18)";
  const strokeWidth = Math.max(0.75, size * 0.012);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* 1. Disque côté nuit */}
      <Circle cx={c} cy={c} r={r} fill={dark} />

      {/* 2. Surface éclairée */}
      {litPath === "FULL" ? (
        <Circle cx={c} cy={c} r={r} fill={lit} />
      ) : litPath ? (
        <Path d={litPath} fill={lit} />
      ) : null}

      {/* 3. Contour du limbe */}
      <Circle cx={c} cy={c} r={r} fill="none" stroke={edge} strokeWidth={strokeWidth} />
    </Svg>
  );
}

export default MoonPhaseIcon;
