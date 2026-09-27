import React from 'react';
import Svg, { Circle } from 'react-native-svg';

export interface SunSkyIconProps {
  /** Taille totale de l'icône en pixels (défaut : 24) */
  size?: number;
  /** Opacité du halo extérieur (défaut : 0.35 comme dans SkyMapView) */
  haloOpacity?: number;
  /**
   * Rayon du disque solaire central.
   * Par défaut calibré à size * 0.31 (~7.5px pour size=24, soit diamètre 15px),
   * égalisant parfaitement la taille du disque de la Lune (MoonPhaseIcon 15.4px).
   */
  coreRadius?: number;
}

/**
 * Icône du Soleil identique au rendu de la Carte du Ciel en direct (SkyMapView).
 * Composée d'un halo translucide ambré/doré (rgba(245, 190, 56, 0.35))
 * et d'un disque solaire doré (#e3b34c) ceinturé d'un limbe clair (#fff9e6).
 */
export function SunSkyIcon({
  size = 24,
  haloOpacity = 0.35,
  coreRadius,
}: SunSkyIconProps) {
  const c = size / 2;
  const rHalo = Math.max(1, (size / 2) - 0.8);
  // Rayon central harmonisé avec la Lune (diamètre ~15px)
  const rCore = coreRadius != null ? coreRadius : Math.max(1, size * 0.31);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Halo translucide de la Carte du Ciel */}
      <Circle
        cx={c}
        cy={c}
        r={rHalo}
        fill={`rgba(245, 190, 56, ${haloOpacity})`}
      />
      {/* Disque solaire doré avec limbe lumineux */}
      <Circle
        cx={c}
        cy={c}
        r={rCore}
        fill="#e3b34c"
        stroke="#fff9e6"
        strokeWidth={1}
      />
    </Svg>
  );
}
