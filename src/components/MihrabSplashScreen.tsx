import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, StatusBar } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { WALASR_FOREGROUND_SVG_INLINED } from '../assets/walasrSvg';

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

  // SVG foreground: viewBox 1024×1024 → icône carrée
  const iconSize = Math.min(Math.round(width * 0.55), 240);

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
          <SvgXml
            xml={WALASR_FOREGROUND_SVG_INLINED}
            width={iconSize}
            height={iconSize}
          />
        </Animated.View>

        <Animated.View style={[styles.textWrapper, { opacity: contentFadeAnim }]}>
          <Text style={styles.appName}>Wal-asr</Text>
          <Text style={styles.arabicName}>وَالْعَصْرِ</Text>
          <View style={styles.taglineBadge}>
            <Text style={styles.taglineText}>MÉTÉO &amp; HEURES DE PRIÈRE</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrapper: {
    alignItems: 'center',
    marginTop: 22,
  },
  appName: {
    fontSize: 48,
    fontWeight: '900',
    color: '#F2E7D2',
    letterSpacing: 2.5,
  },
  arabicName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#46A081',
    marginTop: 6,
    letterSpacing: 1.5,
  },
  taglineBadge: {
    marginTop: 16,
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
