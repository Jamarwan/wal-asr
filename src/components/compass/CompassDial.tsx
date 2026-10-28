import React, { memo } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { SupportedLanguage, toArabicDigits } from '../../lib/i18n/translations';

export const DIAL_SIZE = 280;
const C = DIAL_SIZE / 2;
const R = C - 24; // Degree ring radius
const R_SIGNAL = C - 8; // Outer signal arc radius
const SIGNAL_C = 2 * Math.PI * R_SIGNAL;
const KAABA = 18;

interface Props {
  heading: number; // Device heading in degrees from true North
  qiblaDeg: number; // Qibla bearing from true North
  language: SupportedLanguage;
  isAligned: boolean;
  signalStrength?: number; // 0-100
  isLoading?: boolean;
  theme: {
    emerald: string;
    emeraldMuted: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    cardAlt: string;
    cardBorder: string;
  };
}

function polar(r: number, deg: number): { x: number; y: number } {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
}

function CompassDialImpl({
  heading,
  qiblaDeg,
  language,
  isAligned,
  signalStrength = 85,
  isLoading = false,
  theme,
}: Props) {
  const ink = theme.textPrimary;
  const quiet = theme.textMuted;
  const accent = isAligned ? theme.emerald : '#F2E7D2';
  const signalFraction = Math.max(0, Math.min(1, signalStrength / 100));

  const cardinals: Array<[number, string]> = [
    [0, language === 'ar' ? 'ش' : 'N'],
    [90, language === 'ar' ? 'ق' : 'E'],
    [180, language === 'ar' ? 'ج' : 'S'],
    [270, language === 'ar' ? 'غ' : language === 'en' ? 'W' : 'O'],
  ];

  // Tip of the needle at the Qibla bearing angle
  const tip = polar(R - 44, qiblaDeg);

  return (
    <View style={styles.wrap}>
      <View style={styles.dial}>
        <Svg width={DIAL_SIZE} height={DIAL_SIZE} viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}>
          {/* 1. Static Outer Signal Arc Track (fixed to device) */}
          <Circle
            cx={C}
            cy={C}
            r={R_SIGNAL}
            stroke={quiet}
            strokeOpacity={0.2}
            strokeWidth={3}
            fill="none"
          />
          {signalFraction > 0 && (
            <Circle
              cx={C}
              cy={C}
              r={R_SIGNAL}
              stroke={isAligned ? theme.emerald : '#E6A15C'}
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${SIGNAL_C * signalFraction} ${SIGNAL_C}`}
              transform={`rotate(-90 ${C} ${C})`}
            />
          )}

          {/* 2. Phone Top Center Pointer Marker (Fixed at 12 o'clock = phone direction) */}
          <Path
            d={`M ${C - 7} ${C - R - 13} L ${C + 7} ${C - R - 13} L ${C} ${C - R - 3} Z`}
            fill={isAligned ? theme.emerald : theme.textSecondary}
          />

          {/* 3. ROTATING COMPASS DISC: Rotates by -heading so N always points to Real North! */}
          <G transform={`rotate(${-heading} ${C} ${C})`}>
            {/* Main Dial Outer Ring */}
            <Circle
              cx={C}
              cy={C}
              r={R}
              stroke={isAligned ? theme.emerald : theme.cardBorder}
              strokeOpacity={0.6}
              strokeWidth={1.5}
              fill="none"
            />

            {/* Degree Ticks every 10° on the compass rose */}
            {Array.from({ length: 36 }, (_, i) => i * 10).map((deg) => {
              const major = deg % 30 === 0;
              const a = polar(R, deg);
              const b = polar(R - (major ? 10 : 5), deg);
              return (
                <Line
                  key={deg}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={major ? ink : quiet}
                  strokeOpacity={major ? 0.8 : 0.4}
                  strokeWidth={major ? 1.6 : 1}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Numerals at 30° intervals around the rose, kept upright for readability */}
            {[30, 60, 120, 150, 210, 240, 300, 330].map((deg) => {
              const p = polar(R - 22, deg);
              return (
                <SvgText
                  key={deg}
                  x={p.x}
                  y={p.y + 3.5}
                  fill={quiet}
                  fontSize={9}
                  fontWeight="600"
                  textAnchor="middle"
                  transform={`rotate(${heading} ${p.x} ${p.y})`}
                >
                  {language === 'ar' ? toArabicDigits(deg) : deg}
                </SvgText>
              );
            })}

            {/* Cardinal Directions: N is distinct and colored red/emerald, kept upright */}
            {cardinals.map(([deg, label]) => {
              const p = polar(R - 22, deg);
              return (
                <SvgText
                  key={deg}
                  x={p.x}
                  y={p.y + 4.5}
                  fill={deg === 0 ? '#E05D52' : ink}
                  fontSize={deg === 0 ? 15 : 12}
                  fontWeight="800"
                  textAnchor="middle"
                  transform={`rotate(${heading} ${p.x} ${p.y})`}
                >
                  {label}
                </SvgText>
              );
            })}

            {/* Qibla Needle pointing towards Kaaba bearing on the rotating compass card */}
            <G transform={`rotate(${qiblaDeg} ${C} ${C})`}>
              {/* Needle Counterweight */}
              <Line
                x1={C}
                y1={C}
                x2={C}
                y2={C + 28}
                stroke={quiet}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeOpacity={0.6}
              />
              {/* Needle Body */}
              <Line
                x1={C}
                y1={C}
                x2={C}
                y2={C - R + 44}
                stroke={accent}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              {/* Kaaba Cube Icon at tip */}
              <Rect
                x={C - KAABA / 2}
                y={C - R + 44 - KAABA}
                width={KAABA}
                height={KAABA}
                rx={2.5}
                fill="#1F2421"
                stroke={accent}
                strokeWidth={1}
              />
              {/* Kaaba Golden Kiswa Band */}
              <Rect
                x={C - KAABA / 2}
                y={C - R + 44 - KAABA + 4}
                width={KAABA}
                height={3}
                fill="#CFAE68"
              />
            </G>

            {/* Center Pivot Pin */}
            <Circle cx={C} cy={C} r={6} fill={accent} />
            <Circle cx={C} cy={C} r={2.5} fill={theme.emerald} />
          </G>
        </Svg>

        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color={theme.emerald} />
          </View>
        )}
      </View>
    </View>
  );
}

export const CompassDial = memo(CompassDialImpl);

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dial: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: DIAL_SIZE / 2,
  },
});
