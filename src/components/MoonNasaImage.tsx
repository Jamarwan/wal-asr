import React, { useState, useId } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import { MOON_FRAMES } from '../lib/moonFrameMap';
import { MoonPhaseIcon, normalizeMoonFraction } from './MoonPhaseIcon';
import { getMoonView } from '../lib/moonDisplay';
import { pickMoonFrame, moonImageRotation } from '../lib/moonFrameMath';

/** Durée moyenne du mois synodique en jours */
const SYNODIC_MONTH = 29.5305882;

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

export interface MoonNasaImageProps {
  /**
   * Date d'observation pour le calcul astronomique direct.
   * Si date, lat et lon sont fournis, getMoonView() calcule automatiquement la frame et la rotation.
   */
  date?: Date | null;
  /** Latitude de l'observateur (-90..+90°) */
  lat?: number | null;
  /** Longitude de l'observateur (-180..+180°) */
  lon?: number | null;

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
   * Angle de phase astronomique (0..360°) — synchronisation directe temps réel NASA.
   */
  phaseAngle?: number | null;
  /**
   * Fraction d'illumination (0..100 ou 0..1) — utilisé pour pickMoonFrame ou le fallback SVG.
   */
  moonFraction?: number | null;
  /**
   * Angle de rotation physique exact dans le ciel local (360 - chi) % 360 en degrés.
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
  date,
  lat,
  lon,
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

  let frameNumber = 1;
  let effectiveRotation = 0;

  // ── Mode 1 : Calcul direct unifié via moonDisplay.ts ────────────────────
  if (date && lat != null && lon != null) {
    const view = getMoonView(date, lat, lon);
    frameNumber = view.frameNumber;
    effectiveRotation = view.rotationDeg;
  } else {
    // ── Mode 2 : Rétrocompatible & Codes symboliques futurs ─────────────────

    // A. Sélection de la photo la plus proche par fraction & côté croissant/décroissant
    if (code && code in PHASE_CODE_TO_ANGLE) {
      const codeAngle = PHASE_CODE_TO_ANGLE[code];
      const isWax = codeAngle < 180;
      const frac = (1 - Math.cos((codeAngle * Math.PI) / 180)) / 2;
      frameNumber = pickMoonFrame(frac, isWax);
    } else if (moonFraction != null && Number.isFinite(moonFraction)) {
      const normFrac = normalizeMoonFraction(moonFraction) ?? 0;
      const isWax =
        phaseAngle != null
          ? ((phaseAngle % 360) + 360) % 360 < 180
          : moonAgeDays != null
          ? moonAgeDays < SYNODIC_MONTH / 2
          : true;
      frameNumber = pickMoonFrame(normFrac, isWax);
    } else if (phaseAngle != null && Number.isFinite(phaseAngle)) {
      const normAngle = ((phaseAngle % 360) + 360) % 360;
      const isWax = normAngle < 180;
      const frac = (1 - Math.cos((normAngle * Math.PI) / 180)) / 2;
      frameNumber = pickMoonFrame(frac, isWax);
    } else if (moonAgeDays != null && Number.isFinite(moonAgeDays)) {
      const isWax = moonAgeDays < SYNODIC_MONTH / 2;
      const frac = (1 - Math.cos(((moonAgeDays / SYNODIC_MONTH) * 2 * Math.PI))) / 2;
      frameNumber = pickMoonFrame(frac, isWax);
    }

    // B. Calcul de rotation avec angle propre étalonné (moonFrameMath.ts)
    let targetClockAngle: number | null = null;
    if (moonRotationDeg != null && Number.isFinite(moonRotationDeg)) {
      targetClockAngle = ((moonRotationDeg % 360) + 360) % 360;
    } else if (zenithLimbAngle != null && Number.isFinite(zenithLimbAngle)) {
      targetClockAngle = (((360 - zenithLimbAngle) % 360) + 360) % 360;
    }

    if (targetClockAngle != null) {
      // Rotation exacte = angle voulu dans le ciel − angle propre mesuré sur la photo
      effectiveRotation = moonImageRotation(targetClockAngle, frameNumber);
    } else if (code) {
      effectiveRotation = 0; // phase majeure future sans observateur
    } else if (parallacticAngle != null && Number.isFinite(parallacticAngle)) {
      effectiveRotation = moonImageRotation(parallacticAngle, frameNumber);
    }
  }

  const rotation = `${effectiveRotation.toFixed(1)}deg`;
  const imageSource = MOON_FRAMES[frameNumber] || MOON_FRAMES[1];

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
    // Le globe lunaire NASA SVS mesure 660px de diamètre dans le canevas de 720px (660/720)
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

        {/* Disque lunaire rogné sur le limbe sphérique avec rotation physique étalonnée */}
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
