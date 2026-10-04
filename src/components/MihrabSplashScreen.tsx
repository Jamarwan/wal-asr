import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  StatusBar,
  AccessibilityInfo,
  useWindowDimensions,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { WALASR_FOREGROUND_SVG_INLINED } from '../assets/walasrSvg';
import { WALASR_LOGO_DARK_SVG } from '../assets/walasrLogoSvg';
import { inlineGradientHrefs } from '../assets/svgUtils';

// Recopie les stops des dégradés (xlink:href non supporté), puis cadre parfaitement le médaillon circulaire (foreground adaptatif sans fond vert)
// Calculé une seule fois à l'import (pas à chaque rendu).
const ICON_XML = inlineGradientHrefs(WALASR_FOREGROUND_SVG_INLINED).replace(
  'viewBox="0 0 1024 1024"',
  'viewBox="196 196 632 632"'
);

// Rapport largeur / hauteur du logo Wal-Asr
const LOGO_RATIO = 5.1;

interface Props {
  /** Appelé une seule fois, à la fin du fondu de sortie (le composant se retire alors lui-même). */
  onFinish?: () => void;
  /**
   * Appelé une seule fois au premier rendu : bon moment pour masquer le splash natif
   * (ex. SplashScreen.hideAsync() d'expo-splash-screen) sans saut visuel.
   */
  onReady?: () => void;
  /** Délai (ms) avant le DÉBUT du fondu de sortie (défaut 2000). */
  duration?: number;
}

export const MihrabSplashScreen: React.FC<Props> = ({
  onFinish,
  onReady,
  duration = 2000,
}) => {
  const { width } = useWindowDimensions();
  const iconSize = Math.min(Math.round(width * 0.48), 210);
  const logoWidth = Math.min(Math.round(width * 0.62), 260);
  const logoHeight = logoWidth / LOGO_RATIO;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const screenFadeAnim = useRef(new Animated.Value(1)).current;

  const [done, setDone] = useState(false);

  // Callbacks gardés en ref : un parent qui passe une fonction inline ne relance plus l'animation.
  const onFinishRef = useRef(onFinish);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onFinishRef.current = onFinish;
    onReadyRef.current = onReady;
  }, [onFinish, onReady]);
  const readyCalled = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const running: Animated.CompositeAnimation[] = [];

    const start = (anim: Animated.CompositeAnimation, cb?: (finished: boolean) => void) => {
      running.push(anim);
      anim.start(({ finished }) => cb?.(finished));
    };

    const run = async () => {
      let reduceMotion = false;
      try {
        reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
      } catch {
        // valeur par défaut : animations normales
      }
      if (cancelled) return;

      // 1. Fondu + léger zoom de l'icône (fondus courts si « réduire les animations »)
      if (reduceMotion) scaleAnim.setValue(1);
      start(
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: reduceMotion ? 250 : 650,
            useNativeDriver: true,
          }),
          reduceMotion
            ? Animated.timing(scaleAnim, { toValue: 1, duration: 1, useNativeDriver: true })
            : Animated.spring(scaleAnim, {
              toValue: 1,
              friction: 6,
              tension: 40,
              useNativeDriver: true,
            }),
        ]),
        (finished) => {
          if (!finished || cancelled) return;
          // 2. Apparition du logo
          start(
            Animated.timing(contentFadeAnim, {
              toValue: 1,
              duration: reduceMotion ? 250 : 450,
              useNativeDriver: true,
            })
          );
        }
      );

      // 3. Fondu de sortie après `duration`
      timer = setTimeout(() => {
        if (cancelled) return;
        start(
          Animated.timing(screenFadeAnim, {
            toValue: 0,
            duration: reduceMotion ? 200 : 400,
            useNativeDriver: true,
          }),
          (finished) => {
            if (!finished || cancelled) return;
            setDone(true); // se retire de l'arbre : plus de calque invisible qui bloque les appuis
            onFinishRef.current?.();
          }
        );
      }, duration);
    };

    run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      running.forEach((a) => a.stop());
    };
  }, [duration, fadeAnim, scaleAnim, contentFadeAnim, screenFadeAnim]);

  if (done) return null;

  return (
    <Animated.View
      style={[styles.container, { opacity: screenFadeAnim }]}
      accessible
      accessibilityLabel="Wal-Asr"
      onLayout={() => {
        if (readyCalled.current) return;
        readyCalled.current = true;
        // Après le premier calque posé : le splash natif peut disparaître sans flash
        requestAnimationFrame(() => onReadyRef.current?.());
      }}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0F4D44" />
      <View style={styles.centerBox}>
        <Animated.View
          style={[
            styles.iconWrapper,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <SvgXml xml={ICON_XML} width={iconSize} height={iconSize} />
        </Animated.View>

        <Animated.View style={[styles.logoWrapper, { opacity: contentFadeAnim }]}>
          <SvgXml xml={WALASR_LOGO_DARK_SVG} width={logoWidth} height={logoHeight} />
        </Animated.View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F4D44',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrapper: {
    alignItems: 'center',
    marginTop: 20,
  },
});
