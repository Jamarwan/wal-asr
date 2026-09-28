import React, { useRef, useMemo, useState, useEffect } from "react";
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
  /** Facteur d'échelle pour agrandir les planètes (défaut: 1.0) */
  planetScale?: number;
  /** Activer l'animation orbitale dynamique fluide (défaut: true) */
  animated?: boolean;
  /** Facteur multiplicateur de vitesse orbitale (défaut: 1.0) */
  speedMultiplier?: number;
}

interface PlanetDefinition {
  key: string;
  name: { fr: string; ar: string; en: string };
  body: Astronomy.Body;
  color: string;
  baseRadius: number;
  semiMajorAU: number; // Demi-grand axe réel en Unités Astronomiques (UA)
  orbitalPeriodSec: number; // Révolution orbitale visuelle proportionnelle à Kepler
  rotationPeriodSec: number; // Rotation propre axiale
}

// Grille normalisée étendue sur 600 x 600 (centre 300, 300)
const VB = 600;
const CX = VB / 2;
const CY = VB / 2;

/**
 * Projection perspective logarithmique calibrée sur les distances réelles (UA) du Système Solaire.
 * Conserve la lisibilité détaillée des planètes telluriques tout en déployant fidèlement les géantes gazeuses et glacées.
 */
function mapPerspectiveRadius(distAU: number): number {
  const k = 1.6;
  const maxAU = 30.05;
  const minR = 22; // Au-delà de la photosphère/couronne solaire
  const maxR = 270; // Rayon max de l'orbite de Neptune
  const logVal = Math.log(1 + k * Math.max(0.1, distAU));
  const logMax = Math.log(1 + k * maxAU);
  return minR + (maxR - minR) * (logVal / logMax);
}

const PLANET_DEFS: PlanetDefinition[] = [
  {
    key: "mercury",
    name: { fr: "Mercure", ar: "عطارد", en: "Mercury" },
    body: Astronomy.Body.Mercury,
    color: "#c7bba7",
    baseRadius: 3.8,
    semiMajorAU: 0.387,
    orbitalPeriodSec: 28, // 88 jours réels
    rotationPeriodSec: 58,
  },
  {
    key: "venus",
    name: { fr: "Vénus", ar: "الزهرة", en: "Venus" },
    body: Astronomy.Body.Venus,
    color: "#fef08a",
    baseRadius: 6.8,
    semiMajorAU: 0.723,
    orbitalPeriodSec: 52, // 225 jours réels
    rotationPeriodSec: -80, // Rétrograde
  },
  {
    key: "earth",
    name: { fr: "Terre", ar: "الأرض", en: "Earth" },
    body: Astronomy.Body.Earth,
    color: "#38bdf8",
    baseRadius: 7.2,
    semiMajorAU: 1.000,
    orbitalPeriodSec: 76, // 365.25 jours réels
    rotationPeriodSec: 24,
  },
  {
    key: "mars",
    name: { fr: "Mars", ar: "المريخ", en: "Mars" },
    body: Astronomy.Body.Mars,
    color: "#f87171",
    baseRadius: 4.8,
    semiMajorAU: 1.524,
    orbitalPeriodSec: 120, // 687 jours réels
    rotationPeriodSec: 25,
  },
  {
    key: "jupiter",
    name: { fr: "Jupiter", ar: "المشتري", en: "Jupiter" },
    body: Astronomy.Body.Jupiter,
    color: "#f59e0b",
    baseRadius: 14.5,
    semiMajorAU: 5.204,
    orbitalPeriodSec: 240, // 11.9 ans réels
    rotationPeriodSec: 10, // Rotation la plus rapide du système
  },
  {
    key: "saturn",
    name: { fr: "Saturne", ar: "زحل", en: "Saturn" },
    body: Astronomy.Body.Saturn,
    color: "#fde68a",
    baseRadius: 10.8,
    semiMajorAU: 9.582,
    orbitalPeriodSec: 380, // 29.5 ans réels
    rotationPeriodSec: 11,
  },
  {
    key: "uranus",
    name: { fr: "Uranus", ar: "أورانوس", en: "Uranus" },
    body: Astronomy.Body.Uranus,
    color: "#67e8f9",
    baseRadius: 8.2,
    semiMajorAU: 19.20,
    orbitalPeriodSec: 540, // 84 ans réels
    rotationPeriodSec: -17, // Rétrograde avec inclinaison 98°
  },
  {
    key: "neptune",
    name: { fr: "Neptune", ar: "نبتون", en: "Neptune" },
    body: Astronomy.Body.Neptune,
    color: "#3b82f6",
    baseRadius: 7.8,
    semiMajorAU: 30.05,
    orbitalPeriodSec: 720, // 165 ans réels
    rotationPeriodSec: 16,
  },
];

