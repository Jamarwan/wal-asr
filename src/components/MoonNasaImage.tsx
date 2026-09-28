/**
 * MoonNasaImage.tsx
 *
 * Composant d'affichage de la phase lunaire en PHOTOGRAPHIE NASA réelle.
 *
 * Source des images : NASA Scientific Visualization Studio (SVS 4310)
 * 236 frames couvrant un cycle synodique complet (29.53 jours).
 * Chaque frame = ~2.9 heures d'arc (intervalle : 29.53j / 236 ≈ 0.125j).
 *
 * Synchronisation temps réel :
 *   moonAgeDays  (0..29.53)  → frame NASA (1..236)
 *   parallacticAngle (0..360°) → rotation CSS de l'image
 *                               (orientation du croissant dans le ciel local)
 *
 * Fallback automatique :
 *   Si l'image ne charge pas (erreur require), le composant bascule sur
 *   MoonPhaseIconLegacy — le SVG vectoriel astronomique original.
 *
 * ## Comment revenir au SVG legacy
 * Importer depuis MoonPhaseIconLegacy au lieu de MoonNasaImage :
 * ```tsx
 * import { MoonPhaseIcon } from './MoonPhaseIconLegacy'; // ← fallback SVG
 * ```
 */

import React, { useState } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { MOON_FRAMES } from '../lib/moonFrameMap';
import { MoonPhaseIcon } from './MoonPhaseIconLegacy';

/** Durée du mois synodique en jours */
const SYNODIC_MONTH = 29.5305882;
/** Nombre total de frames NASA */
const TOTAL_FRAMES = 236;

/**
 * Convertit moonAgeDays (0..29.53) → numéro de frame (1..236).
 *
 * Formule identique à moon-phases-main/moonFrameMapping.ts#fullSetFrame :
 *   frameNumber = 1 + clamp(round(ageDays / SYNODIC × TOTAL_FRAMES), 0..235)
 */
function ageToFrame(moonAgeDays: number): number {
  const days = Math.max(0, moonAgeDays ?? 0);
  const idx = Math.round((days / SYNODIC_MONTH) * TOTAL_FRAMES);
  return 1 + Math.min(TOTAL_FRAMES - 1, Math.max(0, idx));
}

const PHASE_CODE_TO_ANGLE: Record<string, number> = {
  NEW_MOON: 0,
  WAXING_CRESCENT: 45,
  FIRST_QUARTER: 90,
  WAXING_GIBBOUS: 135,
  FULL_MOON: 180,
  WANING_GIBBOUS: 225,
  LAST_QUARTER: 270,
  WANING_CRESCENT: 315,
};

function angleToFrame(angleDeg: number): number {
  const norm = ((angleDeg % 360) + 360) % 360;
  const idx = Math.round((norm / 360) * TOTAL_FRAMES);
  const frame = (idx % TOTAL_FRAMES) + 1;
  return Math.min(TOTAL_FRAMES, Math.max(1, frame));
}

export interface MoonNasaImageProps {
  /**
   * Code symbolique de phase (ex: 'NEW_MOON', 'FIRST_QUARTER', 'FULL_MOON', 'LAST_QUARTER').
   * Utilisé pour afficher l'image NASA d'une phase majeure future.
   */
  code?: string | null;
  /**
   * Âge lunaire en jours depuis la dernière Nouvelle Lune (0..29.53).
   * Fourni par EphemerisData.moonAgeDays.
   */
  moonAgeDays?: number | null;
  /**
   * Angle parallactique q (0..360°) — orientation du croissant dans le ciel.
   * Fourni par EphemerisData.parallacticAngle.
   * 0° = croissant vertical (observateur à l'équateur),
   * l'angle varie selon la latitude et l'heure locale.
   */
  parallacticAngle?: number | null;
  /**
   * Angle de phase astronomique (0..360°) — synchronisation directe temps réel NASA.
   */
  phaseAngle?: number | null;
  /**
   * Fraction d'illumination (0..100) — utilisé uniquement pour le fallback SVG.
   */
  moonFraction?: number | null;
  /** Taille du composant en pixels (défaut : 52) */
  size?: number;
  /** Thème sombre pour le fallback SVG */
  isDark?: boolean;
  /** Affichage circulaire rogné (défaut : true). Passer false pour le rendu natif complet. */
  circle?: boolean;
}

export function MoonNasaImage({
  code,
  moonAgeDays,
  parallacticAngle,
  phaseAngle,
  moonFraction,
  size = 52,
  isDark = false,
  circle = true,
}: MoonNasaImageProps) {
  const [hasError, setHasError] = useState(false);

  // ── Sélection du frame NASA avec synchronisation astronomique exacte ───
  let targetAngle = 0;
  if (phaseAngle !== undefined && phaseAngle !== null) {
    targetAngle = phaseAngle;
  } else if (moonAgeDays !== undefined && moonAgeDays !== null) {
    targetAngle = (moonAgeDays / SYNODIC_MONTH) * 360;
  } else if (code && code in PHASE_CODE_TO_ANGLE) {
    targetAngle = PHASE_CODE_TO_ANGLE[code];
  }

  const frameNumber = angleToFrame(targetAngle);
  const imageSource = MOON_FRAMES[frameNumber];

  // ── Rotation = angle parallactique (0° pour les phases futures par code) ──
  const effectiveRotation = code && parallacticAngle === undefined ? 0 : (parallacticAngle ?? 0);
  const rotation = `${effectiveRotation.toFixed(1)}deg`;

  // ── Fallback SVG si erreur de chargement ────────────────────────────────
  if (hasError || !imageSource) {
    return (
      <MoonPhaseIcon
        code={code}
        phaseAngle={phaseAngle}
        moonFraction={moonFraction}
        size={size}
        isDark={isDark}
      />
    );
  }

  const borderRadius = circle ? size / 2 : 0;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: '#000000',
        },
      ]}
    >
      <Image
        source={imageSource}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius,
            transform: [{ rotate: rotation }],
          },
        ]}
        resizeMode="contain"
        onError={() => setHasError(true)}
        fadeDuration={200}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  image: {
    // Le fond noir de l'image NASA correspond naturellement à la nuit
  },
});
