import React, { useId } from 'react';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient as SvgRadialGradient,
  Stop,
  Rect,
  Circle,
  Line,
  Path,
  G,
  ClipPath,
  Polygon,
  Text as SvgText,
  Image as SvgImage,
} from 'react-native-svg';
import { AltitudeDay, formatMinuteOfDay } from '../lib/taamudChartData';
import { polarToXY, DAYLIGHT_RADIUS_DEG, shadowLengthRatio } from '../lib/taamudGeometry';

/** Couleurs du thème utilisées par les graphiques (les panneaux s'harmonisent avec le thème Wal-Asr). */
export interface ChartPalette {
  gold: string;
  goldLight: string;
  textPrimary: string;
  textMuted: string;
  line: string;
  emerald: string;
  panelTop?: string;
  panelMid?: string;
  panelBottom?: string;
}

const DEFAULT_PANEL_TOP = '#050C16';
const DEFAULT_PANEL_MID = '#0B1A2C';
const DEFAULT_PANEL_BOTTOM = '#12273D';
const SHADOW_BLUE = '#38BDF8';
const SUN_YELLOW = '#FDE047';
const TEXT_WHITE = '#FFFFFF';
const TEXT_LIGHT = '#F1F5F9';
const TEXT_MUTED = '#CBD5E1';

const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

// ─────────────────────────────────────────────────────────────────────────────
// 1. COURBE « HAUTEUR DU SOLEIL × HEURE » (La Mecque ou position GPS)
// ─────────────────────────────────────────────────────────────────────────────

export interface TaamudAltitudeChartProps {
  data: AltitudeDay;
  title: string;
  /** Fuseau de l'axe des heures, ex. « AST · UTC+3 ». */
  timeZoneLabel: string;
  /** Texte au-dessus de l'instant du Ta'āmud, ex. « 12:18 · 89°55'53" ». */
  eventLabel: string;
  sunriseLabel: string;
  sunsetLabel: string;
  zenithLabel: string;
  /** Trace la ligne du zénith (90°) — utile pour La Mecque. */
  showZenithLine?: boolean;
  palette: ChartPalette;
}