export function SunGraphicSvg({
  size = 300,
  width,
  height,
  isDark = true,
  date = new Date(),
  language = "fr",
  showLabels = true,
  planetScale = 1.0,
  animated = true,
  speedMultiplier = 1.0,
}: SunGraphicSvgProps) {
  const gradIdRef = useRef<string>(
    `falak_sun_${Math.random().toString(36).substring(2, 8)}`
  );
  const gradId = gradIdRef.current;

  // Animation fluide 60fps pour mouvements orbitaux vivants
  const [timeOffset, setTimeOffset] = useState(0);

  useEffect(() => {
    if (!animated) return;
    let animId: number;
    let lastStamp = Date.now();

    const loop = () => {
      const nowMs = Date.now();
      const dt = (nowMs - lastStamp) / 1000;
      lastStamp = nowMs;
      const safeDt = dt > 0.1 ? 0.016 : dt;
      setTimeOffset((t) => t + safeDt * speedMultiplier);
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [animated, speedMultiplier]);

  const orbitColor = isDark
    ? "rgba(227, 179, 76, 0.22)"
    : "rgba(180, 130, 30, 0.24)";

  // Données astronomiques exactes ancrées sur la date réelle
  const astroData = useMemo(() => {
    let elongationRad = 0;
    try {
      const sunVec = Astronomy.GeoVector(Astronomy.Body.Sun, date, true);
      const sunEcl = Astronomy.Ecliptic(sunVec);
      const moonVec = Astronomy.GeoVector(Astronomy.Body.Moon, date, true);
      const moonEcl = Astronomy.Ecliptic(moonVec);
      elongationRad = ((moonEcl.elon - sunEcl.elon + 360) % 360) * (Math.PI / 180);
    } catch {
      elongationRad = 0;
    }

    const realPositions: Record<string, { angleRad: number; distAU: number }> = {};
    for (const p of PLANET_DEFS) {
      try {
        const vec = Astronomy.HelioVector(p.body, date);
        const distAU = Math.hypot(vec.x, vec.y, vec.z);
        const angleRad = Math.atan2(vec.y, vec.x);
        realPositions[p.key] = { angleRad, distAU };
      } catch {
        realPositions[p.key] = {
          angleRad: (p.semiMajorAU * 0.42) % (2 * Math.PI),
          distAU: p.semiMajorAU,
        };
      }
    }

    return { realPositions, elongationRad };
  }, [date]);

  // Calcul des coordonnées héliocentriques réelles + mouvement continu avec perspective réelle
  const planets = useMemo(() => {
    return PLANET_DEFS.map((p) => {
      const real = astroData.realPositions[p.key] ?? { angleRad: 0, distAU: p.semiMajorAU };
      // Angle en cours : angle héliocentrique réel calculé + progression continue Keplerienne
      const angleRad = real.angleRad + (animated ? (timeOffset * (2 * Math.PI / p.orbitalPeriodSec)) : 0);
      // Rayon perspective selon la distance héliocentrique réelle (incluant excentricité orbitale)
      const currentRadius = mapPerspectiveRadius(real.distAU);
      const orbitRadius = mapPerspectiveRadius(p.semiMajorAU);

      const px = CX + currentRadius * Math.cos(angleRad);
      const py = CY + currentRadius * Math.sin(angleRad);
      const r = p.baseRadius * planetScale;
      const label = p.name[language] || p.name.fr;

      // Position du libellé adaptée
      const isTop = py < CY;
      let labelY = isTop ? py - r - 7 : py + r + 13;
      let labelX = px;

      if (labelY < 18) {
        labelY = py + r + 13;
      } else if (labelY > VB - 10) {
        labelY = py - r - 7;
      }

      if (labelX > VB - 42) {
        labelX = VB - 42;
      } else if (labelX < 42) {
        labelX = 42;
      }

      return {
        ...p,
        orbitRadius,
        currentRadius,
        px,
        py,
        r,
        label,
        labelX,
        labelY,
        angleRad,
      };
    });
  }, [astroData, timeOffset, animated, language, planetScale]);

  // Révolution lunaire autour de la Terre
  const earthPlanet = planets.find((p) => p.key === "earth");
  const lunarOrbitRadius = earthPlanet ? earthPlanet.r + 9.5 : 17;
  const lunarPeriodSec = 12; // La lune fait le tour de la Terre toutes les 12 secondes
  const moonAngle = earthPlanet
    ? (earthPlanet.angleRad + Math.PI + astroData.elongationRad + (animated ? (timeOffset * (2 * Math.PI / lunarPeriodSec)) : 0))
    : 0;
  const moonX = earthPlanet ? earthPlanet.px + lunarOrbitRadius * Math.cos(moonAngle) : 0;
  const moonY = earthPlanet ? earthPlanet.py + lunarOrbitRadius * Math.sin(moonAngle) : 0;
  // Direction de la lumière solaire frappant la Lune (orientée vers le centre du Soleil)
  const sunToMoonAngle = Math.atan2(CY - moonY, CX - moonX);

  // Pulsation vivante du Soleil
  const solarPulse = 1 + (animated ? 0.04 * Math.sin(timeOffset * 2.5) : 0);
  const flareRotation = (timeOffset * 3.5) % 360;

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

      {/* 1. Les 8 anneaux orbitaux concentriques avec perspective réelle */}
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

      {/* 2. Le Soleil central flamboyant, radiant et éclatant avec pulsation douce */}
      {/* Halo externe diffus (aura solaire vivante) */}
      <Circle cx={CX} cy={CY} r={32 * solarPulse} fill={`url(#${gradId}_aura)`} />

      {/* Aigrettes de diffraction lumineuse / Solar Flare Spikes en rotation lente */}
      <G opacity={0.65} transform={`rotate(${flareRotation} ${CX} ${CY})`}>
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
      <Circle cx={CX} cy={CY} r={20 * solarPulse} fill={`url(#${gradId}_corona)`} />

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

      {/* 3. Les 8 Planètes réelles et leurs lunes animées */}
      {planets.map((p) => {
        const isSaturn = p.key === "saturn";
        const isEarth = p.key === "earth";
        const isJupiter = p.key === "jupiter";
        const isMars = p.key === "mars";
        const isUranus = p.key === "uranus";
        const isNeptune = p.key === "neptune";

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
                {/* Division de Cassini arrière */}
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

                {/* 3. Demi-anneau AVANT (passe AU PREMIER PLAN PAR-DESSUS le globe) */}
                <Path
                  d={`M ${-p.r * 2.1} 0 A ${p.r * 2.1} ${p.r * 0.62} 0 0 0 ${p.r * 2.1} 0 L ${p.r * 1.28} 0 A ${p.r * 1.28} ${p.r * 0.38} 0 0 1 ${-p.r * 1.28} 0 Z`}
                  fill={isDark ? "#fae8b4" : "#e5c87e"}
                  opacity={0.95}
                />
                {/* Division de Cassini avant */}
                <Path
                  d={`M ${-p.r * 1.72} 0 A ${p.r * 1.72} ${p.r * 0.51} 0 0 0 ${p.r * 1.72} 0`}
                  fill="none"
                  stroke={isDark ? "#0d1424" : "#1e293b"}
                  strokeWidth={0.8}
                  opacity={0.65}
                />
                {/* Fin liseré lumineux */}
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

            {/* TERRE : Continents + Calotte glaciaire + Orbite & Lune en révolution réelle */}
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

                {/* Orbite lunaire délicate en pointillé autour de la Terre */}
                <Circle
                  cx={p.px}
                  cy={p.py}
                  r={lunarOrbitRadius}
                  fill="none"
                  stroke={isDark ? "rgba(255, 255, 255, 0.28)" : "rgba(15, 77, 68, 0.32)"}
                  strokeWidth={0.8}
                  strokeDasharray="2 2"
                />

                {/* La Lune vivante en révolution orbitale continue */}
                <Circle
                  cx={moonX}
                  cy={moonY}
                  r={2.3}
                  fill="#f1f5f9"
                  stroke="#64748b"
                  strokeWidth={0.5}
                />
                {/* Côté éclairé de la Lune orienté vers le Soleil central */}
                <Circle
                  cx={moonX + 0.6 * Math.cos(sunToMoonAngle)}
                  cy={moonY + 0.6 * Math.sin(sunToMoonAngle)}
                  r={1.3}
                  fill="#ffffff"
                  opacity={0.95}
                />
              </>
            )}

            {/* MARS : Phobos et Deïmos en orbite animée */}
            {isMars && (
              <>
                {[
                  { name: "phobos", dist: p.r + 3.8, period: 4.2, color: "#e2e8f0", size: 1.1 },
                  { name: "deimos", dist: p.r + 6.2, period: 7.6, color: "#cbd5e1", size: 0.9 },
                ].map((m, idx) => {
                  const mAngle = idx * 2.4 + (animated ? timeOffset * (2 * Math.PI / m.period) : idx * 2.4);
                  const mx = p.px + m.dist * Math.cos(mAngle);
                  const my = p.py + (m.dist * 0.5) * Math.sin(mAngle);
                  return (
                    <Circle
                      key={m.name}
                      cx={mx}
                      cy={my}
                      r={m.size}
                      fill={m.color}
                      stroke={isDark ? "#0d1424" : "#ffffff"}
                      strokeWidth={0.3}
                      opacity={0.9}
                    />
                  );
                })}
              </>
            )}

            {/* JUPITER : Bandes joviennes, Grande Tache Rouge + 4 Lunes galiléennes en orbite */}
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
                {/* Grande Tache Rouge (GTR) */}
                <Circle
                  cx={p.px + p.r * 0.38}
                  cy={p.py + p.r * 0.32}
                  r={2.2}
                  fill="#b91c1c"
                  opacity={0.88}
                />
                {/* 4 Lunes galiléennes animées (Io, Europe, Ganymède, Callisto) */}
                {[
                  { name: "io", dist: p.r + 5.0, period: 3.2, color: "#fef08a", stroke: "#ca8a04", size: 1.4 },
                  { name: "europa", dist: p.r + 8.5, period: 5.5, color: "#ffffff", stroke: "#94a3b8", size: 1.2 },
                  { name: "ganymede", dist: p.r + 12.5, period: 8.8, color: "#f1f5f9", stroke: "#64748b", size: 1.8 },
                  { name: "callisto", dist: p.r + 17.0, period: 13.5, color: "#cbd5e1", stroke: "#475569", size: 1.5 },
                ].map((m, idx) => {
                  const mAngle = idx * 1.5 + (animated ? timeOffset * (2 * Math.PI / m.period) : idx * 1.5);
                  const mx = p.px + m.dist * Math.cos(mAngle);
                  const my = p.py + (m.dist * 0.4) * Math.sin(mAngle);
                  return (
                    <Circle
                      key={m.name}
                      cx={mx}
                      cy={my}
                      r={m.size}
                      fill={m.color}
                      stroke={m.stroke}
                      strokeWidth={0.3}
                    />
                  );
                })}
              </>
            )}

            {/* SATURNE : Titan et Encelade en orbite inclinée */}
            {isSaturn && (
              <>
                {[
                  { name: "titan", dist: p.r * 2.5, period: 11.0, color: "#fde68a", stroke: "#d97706", size: 2.1 },
                  { name: "enceladus", dist: p.r * 1.9, period: 6.2, color: "#ffffff", stroke: "#94a3b8", size: 1.2 },
                ].map((m, idx) => {
                  const mAngle = idx * 2.0 + (animated ? timeOffset * (2 * Math.PI / m.period) : idx * 2.0);
                  const mx = p.px + m.dist * Math.cos(mAngle);
                  const my = p.py + (m.dist * 0.35) * Math.sin(mAngle);
                  return (
                    <Circle
                      key={m.name}
                      cx={mx}
                      cy={my}
                      r={m.size}
                      fill={m.color}
                      stroke={m.stroke}
                      strokeWidth={0.4}
                    />
                  );
                })}
              </>
            )}

            {/* URANUS : Anneaux verticaux inclinés (inclinaison 98°) + Titania & Obéron */}
            {isUranus && (
              <>
                <Ellipse
                  cx={p.px}
                  cy={p.py}
                  rx={p.r * 0.35}
                  ry={p.r * 1.55}
                  fill="none"
                  stroke={isDark ? "rgba(165, 243, 252, 0.8)" : "rgba(8, 145, 178, 0.7)"}
                  strokeWidth={1.1}
                  transform={`rotate(-18 ${p.px} ${p.py})`}
                />
                {[
                  { name: "titania", dist: p.r + 4.8, period: 6.0, color: "#cffafe", size: 1.2 },
                  { name: "oberon", dist: p.r + 8.2, period: 10.5, color: "#e0f2fe", size: 1.0 },
                ].map((m, idx) => {
                  const mAngle = idx * 2.2 + (animated ? timeOffset * (2 * Math.PI / m.period) : idx * 2.2);
                  const mx = p.px + m.dist * Math.cos(mAngle);
                  const my = p.py + (m.dist * 0.4) * Math.sin(mAngle);
                  return (
                    <Circle
                      key={m.name}
                      cx={mx}
                      cy={my}
                      r={m.size}
                      fill={m.color}
                      stroke={isDark ? "#0d1424" : "#ffffff"}
                      strokeWidth={0.3}
                      opacity={0.9}
                    />
                  );
                })}
              </>
            )}

            {/* NEPTUNE : Cirrus atmosphériques + Grande Tache Sombre + Triton rétrograde */}
            {isNeptune && (
              <>
                <Path
                  d={`M ${p.px - p.r * 0.72} ${p.py - p.r * 0.15} Q ${p.px} ${p.py - p.r * 0.3} ${p.px + p.r * 0.72} ${p.py - p.r * 0.15}`}
                  stroke="#93c5fd"
                  strokeWidth={1.2}
                  fill="none"
                  opacity={0.8}
                />
                <Circle
                  cx={p.px + p.r * 0.3}
                  cy={p.py + p.r * 0.25}
                  r={1.8}
                  fill="#1e3a8a"
                  opacity={0.9}
                />
                {[
                  { name: "triton", dist: p.r + 5.8, period: 7.5, color: "#e0f2fe", size: 1.3 },
                ].map((m) => {
                  const mAngle = -(animated ? timeOffset * (2 * Math.PI / m.period) : 1.2);
                  const mx = p.px + m.dist * Math.cos(mAngle);
                  const my = p.py + (m.dist * 0.45) * Math.sin(mAngle);
                  return (
                    <Circle
                      key={m.name}
                      cx={mx}
                      cy={my}
                      r={m.size}
                      fill={m.color}
                      stroke={isDark ? "#0d1424" : "#ffffff"}
                      strokeWidth={0.3}
                      opacity={0.9}
                    />
                  );
                })}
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
