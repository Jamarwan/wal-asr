/**
 * MushafOrnaments.tsx
 *
 * Enluminures et ornements traditionnels du Mushaf de Médine :
 * - Bandeau de début de sourate (SurahBandRow) avec rosaces et dentelures dorées
 * - Ligne de Basmalah officielle (BasmalahRow)
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { getSurahByNumber } from '../../../quran/surahsCatalog';

/** Étoile à 8 branches : double carré islamique (khatim) */
function starPath(cx: number, cy: number, r: number): string {
  const points: string[] = [];
  for (let i = 0; i < 16; i++) {
    const radius = i % 2 === 0 ? r : r * 0.42;
    const angle = (Math.PI / 8) * i - Math.PI / 2;
    points.push(
      `${(cx + radius * Math.cos(angle)).toFixed(2)},${(
        cy +
        radius * Math.sin(angle)
      ).toFixed(2)}`
    );
  }
  return `M${points.join('L')}Z`;
}

/** Losange unité de la bordure */
function diamondPath(cx: number, cy: number, r: number): string {
  return `M${cx.toFixed(2)},${(cy - r).toFixed(2)}L${(cx + r).toFixed(2)},${cy.toFixed(
    2
  )}L${cx.toFixed(2)},${(cy + r).toFixed(2)}L${(cx - r).toFixed(2)},${cy.toFixed(2)}Z`;
}

const BAND_STROKE = 0.028;
const BAND_COURSE = 0.12;

export function surahBandFieldHeight(height: number): number {
  return height * (1 - 2 * (BAND_STROKE + BAND_COURSE));
}

export function surahBandTextInset(height: number): number {
  return Math.max(height * 0.8, 36);
}

export type SurahBandProps = {
  width: number;
  height: number;
  color: string;
};

