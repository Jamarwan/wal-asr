import { View, StyleSheet, StyleProp, ViewStyle, LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * Palette dorée exacte extraite du logo officiel Wal-Asr (03_walasr-logo-gold.svg)
 * 7 points d'arrêt (stops) pour un rendu métallique haute fidélité :
 * - #835e24 (0.00) : Or bronze profond / ombre riche
 * - #b18336 (0.16) : Or chaud satiné
 * - #cfae68 (0.34) : Or clair rayonnant
 * - #f8e8ac (0.51) : Éclat d'or blanc / reflet spéculaire zénithal
 * - #d4b672 (0.69) : Or doux
 * - #bb8b39 (0.84) : Or ambré chaud
 * - #835e24 (1.00) : Or bronze profond
 */
export const WALASR_GOLD_PALETTE = {
  colors: [
    '#835e24',
    '#b18336',
    '#cfae68',
    '#f8e8ac',
    '#d4b672',
    '#bb8b39',
    '#835e24',
  ] as const,
  locations: [0, 0.16, 0.34, 0.51, 0.69, 0.84, 1.0] as const,
  // Couleurs unies complémentaires dérivées du logo
  specular: '#f8e8ac', // Reflet blanc doré
  radiant: '#cfae68',  // Teinte or principale
  warm: '#b18336',     // Or chaud
  deep: '#835e24',     // Or bronze profond
};

export type GoldGradientAngle = 'diagonal' | 'horizontal' | 'vertical' | 'radialReverse';

export interface GoldBorderCardProps {
  children: React.ReactNode;
  /** Épaisseur du contour doré en pixels (défaut : 1.5) */
  borderWidth?: number;
  /** Rayon d'arrondi des coins (défaut : 24) */
  borderRadius?: number;
  /** Style appliqué au conteneur externe (ex : margin, flex, width, etc.) */
  style?: StyleProp<ViewStyle>;
  /** Style appliqué au conteneur interne recevant les enfants */
  contentStyle?: StyleProp<ViewStyle>;
  /** Couleur d'arrière-plan interne (si non spécifiée, laisse passer le fond ou transparent) */
  innerBackgroundColor?: string;
  /** Orientation du dégradé métallique (défaut : 'diagonal') */
  angle?: GoldGradientAngle;
  /** Ajoute une légère ombre dorée lumineuse (effet halo premium) */
  glow?: boolean;
  /** Callback déclenché lors du positionnement/dimensionnement */
  onLayout?: (event: LayoutChangeEvent) => void;
}

const GRADIENT_COORDS: Record<GoldGradientAngle, { start: { x: number; y: number }; end: { x: number; y: number } }> = {
  diagonal: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
  horizontal: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  vertical: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  radialReverse: { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } },
};

/**
 * Composant de contour doré luxueux pour cartes, bannières et widgets.
 * Encadre fidèlement n'importe quel élément avec le dégradé d'or métallisé de Wal-Asr.
 */
export function GoldBorderCard({
  children,
  borderWidth = 1.5,
  borderRadius = 24,
  style,
  contentStyle,
  innerBackgroundColor = 'transparent',
  angle = 'diagonal',
  glow = false,
  onLayout,
}: GoldBorderCardProps) {
  const coords = GRADIENT_COORDS[angle] || GRADIENT_COORDS.diagonal;
  const innerRadius = Math.max(0, borderRadius - borderWidth);

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.outerContainer,
        { borderRadius },
        glow && styles.glowEffect,
        style,
      ]}
    >
      <LinearGradient
        colors={[...WALASR_GOLD_PALETTE.colors]}
        locations={[...WALASR_GOLD_PALETTE.locations]}
        start={coords.start}
        end={coords.end}
        style={[
          styles.gradientBorder,
          {
            padding: borderWidth,
            borderRadius,
          },
        ]}
      >
        <View
          style={[
            styles.innerContent,
            contentStyle,
            {
              borderRadius: innerRadius,
              backgroundColor: innerBackgroundColor,
            },
          ]}
        >
          {children}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    overflow: 'hidden',
    minWidth: 0,
  },
  glowEffect: {
    shadowColor: '#CFAE68',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  gradientBorder: {
    width: '100%',
    minWidth: 0,
  },
  innerContent: {
    width: '100%',
    minWidth: 0,
    overflow: 'hidden',
  },
});

export default GoldBorderCard;
