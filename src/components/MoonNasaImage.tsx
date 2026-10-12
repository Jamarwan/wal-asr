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

import React, { useState, useId } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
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
  /**
   * Angle de rotation physique exact dans le ciel local (360 - chi) % 360 en degrés.
   * Aligne la photo NASA 1:1 avec le ciel réel et les autres composants.
   */
  moonRotationDeg?: number | null;
  /** Angle du limbe zénithal (chi) si disponible */
  zenithLimbAngle?: number | null;
  /** Taille du composant en pixels (défaut : 52) */
  size?: number;
  /** Thème sombre pour le fallback SVG */
  isDark?: boolean;
  /** Affichage circulaire rogné (défaut : true). Passer false pour le rendu natif complet. */
  circle?: boolean;
  /** Halo translucide très discret révélant la silhouette lors de la nouvelle lune et des croissants */
  showHalo?: boolean;
}

export function MoonNasaImage({
  code,
  moonAgeDays,
  parallacticAngle,
  phaseAngle,
  moonFraction,
  moonRotationDeg,
  zenithLimbAngle,
  size = 52,
  isDark = false,
  circle = true,
  showHalo = false,
}: MoonNasaImageProps) {
  const [hasError, setHasError] = useState(false);
  const uniqueId = useId().replace(/:/g, '_');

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

  // ── Rotation : orientation physique exacte du limbe dans le ciel local (Meeus Ch. 48) ──
  let targetClockAngle: number | null = null;
  if (moonRotationDeg != null && Number.isFinite(moonRotationDeg)) {
    targetClockAngle = ((moonRotationDeg % 360) + 360) % 360;
  } else if (zenithLimbAngle != null && Number.isFinite(zenithLimbAngle)) {
    targetClockAngle = (((360 - zenithLimbAngle) % 360) + 360) % 360;
  }

  let effectiveRotation = 0;
  if (targetClockAngle != null) {
    // Dans les clichés NASA SVS 4310 (équatoriaux), le limbe éclairé est à 90° (3h, croissant)
    // ou 270° (9h, décroissant). Pour orienter ce limbe vers targetClockAngle dans le repère local :
    const isWaxing = targetAngle < 180;
    const baseLimb = isWaxing ? 90 : 270;
    let effRot = ((targetClockAngle - baseLimb) % 360 + 360) % 360;
    if (effRot > 180) effRot -= 360;
    effectiveRotation = effRot;
  } else {
    effectiveRotation = code && parallacticAngle === undefined ? 0 : (parallacticAngle ?? 0);
  }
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

  // ── Rendu avec Halo translucide très discret ─────────
  if (showHalo) {
    // Le globe lunaire NASA SVS mesure exactement 660px de diamètre dans le canevas de 720px (660/720 = 11/12)
    const diskSize = Math.round(size * (660 / 720));
    const haloSize = Math.round(size * 1.18);
    const gradId = `lunarHalo_${uniqueId}_${size}`;

    return (
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'visible',
        }}
      >
        {/* Halo translucide radial céleste très discret */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: haloSize,
            height: haloSize,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'visible',
          }}
        >
          <Svg width={haloSize} height={haloSize} viewBox={`0 0 ${haloSize} ${haloSize}`}>
            <Defs>
              <RadialGradient id={gradId} cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#DCE8F8" stopOpacity="0.03" />
                <Stop offset="60%" stopColor="#DCE8F8" stopOpacity="0.06" />
                <Stop offset="74%" stopColor="#E4EFFC" stopOpacity="0.16" />
                <Stop offset="77.6%" stopColor="#E4EFFC" stopOpacity="0.20" />
                <Stop offset="84%" stopColor="#DCE8F8" stopOpacity="0.08" />
                <Stop offset="92%" stopColor="#DCE8F8" stopOpacity="0.02" />
                <Stop offset="100%" stopColor="#DCE8F8" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={haloSize / 2} cy={haloSize / 2} r={haloSize / 2} fill={`url(#${gradId})`} />
          </Svg>
        </View>

        {/* Disque lunaire rogné sur le limbe sphérique */}
        <View
          style={{
            width: diskSize,
            height: diskSize,
            borderRadius: diskSize / 2,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#000000',
          }}
        >
          <Image
            source={imageSource}
            style={[
              styles.image,
              {
                width: size,
                height: size,
                transform: [{ rotate: rotation }],
              },
            ]}
            resizeMode="contain"
            onError={() => setHasError(true)}
            fadeDuration={200}
          />
        </View>
      </View>
    );
  }

  // ── Rendu classique ───────────────────────────────────────────────────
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
