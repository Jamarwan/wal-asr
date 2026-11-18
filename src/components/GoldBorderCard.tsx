import { View, StyleSheet, StyleProp, ViewStyle, LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  WALASR_GOLD_PALETTE,
  WalAsrGoldPalette,
} from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

export { WALASR_GOLD_PALETTE };
export type { WalAsrGoldPalette };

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
  /** Remplit l'intérieur du bouton ou de la carte avec le dégradé d'or officiel Wal-Asr */
  innerGradient?: boolean;
  /** Orientation du dégradé métallique (défaut : 'diagonal') */
  angle?: GoldGradientAngle;
  /** Ajoute une légère ombre dorée lumineuse (effet halo premium) */
  glow?: boolean;
  /** Palette dorée spécifique optionnelle (défaut : synchronisée automatiquement avec le thème actif) */
  palette?: WalAsrGoldPalette;
  /** Callback déclenché lors du positionnement/dimensionnement */
  onLayout?: (event: LayoutChangeEvent) => void;
  /** Le contour et le contenu occupent toute la hauteur du conteneur (cartes côte à côte de même hauteur) */
  fillHeight?: boolean;
}

const GRADIENT_COORDS: Record<GoldGradientAngle, { start: { x: number; y: number }; end: { x: number; y: number } }> = {
  diagonal: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
  horizontal: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  vertical: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  radialReverse: { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } },
};

/**
 * Composant de contour doré luxueux pour cartes, bannières et widgets.
 * Encadre fidèlement n'importe quel élément avec le dégradé d'or métallisé 24K officiel de Wal-Asr.
 */
export function GoldBorderCard({
  children,
  borderWidth = 1.5,
  borderRadius = 24,
  style,
  contentStyle,
  innerBackgroundColor = 'transparent',
  innerGradient = false,
  angle = 'diagonal',
  glow = false,
  palette,
  onLayout,
  fillHeight = false,
}: GoldBorderCardProps) {
  let themePalette: WalAsrGoldPalette = WALASR_GOLD_PALETTE;
  try {
    const { theme } = useTheme();
    if (theme?.goldPalette) {
      themePalette = theme.goldPalette;
    }
  } catch {
    // Fallback safe si utilisé en dehors du provider
  }

  const activePalette = palette || themePalette;
  const coords = GRADIENT_COORDS[angle] || GRADIENT_COORDS.diagonal;
  const innerRadius = Math.max(0, borderRadius - borderWidth);

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.outerContainer,
        { borderRadius },
        glow && [styles.glowEffect, { shadowColor: activePalette.radiant }],
        style,
      ]}
    >
      <LinearGradient
        colors={[...activePalette.colors]}
        locations={[...activePalette.locations]}
        start={coords.start}
        end={coords.end}
        style={[
          styles.gradientBorder,
          fillHeight && { flex: 1 },
          {
            padding: borderWidth,
            borderRadius,
          },
        ]}
      >
        {innerGradient ? (
          <LinearGradient
            colors={[...activePalette.colors]}
            locations={[...activePalette.locations]}
            start={coords.start}
            end={coords.end}
            style={[
              styles.innerContent,
              fillHeight && { flex: 1 },
              contentStyle,
              {
                borderRadius: innerRadius,
              },
            ]}
          >
            {children}
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.innerContent,
              fillHeight && { flex: 1 },
              contentStyle,
              {
                borderRadius: innerRadius,
                backgroundColor: innerBackgroundColor,
              },
            ]}
          >
            {children}
          </View>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    alignSelf: 'stretch',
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
