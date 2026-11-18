import type { RefObject } from 'react';
import type { ScrollView, View } from 'react-native';

/** Distance entre le haut de la zone de défilement et le premier contenu (barre flottante des onglets). */
export const MAIN_SCROLL_TOP_OFFSET = 94;

/**
 * Fait défiler la ScrollView principale jusqu'à une section.
 * Plusieurs tentatives successives : juste après un changement d'onglet, la mise en page des cartes
 * situées au-dessus (chargement de données, hauteurs dynamiques) n'est pas encore stabilisée.
 */
export function scrollToSection(
  scrollRef: RefObject<ScrollView | null> | undefined,
  targetRef: RefObject<View | null>,
  offset: number = MAIN_SCROLL_TOP_OFFSET
): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const attempt = (animated: boolean) => {
    const scrollView = scrollRef?.current;
    const target = targetRef.current;
    if (!scrollView || !target) return;
    try {
      target.measureLayout(
        scrollView as any,
        (_left, top) => scrollView.scrollTo({ y: Math.max(0, top - offset), animated }),
        () => {}
      );
    } catch {
      // mesure indisponible : on reste en haut de l'onglet
    }
  };
  [80, 350, 900].forEach((delay, i) => timers.push(setTimeout(() => attempt(i === 0), delay)));
  return () => timers.forEach(clearTimeout);
}
