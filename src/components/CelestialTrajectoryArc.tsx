import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export interface CelestialTrajectoryArcProps {
  type: 'sun' | 'moon';
  isUp: boolean;
  startLabel?: string;
  startTime?: string;
  startSub?: string;
  startIcon?: React.ReactNode;
  endLabel?: string;
  endTime?: string;
  endSub?: string;
  endIcon?: React.ReactNode;
  // Compatibility with left/right props
  leftLabel?: string;
  leftTime?: string;
  leftSub?: string;
  leftIcon?: React.ReactNode;
  rightLabel?: string;
  rightTime?: string;
  rightSub?: string;
  rightIcon?: React.ReactNode;
  progressRatio: number; // 0 to 1
  centerStatusText?: string;
  centerStatusIcon?: 'eye' | 'eye-off';
  accentColor?: string;
  isRTL?: boolean;
}

const { width } = Dimensions.get('window');
const arcWidth = Math.min(width - 48, 360);
const arcHeight = 72;

function splitQuadBezier(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number
) {
  const oneMinusT = 1 - t;
  const q0 = { x: oneMinusT * p0.x + t * p1.x, y: oneMinusT * p0.y + t * p1.y };
  const q1 = { x: oneMinusT * p1.x + t * p2.x, y: oneMinusT * p1.y + t * p2.y };
  const b = { x: oneMinusT * q0.x + t * q1.x, y: oneMinusT * q0.y + t * q1.y };
  return {
    traversedD: `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${q0.x.toFixed(1)} ${q0.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
    remainingD: `M ${b.x.toFixed(1)} ${b.y.toFixed(1)} Q ${q1.x.toFixed(1)} ${q1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    bx: b.x,
    by: b.y,
  };
}

export const CelestialTrajectoryArc: React.FC<CelestialTrajectoryArcProps> = ({
  type,
  isUp,
  startLabel,
  startTime,
  startSub,
  startIcon,
  endLabel,
  endTime,
  endSub,
  endIcon,
  leftLabel,
  leftTime,
  leftSub,
  leftIcon,
  rightLabel,
  rightTime,
  rightSub,
  rightIcon,
  progressRatio,
  centerStatusText,
  centerStatusIcon = isUp ? 'eye' : 'eye-off',
  accentColor,
  isRTL = false,
}) => {
  const { theme, isDark } = useTheme();
  const color = accentColor || (type === 'sun' ? '#FBBF24' : '#E2E8F0');

  const sLabel = startLabel ?? leftLabel ?? '';
  const sTime = startTime ?? leftTime ?? '';
  const sSub = startSub ?? leftSub;
  const sIcon = startIcon ?? leftIcon;

  const eLabel = endLabel ?? rightLabel ?? '';
  const eTime = endTime ?? rightTime ?? '';
  const eSub = endSub ?? rightSub;
  const eIcon = endIcon ?? rightIcon;

  const t = Math.max(0.04, Math.min(0.96, progressRatio));

  // In LTR: Starts on physical Left (x=24), ends on physical Right (x=arcWidth - 24)
  // In RTL: Starts on physical Right (x=arcWidth - 24), ends on physical Left (x=24)
  const p0 = isRTL
    ? (isUp ? { x: arcWidth - 24, y: 52 } : { x: arcWidth - 24, y: 16 })
    : (isUp ? { x: 24, y: 52 } : { x: 24, y: 16 });

  const p1 = isUp ? { x: arcWidth / 2, y: 14 } : { x: arcWidth / 2, y: 56 };

  const p2 = isRTL
    ? (isUp ? { x: 24, y: 52 } : { x: 24, y: 16 })
    : (isUp ? { x: arcWidth - 24, y: 52 } : { x: arcWidth - 24, y: 16 });

  const { traversedD, remainingD, bx, by } = splitQuadBezier(p0, p1, p2, t);

  return (
    <View style={styles.container}>
      {/* Endpoints Info Row */}
      <View style={[styles.labelsRow, isRTL && { flexDirection: 'row-reverse' }]}>
        {/* Start Endpoint: Left in LTR, Right in RTL */}
        <View style={isRTL ? styles.endpointWrapRight : styles.endpointWrapLeft}>
          {isRTL ? (
            <>
              <View style={styles.endpointTextGroupRight}>
                <Text style={[styles.eventLabel, { color: theme.emerald }]}>{sLabel}</Text>
                <Text style={[styles.eventTime, { color: theme.emerald }]}>{sTime}</Text>
                {sSub ? <Text style={[styles.eventSub, { color: theme.textMuted }]}>{sSub}</Text> : null}
              </View>
              {sIcon ? <View style={styles.endpointIconWrap}>{sIcon}</View> : null}
            </>
          ) : (
            <>
              {sIcon ? <View style={styles.endpointIconWrap}>{sIcon}</View> : null}
              <View style={styles.endpointTextGroupLeft}>
                <Text style={[styles.eventLabel, { color: theme.emerald }]}>{sLabel}</Text>
                <Text style={[styles.eventTime, { color: theme.emerald }]}>{sTime}</Text>
                {sSub ? <Text style={[styles.eventSub, { color: theme.textMuted }]}>{sSub}</Text> : null}
              </View>
            </>
          )}
        </View>

        {/* End Endpoint: Right in LTR, Left in RTL */}
        <View style={isRTL ? styles.endpointWrapLeft : styles.endpointWrapRight}>
          {isRTL ? (
            <>
              {eIcon ? <View style={styles.endpointIconWrap}>{eIcon}</View> : null}
              <View style={styles.endpointTextGroupLeft}>
                <Text style={[styles.eventLabel, { color: theme.emerald }]}>{eLabel}</Text>
                <Text style={[styles.eventTime, { color: theme.emerald }]}>{eTime}</Text>
                {eSub ? <Text style={[styles.eventSub, { color: theme.textMuted }]}>{eSub}</Text> : null}
              </View>
            </>
          ) : (
            <>
              <View style={styles.endpointTextGroupRight}>
                <Text style={[styles.eventLabel, { color: theme.emerald }]}>{eLabel}</Text>
                <Text style={[styles.eventTime, { color: theme.emerald }]}>{eTime}</Text>
                {eSub ? <Text style={[styles.eventSub, { color: theme.textMuted }]}>{eSub}</Text> : null}
              </View>
              {eIcon ? <View style={styles.endpointIconWrap}>{eIcon}</View> : null}
            </>
          )}
        </View>
      </View>

      {/* SVG Arc with Body at Progress Ratio */}
      <View style={{ width: arcWidth, height: arcHeight, alignItems: 'center' }}>
        <Svg width={arcWidth} height={arcHeight}>
          {/* Traversed Arc: Solid Thick Line */}
          <Path
            d={traversedD}
            fill="none"
            stroke={isDark ? '#FFFFFF' : 'rgba(0, 0, 0, 0.5)'}
            strokeWidth={3.8}
            strokeLinecap="round"
          />

          {/* Remaining Arc: Dashed Dotted Grey Line */}
          <Path
            d={remainingD}
            fill="none"
            stroke={isDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.25)'}
            strokeWidth={3.2}
            strokeDasharray="4, 4"
            strokeLinecap="round"
          />

          {/* Glowing Aura around body */}
          <Circle
            cx={bx}
            cy={by}
            r={11}
            fill={type === 'sun' ? 'rgba(245, 158, 11, 0.25)' : 'rgba(226, 232, 240, 0.25)'}
          />
          {/* Inner body core */}
          <Circle
            cx={bx}
            cy={by}
            r={8}
            fill={type === 'sun' ? '#F59E0B' : '#E2E8F0'}
            stroke={type === 'sun' ? '#FEF08A' : '#FFFFFF'}
            strokeWidth={2}
          />
        </Svg>

        {/* Overlay Icon with Sun Rays / Moon Symbol */}
        <View
          style={[
            styles.bodyIconWrap,
            {
              left: bx - 12,
              top: by - 12,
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

      {/* Status indicator below arc: Visible / Non visible */}
      {centerStatusText ? (
        <View style={[styles.centerStatusRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons
            name={centerStatusIcon === 'eye-off' ? 'eye-off-outline' : 'eye-outline'}
            size={16}
            color={isUp ? (type === 'sun' ? theme.gold : theme.emerald) : theme.textMuted}
          />
          <Text
            style={[
              styles.centerStatusText,
              {
                color: isUp ? (type === 'sun' ? theme.gold : theme.emerald) : theme.textMuted,
              },
            ]}
          >
            {centerStatusText}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 10,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    width: '100%',
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  endpointWrapLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  endpointWrapRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  endpointIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  endpointTextGroupLeft: {
    alignItems: 'flex-start',
  },
  endpointTextGroupRight: {
    alignItems: 'flex-end',
  },
  eventLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
  eventTime: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  eventSub: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
    fontWeight: '500',
    marginTop: 1,
  },
  bodyIconWrap: {
    position: 'absolute',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  centerStatusText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
  },
});
