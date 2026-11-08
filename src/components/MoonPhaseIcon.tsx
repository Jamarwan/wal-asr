import React, { useEffect, useId, useMemo, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import * as Astronomy from "astronomy-engine";
import { getMoonPhaseInfo, moonLitPath } from "../lib/skyBodies";
import { calculateMoonLimbOrientation } from "../lib/astronomyPhysics";

// ── Interface ────────────────────────────────────────────────────────────────

export interface MoonPhaseIconProps {
  // --- Données de phase (optionnelles ou transmises depuis ephem / météo) ---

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

  // --- Observateur & Temps (mode astronomique temps réel) ---

  /** Latitude de l'observateur (-90..90). Permet l'orientation ciel réel ou l'inversion Sud. */
  lat?: number;
  /** Longitude de l'observateur (-180..180). */
  lon?: number;
  /**
   * Date affichée (défaut : maintenant, rafraîchie toutes les 60 s si lat/lon fournis
   * et que date n'est pas passée).
   */
  date?: Date;
  /**
   * false : orientation « carte » — éclairé à droite si croissante,
   * gauche si décroissante (inversé dans l'hémisphère Sud).
   * true (défaut) : inclinaison réelle dans le ciel local (par rapport au zénith).
   */
  skyOrientation?: boolean;

  // --- Apparence ---

  /** Taille en pixels (défaut : 18). */
  size?: number;
  /**
   * Couleur haute du dégradé de la surface éclairée.
   * En mode ciel réel sans valeur : "#9ad7ee".
   * En mode carte sans valeur : crème "#f3ebd3".
   */
  colorTop?: string;
  /** Couleur basse du dégradé. */
  colorBottom?: string;
  /**
   * Angle parallactique / inclinaison directe (0..360°) si déjà pré-calculé (ex. via ephem).
   */
  parallacticAngle?: number | null;
  /** Angle du limbe zénithal chi (degrés) */
  zenithLimbAngle?: number | null;
  /** Rotation exacte sur l'écran en sens horaire (360 - chi) % 360 */
  moonRotationDeg?: number | null;
}

// ── Helpers publics (réutilisables par d'autres composants) ──────────────────

/**
 * Normalise une fraction d'illumination (0..1 ou 0..100) vers 0..1.
 */
export function normalizeMoonFraction(val?: number | null): number | null {
  if (val == null || !Number.isFinite(val)) return null;
  const raw = val > 1 ? val / 100 : val;
  return Math.max(0, Math.min(1, raw));
}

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

export function isWaningCode(code?: string | null): boolean {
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
  const f = normalizeMoonFraction(moonFraction);
  if (f != null) {
    const elongationDeg = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * f))) * (180 / Math.PI);
    return isWaningCode(code) ? 360 - elongationDeg : elongationDeg;
  }
  return getCanonicalPhaseAngle(code);
}

export function determineWaxing(phaseAngle?: number | null, code?: string | null): boolean {
  if (phaseAngle != null && Number.isFinite(phaseAngle)) {
    return ((phaseAngle % 360) + 360) % 360 < 180;
  }
  if (code) return !isWaningCode(code);
  return true;
}

