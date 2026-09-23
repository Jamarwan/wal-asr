import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, StatusBar } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { MIHRAB_SVG_INLINED } from '../assets/mihrabSvg';

const { width } = Dimensions.get('window');

interface Props {
  onFinish?: () => void;
  duration?: number;
}

export const MihrabSplashScreen: React.FC<Props> = ({
  onFinish,
  duration = 2000,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const screenFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Fade in & scale up icon
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. Fade in typography
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    });

    // 3. Fade out splash screen after duration
    const timer = setTimeout(() => {
      Animated.timing(screenFadeAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        if (onFinish) onFinish();
      });
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onFinish]);

  const svgSize = Math.min(width * 0.58, 240);

  return (
    <Animated.View style={[styles.container, { opacity: screenFadeAnim }]}>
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
          <SvgXml xml={MIHRAB_SVG_INLINED} width={svgSize} height={svgSize} />
        </Animated.View>

        <Animated.View style={[styles.textWrapper, { opacity: contentFadeAnim }]}>
          <Text style={styles.appName}>Wal-asr</Text>
          <Text style={styles.arabicName}>وَالْعَصْرِ</Text>
          <View style={styles.taglineBadge}>
            <Text style={styles.taglineText}>MÉTÉO &amp; HORAIRES DE PRIÈRE</Text>
          </View>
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  textWrapper: {
    alignItems: 'center',
    marginTop: 28,
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    color: '#F2E7D2',
    letterSpacing: 2,
  },
  arabicName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#46A081',
    marginTop: 4,
    letterSpacing: 1,
  },
  taglineBadge: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(242, 231, 210, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(242, 231, 210, 0.25)',
  },
  taglineText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F2E7D2',
    letterSpacing: 1.5,
  },
});
