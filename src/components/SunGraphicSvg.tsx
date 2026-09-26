import React, { useRef, useMemo } from "react";
import Svg, {
  Circle,
  Ellipse,
  Path,
  Line,
  Defs,
  RadialGradient,
  Stop,
  Text as SvgText,
  G,
} from "react-native-svg";
import * as Astronomy from "astronomy-engine";
import { SupportedLanguage } from "../lib/i18n/translations";

export interface SunGraphicSvgProps {
  /** Taille en pixels (défaut: 300) */
  size?: number;
  /** Largeur responsive optionnelle */
  width?: number | string;
  /** Hauteur responsive optionnelle */
  height?: number | string;
  /** Thème sombre ou clair */
  isDark?: boolean;
  /** Date d'observation pour le calcul astronomique réel */
  date?: Date;
  /** Langue pour les noms des planètes */
  language?: SupportedLanguage;
  /** Afficher les étiquettes de texte des planètes (défaut: true) */
  showLabels?: boolean;
  /** Facteur d'échelle pour agrandir les planètes (défaut: 1.1) */
  planetScale?: number;
}

interface PlanetDefinition {
  key: string;
  name: { fr: string; ar: string; en: string };
  body: Astronomy.Body;
  color: string;
  baseRadius: number;
  orbitRadius: number; // Rayon sur le canevas normalisé 500x500
}

// Grille normalisée étendue sur 500 x 500 (centre 250, 250)
// Espacement uniforme et généreux de ~31px entre chaque orbite
// Laisse 54px de marge extérieure pour que Saturne et ses anneaux respirent sans jamais toucher les bords
const VB = 500;
const CX = VB / 2;
const CY = VB / 2;

const PLANET_DEFS: PlanetDefinition[] = [
  {
    key: "mercury",
    name: { fr: "Mercure", ar: "عطارد", en: "Mercury" },
    body: Astronomy.Body.Mercury,
    color: "#c7bba7",
    baseRadius: 3.8, // Plus petite planète rocheuse (~0.38 Terre)
    orbitRadius: 42,
  },
  {
    key: "venus",
    name: { fr: "Vénus", ar: "الزهرة", en: "Venus" },
    body: Astronomy.Body.Venus,
    color: "#fef08a",
    baseRadius: 7.2, // Quasi-jumelle de la Terre (~0.95 Terre)
    orbitRadius: 73,
  },
  {
    key: "earth",
    name: { fr: "Terre", ar: "الأرض", en: "Earth" },
    body: Astronomy.Body.Earth,
    color: "#38bdf8",
    baseRadius: 7.6, // Planète de référence (1.0 Terre)
    orbitRadius: 104,
  },
  {
    key: "mars",
    name: { fr: "Mars", ar: "المريخ", en: "Mars" },
    body: Astronomy.Body.Mars,
    color: "#f87171",
    baseRadius: 4.8, // Petite planète rouge (~0.53 Terre, bien plus petite que Vénus/Terre)
    orbitRadius: 135,
  },
  {
    key: "jupiter",
    name: { fr: "Jupiter", ar: "المشتري", en: "Jupiter" },
    body: Astronomy.Body.Jupiter,
    color: "#f59e0b",
    baseRadius: 14.5, // La reine géante du système solaire (~1.9x Terre)
    orbitRadius: 166,
  },
  {
    key: "saturn",
    name: { fr: "Saturne", ar: "زحل", en: "Saturn" },
    body: Astronomy.Body.Saturn,
    color: "#fde68a",
    baseRadius: 10.8, // Géante aux anneaux majestueux (~85% de la sphère jovienne)
    orbitRadius: 196, // 250 + 196 = 446. Marge de 54px assurant zéro rognage des anneaux et de l'orbite
  },
];

/**
 * Planétarium / Orrery vectoriel SVG complet inspiré de Falak (#card-solar) :
 * - Le Soleil flamboyant au centre (cœur d'or incandescent + couronne diffuse)
 * - Les 6 orbites concentriques espacées et aérées (~31px de gap régulier)
 * - Les 6 planètes réelles agrandies, colorées et identifiables (Terre avec lune, Jupiter géante, Saturne avec anneaux)
 * - Positions héliocentriques réelles calculées via Astronomy Engine
 * - Marges périmétriques généreuses évitant tout débordement contre les bordures de la carte
 */
