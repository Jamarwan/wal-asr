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
  /** Taille en pixels (défaut: 280) */
  size?: number;
  /** Thème sombre ou clair */
  isDark?: boolean;
  /** Date d'observation pour le calcul astronomique réel */
  date?: Date;
  /** Langue pour les noms des planètes */
  language?: SupportedLanguage;
  /** Afficher les étiquettes de texte des planètes (défaut: true) */
  showLabels?: boolean;
  /** Facteur d'échelle pour agrandir les planètes (défaut: 1.25) */
  planetScale?: number;
}

interface PlanetDefinition {
  key: string;
  name: { fr: string; ar: string; en: string };
  body: Astronomy.Body;
  color: string;
  baseRadius: number;
  orbitRadius: number; // Rayon sur le canevas normalisé 340x340
}

// Grille normalisée sur 340 x 340 (centre 170, 170)
// Laisse une marge de sécurité de 35px sur les bords pour que les anneaux de Saturne ne soient jamais coupés
const VB = 340;
const CX = VB / 2;
const CY = VB / 2;

const PLANET_DEFS: PlanetDefinition[] = [
  {
    key: "mercury",
    name: { fr: "Mercure", ar: "عطارد", en: "Mercury" },
    body: Astronomy.Body.Mercury,
    color: "#c7bba7",
    baseRadius: 5.6,
    orbitRadius: 36,
  },
  {
    key: "venus",
    name: { fr: "Vénus", ar: "الزهرة", en: "Venus" },
    body: Astronomy.Body.Venus,
    color: "#f7e39e",
    baseRadius: 7.6,
    orbitRadius: 54,
  },
  {
    key: "earth",
    name: { fr: "Terre", ar: "الأرض", en: "Earth" },
    body: Astronomy.Body.Earth,
    color: "#38bdf8",
    baseRadius: 8.6,
    orbitRadius: 73,
  },
  {
    key: "mars",
    name: { fr: "Mars", ar: "المريخ", en: "Mars" },
    body: Astronomy.Body.Mars,
    color: "#f87171",
    baseRadius: 6.6,
    orbitRadius: 92,
  },
  {
    key: "jupiter",
    name: { fr: "Jupiter", ar: "المشتري", en: "Jupiter" },
    body: Astronomy.Body.Jupiter,
    color: "#d99b62",
    baseRadius: 13.2,
    orbitRadius: 112,
  },
  {
    key: "saturn",
    name: { fr: "Saturne", ar: "زحل", en: "Saturn" },
    body: Astronomy.Body.Saturn,
    color: "#fde68a",
    baseRadius: 10.6,
    orbitRadius: 133, // 170 + 133 = 303. Avec anneaux rx=19: 322 < 340 (marge garantie)
  },
];

/**
 * Planétarium / Orrery vectoriel SVG complet inspiré de Falak (#card-solar) :
 * - Le Soleil flamboyant au centre (cœur d'or incandescent + couronne diffuse)
 * - Les 6 orbites concentriques
 * - Les 6 planètes réelles agrandies, colorées et identifiables (Terre avec lune, Jupiter géante, Saturne avec anneaux)
 * - Positions héliocentriques réelles calculées via Astronomy Engine
 * - Marges généreuses pour qu'aucune planète ni anneau ne soit coupé sur les bords
 */
export function SunGraphicSvg({
  size = 280,
  isDark = true,
  date = new Date(),
  language = "fr",
  showLabels = true,
  planetScale = 1.2,
}: SunGraphicSvgProps) {
  const gradIdRef = useRef<string>(
    `falak_sun_${Math.random().toString(36).substring(2, 8)}`
  );
  const gradId = gradIdRef.current;

  // Soleil central
  const rSunGlow = 26;
  const rSunCore = 13;
  const rSunCenter = 6.5;
  const gold = isDark ? "#e3b34c" : "#d99726";

  const orbitColor = isDark
    ? "rgba(227, 179, 76, 0.20)"
    : "rgba(180, 130, 30, 0.22)";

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
      let labelY = isTop ? py - r - 4 : py + r + 11;
      let labelX = px;

      // Si la planète est très proche du bord droit, décaler légèrement le texte vers l'intérieur
      if (px > VB - 45) {
        labelX = px - 6;
      } else if (px < 45) {
        labelX = px + 6;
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

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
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
                fill={isDark ? "rgba(255, 255, 255, 0.90)" : "rgba(0, 0, 0, 0.85)"}
                fontSize={9.5}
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
