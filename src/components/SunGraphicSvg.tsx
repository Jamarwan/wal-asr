import React, { useRef, useMemo } from "react";
import Svg, {
  Circle,
  Ellipse,
  Path,
  Defs,
  RadialGradient,
  Stop,
  Text as SvgText,
  G,
} from "react-native-svg";
import * as Astronomy from "astronomy-engine";
import { SupportedLanguage } from "../lib/i18n/translations";

export interface SunGraphicSvgProps {
  /** Taille en pixels (défaut: 340) */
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
  /** Facteur d'échelle pour agrandir les planètes (défaut: 1.15) */
  planetScale?: number;
}

interface PlanetDefinition {
  key: string;
  name: { fr: string; ar: string; en: string };
  body: Astronomy.Body;
  color: string;
  baseRadius: number;
  orbitRadius: number; // Rayon sur le canevas normalisé 540x540
}

// Grille normalisée étendue sur 540 x 540 (centre 270, 270)
// Espacement uniforme et généreux de 38px entre chaque orbite pour un rendu aéré et majestueux
const VB = 540;
const CX = VB / 2;
const CY = VB / 2;

const PLANET_DEFS: PlanetDefinition[] = [
  {
    key: "mercury",
    name: { fr: "Mercure", ar: "عطارد", en: "Mercury" },
    body: Astronomy.Body.Mercury,
    color: "#c7bba7",
    baseRadius: 5.6,
    orbitRadius: 50,
  },
  {
    key: "venus",
    name: { fr: "Vénus", ar: "الزهرة", en: "Venus" },
    body: Astronomy.Body.Venus,
    color: "#fef08a",
    baseRadius: 7.8,
    orbitRadius: 88,
  },
  {
    key: "earth",
    name: { fr: "Terre", ar: "الأرض", en: "Earth" },
    body: Astronomy.Body.Earth,
    color: "#38bdf8",
    baseRadius: 8.8,
    orbitRadius: 126,
  },
  {
    key: "mars",
    name: { fr: "Mars", ar: "المريخ", en: "Mars" },
    body: Astronomy.Body.Mars,
    color: "#f87171",
    baseRadius: 6.8,
    orbitRadius: 164,
  },
  {
    key: "jupiter",
    name: { fr: "Jupiter", ar: "المشتري", en: "Jupiter" },
    body: Astronomy.Body.Jupiter,
    color: "#f59e0b",
    baseRadius: 14.2,
    orbitRadius: 202,
  },
  {
    key: "saturn",
    name: { fr: "Saturne", ar: "زحل", en: "Saturn" },
    body: Astronomy.Body.Saturn,
    color: "#fde68a",
    baseRadius: 11.2,
    orbitRadius: 240, // 270 + 240 = 510. Avec anneaux rx=21: 531 < 540 (marge garantie sans rognage)
  },
];

/**
 * Planétarium / Orrery vectoriel SVG complet inspiré de Falak (#card-solar) :
 * - Le Soleil flamboyant au centre (cœur d'or incandescent + couronne diffuse)
 * - Les 6 orbites concentriques largement espacées (38px de gap régulier)
 * - Les 6 planètes réelles agrandies, colorées et identifiables (Terre avec lune, Jupiter géante, Saturne avec anneaux)
 * - Positions héliocentriques réelles calculées via Astronomy Engine
 * - Marges généreuses pour un affichage étendu et parfaitement aéré
 */
export function SunGraphicSvg({
  size = 340,
  width,
  height,
  isDark = true,
  date = new Date(),
  language = "fr",
  showLabels = true,
  planetScale = 1.15,
}: SunGraphicSvgProps) {
  const gradIdRef = useRef<string>(
    `falak_sun_${Math.random().toString(36).substring(2, 8)}`
  );
  const gradId = gradIdRef.current;

  // Soleil central
  const rSunGlow = 32;
  const rSunCore = 15;
  const rSunCenter = 7;
  const gold = isDark ? "#e3b34c" : "#d99726";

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
      let labelY = isTop ? py - r - 6 : py + r + 14;
      let labelX = px;

      // Si la planète est trop près du bord supérieur ou inférieur
      if (labelY < 18) {
        labelY = py + r + 14;
      } else if (labelY > VB - 10) {
        labelY = py - r - 6;
      }

      // Si la planète est très proche des bords latéraux, décaler légèrement
      if (labelX > VB - 48) {
        labelX = VB - 48;
      } else if (labelX < 48) {
        labelX = 48;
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
        <RadialGradient id={gradId} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#fffde6" stopOpacity="1" />
          <Stop offset="35%" stopColor={gold} stopOpacity="0.85" />
          <Stop offset="70%" stopColor={gold} stopOpacity="0.30" />
          <Stop offset="100%" stopColor={gold} stopOpacity="0" />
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

      {/* 2. Le Soleil central flamboyant (Falak Orrery Core) */}
      {/* Couronne et halo diffus */}
      <Circle cx={CX} cy={CY} r={rSunGlow} fill={`url(#${gradId})`} />
      {/* Cœur d'or massif */}
      <Circle
        cx={CX}
        cy={CY}
        r={rSunCore}
        fill={gold}
        stroke="#fff4cc"
        strokeWidth={1}
      />
      {/* Centre d'incandescence blanche */}
      <Circle cx={CX} cy={CY} r={rSunCenter} fill="#fffde6" />

      {/* 3. Les 6 Planètes réelles agrandies */}
      {planets.map((p) => {
        const isSaturn = p.key === "saturn";
        const isEarth = p.key === "earth";
        const isJupiter = p.key === "jupiter";

        return (
          <G key={p.key}>
            {/* Anneaux de Saturne complets (non rognés) */}
            {isSaturn && (
              <Ellipse
                cx={p.px}
                cy={p.py}
                rx={p.r * 1.85}
                ry={p.r * 0.62}
                fill="none"
                stroke="#dfce9f"
                strokeWidth={2.4}
                transform={`rotate(-24 ${p.px} ${p.py})`}
              />
            )}

            {/* Disque principal de la planète */}
            <Circle
              cx={p.px}
              cy={p.py}
              r={p.r}
              fill={p.color}
              stroke={isDark ? "#0d1424" : "#ffffff"}
              strokeWidth={1.4}
            />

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