export function SunGraphicSvg({
  size = 300,
  width,
  height,
  isDark = true,
  date = new Date(),
  language = "fr",
  showLabels = true,
  planetScale = 1.0,
}: SunGraphicSvgProps) {
  const gradIdRef = useRef<string>(
    `falak_sun_${Math.random().toString(36).substring(2, 8)}`
  );
  const gradId = gradIdRef.current;

  const orbitColor = isDark
    ? "rgba(227, 179, 76, 0.22)"
    : "rgba(180, 130, 30, 0.24)";

  // Calcul des coordonnées héliocentriques réelles pour chaque planète
  const planets = useMemo(() => {
    return PLANET_DEFS.map((p) => {
      let angleRad = 0;
      try {
        const vec = Astronomy.HelioVector(p.body, date);
        angleRad = Math.atan2(vec.y, vec.x);
      } catch {
        angleRad = (p.orbitRadius * 0.12) % (2 * Math.PI);
      }

      const px = CX + p.orbitRadius * Math.cos(angleRad);
      const py = CY + p.orbitRadius * Math.sin(angleRad);
      const r = p.baseRadius * planetScale;
      const label = p.name[language] || p.name.fr;

      // Position du texte adaptée pour éviter de chevaucher le bord ou l'orbite voisine
      const isTop = py < CY;
      let labelY = isTop ? py - r - 5 : py + r + 13;
      let labelX = px;

      // Si la planète est trop près du bord supérieur ou inférieur
      if (labelY < 14) {
        labelY = py + r + 13;
      } else if (labelY > VB - 8) {
        labelY = py - r - 5;
      }

      // Si la planète est très proche des bords latéraux, décaler légèrement
      if (labelX > VB - 38) {
        labelX = VB - 38;
      } else if (labelX < 38) {
        labelX = 38;
      }

      return {
        ...p,
        px,
        py,
        r,
        label,
        labelX,
        labelY,
        angleRad,
      };
    });
  }, [date, language, planetScale]);

  const svgW = width ?? size;
  const svgH = height ?? size;

  return (
    <Svg
      width={svgW}
      height={svgH}
      viewBox={`0 0 ${VB} ${VB}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <Defs>
        {/* Halo externe ultra-diffus et chaleureux */}
        <RadialGradient id={`${gradId}_aura`} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#fff8e1" stopOpacity="0.95" />
          <Stop offset="25%" stopColor="#ffc107" stopOpacity="0.70" />
          <Stop offset="55%" stopColor="#ff9800" stopOpacity="0.35" />
          <Stop offset="80%" stopColor="#f57c00" stopOpacity="0.12" />
          <Stop offset="100%" stopColor="#e65100" stopOpacity="0" />
        </RadialGradient>

        {/* Couronne solaire éclatante plasma */}
        <RadialGradient id={`${gradId}_corona`} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <Stop offset="30%" stopColor="#fff59d" stopOpacity="0.95" />
          <Stop offset="65%" stopColor="#ffb300" stopOpacity="0.80" />
          <Stop offset="100%" stopColor="#ff8f00" stopOpacity="0.4" />
        </RadialGradient>

        {/* Cœur thermonucléaire flamboyant */}
        <RadialGradient id={`${gradId}_core`} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <Stop offset="35%" stopColor="#fffde7" stopOpacity="1" />
          <Stop offset="70%" stopColor="#ffe082" stopOpacity="1" />
          <Stop offset="100%" stopColor="#ff9800" stopOpacity="1" />
        </RadialGradient>
      </Defs>

      {/* 1. Les 6 anneaux orbitaux concentriques */}
      {planets.map((p) => (
        <Circle
          key={`orbit_${p.key}`}
          cx={CX}
          cy={CY}
          r={p.orbitRadius}
          fill="none"
          stroke={orbitColor}
          strokeWidth={1}
          strokeDasharray="3 4"
        />
      ))}

      {/* 2. Le Soleil central flamboyant, radiant et éclatant (Falak Radiant Core) */}
      {/* Halo externe diffus (aura solaire) */}
      <Circle cx={CX} cy={CY} r={32} fill={`url(#${gradId}_aura)`} />

      {/* Aigrettes de diffraction lumineuse / Solar Flare Spikes à 8 branches */}
      <G opacity={0.65}>
        <Path
          d={`M ${CX} ${CY - 30} Q ${CX} ${CY} ${CX + 30} ${CY} Q ${CX} ${CY} ${CX} ${CY + 30} Q ${CX} ${CY} ${CX - 30} ${CY} Q ${CX} ${CY} ${CX} ${CY - 30} Z`}
          fill="#fff9c4"
          opacity={0.45}
        />
        <Path
          d={`M ${CX} ${CY - 22} Q ${CX} ${CY} ${CX + 22} ${CY} Q ${CX} ${CY} ${CX} ${CY + 22} Q ${CX} ${CY} ${CX - 22} ${CY} Q ${CX} ${CY} ${CX} ${CY - 22} Z`}
          fill="#ffffff"
          opacity={0.35}
          transform={`rotate(45 ${CX} ${CY})`}
        />
      </G>

      {/* Couronne solaire brillante */}
      <Circle cx={CX} cy={CY} r={20} fill={`url(#${gradId}_corona)`} />

      {/* Disque de la photosphère ardente */}
      <Circle
        cx={CX}
        cy={CY}
        r={13.5}
        fill={`url(#${gradId}_core)`}
        stroke="#ffffff"
        strokeWidth={1.5}
      />

      {/* Cœur d'incandescence blanche intense */}
      <Circle cx={CX} cy={CY} r={7.5} fill="#ffffff" opacity={0.96} />
      <Circle cx={CX} cy={CY} r={4.0} fill="#ffffff" />

      {/* 3. Les 6 Planètes réelles agrandies */}
      {planets.map((p) => {
        const isSaturn = p.key === "saturn";
        const isEarth = p.key === "earth";
        const isJupiter = p.key === "jupiter";

        return (
          <G key={p.key}>
            {/* Rendu réaliste 3D de Saturne ou disque standard pour les autres planètes */}
            {isSaturn ? (
              <G transform={`translate(${p.px}, ${p.py}) rotate(-26)`}>
                {/* 1. Demi-anneau ARRIÈRE (passe DERRIÈRE le globe sphérique) */}
                <Path
                  d={`M ${-p.r * 2.1} 0 A ${p.r * 2.1} ${p.r * 0.62} 0 0 1 ${p.r * 2.1} 0 L ${p.r * 1.28} 0 A ${p.r * 1.28} ${p.r * 0.38} 0 0 0 ${-p.r * 1.28} 0 Z`}
                  fill={isDark ? "#d4bf88" : "#caa864"}
                  opacity={0.85}
                />
                {/* Division de Cassini arrière (fin sillon sombre) */}
                <Path
                  d={`M ${-p.r * 1.72} 0 A ${p.r * 1.72} ${p.r * 0.51} 0 0 1 ${p.r * 1.72} 0`}
                  fill="none"
                  stroke={isDark ? "#0d1424" : "#1e293b"}
                  strokeWidth={0.8}
                  opacity={0.65}
                />

                {/* 2. Globe sphérique de Saturne au milieu */}
                <Circle
                  cx={0}
                  cy={0}
                  r={p.r}
                  fill="#f6e19c"
                  stroke={isDark ? "#0d1424" : "#ffffff"}
                  strokeWidth={1.2}
                />
                {/* Bandes atmosphériques douces sur le globe */}
                <Path
                  d={`M ${-p.r * 0.94} ${-p.r * 0.15} Q 0 ${-p.r * 0.25} ${p.r * 0.94} ${-p.r * 0.15} L ${p.r * 0.92} ${p.r * 0.10} Q 0 0 ${-p.r * 0.92} ${p.r * 0.10} Z`}
                  fill="#deb764"
                  opacity={0.6}
                />
                {/* Calotte polaire de Saturne */}
                <Path
                  d={`M ${-p.r * 0.70} ${-p.r * 0.68} Q 0 ${-p.r * 0.86} ${p.r * 0.70} ${-p.r * 0.68} A ${p.r} ${p.r} 0 0 0 ${-p.r * 0.70} ${-p.r * 0.68} Z`}
                  fill="#caa65c"
                  opacity={0.5}
                />

                {/* 3. Demi-anneau AVANT (passe AU PREMIER PLAN PAR-DESSUS le globe !) */}
                <Path
                  d={`M ${-p.r * 2.1} 0 A ${p.r * 2.1} ${p.r * 0.62} 0 0 0 ${p.r * 2.1} 0 L ${p.r * 1.28} 0 A ${p.r * 1.28} ${p.r * 0.38} 0 0 1 ${-p.r * 1.28} 0 Z`}
                  fill={isDark ? "#fae8b4" : "#e5c87e"}
                  opacity={0.95}
                />
                {/* Division de Cassini avant (sillon sombre visible devant) */}
                <Path
                  d={`M ${-p.r * 1.72} 0 A ${p.r * 1.72} ${p.r * 0.51} 0 0 0 ${p.r * 1.72} 0`}
                  fill="none"
                  stroke={isDark ? "#0d1424" : "#1e293b"}
                  strokeWidth={0.8}
                  opacity={0.65}
                />
                {/* Fin liseré lumineux sur la tranche externe de l'anneau avant */}
                <Path
                  d={`M ${-p.r * 2.1} 0 A ${p.r * 2.1} ${p.r * 0.62} 0 0 0 ${p.r * 2.1} 0`}
                  fill="none"
                  stroke="#fffce8"
                  strokeWidth={0.7}
                  opacity={0.85}
                />
              </G>
            ) : (
              /* Disque principal des autres planètes */
              <Circle
                cx={p.px}
                cy={p.py}
                r={p.r}
                fill={p.color}
                stroke={isDark ? "#0d1424" : "#ffffff"}
                strokeWidth={1.4}
              />
            )}

            {/* Détails réalistes selon la planète */}
            {isEarth && (
              <>
                {/* Tache continentale verte */}
                <Circle
                  cx={p.px - p.r * 0.25}
                  cy={p.py - p.r * 0.2}
                  r={p.r * 0.42}
                  fill="#4ade80"
                  opacity={0.85}
                />
                {/* Calotte glaciaire blanche */}
                <Circle
                  cx={p.px}
                  cy={p.py - p.r * 0.7}
                  r={p.r * 0.28}
                  fill="#ffffff"
                  opacity={0.9}
                />
                {/* Lune en orbite terrestre */}
                <Circle
                  cx={p.px + p.r + 5}
                  cy={p.py - 3}
                  r={2.2}
                  fill="#f1f5f9"
                  stroke="#64748b"
                  strokeWidth={0.5}
                />
              </>
            )}

            {isJupiter && (
              <>
                {/* Bandes atmosphériques joviennes */}
                <Path
                  d={`M ${p.px - p.r * 0.88} ${p.py - p.r * 0.25} L ${p.px + p.r * 0.88} ${p.py - p.r * 0.25}`}
                  stroke="#a16207"
                  strokeWidth={1.8}
                />
                <Path
                  d={`M ${p.px - p.r * 0.88} ${p.py + p.r * 0.25} L ${p.px + p.r * 0.88} ${p.py + p.r * 0.25}`}
                  stroke="#9a3412"
                  strokeWidth={1.6}
                />
              </>
            )}

            {/* Libellé de la planète avec lisibilité renforcée */}
            {showLabels && (
              <SvgText
                x={p.labelX}
                y={p.labelY}
                fill={isDark ? "rgba(255, 255, 255, 0.92)" : "rgba(0, 0, 0, 0.88)"}
                fontSize={13.5}
                fontWeight="700"
                textAnchor="middle"
              >
                {p.label}
              </SvgText>
            )}
          </G>
        );
      })}
    </Svg>
  );
}
