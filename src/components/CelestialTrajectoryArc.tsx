import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

interface Props {
  type: 'sun' | 'moon';
  leftLabel: string;
  leftSub?: string;
  leftIcon?: React.ReactNode;
  rightLabel: string;
  rightSub?: string;
  rightIcon?: React.ReactNode;
  progressRatio: number; // 0 to 1
  accentColor?: string;
}

const { width } = Dimensions.get('window');
const arcWidth = Math.min(width - 48, 360);
const arcHeight = 70;

export const CelestialTrajectoryArc: React.FC<Props> = ({
  type,
  leftLabel,
  leftSub,
  leftIcon,
  rightLabel,
  rightSub,
  rightIcon,
  progressRatio,
  accentColor,
}) => {
  const { theme, isDark } = useTheme();
  const color = accentColor || (type === 'sun' ? theme.gold : theme.cyan);

  const t = Math.max(0.04, Math.min(0.96, progressRatio));

  // Bezier curve points: P0=(20, 58), P1=(arcWidth/2, 10), P2=(arcWidth - 20, 58)
  const p0 = { x: 20, y: 55 };
  const p1 = { x: arcWidth / 2, y: 12 };
  const p2 = { x: arcWidth - 20, y: 55 };

  // Calculate body position on quadratic bezier: B(t) = (1-t)^2*P0 + 2(1-t)t*P1 + t^2*P2
  const oneMinusT = 1 - t;
  const bodyX = oneMinusT * oneMinusT * p0.x + 2 * oneMinusT * t * p1.x + t * t * p2.x;
  const bodyY = oneMinusT * oneMinusT * p0.y + 2 * oneMinusT * t * p1.y + t * t * p2.y;

  const fullPathD = `M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`;

  return (
    <View style={styles.container}>
      {/* End Labels with Animated Icons */}
      <View style={styles.labelsRow}>
        <View style={styles.endpointWrapLeft}>
          {leftIcon ? <View style={styles.endpointIconWrap}>{leftIcon}</View> : null}
          <View style={styles.labelColLeft}>
            <Text style={[styles.timeLabel, { color: theme.emerald }]}>{leftLabel}</Text>
            {leftSub ? <Text style={[styles.subLabel, { color: theme.textMuted }]}>{leftSub}</Text> : null}
          </View>
        </View>

        <View style={styles.endpointWrapRight}>
          <View style={styles.labelColRight}>
            <Text style={[styles.timeLabel, { color: theme.emerald }]}>{rightLabel}</Text>
            {rightSub ? <Text style={[styles.subLabel, { color: theme.textMuted }]}>{rightSub}</Text> : null}
          </View>
          {rightIcon ? <View style={styles.endpointIconWrap}>{rightIcon}</View> : null}
        </View>
      </View>

      {/* SVG Arc */}
      <View style={{ width: arcWidth, height: arcHeight, alignItems: 'center' }}>
        <Svg width={arcWidth} height={arcHeight}>
          <Defs>
            <LinearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor={color} stopOpacity="0.4" />
              <Stop offset="50%" stopColor={color} stopOpacity="1" />
              <Stop offset="100%" stopColor={theme.cardBorder} stopOpacity="0.8" />
            </LinearGradient>
          </Defs>

          {/* Full dashed path */}
          <Path
            d={fullPathD}
            fill="none"
            stroke={theme.border}
            strokeWidth={3}
            strokeDasharray="4, 4"
            strokeLinecap="round"
          />

          {/* Traversed solid curve */}
          <Path
            d={fullPathD}
            fill="none"
            stroke="url(#arcGrad)"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeDasharray={`${arcWidth * t}, ${arcWidth}`}
          />

          {/* Celestial Body Glowing Core */}
          <Circle
            cx={bodyX}
            cy={bodyY}
            r={10}
            fill={type === 'sun' ? '#F59E0B' : '#E2E8F0'}
            stroke={type === 'sun' ? '#FBBF24' : '#FFFFFF'}
            strokeWidth={2}
          />
        </Svg>

        {/* Overlay Icon */}
        <View
          style={[
            styles.bodyIconWrap,
            {
              left: bodyX - 12,
              top: bodyY - 12,
              shadowColor: type === 'sun' ? '#F59E0B' : '#38BDF8',
            },
          ]}
        >
          <Ionicons
            name={type === 'sun' ? 'sunny' : 'moon'}
            size={16}
            color={type === 'sun' ? '#FFFFFF' : '#1E293B'}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 12,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  endpointWrapLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  endpointWrapRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  endpointIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelColLeft: {
    alignItems: 'flex-start',
  },
  labelColRight: {
    alignItems: 'flex-end',
  },
  timeLabel: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  subLabel: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
  bodyIconWrap: {
    position: 'absolute',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 6,
  },
});
