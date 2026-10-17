import React, { useState, useId } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import { MOON_FRAMES } from '../lib/moonFrameMap';
import { MoonPhaseIcon } from './MoonPhaseIconLegacy';
import { pickMoonFrame, moonImageRotation } from '../lib/moonFrameMath';
import { getMoonView } from '../lib/moonDisplay';

/** Durée du mois synodique en jours */
const SYNODIC_MONTH = 29.5305882;

const PHASE_CODE_TO_ANGLE: Record<string, number> = {
  NEW_MOON: 0,
  WAXING_CRESCENT: 45,
  FIRST_QUARTER: 90,
  WAXING_GIBBOUS: 135,
  FULL_MOON: 180,
  WANING_GIBBOUS: 225,
  LAST_QUARTER: 270,
  THIRD_QUARTER: 270,
  WANING_CRESCENT: 315,
};

const wrap360 = (deg: number) => ((deg % 360) + 360) % 360;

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
   */
  parallacticAngle?: number | null;
  /**
   * Angle de phase astronomique MoonPhase (0..360°, 0 = nouvelle lune, 180 = pleine lune).
   */
  phaseAngle?: number | null;
  /**
   * Fraction d'illumination en POURCENTS (0..100) — utilisée seulement si aucun angle de phase ni âge n'est fourni.
   */
  moonFraction?: number | null;
  /**
   * Angle de rotation physique exact dans le ciel local (360 - chi) % 360 en degrés.
   */
  moonRotationDeg?: number | null;
  /** Angle du limbe zénithal (chi) si disponible */
  zenithLimbAngle?: number | null;
  /**
   * MODE SIMPLE (recommandé) : fournir lat + lon (et éventuellement date) — le choix de la photo et sa rotation
   * sont alors calculés par getMoonView(), source unique de vérité. Les autres props d'angle sont ignorées.
   */
  lat?: number;
  lon?: number;
  date?: Date;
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
  lat,
  lon,
  date,
  size = 52,
  isDark = false,
  circle = true,
  showHalo = false,
}: MoonNasaImageProps) {
  const [hasError, setHasError] = useState(false);
  const uniqueId = useId().replace(/:/g, '_');

  let frameNumber: number;
  let effectiveRotation = 0;

  if (lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)) {
    // ── Mode simple : tout vient de getMoonView (photo choisie par fraction + côté, rotation = angle voulu − angle propre) ──
    const view = getMoonView(date ?? new Date(), lat, lon);
    frameNumber = view.frameNumber;
    effectiveRotation = view.rotationDeg;
  } else {
    // ── Mode compatible : priorité absolue aux grandeurs continues réelles (phaseAngle, moonAgeDays, moonFraction) ──
    // `code` ('WAXING_CRESCENT', etc.) n'est qu'un repli symbolique (8 étapes) si aucune donnée continue n'est fournie.
    let derivedPhaseAngle: number | null = null;
    let isWaxing = true;

    if (phaseAngle != null && Number.isFinite(phaseAngle)) {
      derivedPhaseAngle = wrap360(phaseAngle);
      isWaxing = derivedPhaseAngle <= 180;
    } else if (moonAgeDays != null && Number.isFinite(moonAgeDays)) {
      const normalizedAge = ((moonAgeDays % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
      derivedPhaseAngle = (normalizedAge / SYNODIC_MONTH) * 360;
      isWaxing = normalizedAge <= SYNODIC_MONTH / 2;
    } else if (code && code in PHASE_CODE_TO_ANGLE) {
      derivedPhaseAngle = PHASE_CODE_TO_ANGLE[code] ?? 0;
      isWaxing = derivedPhaseAngle <= 180;
    }

    if (derivedPhaseAngle != null) {
      const fraction01 = (1 - Math.cos((derivedPhaseAngle * Math.PI) / 180)) / 2;
      frameNumber = pickMoonFrame(fraction01, isWaxing);
    } else if (moonFraction != null && Number.isFinite(moonFraction)) {
      // Fraction fournie en pourcents (0..100)
      const fraction01 = Math.max(0, Math.min(1, moonFraction > 1 ? moonFraction / 100 : moonFraction));
      frameNumber = pickMoonFrame(fraction01, true);
    } else {
      frameNumber = 1;
    }

    // Calcul de la rotation demandée
    let targetRotation: number | null = null;
    if (moonRotationDeg != null && Number.isFinite(moonRotationDeg)) {
      targetRotation = moonRotationDeg;
    } else if (zenithLimbAngle != null && Number.isFinite(zenithLimbAngle)) {
      targetRotation = wrap360(360 - zenithLimbAngle);
    } else if (parallacticAngle != null && Number.isFinite(parallacticAngle)) {
      targetRotation = wrap360(parallacticAngle);
    }

    if (targetRotation != null) {
      effectiveRotation = moonImageRotation(targetRotation, frameNumber);
    }
  }

  // ── Fallback SVG si le bundle d'images échoue ou frame introuvable ───────
  const imageSource = MOON_FRAMES[frameNumber];
  if (hasError || !imageSource) {
    let fallbackPhase = 0;
    if (code && code in PHASE_CODE_TO_ANGLE) {
      fallbackPhase = PHASE_CODE_TO_ANGLE[code] ?? 0;
    } else if (phaseAngle != null && Number.isFinite(phaseAngle)) {
      fallbackPhase = phaseAngle;
    } else if (moonAgeDays != null && Number.isFinite(moonAgeDays)) {
      fallbackPhase = (moonAgeDays / SYNODIC_MONTH) * 360;
    } else if (moonFraction != null && Number.isFinite(moonFraction)) {
      fallbackPhase = moonFraction > 1 ? moonFraction : moonFraction * 100;
    }
    return (
      <MoonPhaseIcon
        phaseAngle={fallbackPhase}
        code={code}
        moonFraction={moonFraction}
        size={size}
        isDark={isDark}
      />
    );
  }

  const rotation = `${Math.round(effectiveRotation)}deg`;

  // ── Rendu avec Halo ───────────────────────────────────────────────────
  if (showHalo) {
    const haloPadding = Math.round(size * 0.15);
    const outerSize = size + haloPadding * 2;
    const diskSize = size;
    const center = outerSize / 2;
    const rOuter = outerSize / 2;
    const rDisk = diskSize / 2;
    const gradId = `moon_halo_${uniqueId}`;

    return (
      <View
        style={[
          styles.container,
          {
            width: outerSize,
            height: outerSize,
            alignItems: 'center',
            justifyContent: 'center',
          },
        ]}
      >
        <Svg
          width={outerSize}
          height={outerSize}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        >
          <Defs>
            <RadialGradient
              id={gradId}
              cx={center}
              cy={center}
              rx={rOuter}
              ry={rOuter}
              fx={center}
              fy={center}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.09} />
              <Stop offset={`${Math.round((rDisk / rOuter) * 85)}%`} stopColor="#FFFFFF" stopOpacity={0.06} />
              <Stop offset={`${Math.round((rDisk / rOuter) * 100)}%`} stopColor="#FFFFFF" stopOpacity={0.03} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={center} cy={center} r={rOuter} fill={`url(#${gradId})`} />
        </Svg>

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
  image: {},
});
