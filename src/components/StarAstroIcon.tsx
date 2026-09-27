import React from 'react';
import Svg, { Circle, Path, Defs, RadialGradient, Stop, G } from 'react-native-svg';

export interface StarAstroIconProps {
  /** Clé de l'étoile (sirius, betelgeuse, vega, rigel, etc.) */
  starKey: string;
  /** Magnitude visuelle pour adapter l'éclat */
  magnitude?: number;
  /** Taille en pixels (défaut : 28) */
  size?: number;
}

// Couleurs spectrales réelles selon la classification de Harvard (O B A F G K M)
export const STAR_SPECTRA: Record<
  string,
  { core: string; glow: string; tint: string; isSuperBright?: boolean }
> = {
  sirius: { core: '#FFFFFF', glow: '#60A5FA', tint: 'rgba(96, 165, 250, 0.45)', isSuperBright: true },
  canopus: { core: '#FFFFFF', glow: '#93C5FD', tint: 'rgba(147, 197, 253, 0.40)', isSuperBright: true },
  arcturus: { core: '#FFFBEB', glow: '#F59E0B', tint: 'rgba(245, 158, 11, 0.45)', isSuperBright: true },
  vega: { core: '#FFFFFF', glow: '#93C5FD', tint: 'rgba(147, 197, 253, 0.45)', isSuperBright: true },
  capella: { core: '#FFFBEB', glow: '#FBBF24', tint: 'rgba(251, 191, 36, 0.45)', isSuperBright: true },
  rigel: { core: '#FFFFFF', glow: '#38BDF8', tint: 'rgba(56, 189, 248, 0.50)', isSuperBright: true },
  procyon: { core: '#FFFBEB', glow: '#FDE047', tint: 'rgba(253, 224, 71, 0.40)' },
  betelgeuse: { core: '#FEF3C7', glow: '#EF4444', tint: 'rgba(239, 68, 68, 0.55)', isSuperBright: true },
  altair: { core: '#FFFFFF', glow: '#E2E8F0', tint: 'rgba(226, 232, 240, 0.35)' },
  aldebaran: { core: '#FFFBEB', glow: '#F97316', tint: 'rgba(249, 115, 22, 0.48)' },
  antares: { core: '#FEF2F2', glow: '#DC2626', tint: 'rgba(220, 38, 38, 0.52)' },
  spica: { core: '#FFFFFF', glow: '#60A5FA', tint: 'rgba(96, 165, 250, 0.45)' },
  pollux: { core: '#FFFBEB', glow: '#FB923C', tint: 'rgba(251, 146, 60, 0.42)' },
  fomalhaut: { core: '#FFFFFF', glow: '#A5F3FC', tint: 'rgba(165, 243, 252, 0.38)' },
  deneb: { core: '#FFFFFF', glow: '#E0F2FE', tint: 'rgba(224, 242, 254, 0.40)' },
  regulus: { core: '#FFFFFF', glow: '#38BDF8', tint: 'rgba(56, 189, 248, 0.45)' },
  polaris: { core: '#FFFBEB', glow: '#FDE68A', tint: 'rgba(253, 230, 138, 0.35)' },
};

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
