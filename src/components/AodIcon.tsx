import React from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import Svg, { Rect, Line, Circle, Polyline } from 'react-native-svg';

export interface AodIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * AodIcon — Icône officielle Always-On Display (style Samsung One UI / standard mobile).
 * Représente un smartphone vertical avec un cadran d'horloge au centre de l'écran.
 */
export function AodIcon({
  size = 20,
  color = '#F2E7D2',
  strokeWidth,
  style,
}: AodIconProps) {
  // Ajustement fin du trait selon la taille pour garantir une netteté maximale (de 11px dans le badge à 24px dans les réglages)
  const baseStroke = strokeWidth ?? (size <= 14 ? 1.6 : size <= 18 ? 1.5 : 1.6);
  const detailStroke = strokeWidth ? strokeWidth * 0.85 : (size <= 14 ? 1.2 : 1.3);

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {/* Silhouette du smartphone vertical */}
        <Rect
          x="5.2"
          y="1.8"
          width="13.6"
          height="20.4"
          rx="3"
          stroke={color}
          strokeWidth={baseStroke}
        />

        {/* Encoche écouteur en haut */}
        <Line
          x1="10.5"
          y1="4"
          x2="13.5"
          y2="4"
          stroke={color}
          strokeWidth={detailStroke}
          strokeLinecap="round"
        />

        {/* Cadran d'horloge au centre */}
        <Circle
          cx="12"
          cy="11.8"
          r="4.2"
          stroke={color}
          strokeWidth={detailStroke}
        />

        {/* Aiguilles de l'horloge (style classique 10h10) */}
        <Polyline
          points="10.4,10 12,11.8 13.8,10.2"
          stroke={color}
          strokeWidth={detailStroke}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Barre d'accueil / indicateur de veille en bas */}
        <Line
          x1="9.5"
          y1="19.2"
          x2="14.5"
          y2="19.2"
          stroke={color}
          strokeWidth={detailStroke}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

export default AodIcon;
