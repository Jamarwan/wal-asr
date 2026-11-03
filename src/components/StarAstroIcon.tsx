import React from 'react';
import Svg, { Circle, Path, Defs, RadialGradient, Stop, G } from 'react-native-svg';
import { STAR_SPECTRA } from '../lib/starSpectra';

export interface StarAstroIconProps {
  /** Clé de l'étoile (sirius, betelgeuse, vega, rigel, etc.) */
  starKey: string;
  /** Magnitude visuelle pour adapter l'éclat */
  magnitude?: number;
  /** Taille en pixels (défaut : 28) */
  size?: number;
}

const DEFAULT_SPECTRA = {
  core: '#FFFFFF',
  glow: '#E2E8F0',
  tint: 'rgba(226, 232, 240, 0.35)',
};

/**
 * Rendu astronomique réaliste d'une étoile d'observatoire :
 * - Disque de ciel profond (deep sky circle)
 * - Halo radial diffus de la couleur spectrale réelle de l'astre
 * - Aigrettes de diffraction télescopique (diffraction spikes ✦)
 * - Cœur stellaire compact hyper-lumineux
 */
export function StarAstroIcon({
  starKey,
  magnitude = 1.0,
  size = 28,
}: StarAstroIconProps) {
  const spec = STAR_SPECTRA[starKey?.toLowerCase()] || DEFAULT_SPECTRA;
  const c = size / 2;
  const rBg = size / 2 - 0.5;

  // Calcul proportionnel à la magnitude visuelle (plus mag est basse, plus l'étoile rayonne)
  const isSuper = spec.isSuperBright || magnitude <= 0.6;
  const spikeLen = isSuper ? size * 0.42 : size * 0.35;
  const waist = isSuper ? 1.6 : 1.2;
  const coreRadius = isSuper ? 2.6 : 2.1;

  // Aigrettes principales cruciformes (horizontale + verticale)
  const mainSpikesPath =
    `M ${c} ${c - spikeLen} ` +
    `Q ${c + waist} ${c} ${c + spikeLen} ${c} ` +
    `Q ${c} ${c + waist} ${c} ${c + spikeLen} ` +
    `Q ${c - waist} ${c} ${c - spikeLen} ${c} ` +
    `Q ${c} ${c - waist} ${c} ${c - spikeLen} Z`;

  // Aigrettes secondaires diagonales (45°) pour les étoiles éblouissantes de mag <= 0.6
  const diagLen = spikeLen * 0.58;
  const diagWaist = waist * 0.6;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* 1. Fond noir spatial avec liseré subtil */}
      <Circle
        cx={c}
        cy={c}
        r={rBg}
        fill="#070B14"
        stroke="rgba(255, 255, 255, 0.10)"
        strokeWidth={0.8}
      />

      {/* 2. Halo de nébuleuse / lueur atmosphérique colorée */}
      <Circle
        cx={c}
        cy={c}
        r={spikeLen * 0.85}
        fill={spec.tint}
      />
      <Circle
        cx={c}
        cy={c}
        r={spikeLen * 0.45}
        fill={spec.glow}
        opacity={0.35}
      />

      {/* 3. Aigrettes diagonales 45° si étoile ultra-lumineuse (Sirius, Bételgeuse, Rigel, etc.) */}
      {isSuper && (
        <G rotation={45} origin={`${c}, ${c}`}>
          <Path
            d={
              `M ${c} ${c - diagLen} ` +
              `Q ${c + diagWaist} ${c} ${c + diagLen} ${c} ` +
              `Q ${c} ${c + diagWaist} ${c} ${c + diagLen} ` +
              `Q ${c - diagWaist} ${c} ${c - diagLen} ${c} ` +
              `Q ${c} ${c - diagWaist} ${c} ${c - diagLen} Z`
            }
            fill={spec.glow}
            opacity={0.8}
          />
        </G>
      )}

      {/* 4. Aigrettes de diffraction principales cruciformes */}
      <Path
        d={mainSpikesPath}
        fill={spec.glow}
        opacity={0.95}
      />

      {/* 5. Cœur central blanc perçant */}
      <Circle
        cx={c}
        cy={c}
        r={coreRadius}
        fill={spec.core}
      />
      <Circle
        cx={c}
        cy={c}
        r={coreRadius * 0.55}
        fill="#FFFFFF"
      />
    </Svg>
  );
}