export function determineFraction(
  moonFraction?: number | null,
  phaseAngle?: number | null,
  code?: string | null,
): number {
  if (phaseAngle != null && Number.isFinite(phaseAngle)) {
    const angleNorm = ((phaseAngle % 360) + 360) % 360;
    return (1 - Math.cos((angleNorm * Math.PI) / 180)) / 2;
  }
  const norm = normalizeMoonFraction(moonFraction);
  if (norm != null) {
    if (code?.toUpperCase() === "NEW_MOON" && norm > 0.01) {
      return norm / 100;
    }
    return norm;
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
 * - f = 0.5 → quartier (ellipse dégénérée en segment droit)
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

  // Évite tout arc elliptique de rayon nul (rx < 0.08) au quartier exact
  const returnLeg =
    rx < 0.08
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
  const size    = R / 0.48;
  const res     = getFalakMoonPath(f, isWaxing, size);
  if (res.litPath === "FULL") return "FULL";
  return res.litPath;
}

// ── Composant principal ───────────────────────────────────────────────────────

/**
 * Icône de Lune vectorielle astronomique.
 *
 * **Mode temps réel / coordonnées** (`lat` + `lon` fournis) :
 *   - Calcule phase, fraction et orientation via `skyBodies.ts` (Astronomy Engine).
 *   - Se rafraîchit toutes les 60 s (sauf si `date` est fixée).
 *   - Supporte l'hémisphère Sud et l'orientation ciel réel (`skyOrientation`).
 *   - Rendu : dégradé configurable (`colorTop` / `colorBottom`).
 *
 * **Mode données externes** (`phaseAngle`, `moonFraction` ou `code`) :
 *   - Utilise les paramètres fournis avec calcul unifié du limbe et de la rotation.
 *   - Palette crème/nuit selon `isDark` ou personnalisée via `colorTop` / `colorBottom`.
 */
export function MoonPhaseIcon({
  code,
  phaseAngle,
  moonFraction,
  isDark = false,
  lat,
  lon,
  date,
  skyOrientation = true,
  size = 18,
  colorTop,
  colorBottom,
  parallacticAngle,
  zenithLimbAngle,
  moonRotationDeg,
}: MoonPhaseIconProps) {
  const [now, setNow] = useState(() => new Date());

  // Auto-refresh uniquement quand la date n'est pas passée en dur
  useEffect(() => {
    if (date != null) return;
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [date]);

  const when = date ?? now;

  // Identifiant unique de dégradé par instance
  const rawId = useId?.() ?? '';
  const gradId = useMemo(() => {
    const clean = rawId.replace(/[^a-zA-Z0-9]/g, '');
    return `wa-moon-${clean || Math.random().toString(36).slice(2, 9)}`;
  }, [rawId]);

  // Résolution unifiée et rigoureuse des données astronomiques
  const astroData = useMemo(() => {
    const normFraction = normalizeMoonFraction(moonFraction);

    let effectivePhaseAngle = phaseAngle;
    let effectiveFraction = normFraction;

    if (effectivePhaseAngle == null && effectiveFraction == null && !code) {
      try {
        const illum = Astronomy.Illumination(Astronomy.Body.Moon, when);
        effectiveFraction = illum.phase_fraction;
        effectivePhaseAngle = Astronomy.MoonPhase(when);
      } catch {}
    }

    // 1. Détermination de la phase et de la tendance croissante/décroissante
    const angle = (effectivePhaseAngle != null && Number.isFinite(effectivePhaseAngle))
      ? ((effectivePhaseAngle % 360) + 360) % 360
      : resolvePhaseAngle(effectivePhaseAngle, effectiveFraction, code);
    const frac = determineFraction(moonFraction, effectivePhaseAngle, code);
    const waxing = determineWaxing(angle, code);
    const south = (lat != null && Number.isFinite(lat)) ? lat < 0 : false;
    const baseLimbAngle = waxing ? 90 : 270;

    // 2. Détermination de l'angle parallactique de la Lune dans le ciel local
    let pAngle: number | null = null;
    if (parallacticAngle != null && Number.isFinite(parallacticAngle)) {
      pAngle = parallacticAngle;
    } else if (lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)) {
      try {
        const obs = new Astronomy.Observer(lat, lon, 0);
        const moonEq = Astronomy.Equator(Astronomy.Body.Moon, when, obs, true, true);
        const lstHours = (((Astronomy.SiderealTime(when) + lon / 15) % 24) + 24) % 24;
        let haDeg = (lstHours - moonEq.ra) * 15;
        haDeg = ((((haDeg + 180) % 360) + 360) % 360) - 180;
        const H = haDeg * (Math.PI / 180);
        const phi = lat * (Math.PI / 180);
        const dec = moonEq.dec * (Math.PI / 180);
        const eta = Math.atan2(Math.sin(H), Math.tan(phi) * Math.cos(dec) - Math.sin(dec) * Math.cos(H));
        pAngle = (((eta * 180 / Math.PI) % 360) + 360) % 360;
      } catch {
        pAngle = null;
      }
    }

    // 3. Calcul de la rotation unifiée (Meeus Ch. 48) :
    // Notre tracé moonLitPath a son limbe orienté à 0° (sommet / 12h).
    // Pour pointer vers le Soleil dans le ciel local, l'angle exact est (360 - chi) % 360.
    let rot = 0;
    if (skyOrientation) {
      if (moonRotationDeg != null && Number.isFinite(moonRotationDeg)) {
        rot = ((moonRotationDeg % 360) + 360) % 360;
      } else if (zenithLimbAngle != null && Number.isFinite(zenithLimbAngle)) {
        rot = (((360 - zenithLimbAngle) % 360) + 360) % 360;
      } else if (lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)) {
        try {
          const orient = calculateMoonLimbOrientation(when, lat, lon);
          rot = orient.rotationDeg;
        } catch {
          rot = pAngle != null ? ((pAngle + baseLimbAngle) % 360 + 360) % 360 : 0;
        }
      } else if (pAngle != null) {
        rot = ((pAngle + baseLimbAngle) % 360 + 360) % 360;
      }
    } else {
      rot = (waxing ? 90 : -90) * (south ? -1 : 1);
    }

    return {
      fraction: frac,
      rotation: rot,
      hasCoords: (lat != null && lon != null) || parallacticAngle != null || zenithLimbAngle != null,
    };
  }, [when.getTime(), lat, lon, skyOrientation, phaseAngle, moonFraction, code, parallacticAngle, zenithLimbAngle, moonRotationDeg]);

  const { fraction, rotation, hasCoords } = astroData;

  // Couleurs adaptées au contexte
  const isWeatherTheme = hasCoords || colorTop != null || colorBottom != null;
  const cTop = colorTop ?? (isWeatherTheme ? "#9ad7ee" : (isDark ? "#f3ebd3" : "#f5edd6"));
  const cBot = colorBottom ?? (isWeatherTheme ? "#68aad6" : (isDark ? "#d9cbab" : "#dfd1af"));
  const darkDiskFill = isWeatherTheme
    ? (colorBottom ? colorBottom : "#68aad6")
    : (isDark ? "#121828" : "#1a2238");
  const darkDiskOpacity = isWeatherTheme ? 0.22 : 1.0;
  const edgeStroke = isWeatherTheme
    ? (isDark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.14)")
    : (isDark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.18)");
  const strokeWidth = Math.max(0.75, size * 0.012);

  // Rayon de 46 dans un viewBox de 100x100
  const r = 46;
  const path = moonLitPath(50, 50, r, fraction);

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size,
          height: size,
          transform: [{ rotate: `${rotation.toFixed(1)}deg` }],
        }}
      >
        <Svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          accessibilityLabel={`Lune éclairée à ${Math.round(fraction * 100)} %`}
        >
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={cTop} />
              <Stop offset="1" stopColor={cBot} />
            </LinearGradient>
          </Defs>

          {/* 1. Disque côté nuit */}
          <Circle cx={50} cy={50} r={r} fill={darkDiskFill} opacity={darkDiskOpacity} />

          {/* 2. Surface éclairée orientée avec précision astronomique */}
          {fraction >= 0.995 ? (
            <Circle cx={50} cy={50} r={r} fill={`url(#${gradId})`} />
          ) : path ? (
            <Path d={path} fill={`url(#${gradId})`} />
          ) : null}

          {/* 3. Contour subtil du limbe circulaire */}
          <Circle cx={50} cy={50} r={r} fill="none" stroke={edgeStroke} strokeWidth={strokeWidth} />
        </Svg>
      </View>
    </View>
  );
}

export default MoonPhaseIcon;
