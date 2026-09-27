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

export interface MoonNasaImageProps {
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
   * Angle de phase astronomique (0..360°) — utilisé uniquement pour le fallback SVG.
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
}

export function MoonNasaImage({
  moonAgeDays,
  parallacticAngle,
  phaseAngle,
  moonFraction,
  size = 52,
  isDark = false,
}: MoonNasaImageProps) {
  const [hasError, setHasError] = useState(false);

  // ── Sélection du frame ──────────────────────────────────────────────────
  const frameNumber = ageToFrame(moonAgeDays ?? 0);
  const imageSource = MOON_FRAMES[frameNumber];

  // ── Rotation = angle parallactique ─────────────────────────────────────
  const rotation = `${(parallacticAngle ?? 0).toFixed(1)}deg`;

  // ── Fallback SVG si erreur de chargement ────────────────────────────────
  if (hasError || !imageSource) {
    return (
      <MoonPhaseIcon
        phaseAngle={phaseAngle}
        moonFraction={moonFraction}
        size={size}
        isDark={isDark}
      />
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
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
            borderRadius: size / 2,
            transform: [{ rotate: rotation }],
          },
        ]}
        resizeMode="cover"
        onError={() => setHasError(true)}
        fadeDuration={200}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    // Ombre douce pour donner du relief à la sphère
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  image: {
    // Le fond noir de l'image NASA correspond naturellement à la nuit
  },
});