export function SurahBand({ width, height, color }: SurahBandProps) {
  if (width <= 0 || height <= 0) return null;

  const stroke = Math.max(1, height * BAND_STROKE);
  const hair = Math.max(0.5, height * 0.016);

  const outerInset = stroke;
  const course = height * BAND_COURSE;
  const innerInset = outerInset + course;

  const outer = {
    x: outerInset,
    y: outerInset,
    w: width - outerInset * 2,
    h: height - outerInset * 2,
    r: height * 0.08,
  };
  const inner = {
    x: innerInset,
    y: innerInset,
    w: width - innerInset * 2,
    h: height - innerInset * 2,
    r: height * 0.05,
  };
  if (inner.w <= 0 || inner.h <= 0) return null;

  const rosetteR = course * 1.05;
  const rosetteCy = height / 2;
  const rosetteInset = innerInset + course * 0.45 + rosetteR;

  const dentilR = course * 0.3;
  const midTop = outerInset + course / 2;
  const midBottom = height - outerInset - course / 2;
  const midLeft = outerInset + course / 2;
  const midRight = width - outerInset - course / 2;
  const step = course * 1.5;

  const march = (
    from: number,
    to: number,
    place: (t: number) => string
  ): string[] => {
    const span = to - from;
    const n = Math.floor(span / step);
    if (n < 1) return [];
    const lead = from + (span - (n - 1) * step) / 2;
    return Array.from({ length: n }, (_, i) => place(lead + i * step));
  };

  const dentils = [
    ...march(midLeft, midRight, (t) => diamondPath(t, midTop, dentilR)),
    ...march(midLeft, midRight, (t) => diamondPath(t, midBottom, dentilR)),
    ...march(midTop + step, midBottom - step, (t) => diamondPath(midLeft, t, dentilR)),
    ...march(midTop + step, midBottom - step, (t) => diamondPath(midRight, t, dentilR)),
  ];

  return (
    <Svg width={width} height={height} pointerEvents="none">
      <Rect
        x={outer.x}
        y={outer.y}
        width={outer.w}
        height={outer.h}
        rx={outer.r}
        ry={outer.r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
      />
      <Rect
        x={inner.x}
        y={inner.y}
        width={inner.w}
        height={inner.h}
        rx={inner.r}
        ry={inner.r}
        fill="none"
        stroke={color}
        strokeWidth={hair}
        opacity={0.75}
      />
      {dentils.length > 0 && <Path d={dentils.join(' ')} fill={color} opacity={0.42} />}
      {[rosetteInset, width - rosetteInset].map((cx, i) => (
        <Path
          key={i}
          d={starPath(cx, rosetteCy, rosetteR)}
          fill={color}
          opacity={0.85}
        />
      ))}
      {[rosetteInset, width - rosetteInset].map((cx, i) => (
        <Circle
          key={`c${i}`}
          cx={cx}
          cy={rosetteCy}
          r={rosetteR * 0.2}
          fill={color}
        />
      ))}
    </Svg>
  );
}

export type BasmalahRuleProps = {
  width: number;
  height: number;
  color: string;
};

export function BasmalahFlourish({ width, height, color }: BasmalahRuleProps) {
  if (width <= 2 || height <= 0) return null;
  const cy = height / 2;
  const r = Math.max(1.5, height * 0.2);
  const ruleEnd = width - r * 2.6;
  return (
    <Svg width={width} height={height} pointerEvents="none">
      <Path
        d={`M0,${cy.toFixed(2)}H${ruleEnd.toFixed(2)}`}
        stroke={color}
        strokeWidth={Math.max(0.5, height * 0.045)}
        opacity={0.35}
      />
      <Path d={starPath(width - r, cy, r)} fill={color} opacity={0.65} />
    </Svg>
  );
}

export type OrnamentColors = {
  accent: string;
  heading: string;
  text: string;
};

const SURAH_WORD = 'سُورَةُ ';
const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export type SurahBandRowProps = {
  surah: number;
  width: number;
  rowHeight: number;
  fontSize: number;
  colors: OrnamentColors;
  bandScale?: number;
  nameScale?: number;
};

export function SurahBandRow({
  surah,
  width,
  rowHeight,
  fontSize,
  colors,
  bandScale = 0.94,
  nameScale = 0.78,
}: SurahBandRowProps) {
  const bandHeight = rowHeight * bandScale;
  const fieldHeight = surahBandFieldHeight(bandHeight);
  const nameSize = Math.min(fontSize * nameScale, fieldHeight * 0.65);
  const surahMeta = getSurahByNumber(surah);
  const surahNameArabic = surahMeta?.arabic ?? '';

  return (
    <View style={[styles.row, { height: rowHeight }]}>
      <View style={{ width, height: bandHeight }}>
        <View style={StyleSheet.absoluteFill}>
          <SurahBand width={width} height={bandHeight} color={colors.accent} />
        </View>
        <View
          style={[
            styles.bandLabel,
            {
              left: surahBandTextInset(bandHeight),
              right: surahBandTextInset(bandHeight),
            },
          ]}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={{
              fontFamily: 'AmiriQuran',
              fontSize: nameSize,
              color: colors.heading,
              lineHeight: fieldHeight,
              fontWeight: '700',
              textAlign: 'center',
              includeFontPadding: false,
            }}
          >
            {`${SURAH_WORD}${surahNameArabic}`}
          </Text>
        </View>
      </View>
    </View>
  );
}

export type BasmalahRowProps = {
  width: number;
  rowHeight: number;
  fontSize: number;
  colors: OrnamentColors;
  flourishScale?: number;
  textScale?: number;
};

export function BasmalahRow({
  width,
  rowHeight,
  fontSize,
  colors,
  flourishScale = 0.17,
  textScale = 0.84,
}: BasmalahRowProps) {
  const flourishWidth = width * flourishScale;
  const flourishHeight = rowHeight * 0.5;
  return (
    <View style={[styles.row, { height: rowHeight }]}>
      <View style={styles.basmalahRow}>
        <BasmalahFlourish
          width={flourishWidth}
          height={flourishHeight}
          color={colors.accent}
        />
        <Text
          allowFontScaling={false}
          style={{
            fontFamily: 'AmiriQuran',
            fontSize: fontSize * textScale,
            color: colors.text,
            lineHeight: rowHeight * 0.94,
          }}
        >
          {BASMALAH}
        </Text>
        <View style={styles.flourishMirror}>
          <BasmalahFlourish
            width={flourishWidth}
            height={flourishHeight}
            color={colors.accent}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  bandLabel: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  basmalahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  flourishMirror: {
    transform: [{ scaleX: -1 }],
  },
});
