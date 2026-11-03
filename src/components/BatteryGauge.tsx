import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

interface BatteryGaugeProps {
  level: number;
  charging: boolean;
  label?: string;
}

const WIDTH = 26;
const HEIGHT = 13;
const TIP = 2.2;
const BODY_W = WIDTH - TIP;
const INNER_X = 2.6;
const INNER_W = BODY_W - INNER_X * 2 + 0.7;

function fillColor(level: number, charging: boolean) {
  if (charging) return '#62B89A';
  if (level <= 15) return '#E5484D';
  if (level <= 30) return '#F5A524';
  return '#CFAE68';
}

/** Jauge de batterie : contour, remplissage proportionnel, éclair en charge. */
export function BatteryGauge({ level, charging, label }: BatteryGaugeProps) {
  const pct = Math.max(0, Math.min(100, Math.round(level)));
  const fillW = (INNER_W * pct) / 100;
  const cx = BODY_W / 2;
  const cy = HEIGHT / 2;
  const bolt = `M${cx + 1.2} ${cy - 4.2} L${cx - 2.6} ${cy + 0.6} L${cx - 0.2} ${cy + 0.6} L${cx - 1.2} ${cy + 4.2} L${cx + 2.6} ${cy - 0.6} L${cx + 0.2} ${cy - 0.6} Z`;

  return (
    <View style={styles.row}>
      <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Rect
          x={0.7}
          y={0.7}
          width={BODY_W - 1.4}
          height={HEIGHT - 1.4}
          rx={3}
          fill="none"
          stroke="#8C8375"
          strokeWidth={1.4}
        />
        <Rect x={BODY_W} y={HEIGHT * 0.3} width={TIP} height={HEIGHT * 0.4} rx={1} fill="#8C8375" />
        {fillW > 0 && (
          <Rect
            x={INNER_X}
            y={2.6}
            width={fillW}
            height={HEIGHT - 5.2}
            rx={1.6}
            fill={fillColor(pct, charging)}
          />
        )}
        {charging && <Path d={bolt} fill="#000000" />}
      </Svg>
      <Text style={styles.text}>{label ?? `${pct} %`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    color: 'rgba(203, 213, 225, 0.8)',
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
  },
});