export const TaamudAltitudeChart: React.FC<TaamudAltitudeChartProps> = ({
  data,
  title,
  timeZoneLabel,
  eventLabel,
  sunriseLabel,
  sunsetLabel,
  zenithLabel,
  showZenithLine = false,
  palette,
}) => {
  const uid = useUid();
  const W = 340;
  const H = 236;
  const L = 34;
  const R = 12;
  const T = 32;
  const B = 34;
  const plotW = W - L - R;
  const plotH = H - T - B;
  const ALT_MIN = -12;
  const ALT_MAX = 90;

  const panelTop = palette.panelTop || DEFAULT_PANEL_TOP;
  const panelMid = palette.panelMid || DEFAULT_PANEL_MID;
  const panelBottom = palette.panelBottom || DEFAULT_PANEL_BOTTOM;

  const xOf = (minute: number) => L + (minute / 1440) * plotW;
  const yOf = (alt: number) =>
    T + ((ALT_MAX - Math.max(ALT_MIN, Math.min(ALT_MAX, alt))) / (ALT_MAX - ALT_MIN)) * plotH;
  const y0 = yOf(0);

  const pts = data.samples.map((p) => ({ x: xOf(p.minute), y: yOf(p.alt) }));
  const curveD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD =
    pts.length > 0
      ? `M ${pts[0].x.toFixed(1)} ${y0.toFixed(1)} ` +
        pts.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
        ` L ${pts[pts.length - 1].x.toFixed(1)} ${y0.toFixed(1)} Z`
      : '';

  const ex = xOf(data.eventMinute);
  const ey = yOf(data.eventAlt);
  const labelX = Math.max(L + 70, Math.min(W - R - 70, ex));

  return (
    <Svg width="100%" style={{ aspectRatio: W / H }} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <SvgLinearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={panelTop} />
          <Stop offset="0.6" stopColor={panelMid} />
          <Stop offset="1" stopColor={panelBottom} />
        </SvgLinearGradient>
        <SvgLinearGradient id={`day-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={SUN_YELLOW} stopOpacity="0.5" />
          <Stop offset="1" stopColor="#F59E0B" stopOpacity="0.08" />
        </SvgLinearGradient>
        <SvgRadialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFBEB" stopOpacity="0.95" />
          <Stop offset="0.45" stopColor={SUN_YELLOW} stopOpacity="0.6" />
          <Stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
        </SvgRadialGradient>
        <ClipPath id={`clip-${uid}`}>
          <Rect x={L} y={T} width={plotW} height={Math.max(0, y0 - T)} />
        </ClipPath>
      </Defs>

      <Rect x="0" y="0" width={W} height={H} rx="12" fill={`url(#bg-${uid})`} />

      {/* Titre et fuseau */}
      <SvgText x={L} y="16" fontSize="11" fontWeight="800" fill={SUN_YELLOW}>
        {title}
      </SvgText>
      <SvgText x={W - R} y="16" fontSize="9.5" fontWeight="700" fill={TEXT_MUTED} textAnchor="end">
        {timeZoneLabel}
      </SvgText>

      {/* Zone nocturne (sous l'horizon) */}
      <Rect x={L} y={y0} width={plotW} height={Math.max(0, T + plotH - y0)} fill="#000000" opacity="0.35" />

      {/* Grille verticale : une ligne toutes les 3 h */}
      {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => (
        <G key={`vx-${h}`}>
          <Line x1={xOf(h * 60)} y1={T} x2={xOf(h * 60)} y2={T + plotH} stroke="#FFFFFF" strokeWidth="0.5" opacity={h % 6 === 0 ? 0.28 : 0.15} />
          <SvgText x={xOf(h * 60)} y={T + plotH + 13} fontSize="9" fontWeight="700" fill={TEXT_LIGHT} textAnchor="middle">
            {h < 10 ? `0${h}` : `${h}`}
          </SvgText>
        </G>
      ))}

      {/* Grille horizontale : 0°, 30°, 60°, 90° */}
      {[0, 30, 60, 90].map((a) => (
        <G key={`hy-${a}`}>
          <Line
            x1={L}
            y1={yOf(a)}
            x2={W - R}
            y2={yOf(a)}
            stroke="#FFFFFF"
            strokeWidth={a === 0 ? 1.2 : 0.5}
            strokeDasharray={a === 0 ? undefined : '2,4'}
            opacity={a === 0 ? 0.8 : 0.28}
          />
          <SvgText x={L - 5} y={yOf(a) + 3.5} fontSize="9" fontWeight="800" fill={TEXT_WHITE} textAnchor="end">
            {`${a}°`}
          </SvgText>
        </G>
      ))}
      {/* Crépuscule civil (−6°) */}
      <Line x1={L} y1={yOf(-6)} x2={W - R} y2={yOf(-6)} stroke="#FFFFFF" strokeWidth="0.5" strokeDasharray="1,4" opacity="0.22" />

      {showZenithLine && (
        <G>
          <Line x1={L} y1={yOf(90)} x2={W - R} y2={yOf(90)} stroke={SUN_YELLOW} strokeWidth="1.2" strokeDasharray="4,3" opacity="0.9" />
          <SvgText x={W - R - 2} y={yOf(90) + 11} fontSize="8.5" fontWeight="800" fill={SUN_YELLOW} textAnchor="end">
            {zenithLabel}
          </SvgText>
        </G>
      )}

      {/* Aire sous la courbe (jour) et courbe */}
      {areaD ? <Path d={areaD} fill={`url(#day-${uid})`} clipPath={`url(#clip-${uid})`} /> : null}
      {curveD ? <Path d={curveD} fill="none" stroke={SUN_YELLOW} strokeWidth="2.4" strokeLinejoin="round" /> : null}

      {/* Lever et coucher */}
      {data.sunriseMinute !== null && (
        <G>
          <Circle cx={xOf(data.sunriseMinute)} cy={y0} r="3.5" fill={SUN_YELLOW} stroke="#FFFFFF" strokeWidth="1" />
          <SvgText x={xOf(data.sunriseMinute)} y={y0 + 12} fontSize="8.5" fontWeight="800" fill={SUN_YELLOW} textAnchor="middle">
            {`${sunriseLabel} ${formatMinuteOfDay(data.sunriseMinute)}`}
          </SvgText>
        </G>
      )}
      {data.sunsetMinute !== null && (
        <G>
          <Circle cx={xOf(data.sunsetMinute)} cy={y0} r="3.5" fill={SUN_YELLOW} stroke="#FFFFFF" strokeWidth="1" />
          <SvgText x={xOf(data.sunsetMinute)} y={y0 + 12} fontSize="8.5" fontWeight="800" fill={SUN_YELLOW} textAnchor="middle">
            {`${sunsetLabel} ${formatMinuteOfDay(data.sunsetMinute)}`}
          </SvgText>
        </G>
      )}

      {/* Instant du Ta'āmud */}
      <Line x1={ex} y1={T} x2={ex} y2={T + plotH} stroke={SUN_YELLOW} strokeWidth="1.2" strokeDasharray="3,3" opacity="0.95" />
      <Circle cx={ex} cy={ey} r="12" fill={`url(#glow-${uid})`} />
      <Circle cx={ex} cy={ey} r="4.5" fill={SUN_YELLOW} stroke="#FFFFFF" strokeWidth="1.3" />
      <SvgText x={labelX} y={T - 6} fontSize="10" fontWeight="900" fill="#000000" stroke="#000000" strokeWidth="3" textAnchor="middle">
        {eventLabel}
      </SvgText>
      <SvgText x={labelX} y={T - 6} fontSize="10" fontWeight="900" fill={SUN_YELLOW} textAnchor="middle">
        {eventLabel}
      </SvgText>
    </Svg>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. BOUSSOLE DE L'OMBRE (vue de dessus) — position GPS
// ─────────────────────────────────────────────────────────────────────────────

export interface TaamudShadowCompassProps {
  sunAzimuth: number;
  sunAltitude: number;
  qiblaBearing: number;
  isSunUp: boolean;
  cardinals: { N: string; E: string; S: string; W: string };
  /** Ligne 1 de la légende, ex. « Soleil : az 73,8° · hauteur 35,4° ». */
  legendSun: string;
  /** Ligne 2 de la légende, ex. « Ombre : 253,8° = Qibla 73,9° + 180° ». */
  legendShadow: string;
  /** Texte affiché quand le Soleil est couché à la position de l'utilisateur. */
  belowHorizonText: string;
  sunImage?: any;
  palette: ChartPalette;
}

export const TaamudShadowCompass: React.FC<TaamudShadowCompassProps> = ({
  sunAzimuth,
  sunAltitude,
  qiblaBearing,
  isSunUp,
  cardinals,
  legendSun,
  legendShadow,
  belowHorizonText,
  sunImage,
  palette,
}) => {
  const uid = useUid();
  const W = 340;
  const H = 284;
  const cx = W / 2;
  const cy = 132;
  const R = 88;
  const GNOMON_PX = 42; // hauteur du gnomon sur le dessin

  const panelTop = palette.panelTop || DEFAULT_PANEL_TOP;
  const panelBottom = palette.panelBottom || DEFAULT_PANEL_BOTTOM;

  const shadowBearing = (sunAzimuth + 180) % 360;
  const ratio = shadowLengthRatio(sunAltitude);
  const shadowLen = Number.isFinite(ratio) ? Math.min(R - 12, GNOMON_PX * ratio) : R - 12;
  const dim = isSunUp ? 1 : 0.35;

  const arrow = (bearing: number, length: number, color: string, width: number, dashed: boolean) => {
    const tip = polarToXY(cx, cy, length, bearing);
    const baseC = polarToXY(cx, cy, length - 10, bearing);
    const left = polarToXY(baseC.x, baseC.y, 4.5, bearing + 90);
    const right = polarToXY(baseC.x, baseC.y, 4.5, bearing - 90);
    return (
      <G opacity={dim}>
        <Line
          x1={cx}
          y1={cy}
          x2={baseC.x}
          y2={baseC.y}
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={dashed ? '5,4' : undefined}
        />
        <Polygon points={`${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`} fill={color} />
      </G>
    );
  };

  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const sunMarker = polarToXY(cx, cy, R - 19, sunAzimuth);
  const cardinalLabel = (deg: number): string | null =>
    deg === 0 ? cardinals.N : deg === 90 ? cardinals.E : deg === 180 ? cardinals.S : deg === 270 ? cardinals.W : null;

  return (
    <Svg width="100%" style={{ aspectRatio: W / H }} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <SvgLinearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={panelTop} />
          <Stop offset="1" stopColor={panelBottom} />
        </SvgLinearGradient>
        <SvgRadialGradient id={`disc-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#142C44" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#081524" stopOpacity="0.98" />
        </SvgRadialGradient>
      </Defs>
      <Rect x="0" y="0" width={W} height={H} rx="12" fill={`url(#bg-${uid})`} />

      {/* Cadran */}
      <Circle cx={cx} cy={cy} r={R} fill={`url(#disc-${uid})`} stroke="#FFFFFF" strokeWidth="1" opacity="0.9" />
      <Circle cx={cx} cy={cy} r={R * 0.5} fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeDasharray="2,4" opacity="0.3" />
      <Line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="#FFFFFF" strokeWidth="0.5" opacity="0.2" />
      <Line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="#FFFFFF" strokeWidth="0.5" opacity="0.2" />

      {ticks.map((deg) => {
        const major = deg % 30 === 0;
        const medium = deg % 10 === 0;
        const len = major ? 10 : medium ? 6 : 3;
        const a = polarToXY(cx, cy, R - len, deg);
        const b = polarToXY(cx, cy, R, deg);
        return (
          <Line
            key={`t-${deg}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={major ? SUN_YELLOW : '#FFFFFF'}
            strokeWidth={major ? 1.5 : 0.8}
            opacity={major ? 0.95 : 0.55}
          />
        );
      })}
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
        const p = polarToXY(cx, cy, R + 13, deg);
        const letter = cardinalLabel(deg);
        return (
          <SvgText
            key={`l-${deg}`}
            x={p.x}
            y={p.y + 3.5}
            fontSize={letter ? 12 : 8.5}
            fontWeight={letter ? '900' : '700'}
            fill={letter ? SUN_YELLOW : TEXT_MUTED}
            textAnchor="middle"
          >
            {letter ?? `${deg}°`}
          </SvgText>
        );
      })}

      {/* Ombre (opposée au Soleil), Qibla (vers la Kaaba), puis le Soleil */}
      {arrow(shadowBearing, shadowLen, SHADOW_BLUE, 3.6, !isSunUp)}
      {arrow(qiblaBearing, R - 6, '#F59E0B', 2.4, !isSunUp)}

      {/* Gnomon vu de dessus */}
      <Circle cx={cx} cy={cy} r="5" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.6" />

      {/* Soleil */}
      <G opacity={dim}>
        <Circle cx={sunMarker.x} cy={sunMarker.y} r="13" fill={SUN_YELLOW} opacity="0.25" />
        {sunImage ? (
          <SvgImage href={sunImage} x={sunMarker.x - 10} y={sunMarker.y - 10} width="20" height="20" preserveAspectRatio="xMidYMid meet" />
        ) : (
          <Circle cx={sunMarker.x} cy={sunMarker.y} r="6.5" fill={SUN_YELLOW} stroke="#FFFFFF" strokeWidth="1.2" />
        )}
      </G>

      {/* Légende haute visibilité */}
      <G>
        <Circle cx="26" cy="247" r="4.5" fill={SUN_YELLOW} stroke="#FFFFFF" strokeWidth="0.8" />
        <SvgText x="38" y="250.5" fontSize="10.5" fontWeight="800" fill={TEXT_WHITE}>
          {legendSun}
        </SvgText>
        <Line x1="21" y1="266" x2="31" y2="266" stroke={SHADOW_BLUE} strokeWidth="3.6" strokeLinecap="round" />
        <SvgText x="38" y="269.5" fontSize="10.5" fontWeight="800" fill={TEXT_WHITE}>
          {legendShadow}
        </SvgText>
      </G>

      {!isSunUp && (
        <G>
          <Rect x={cx - 115} y={cy - 22} width="230" height="44" rx="8" fill="#050C16" opacity="0.92" stroke={SUN_YELLOW} strokeWidth="1" />
          <SvgText x={cx} y={cy - 3} fontSize="10.5" fontWeight="900" fill={SUN_YELLOW} textAnchor="middle">
            {belowHorizonText.split('\n')[0]}
          </SvgText>
          <SvgText x={cx} y={cy + 13} fontSize="9.5" fontWeight="700" fill={TEXT_LIGHT} textAnchor="middle">
            {belowHorizonText.split('\n')[1] ?? ''}
          </SvgText>
        </G>
      )}
    </Svg>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. GNOMON AU ZÉNITH DE LA KAABA (vue de côté) — perspective La Mecque
// ─────────────────────────────────────────────────────────────────────────────

export interface TaamudZenithGnomonProps {
  /** Ex. « Ombre ≈ 1,2 mm par mètre de gnomon ». */
  shadowLabel: string;
  shadowMmPerMeter: number;
  /** Ex. « Soleil à 0°04'03" du zénith ». */
  zenithLabel: string;
  sunImage?: any;
  kaabaImage?: any;
  palette: ChartPalette;
}

export const TaamudZenithGnomon: React.FC<TaamudZenithGnomonProps> = ({
  shadowLabel,
  shadowMmPerMeter,
  zenithLabel,
  sunImage,
  kaabaImage,
  palette,
}) => {
  const uid = useUid();
  const W = 340;
  const H = 200;
  const groundY = 154;
  const rodX = 150;
  const rodTop = 90;
  const shadowLength = ((groundY - rodTop) * shadowMmPerMeter) / 1000;

  const panelTop = palette.panelTop || DEFAULT_PANEL_TOP;
  const panelBottom = palette.panelBottom || DEFAULT_PANEL_BOTTOM;

  return (
    <Svg width="100%" style={{ aspectRatio: W / H }} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <SvgLinearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={panelTop} />
          <Stop offset="1" stopColor={panelBottom} />
        </SvgLinearGradient>
        <SvgRadialGradient id={`sun-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFBEB" stopOpacity="0.95" />
          <Stop offset="0.5" stopColor={SUN_YELLOW} stopOpacity="0.5" />
          <Stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
        </SvgRadialGradient>
      </Defs>
      <Rect x="0" y="0" width={W} height={H} rx="12" fill={`url(#sky-${uid})`} />

      {/* Soleil au zénith et rayons verticaux */}
      <Circle cx={rodX} cy="36" r="32" fill={`url(#sun-${uid})`} />
      {sunImage ? (
        <SvgImage href={sunImage} x={rodX - 14} y="22" width="28" height="28" preserveAspectRatio="xMidYMid meet" />
      ) : (
        <Circle cx={rodX} cy="36" r="9.5" fill={SUN_YELLOW} stroke="#FFFFFF" strokeWidth="1.3" />
      )}
      {[-60, -40, -20, 0, 20, 40, 60].map((dx) => (
        <Line
          key={`ray-${dx}`}
          x1={rodX + dx}
          y1={dx === 0 ? 52 : 58}
          x2={rodX + dx}
          y2={groundY}
          stroke={SUN_YELLOW}
          strokeWidth={dx === 0 ? 1.4 : 0.8}
          strokeDasharray="3,4"
          opacity={dx === 0 ? 0.9 : 0.45}
        />
      ))}

      {/* Sol et étagère d'horizon */}
      <Rect x="0" y={groundY} width={W} height={H - groundY} rx="0" fill="#0E2338" />
      <Line x1="0" y1={groundY} x2={W} y2={groundY} stroke={SUN_YELLOW} strokeWidth="1.2" opacity="0.8" />

      {/* Gnomon et ombre infime */}
      <Line x1={rodX} y1={groundY} x2={rodX} y2={rodTop} stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
      <Circle cx={rodX} cy={rodTop} r="3.5" fill="#FFFFFF" />
      {shadowLength >= 0.5 ? (
        <Line
          x1={rodX}
          y1={groundY}
          x2={rodX + shadowLength}
          y2={groundY}
          stroke="#000000"
          strokeWidth="1"
          opacity="0.9"
        />
      ) : null}

      {/* Sainte Kaaba à côté du gnomon */}
      {kaabaImage ? (
        <SvgImage href={kaabaImage} x={rodX + 40} y={groundY - 34} width="34" height="34" preserveAspectRatio="xMidYMid meet" />
      ) : (
        <Rect x={rodX + 42} y={groundY - 28} width="28" height="28" fill="#111111" stroke="#F59E0B" strokeWidth="1.5" />
      )}

      {/* Annotations haute visibilité */}
      <SvgText x="14" y="22" fontSize="10.5" fontWeight="800" fill={SUN_YELLOW}>
        {zenithLabel}
      </SvgText>
      <SvgText x="14" y={groundY + 28} fontSize="11" fontWeight="800" fill={TEXT_WHITE}>
        {shadowLabel}
      </SvgText>
    </Svg>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. CARTE AZIMUTALE CENTRÉE SUR LA KAABA : OÙ LE PHÉNOMÈNE EST-IL OBSERVABLE ?
// ─────────────────────────────────────────────────────────────────────────────

export interface TaamudVisibilityMapProps {
  /** Distance angulaire de l'utilisateur à la Kaaba (0..180°). */
  angularDistanceDeg: number;
  /** Cap de la Kaaba vers l'utilisateur (0..360°). */
  bearingFromKaabaDeg: number;
  /** Étiquette du point utilisateur, ex. « Dakar · 6 069 km ». */
  userLabel: string;
  isSunUp: boolean;
  cardinals: { N: string; E: string; S: string; W: string };
  dayLabel: string;
  nightLabel: string;
  terminatorLabel: string;
  statusText: string;
  kaabaImage?: any;
  palette: ChartPalette;
}

export const TaamudVisibilityMap: React.FC<TaamudVisibilityMapProps> = ({
  angularDistanceDeg,
  bearingFromKaabaDeg,
  userLabel,
  isSunUp,
  cardinals,
  dayLabel,
  nightLabel,
  terminatorLabel,
  statusText,
  kaabaImage,
  palette,
}) => {
  const uid = useUid();
  const W = 340;
  const H = 296;
  const cx = W / 2;
  const cy = 118;
  const R = 96;
  const MAX_DEG = 180;
  const rOf = (deg: number) => (Math.min(MAX_DEG, Math.max(0, deg)) / MAX_DEG) * R;
  const dayR = rOf(DAYLIGHT_RADIUS_DEG);

  const panelTop = palette.panelTop || DEFAULT_PANEL_TOP;
  const panelMid = palette.panelMid || DEFAULT_PANEL_MID;

  const user = polarToXY(cx, cy, rOf(angularDistanceDeg), bearingFromKaabaDeg);
  const onRight = user.x < cx + 40;
  const labelAnchor = onRight ? 'start' : 'end';
  const labelX = onRight ? user.x + 9 : user.x - 9;
  const labelY = user.y < cy + R - 14 ? user.y - 9 : user.y - 14;

  return (
    <Svg width="100%" style={{ aspectRatio: W / H }} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <SvgLinearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={panelTop} />
          <Stop offset="1" stopColor={panelMid} />
        </SvgLinearGradient>
        <SvgRadialGradient id={`day-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={SUN_YELLOW} stopOpacity="0.55" />
          <Stop offset="0.8" stopColor="#F59E0B" stopOpacity="0.32" />
          <Stop offset="1" stopColor="#D97706" stopOpacity="0.45" />
        </SvgRadialGradient>
      </Defs>
      <Rect x="0" y="0" width={W} height={H} rx="12" fill={`url(#bg-${uid})`} />

      {/* Carte : nuit (disque entier) puis jour (disque de 90,8° autour de la Kaaba) */}
      <Circle cx={cx} cy={cy} r={R} fill="#02060C" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.95" />
      <Circle cx={cx} cy={cy} r={dayR} fill={`url(#day-${uid})`} />

      {/* Cercles de distance : 30°, 60°, 120° (et 90° = limite jour / nuit) */}
      {[30, 60, 120].map((deg) => (
        <G key={`ring-${deg}`}>
          <Circle cx={cx} cy={cy} r={rOf(deg)} fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeDasharray="2,4" opacity="0.35" />
          <SvgText x={cx + rOf(deg) * 0.7071 + 2} y={cy - rOf(deg) * 0.7071 - 2} fontSize="8" fontWeight="700" fill={TEXT_MUTED}>
            {`${deg}°`}
          </SvgText>
        </G>
      ))}
      <Circle cx={cx} cy={cy} r={dayR} fill="none" stroke={SUN_YELLOW} strokeWidth="1.5" strokeDasharray="5,3" />
      <SvgText x={cx} y={cy + dayR + 10} fontSize="8.5" fontWeight="800" fill={SUN_YELLOW} textAnchor="middle">
        {terminatorLabel}
      </SvgText>

      {/* Axes Nord / Est / Sud / Ouest */}
      <Line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="#FFFFFF" strokeWidth="0.5" opacity="0.22" />
      <Line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="#FFFFFF" strokeWidth="0.5" opacity="0.22" />
      <SvgText x={cx} y={cy - R - 6} fontSize="11" fontWeight="900" fill={SUN_YELLOW} textAnchor="middle">{cardinals.N}</SvgText>
      <SvgText x={cx + R + 11} y={cy + 4} fontSize="11" fontWeight="900" fill={SUN_YELLOW} textAnchor="middle">{cardinals.E}</SvgText>
      <SvgText x={cx} y={cy + R + 14} fontSize="11" fontWeight="900" fill={SUN_YELLOW} textAnchor="middle">{cardinals.S}</SvgText>
      <SvgText x={cx - R - 11} y={cy + 4} fontSize="11" fontWeight="900" fill={SUN_YELLOW} textAnchor="middle">{cardinals.W}</SvgText>

      {/* Trajet de la Qibla */}
      <Line x1={user.x} y1={user.y} x2={cx} y2={cy} stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="4,3" opacity="0.9" />

      {/* Sainte Kaaba au centre */}
      {kaabaImage ? (
        <SvgImage href={kaabaImage} x={cx - 13} y={cy - 13} width="26" height="26" preserveAspectRatio="xMidYMid meet" />
      ) : (
        <Rect x={cx - 7} y={cy - 7} width="14" height="14" fill="#111111" stroke="#F59E0B" strokeWidth="1.5" />
      )}

      {/* Utilisateur */}
      <Circle cx={user.x} cy={user.y} r="9" fill={isSunUp ? SUN_YELLOW : '#64748B'} opacity="0.35" />
      <Circle cx={user.x} cy={user.y} r="4.5" fill={isSunUp ? SUN_YELLOW : '#94A3B8'} stroke="#FFFFFF" strokeWidth="1.4" />
      <SvgText x={labelX} y={labelY} fontSize="9.5" fontWeight="900" fill="#000000" stroke="#000000" strokeWidth="2.8" textAnchor={labelAnchor}>
        {userLabel}
      </SvgText>
      <SvgText x={labelX} y={labelY} fontSize="9.5" fontWeight="900" fill={TEXT_WHITE} textAnchor={labelAnchor}>
        {userLabel}
      </SvgText>

      {/* Légende haute visibilité */}
      <G>
        <Circle cx="42" cy="254" r="4.5" fill={SUN_YELLOW} stroke="#FFFFFF" strokeWidth="0.8" />
        <SvgText x="52" y="257.5" fontSize="10" fontWeight="700" fill={TEXT_WHITE}>
          {dayLabel}
        </SvgText>
        <Circle cx="185" cy="254" r="4.5" fill="#02060C" stroke="#FFFFFF" strokeWidth="1" />
        <SvgText x="195" y="257.5" fontSize="10" fontWeight="700" fill={TEXT_WHITE}>
          {nightLabel}
        </SvgText>
      </G>

      {/* Badge statut */}
      <Rect x={cx - 130} y={268} width={260} height={20} rx={10} fill="rgba(255, 255, 255, 0.08)" stroke={isSunUp ? 'rgba(52, 211, 153, 0.4)' : 'rgba(248, 113, 113, 0.4)'} strokeWidth="0.8" />
      <SvgText x={cx} y={282} fontSize="9.5" fontWeight="800" fill={isSunUp ? '#34D399' : '#FCA5A5'} textAnchor="middle">
        {statusText}
      </SvgText>
    </Svg>
  );
};
