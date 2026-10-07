import React, { useState, useRef, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  PanResponder,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';

interface AudioScrubberBarProps {
  positionSec: number;
  durationSec: number;
  onSeek: (seconds: number) => void;
  onSkip?: (deltaSec: number) => void;
  isRTL?: boolean;
  accentColor?: string;
  isDark?: boolean;
  isOnAccentBg?: boolean;
}

function formatSec(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const AudioScrubberBar: React.FC<AudioScrubberBarProps> = ({
  positionSec,
  durationSec,
  onSeek,
  onSkip,
  isRTL = false,
  accentColor,
  isOnAccentBg = false,
}) => {
  const { theme, isDark } = useTheme();

  const [isDragging, setIsDragging] = useState(false);
  const [dragSec, setDragSec] = useState(positionSec);
  const trackWidthRef = useRef<number>(200);
  const trackLayoutXRef = useRef<number>(0);
  const lastHapticRef = useRef<number>(0);

  // Fallback intelligent si la durée n'est pas encore retournée par l'en-tête MP3
  const effectiveDuration = durationSec > 0 ? durationSec : Math.max(positionSec, 180);
  const currentSec = isDragging ? dragSec : positionSec;
  const progressRatio = effectiveDuration > 0
    ? Math.max(0, Math.min(1, currentSec / effectiveDuration))
    : 0;

  const triggerLightHaptic = () => {
    const now = Date.now();
    if (now - lastHapticRef.current > 80) {
      lastHapticRef.current = now;
      try {
        Haptics.selectionAsync().catch(() => {});
      } catch {}
    }
  };

  const getSecFromLocalX = (x: number) => {
    const width = trackWidthRef.current;
    if (width <= 0) return 0;
    let ratio = x / width;
    if (isRTL) ratio = 1 - ratio;
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    return clampedRatio * effectiveDuration;
  };

  const grantXRef = useRef(0);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          setIsDragging(true);
          const localX = evt.nativeEvent.locationX;
          grantXRef.current = localX;
          const target = getSecFromLocalX(localX);
          setDragSec(target);
          triggerLightHaptic();
          onSeek(target);
        },
        onPanResponderMove: (_evt, gestureState) => {
          const currentX = grantXRef.current + gestureState.dx;
          const target = getSecFromLocalX(currentX);
          setDragSec(target);
          triggerLightHaptic();
          onSeek(target);
        },
        onPanResponderRelease: (_evt, gestureState) => {
          const currentX = grantXRef.current + gestureState.dx;
          const target = getSecFromLocalX(currentX);
          onSeek(target);
          setIsDragging(false);
          triggerLightHaptic();
        },
        onPanResponderTerminate: () => {
          setIsDragging(false);
        },
      }),
    [effectiveDuration, isRTL, onSeek]
  );

  const handleSkip = (deltaSec: number) => {
    triggerLightHaptic();
    if (onSkip) {
      onSkip(deltaSec);
    } else {
      const next = Math.max(0, Math.min(effectiveDuration, positionSec + deltaSec));
      onSeek(next);
    }
  };

  // --- COULEURS ISSUES STRICTEMENT DU THÈME OFFICIEL WAL-ASR ---
  const containerBg = isOnAccentBg ? 'rgba(0, 0, 0, 0.20)' : theme.emeraldTint;
  const containerBorder = isOnAccentBg
    ? theme.borderGold
    : (isDark ? theme.borderGold : theme.cardBorder);

  const primaryTextColor = isOnAccentBg
    ? theme.sectionBadgeText
    : (isDark ? theme.textPrimary : theme.emerald);

  const secondaryTextColor = isOnAccentBg
    ? theme.sectionBadgeText
    : theme.textSecondary;

  const trackBgColor = isOnAccentBg ? 'rgba(0, 0, 0, 0.30)' : theme.emeraldMuted;
  const activeRailColor = accentColor || (isOnAccentBg || isDark ? theme.borderGold : theme.emerald);

  const thumbBg = isOnAccentBg || isDark ? theme.goldLight : '#FFFFFF';
  const thumbBorder = isOnAccentBg || isDark ? theme.borderGold : theme.emerald;

  const skipBtnBg = isOnAccentBg ? 'rgba(0, 0, 0, 0.25)' : theme.emeraldMuted;
  const skipBtnBorder = isOnAccentBg || isDark ? theme.borderGold : theme.emerald;
  const skipBtnTextColor = isOnAccentBg
    ? theme.sectionBadgeText
    : (isDark ? theme.textPrimary : theme.emerald);
  const skipBtnIconColor = isOnAccentBg || isDark ? theme.borderGold : theme.emerald;
  const timeIconColor = isOnAccentBg || isDark ? theme.borderGold : theme.emerald;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: containerBg,
          borderColor: containerBorder,
        },
      ]}
    >
      {/* En-tête : Temps écoulé / Durée totale */}
      <View style={[styles.timeRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={styles.timeBadge}>
          <Ionicons
            name="time-outline"
            size={13}
            color={timeIconColor}
            style={isRTL ? { marginLeft: 4 } : { marginRight: 4 }}
          />
          <Text style={[styles.timeText, { color: primaryTextColor }]}>
            {formatSec(currentSec)}
          </Text>
        </View>

        <Text style={[styles.durationText, { color: secondaryTextColor }]}>
          {formatSec(effectiveDuration)}
        </Text>
      </View>

      {/* Barre de progression avec curseur dynamique */}
      <View
        style={styles.scrubberTouchArea}
        onLayout={(e) => {
          trackWidthRef.current = e.nativeEvent.layout.width;
          trackLayoutXRef.current = e.nativeEvent.layout.x;
        }}
        {...panResponder.panHandlers}
      >
        {/* Fond du rail */}
        <View style={[styles.trackBackground, { backgroundColor: trackBgColor }]}>
          {/* Rail actif */}
          <View
            style={[
              styles.trackFill,
              {
                width: `${progressRatio * 100}%`,
                backgroundColor: activeRailColor,
              },
              isRTL && { alignSelf: 'flex-end' },
            ]}
          />
        </View>

        {/* Curseur dynamique (Thumb) */}
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              left: isRTL
                ? undefined
                : `${Math.max(0, Math.min(100, progressRatio * 100))}%`,
              right: isRTL
                ? `${Math.max(0, Math.min(100, progressRatio * 100))}%`
                : undefined,
              borderColor: thumbBorder,
              backgroundColor: thumbBg,
              transform: [{ translateX: isRTL ? 7 : -7 }],
            },
          ]}
        />
      </View>

      {/* Boutons de saut rapide -10s et +10s */}
      <View style={[styles.controlsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity
          style={[
            styles.skipBtn,
            {
              backgroundColor: skipBtnBg,
              borderColor: skipBtnBorder,
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
          onPress={() => handleSkip(-10)}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="play-back" size={12} color={skipBtnIconColor} />
          <Text style={[styles.skipBtnText, { color: skipBtnTextColor }]}>-10s</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.skipBtn,
            {
              backgroundColor: skipBtnBg,
              borderColor: skipBtnBorder,
            },
            isRTL && { flexDirection: 'row-reverse' },
          ]}
          onPress={() => handleSkip(10)}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.skipBtnText, { color: skipBtnTextColor }]}>+10s</Text>
          <Ionicons name="play-forward" size={12} color={skipBtnIconColor} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    paddingRight: 6,
    letterSpacing: 0,
  },
  durationText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    paddingRight: 6,
    letterSpacing: 0,
  },
  scrubberTouchArea: {
    height: 30,
    justifyContent: 'center',
    position: 'relative',
    width: '100%',
  },
  trackBackground: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    width: '100%',
  },
  trackFill: {
    height: '100%',
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
    top: 8,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.2,
    ...Platform.select({
      android: {
        elevation: 3,
      },
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.35,
        shadowRadius: 2,
      },
    }),
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 4,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  skipBtnText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    paddingRight: 4,
    letterSpacing: 0,
  },
});
