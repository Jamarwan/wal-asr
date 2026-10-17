import React, { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";
import * as Astronomy from "astronomy-engine";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CurrentWeather } from "../lib/weatherService";
import {
    DEFAULT_ATMOSPHERE,
    getApparentAltitude,
    calculateAtmosphericExtinction,
    smoothstep,
} from "../lib/astronomyPhysics";
import { computeSkyBodies, buildSkyBodiesSvg } from "../lib/skyBodies";
import { getMoonView } from "../lib/moonDisplay";

export type BannerCyclePhase = "day" | "twilight" | "night";

export interface BannerCycleTheme {
    phase: BannerCyclePhase;
    textPrimary: string;
    textSecondary: string;
    isNight: boolean;
}

type Props = {
    lightXml: string;            // SVG de base (version claire : sable)
    darkXml?: string;            // ignoré (gardé pour compatibilité)
    lat?: number;                // latitude de l'observateur
    lon?: number;                // longitude de l'observateur
    sunrise?: Date | null;       // utilisés seulement si lat/lon sont absents
    sunset?: Date | null;
    testAltitude?: number | null; // TEST : force la hauteur APPARENTE du soleil (en degrés)
    weather?: CurrentWeather | null; // Données météo & atmosphériques en ligne
    fit?: "bottom" | "cover";
    style?: StyleProp<ViewStyle>;
    // Reçoit isNight en 1er paramètre (rétrocompatible), et le thème du cycle jour/crépuscules/nuit en 2nd paramètre
    children?: React.ReactNode | ((isNight: boolean, cycleTheme: BannerCycleTheme) => React.ReactNode);
};

// Intensité minimale (mm/h) pour afficher de la pluie : en dessous, simple trace de modèle
// (même valeur que MIN_RAIN_RATE_MMH dans weatherService)
const RAIN_MIN_MMH = 0.5;

// Seuil unique jour / nuit (fin du crépuscule civil), utilisé partout
const NIGHT_ALT = -6;
const DAY_ALT = 1;

// ───────────────────────── Utilitaires couleur ─────────────────────────
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function parseHex(hex: string): number[] {
    const h = hex.replace("#", "");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function toHex(c: number[]): string {
    return "#" + c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
}

function lerpHex(a: string, b: string, t: number): string {
    const pa = parseHex(a);
    const pb = parseHex(b);
    return toHex(pa.map((v, i) => lerp(v, pb[i], t)));
}

// ───────────────────────── Poids jour / crépuscule / nuit (partition de l'unité, continus) ─────────────────────────
interface TimeWeights {
    day: number;
    dusk: number;
    night: number;
}

function getTimeWeights(alt: number): TimeWeights {
    const day = smoothstep(0, 10, alt);
    const night = 1 - smoothstep(-9, -3, alt);
    const dusk = Math.max(0, 1 - day - night);
    return { day, dusk, night };
}

function mixByWeights(w: TimeWeights, dayC: string, duskC: string, nightC: string): string {
    const total = w.day + w.dusk + w.night || 1;
    const a = parseHex(dayC);
    const b = parseHex(duskC);
    const c = parseHex(nightC);
    return toHex(a.map((v, i) => (v * w.day + b[i] * w.dusk + c[i] * w.night) / total));
}

// ───────────────────────── Hauteur géométrique du soleil ─────────────────────────
/**
 * Hauteur GÉOMÉTRIQUE (vraie, sans réfraction) du centre du Soleil.
 * La réfraction (pression / température réelles) est ajoutée ensuite par getApparentAltitude.
 */
export function getSunAltitude(date: Date, lat: number, lon: number): number {
    try {
        const obs = new Astronomy.Observer(lat, lon, 0);
        const eq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
        return Astronomy.Horizon(date, obs, eq.ra, eq.dec, undefined).altitude;
    } catch {
        return -30;
    }
}

// Repli approximatif si lat/lon ne sont pas fournis
function altitudeFromSunTimes(
    now: Date,
    sunrise?: Date | null,
    sunset?: Date | null
): number {
    if (!sunrise || !sunset) {
        const h = now.getHours() + now.getMinutes() / 60;
        return h >= 6 && h < 18 ? 45 : -30;
    }
    const t = now.getTime();
    const r = sunrise.getTime();
    const s = sunset.getTime();
    if (t >= r && t <= s) {
        return 60 * Math.sin((Math.PI * (t - r)) / (s - r));
    }
    const minutes = (t < r ? r - t : t - s) / 60000;
    return -Math.min(25, minutes * 0.25);
}

// ───────────────────────── Ciel selon la hauteur du soleil, la météo & les aérosols ─────────────────────────
interface SkyPalette {
    top: string;
    mid: string;
    bot: string;   // horizon
    star: number;  // opacité des étoiles (0 à 1)
}

interface SkyKeyframe extends SkyPalette {
    alt: number;
}

// Ordre décroissant de hauteur (degrés) pour ciel dégagé
const SKY_KEYFRAMES: SkyKeyframe[] = [
    { alt: 50, top: "#0d47a1", mid: "#1976d2", bot: "#90caf9", star: 0 },
    { alt: 20, top: "#1565c0", mid: "#2196f3", bot: "#b3e5fc", star: 0 },
    { alt: 6, top: "#1a4f8c", mid: "#4a97d0", bot: "#fce4a0", star: 0 },
    { alt: 1, top: "#0f2044", mid: "#c0561a", bot: "#ff8c00", star: 0.04 },
    { alt: 0, top: "#0c1a3a", mid: "#8b2e0a", bot: "#e85c0a", star: 0.1 },
    { alt: -3, top: "#090f2a", mid: "#5a2050", bot: "#c04028", star: 0.2 },
    { alt: -6, top: "#060a20", mid: "#2a1a48", bot: "#6a2030", star: 0.35 },
    { alt: -12, top: "#05091a", mid: "#0a1428", bot: "#111d38", star: 0.8 },
    { alt: -18, top: "#0B131E", mid: "#0B131E", bot: "#0B131E", star: 1 },
];

function getSkyPalette(
    alt: number,
    weather: CurrentWeather | null = null,
    warmthFactor: number = 0
): SkyPalette {
    const kf = SKY_KEYFRAMES;
    let pal: SkyPalette;
    if (alt >= kf[0].alt) pal = { ...kf[0] };
    else if (alt <= kf[kf.length - 1].alt) pal = { ...kf[kf.length - 1] };
    else {
        pal = { ...kf[kf.length - 1] };
        for (let i = 0; i < kf.length - 1; i++) {
            const hi = kf[i];
            const lo = kf[i + 1];
            if (alt <= hi.alt && alt >= lo.alt) {
                const t = (hi.alt - alt) / (hi.alt - lo.alt);
                pal = {
                    top: lerpHex(hi.top, lo.top, t),
                    mid: lerpHex(hi.mid, lo.mid, t),
                    bot: lerpHex(hi.bot, lo.bot, t),
                    star: lerp(hi.star, lo.star, t),
                };
                break;
            }
        }
    }

    const W = getTimeWeights(alt);

    // Rougeoiement dû au trajet optique (masse d'air), indépendant des poussières
    if (warmthFactor > 0) {
        const warm = warmthFactor * W.dusk;
        pal.mid = lerpHex(pal.mid, "#c2410c", warm * 0.15);
        pal.bot = lerpHex(pal.bot, "#f59e0b", warm * 0.12);
    }

    if (weather) {
        const cloudCover = weather.cloudCoverPct ?? DEFAULT_ATMOSPHERE.cloudCoverPct;
        const code = weather.conditionCode ?? 800;
        const dust = weather.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3;
        const aod = weather.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
        const isRain = (code >= 500 && code < 600) || (code >= 300 && code < 400) || (weather.precipitationMm ?? 0) >= RAIN_MIN_MMH;
        const isStorm = code >= 200 && code < 300;

        // 1. Ciel nuageux / pluie : fondus continus (jour pleinement, crépuscule à 60 %, nuit non concernée)
        const precipW = W.day + W.dusk * 0.6;
        if (isStorm) {
            pal.top = lerpHex(pal.top, "#1e293b", 0.85 * precipW);
            pal.mid = lerpHex(pal.mid, "#334155", 0.85 * precipW);
            pal.bot = lerpHex(pal.bot, "#475569", 0.80 * precipW);
        } else if (isRain) {
            pal.top = lerpHex(pal.top, "#334155", 0.75 * precipW);
            pal.mid = lerpHex(pal.mid, "#475569", 0.75 * precipW);
            pal.bot = lerpHex(pal.bot, "#64748b", 0.70 * precipW);
        } else {
            // Ciel couvert : ardoise argentée / nacre
            const overcastFactor = clamp01((cloudCover - 15) / 75) * W.day;
            pal.top = lerpHex(pal.top, "#475569", overcastFactor * 0.85);
            pal.mid = lerpHex(pal.mid, "#64748b", overcastFactor * 0.80);
            pal.bot = lerpHex(pal.bot, "#cbd5e1", overcastFactor * 0.75);
        }

        // Crépuscule : les nuages captent les teintes pourpres et ambrées
        const duskCloud = Math.min(0.65, cloudCover / 100) * smoothstep(10, 40, cloudCover) * W.dusk;
        if (duskCloud > 0) {
            pal.top = lerpHex(pal.top, "#1e1b4b", duskCloud);
            pal.mid = lerpHex(pal.mid, "#701a75", duskCloud);
            pal.bot = lerpHex(pal.bot, "#c2410c", duskCloud);
        }

        // Nuit : ciel couvert plus sombre
        const nightCloud = Math.min(0.55, cloudCover / 100) * smoothstep(15, 45, cloudCover) * W.night;
        if (nightCloud > 0) {
            pal.top = lerpHex(pal.top, "#090d16", nightCloud);
            pal.mid = lerpHex(pal.mid, "#0f172a", nightCloud);
            pal.bot = lerpHex(pal.bot, "#1e293b", nightCloud);
        }

        // 2. Brume saharienne & Harmattan (poussières et aérosols uniquement)
        const dustFactor = Math.min(1.0, Math.max(0, (dust - 25) / 80) + Math.max(0, (aod - 0.25) * 1.5));
        if (dustFactor > 0.05) {
            const dayHaze = Math.min(0.55, dustFactor * 0.6) * W.day;
            if (dayHaze > 0) {
                pal.mid = lerpHex(pal.mid, "#b45309", dayHaze * 0.35);
                pal.bot = lerpHex(pal.bot, "#fde68a", dayHaze * 0.65);
            }
            const sunsetHaze = Math.min(0.7, dustFactor * 0.75) * W.dusk;
            if (sunsetHaze > 0) {
                pal.mid = lerpHex(pal.mid, "#c2410c", sunsetHaze);
                pal.bot = lerpHex(pal.bot, "#f59e0b", sunsetHaze);
            }
        }
    }

    return pal;
}

// ───────────────────────── Paysage : couleurs d'origine ─────────────────────────
const LANDSCAPE: Array<[string, string]> = [
    ["#fbd7b2", "#0B131E"], // dunes du premier plan
    ["#eebe8b", "#132132"], // collines lointaines
    ["#b9864f", "#1A2D42"], // collines proches, minarets lointains
    ["#ad6e2e", "#0E1825"], // sol
    ["#a36325", "#080E17"], // ombres du sol

    // bg3 (oasis & dunes désertiques) : dunes et sables
    ["#f1c774", "#0E1825"],
    ["#f4c764", "#132132"],
    ["#e8b25d", "#1A2D42"],
    ["#e4ae57", "#1A2D42"],
    ["#eed89e", "#101B2B"],
    ["#ddc997", "#1D222A"],
    ["#c29676", "#201D21"],
    // bg3 : rochers et terrain désertique
    ["#86705c", "#1C1F24"],
    ["#91624c", "#1E1A1E"],
    ["#b99a7e", "#25282F"],
    ["#964f35", "#1F1718"],
    ["#a99fa1", "#22252C"],
    ["#949ea2", "#1F2329"],
    ["#93817a", "#202126"],
    ["#7e5738", "#1A1715"],
    ["#9d5b0f", "#1B1710"],
    ["#76450f", "#17140E"],
    ["#ab6306", "#1C180E"],
    ["#bbb1a8", "#23262D"],
    ["#d1c7b6", "#262A32"],

    // bg4 (caravane & dunes sahariennes)
    ["#ffe7c7", "#1E293B"], // crêtes lumineuses des dunes
    ["#f7d5a4", "#172033"], // dunes éclairées
    ["#e8c47c", "#131B2E"], // dunes intermédiaires
    ["#d8b76c", "#0F172A"], // dunes d'arrière-plan & palmiers dorés
    ["#c19356", "#0C1322"], // avant-plan & base des dunes
    ["#ad7e45", "#080E1A"], // silhouettes de palmiers & dunes profondes
    ["#dbccaf", "#060A14"], // ombres du sable & traces
];

const ACCENTS: Array<[string, string]> = [
    ["#088575", "#0D4F49"], // minaret / dôme vert
    ["#098375", "#0B4A45"],
    ["#045963", "#0B2F38"], // portes
    ["#026666", "#0A3A3A"],
    ["#004649", "#03282B"], // toits et rayures des bâtiments
    ["#cae3e1", "#26414A"], // bande claire du minaret
    ["#ffcf00", "#FBBF24"], // lune
    ["#fdb63d", "#A77A24"], // or des bâtiments : atténué la nuit
    ["#f5aa2e", "#8A5A14"],
    ["#ffbf00", "#F59E0B"],

    // bg3 : eau de l'oasis (lagon le jour, sarcelle profond la nuit)
    ["#a6d5d4", "#0D333D"],
    // bg3 : palmiers, cactées et végétation de l'oasis
    ["#284e19", "#0B1F13"],
    ["#505919", "#112615"],
    ["#2d6424", "#0D2417"],
    ["#2b551e", "#0C2114"],
    ["#214b1c", "#091A10"],
    ["#1d3a14", "#08170E"],
    ["#6a7933", "#142918"],
    ["#59652a", "#122516"],
    ["#285422", "#0A1F13"],
    ["#2f5b1d", "#0B2215"],
    ["#6fb03e", "#17361F"],
    ["#305f21", "#0B2115"],
    ["#375121", "#0D2416"],
    ["#4e5925", "#102315"],
    ["#5e4c13", "#161912"],
];

// Murs blancs des bâtiments (les étoiles sont aussi #fff : on cible les deux tracés de la façade)
const WALL_DAY = "#ffffff";
const WALL_NIGHT = "#4a5d75";
// Collines abaissées. Chaque variante du SVG a sa propre transformation d'origine ;
// le bas des collines reste sous le sol (dessiné après), seule la hauteur est réduite.
const HILLS_VARIANTS: Array<[string, string]> = [
    // bg1 (dôme blanc + minaret vert) : 0.62 -> 0.45
    ['transform="matrix(1, 0, 0, 0.62, 0, 142.5)"', 'transform="matrix(1, 0, 0, 0.45, 0, 223.2)"'],
    // bg2 : 0.72 -> 0.45
    ['transform="matrix(1, 0, 0, 0.72, 0, 105.4)"', 'transform="matrix(1, 0, 0, 0.45, 0, 209.1)"'],
    // bg3 (oasis & dunes désertiques) : 0.28 -> 0.22 (collines abaissées pour dégager le ciel)
    ['transform="matrix(0.452486, 0, 0, 0.28, 0, 70)"', 'transform="matrix(0.452486, 0, 0, 0.22, 0, 155)"'],
];
// Rectangles blancs (murs) ; les tracés blancs sont triés plus bas : étoiles (STAR_D_RE) ou murs
const WHITE_RECT_RE = /<rect\b[^>]*fill="#fff"[^>]*\/>/g;

const DARK_POINTS: Array<[number, number]> = [
    [6, 0],
    [0, 0.3],
    [-6, 0.65],
    [-12, 0.9],
    [-18, 1],
];

function getDarkMix(alt: number): number {
    const p = DARK_POINTS;
    if (alt >= p[0][0]) return p[0][1];
    if (alt <= p[p.length - 1][0]) return p[p.length - 1][1];
    for (let i = 0; i < p.length - 1; i++) {
        const [a1, v1] = p[i];
        const [a2, v2] = p[i + 1];
        if (alt <= a1 && alt >= a2) {
            return lerp(v1, v2, (a1 - alt) / (a1 - a2));
        }
    }
    return 1;
}

// ───────────────────────── Générateur de couches nuageuses & météo SVG ─────────────────────────
function buildAtmosphericSvgLayers(
    weather: CurrentWeather | null,
    alt: number
): string {
    if (!weather) return "";

    const W = getTimeWeights(alt);

    const cloudCover = weather.cloudCoverPct ?? DEFAULT_ATMOSPHERE.cloudCoverPct;
    const low = weather.cloudCoverLowPct ?? 0;
    const high = weather.cloudCoverHighPct ?? 0;
    const effectiveCloud = Math.max(cloudCover, low, high);
    const aod = weather.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
    const dust = weather.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3;
    const precip = weather.precipitationMm ?? 0;
    const code = weather.conditionCode ?? 800;

    let elements = "";

    // Teintes jour / crépuscule / nuit, interpolées en continu
    const cloudHighlight = mixByWeights(W, "#ffffff", "#fed7aa", "#475569");
    const cloudSunRim = mixByWeights(W, "#ffffff", "#fef08a", "#64748b");
    const cloudMid = mixByWeights(W, "#f1f5f9", "#fdba74", "#334155");
    const cloudBase = mixByWeights(W, "#cbd5e1", "#9a3412", "#0f172a");
    const deckColor = mixByWeights(W, "#e2e8f0", "#c2410c", "#1e293b");
    const deckShade = mixByWeights(W, "#94a3b8", "#7c2d12", "#090d16");

    // 1. Cirrus fins soyeux d'altitude (haute troposphère : y = 15 à 55)
    if (high > 15 || (effectiveCloud >= 12 && effectiveCloud < 55)) {
        const opHigh = Math.min(0.35, Math.max(0.08, ((Math.max(high, effectiveCloud * 0.6) - 8) / 100) * 0.40)).toFixed(2);
        const cirrusColor = mixByWeights(W, "#ffffff", "#fca5a5", "#64748b");

        elements +=
            `<g opacity="${opHigh}">` +
            `<path d="M-50,28 C180,18 420,32 680,24 C940,16 1220,30 1520,20 L1520,44 C1200,52 920,38 680,42 C440,46 180,36 -50,44 Z" fill="${cirrusColor}"/>` +
            `<path d="M120,48 C380,38 680,50 940,44 C1200,38 1380,52 1550,42 L1550,62 C1350,68 1120,58 920,62 C680,66 380,56 120,64 Z" fill="${cirrusColor}" opacity="0.6"/>` +
            `</g>`;
    }

    // 2. Formations de Cumulus volumétriques à morphologie réaliste & étagement paysager
    // - Flanc Ouest (Cluster 1 + satellites fractus) : dès 8%, cumulus humilis asymétrique multicellulaire
    // - Horizon Est (petit cumulus lointain à l'horizon) : dès 15%, profondeur panoramique sans encombrer le ciel
    // - Flanc Est majeur (Cluster 2 au-dessus des dunes/minaret) : dès 28% (Éclaircies / SCT)
    // - Centre / Axe Solaire : uniquement à partir de 52% (BKN / OVC, libère totalement le Soleil à 19% !)
    if (effectiveCloud >= 8) {
        let cumulusElements = "";

        // Dégradés volumétriques pour le relief, l'éclairage zénithal et la translucidité atmosphérique
        elements +=
            `<defs>` +
            `<linearGradient id="wa-cumulus-body" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0%" stop-color="${cloudHighlight}" stop-opacity="0.95"/>` +
            `<stop offset="30%" stop-color="${cloudHighlight}" stop-opacity="0.88"/>` +
            `<stop offset="65%" stop-color="${cloudMid}" stop-opacity="0.65"/>` +
            `<stop offset="90%" stop-color="${cloudBase}" stop-opacity="0.35"/>` +
            `<stop offset="100%" stop-color="${cloudBase}" stop-opacity="0.10"/>` +
            `</linearGradient>` +
            `<linearGradient id="wa-cumulus-crest" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0%" stop-color="${cloudSunRim}" stop-opacity="0.90"/>` +
            `<stop offset="45%" stop-color="${cloudHighlight}" stop-opacity="0.45"/>` +
            `<stop offset="100%" stop-color="${cloudHighlight}" stop-opacity="0.0"/>` +
            `</linearGradient>` +
            `<linearGradient id="wa-cumulus-wisp" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0%" stop-color="${cloudHighlight}" stop-opacity="0.75"/>` +
            `<stop offset="70%" stop-color="${cloudMid}" stop-opacity="0.35"/>` +
            `<stop offset="100%" stop-color="${cloudBase}" stop-opacity="0.08"/>` +
            `</linearGradient>` +
            `</defs>`;

        // --- GROUPE OUEST (Flanc gauche, x ≈ 150 à 420) ---
        // Cumulus Humilis / Mediocris sculpté en Bézier cubiques avec base ondulée et crêtes 3D
        const wFactor = smoothstep(8, 60, effectiveCloud);
        const wOp = (0.12 + wFactor * 0.76).toFixed(2);

        // Sous-couche d'ombrage propre diffus
        const cWestShadow =
            `<path d="M 165,102 C 150,96 142,88 158,80 C 168,70 185,68 198,64 C 215,48 238,42 262,40 C 285,32 315,34 335,46 C 355,42 378,50 390,62 C 408,70 415,84 402,96 C 390,104 365,100 340,98 C 305,96 270,104 235,100 C 205,98 185,104 165,102 Z" ` +
            `fill="${cloudBase}" opacity="${(Number(wOp) * 0.28).toFixed(2)}" transform="translate(2, 4)"/>`;

        // Corps volumétrique multicellulaire (dômes ascendants étagés et base convective ondulée)
        const cWestBody =
            `<path d="M 165,100 ` +
            `C 148,94 142,84 158,76 ` +
            `C 168,66 182,64 196,60 ` +
            `C 210,44 234,36 260,34 ` +
            `C 285,30 312,32 332,44 ` +
            `C 352,40 374,48 386,60 ` +
            `C 404,68 412,82 400,94 ` +
            `C 388,102 364,98 338,96 ` +
            `C 305,94 270,102 235,98 ` +
            `C 205,96 185,102 165,100 Z" ` +
            `fill="url(#wa-cumulus-body)" opacity="${wOp}"/>`;

        // Crêtes ensoleillées supérieures (rehauts de lumière directe sur les dômes)
        const cWestCrest1 =
            `<path d="M 205,55 C 220,40 242,34 265,34 C 288,34 308,42 320,52 C 298,46 272,44 248,46 C 228,48 214,52 205,55 Z" ` +
            `fill="url(#wa-cumulus-crest)" opacity="${(Number(wOp) * 0.85).toFixed(2)}"/>`;

        const cWestCrest2 =
            `<path d="M 315,48 C 330,38 350,42 368,50 C 382,58 392,68 390,75 C 382,66 368,58 350,54 C 335,52 322,50 315,48 Z" ` +
            `fill="url(#wa-cumulus-crest)" opacity="${(Number(wOp) * 0.75).toFixed(2)}"/>`;

        cumulusElements += `<g id="wa-cumulus-west">${cWestShadow}${cWestBody}${cWestCrest1}${cWestCrest2}</g>`;

        // Satellites fractus ouest (lambeaux vaporeux naturels pour la profondeur)
        if (effectiveCloud >= 14) {
            const f1Op = (0.08 + smoothstep(14, 65, effectiveCloud) * 0.52).toFixed(2);
            cumulusElements +=
                `<path d="M 420,108 C 412,102 422,96 438,94 C 454,92 470,96 476,104 C 468,110 452,108 438,107 C 428,109 422,110 420,108 Z" ` +
                `fill="url(#wa-cumulus-wisp)" opacity="${f1Op}"/>`;
        }
        if (effectiveCloud >= 18) {
            const f2Op = (0.06 + smoothstep(18, 70, effectiveCloud) * 0.45).toFixed(2);
            cumulusElements +=
                `<path d="M 125,86 C 118,80 128,74 140,73 C 152,72 162,77 165,83 C 156,88 145,86 135,86 C 128,88 126,88 125,86 Z" ` +
                `fill="url(#wa-cumulus-wisp)" opacity="${f2Op}"/>`;
        }

        // --- HORIZON EST (Flanc droit, x ≈ 1080 à 1220, au ras de l'horizon y ≈ 118-132) ---
        // Petit cumulus humilis lointain pour l'équilibre panoramique
        if (effectiveCloud >= 15) {
            const eastHozOp = (0.08 + smoothstep(15, 70, effectiveCloud) * 0.50).toFixed(2);
            cumulusElements +=
                `<g id="wa-cumulus-east-horizon">` +
                `<path d="M 1090,126 C 1082,120 1095,114 1115,112 C 1135,108 1160,110 1180,116 C 1198,122 1205,128 1196,134 C 1175,137 1145,133 1125,134 C 1105,135 1095,130 1090,126 Z" ` +
                `fill="url(#wa-cumulus-wisp)" opacity="${eastHozOp}"/>` +
                `</g>`;
        }

        // --- CLUSTER EST MAJEUR (Au-dessus du minaret, x ≈ 980 à 1260) ---
        // Apparaît uniquement à partir de 28% (Éclaircies / SCT)
        if (effectiveCloud >= 28) {
            const eFactor = smoothstep(28, 75, effectiveCloud);
            const eOp = (0.14 + eFactor * 0.68).toFixed(2);

            const cEastShadow =
                `<path d="M 995,98 C 980,90 975,80 992,72 C 1005,62 1022,60 1040,54 C 1060,40 1088,36 1115,38 C 1142,34 1170,40 1190,52 C 1210,50 1230,60 1238,74 C 1250,86 1242,98 1222,102 C 1190,105 1155,98 1120,100 C 1080,102 1040,104 995,98 Z" ` +
                `fill="${cloudBase}" opacity="${(Number(eOp) * 0.28).toFixed(2)}" transform="translate(2, 4)"/>`;

            const cEastBody =
                `<path d="M 995,96 ` +
                `C 980,88 975,78 992,70 ` +
                `C 1005,60 1022,58 1040,52 ` +
                `C 1060,38 1088,34 1115,36 ` +
                `C 1142,32 1170,38 1190,50 ` +
                `C 1210,48 1230,58 1238,72 ` +
                `C 1250,84 1242,96 1222,100 ` +
                `C 1190,103 1155,96 1120,98 ` +
                `C 1080,100 1040,102 995,96 Z" ` +
                `fill="url(#wa-cumulus-body)" opacity="${eOp}"/>`;

            const cEastCrest =
                `<path d="M 1065,50 C 1085,38 1110,36 1135,38 C 1158,40 1178,48 1188,56 C 1168,48 1140,46 1115,48 C 1092,50 1076,52 1065,50 Z" ` +
                `fill="url(#wa-cumulus-crest)" opacity="${(Number(eOp) * 0.80).toFixed(2)}"/>`;

            cumulusElements += `<g id="wa-cumulus-east">${cEastShadow}${cEastBody}${cEastCrest}</g>`;
        }

        // --- CLUSTER MID-GROUND (Centre-droit bas, x ≈ 470 à 640) ---
        // Apparaît dès 38% pour densifier le ciel en transition vers BKN
        if (effectiveCloud >= 38) {
            const mFactor = smoothstep(38, 80, effectiveCloud);
            const mOp = (0.12 + mFactor * 0.65).toFixed(2);
            cumulusElements +=
                `<path d="M 480,118 C 470,110 482,102 498,98 C 515,92 535,88 555,90 C 575,88 595,94 608,102 C 622,110 618,120 605,124 C 585,127 560,123 535,124 C 510,125 490,124 480,118 Z" ` +
                `fill="url(#wa-cumulus-body)" opacity="${mOp}"/>`;
        }

        // --- CLUSTER CENTRAL / DEVANT LE SOLEIL (x ≈ 620 à 880) ---
        // Actif UNIQUEMENT à partir de 52% (Ciel très nuageux / Broken)
        // À 19% (FEW), ce bloc n'existe PAS : le Soleil au zénith est 100% rayonnant !
        if (effectiveCloud >= 52) {
            const cFactor = smoothstep(52, 85, effectiveCloud);
            const cOp = (0.18 + cFactor * 0.65).toFixed(2);

            const cCenterShadow =
                `<path d="M 630,95 C 615,86 612,74 632,64 C 648,52 670,48 695,44 C 720,30 755,28 785,32 C 815,30 842,40 858,54 C 875,62 882,78 868,90 C 850,98 815,94 775,96 C 735,98 685,100 630,95 Z" ` +
                `fill="${cloudBase}" opacity="${(Number(cOp) * 0.28).toFixed(2)}" transform="translate(2, 4)"/>`;

            const cCenterBody =
                `<path d="M 630,93 ` +
                `C 615,84 612,72 632,62 ` +
                `C 648,50 670,46 695,42 ` +
                `C 720,28 755,26 785,30 ` +
                `C 815,28 842,38 858,52 ` +
                `C 875,60 882,76 868,88 ` +
                `C 850,96 815,92 775,94 ` +
                `C 735,96 685,98 630,93 Z" ` +
                `fill="url(#wa-cumulus-body)" opacity="${cOp}"/>`;

            const cCenterCrest =
                `<path d="M 725,40 C 745,28 775,28 805,32 C 825,36 845,44 855,52 C 835,44 805,42 775,44 C 750,46 735,46 725,40 Z" ` +
                `fill="url(#wa-cumulus-crest)" opacity="${(Number(cOp) * 0.85).toFixed(2)}"/>`;

            cumulusElements += `<g id="wa-cumulus-center">${cCenterShadow}${cCenterBody}${cCenterCrest}</g>`;
        }

        elements += `<g id="wa-cumulus">${cumulusElements}</g>`;
    }

    // 3. Couverture stratocumulus continue (effectiveCloud >= 50)
    if (effectiveCloud >= 50) {
        const deckFactor = Math.min(1.0, (effectiveCloud - 45) / 55);
        const deckOp1 = (0.35 + deckFactor * 0.40).toFixed(2);
        const deckOp2 = (0.25 + deckFactor * 0.35).toFixed(2);

        elements +=
            `<g id="wa-overcast-deck">` +
            `<path d="M-50,65 C 220,38 480,58 750,48 C 1020,38 1280,54 1520,48 L 1520,118 C 1200,132 850,112 550,120 C 280,126 80,116 -50,122 Z" fill="${deckColor}" opacity="${deckOp1}"/>` +
            `<path d="M-50,110 C 280,88 620,112 900,98 C 1180,86 1380,108 1520,102 L 1520,165 C 1120,180 720,160 420,172 C 180,180 50,165 -50,170 Z" fill="${deckShade}" opacity="${deckOp2}"/>` +
            `</g>`;
    }

    // 4. Voile d'aérosols sahariens / Harmattan à l'horizon
    if (dust > 25 || aod > 0.25) {
        // Nuit : brume très sombre et atténuée (un voile orange vif la nuit n'aurait aucun sens)
        const hazeColor = mixByWeights(W, "#fef3c7", "#fdba74", "#33261c");
        const hazeNightDamp = 1 - 0.6 * W.night;
        const hazeIntensity = (Math.min(0.55, Math.max(0.15, ((dust - 20) / 120) + ((aod - 0.2) * 0.8))) * hazeNightDamp).toFixed(2);
        elements +=
            `<defs><linearGradient id="wa-harmattan-haze" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${hazeColor}" stop-opacity="0"/>` +
            `<stop offset="0.6" stop-color="${hazeColor}" stop-opacity="${hazeIntensity}"/>` +
            `<stop offset="1" stop-color="${hazeColor}" stop-opacity="${hazeIntensity}"/>` +
            `</linearGradient></defs>` +
            `<rect x="0" y="80" width="1470" height="360" fill="url(#wa-harmattan-haze)"/>`;
    }

    // 5. Précipitations réelles (pluie, averses, orage)
    const isRain =
        precip >= RAIN_MIN_MMH ||
        (code >= 200 && code < 600) ||
        ((weather.precipitationProbabilityPct ?? 0) >= 75 && effectiveCloud > 50);

    if (isRain) {
        const intensity = Math.min(1.0, Math.max(0.25, precip > 0 ? precip / 2.5 : 0.35));
        const rainColor = mixByWeights(W, "#e2e8f0", "#e2e8f0", "#94a3b8");
        const mistColor = mixByWeights(W, "#94a3b8", "#94a3b8", "#0f172a");
        const windTilt = Math.min(24, Math.max(8, (weather.windKph ?? 15) * 0.65));
        const rainOp = (0.28 + intensity * 0.28).toFixed(2);

        // Voile de brume de pluie à l'horizon
        elements +=
            `<defs><linearGradient id="wa-rain-mist" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${mistColor}" stop-opacity="0"/>` +
            `<stop offset="0.6" stop-color="${mistColor}" stop-opacity="${(0.15 + intensity * 0.2).toFixed(2)}"/>` +
            `<stop offset="1" stop-color="${mistColor}" stop-opacity="${(0.25 + intensity * 0.25).toFixed(2)}"/>` +
            `</linearGradient></defs>` +
            `<rect x="0" y="140" width="1470" height="340" fill="url(#wa-rain-mist)"/>`;

        // Traits de pluie inclinés selon la dynamique du vent
        const drops = [
            [35, 30, 48], [85, 75, 55], [145, 45, 50], [210, 85, 52], [275, 40, 48],
            [340, 95, 58], [405, 50, 46], [470, 80, 54], [535, 40, 50], [600, 100, 56],
            [665, 55, 48], [730, 85, 52], [795, 45, 46], [860, 95, 55], [925, 60, 50],
            [990, 90, 54], [1055, 50, 48], [1120, 105, 58], [1185, 65, 50], [1250, 85, 52],
            [1315, 45, 48], [1380, 95, 56], [1435, 55, 50],
            // Deuxième nappe
            [65, 110, 42], [180, 135, 46], [305, 120, 44], [435, 140, 48], [565, 125, 42],
            [695, 145, 50], [825, 115, 44], [955, 135, 46], [1085, 125, 42], [1215, 145, 48],
            [1345, 120, 44], [1410, 130, 46]
        ];

        let rainPaths = "";
        for (const [x, y, len] of drops) {
            const x2 = x - windTilt;
            const y2 = y + len;
            rainPaths += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}"/>`;
        }

        elements +=
            `<g stroke="${rainColor}" stroke-width="${intensity > 0.6 ? '1.6' : '1.2'}" opacity="${rainOp}" stroke-linecap="round">` +
            rainPaths +
            `</g>`;
    }

    // 6. Brouillard / Brume épaisse (code 741, 701 ou visibilité < 3000m)
    if (code === 741 || code === 701 || (weather.visibilityM ?? DEFAULT_ATMOSPHERE.visibilityM) < 3000) {
        const fogColor = mixByWeights(W, "#f1f5f9", "#f1f5f9", "#1e293b");
        elements +=
            `<defs><linearGradient id="wa-fog-bank" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${fogColor}" stop-opacity="0"/>` +
            `<stop offset="0.5" stop-color="${fogColor}" stop-opacity="0.45"/>` +
            `<stop offset="1" stop-color="${fogColor}" stop-opacity="0.65"/>` +
            `</linearGradient></defs>` +
            `<rect x="0" y="100" width="1470" height="340" fill="url(#wa-fog-bank)"/>`;
    }

    return elements;
}

// ───────────────────────── Recoloration du SVG ─────────────────────────
const SKY_RECT_RE =
    /<rect\b(?=[^>]*\bwidth="1470")(?=[^>]*\bheight="500")(?=[^>]*fill="#fbd7b2")[^>]*\/>/i;
const COLOR_RE =
    /#(?:fbd7b2|eebe8b|b9864f|ad6e2e|a36325|088575|098375|045963|026666|ffcf00|fdb63d|f5aa2e|ffbf00|004649|cae3e1|f1c774|f4c764|e8b25d|e4ae57|eed89e|ddc997|c29676|86705c|91624c|b99a7e|964f35|a99fa1|949ea2|93817a|7e5738|9d5b0f|76450f|ab6306|bbb1a8|d1c7b6|a6d5d4|284e19|505919|2d6424|2b551e|214b1c|1d3a14|6a7933|59652a|285422|2f5b1d|6fb03e|305f21|375121|4e5925|5e4c13|ffe7c7|f7d5a4|e8c47c|d8b76c|c19356|ad7e45|dbccaf)\b/gi;
const PATH_RE = /<path\b[^>]*\/>/g;
const STAR_D_RE =
    /\bd="M-?[\d.]+,-?[\d.]+c(?:0,(?:\.52|1\.4|1\.16)|\.23-\.05|\.38-\.08)/;

function recolor(
    xml: string,
    sky: SkyPalette,
    darkMix: number,
    weather: CurrentWeather | null,
    alt: number,
    bodiesSvg: string
): string {
    // 1. Fond de ciel : rectangle plein -> dégradé + couches atmosphériques dynamiques
    const atmosphericSvg = buildAtmosphericSvgLayers(weather, alt);

    const gradient =
        `<defs><linearGradient id="wa-sky" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0" stop-color="${sky.top}"/>` +
        `<stop offset="0.5" stop-color="${sky.mid}"/>` +
        `<stop offset="0.75" stop-color="${sky.bot}"/>` +
        `<stop offset="1" stop-color="${sky.bot}"/>` +
        `</linearGradient></defs>` +
        `<rect x="0" y="0" width="1470" height="500" fill="url(#wa-sky)"/>` +
        bodiesSvg +      // Soleil / Lune / trajectoires : derrière les nuages et les collines
        atmosphericSvg;

    let out = xml.replace(SKY_RECT_RE, gradient);

    // Collines plus basses : plus de ciel visible pour le Soleil et la Lune
    for (const [orig, next] of HILLS_VARIANTS) {
        if (out.includes(orig)) {
            out = out.replace(orig, next);
            break;
        }
    }

    // 2. Paysage et accents : couleurs d'origine, assombries selon le soleil,
    //    adoucies par l'éclairage diffus (ciel couvert) — fondu continu autour du coucher
    const cloudTotal = weather?.cloudCoverPct ?? DEFAULT_ATMOSPHERE.cloudCoverPct;
    const diffuseSandTint = "#d4bfa8";
    const overcastDampen =
        Math.max(0, Math.min(0.22, ((cloudTotal - 45) / 55) * 0.22)) * smoothstep(NIGHT_ALT, 2, alt);

    const map: Record<string, string> = {};
    for (const [day, night] of LANDSCAPE) {
        let base = lerpHex(day, night, darkMix);
        if (overcastDampen > 0) {
            base = lerpHex(base, diffuseSandTint, overcastDampen);
        }
        map[day] = base;
    }
    for (const [day, night] of ACCENTS) map[day] = lerpHex(day, night, darkMix);
    out = out.replace(COLOR_RE, (m) => map[m.toLowerCase()] ?? m);

    // Éléments blancs : façades des bâtiments (assombries la nuit), et élimination des anciennes étoiles statiques
    // (les vraies étoiles astronomiques en temps réel sont désormais générées dynamiquement dans bodiesSvg)
    const wallColor = lerpHex(WALL_DAY, WALL_NIGHT, darkMix);

    out = out.replace(PATH_RE, (el) => {
        if (!el.includes('fill="#fff"')) return el;
        if (STAR_D_RE.test(el)) {
            return ''; // Supprime définitivement les anciennes étoiles statiques dessinées dans le SVG d'origine
        }
        return el.replace('fill="#fff"', `fill="${wallColor}"`);
    });
    out = out.replace(WHITE_RECT_RE, (el) => el.replace('fill="#fff"', `fill="${wallColor}"`));
    return out;
}

export function computeDynamicBannerState(
    lightXml: string,
    now: Date,
    lat?: number,
    lon?: number,
    weather?: CurrentWeather | null,
    testAltitude?: number | null,
    sunrise?: Date | null,
    sunset?: Date | null
) {
    let altitude: number;
    if (testAltitude !== null && testAltitude !== undefined) {
        altitude = testAltitude;
    } else if (lat !== undefined && lon !== undefined) {
        altitude = getApparentAltitude(
            getSunAltitude(now, lat, lon),
            weather?.surfacePressureHpa ?? DEFAULT_ATMOSPHERE.pressureHpa,
            weather?.tempC ?? DEFAULT_ATMOSPHERE.tempC
        );
    } else {
        altitude = altitudeFromSunTimes(now, sunrise, sunset);
    }

    const altKey = Math.round(altitude * 4) / 4;

    const extinction = calculateAtmosphericExtinction(
        altKey,
        weather?.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
        weather?.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3
    );

    const sky = getSkyPalette(altKey, weather, extinction.sunsetWarmthFactor);
    let darkMix = getDarkMix(altKey);
    const night = altKey <= NIGHT_ALT;

    if (altKey < 0 && lat !== undefined && lon !== undefined) {
        try {
            const obs = new Astronomy.Observer(lat, lon, 0);
            const mEq = Astronomy.Equator(Astronomy.Body.Moon, now, obs, true, true);
            const mHor = Astronomy.Horizon(now, obs, mEq.ra, mEq.dec, "normal");
            const moonView = getMoonView(now, lat, lon);
            if (mHor.altitude > 0 && moonView.fraction > 0.5) {
                const moonClarity =
                    (moonView.fraction - 0.5) *
                    0.25 *
                    Math.sin(mHor.altitude * (Math.PI / 180));
                const moonWeight = clamp01(-altKey / 6);
                darkMix = Math.max(0, darkMix - moonClarity * darkMix * moonWeight);
            }
        } catch { }
    }

    let phase: BannerCyclePhase;
    let textPrimary: string;
    let textSecondary: string;

    if (altKey >= DAY_ALT) {
        phase = "day";
        textPrimary = "#F2E7D2";
        textSecondary = "#F8E8AC";
    } else if (altKey > NIGHT_ALT) {
        phase = "twilight";
        textPrimary = "#FFF7ED";
        textSecondary = "#F8E8AC";
    } else {
        phase = "night";
        textPrimary = "#F2E7D2";
        textSecondary = "#CFAE68";
    }

    let bodiesSvg = "";
    const effLat = lat !== undefined ? lat : 14.7167; // Dakar par défaut si coordonnées en cours de chargement
    const effLon = lon !== undefined ? lon : -17.4677;
    try {
        bodiesSvg = buildSkyBodiesSvg(computeSkyBodies(now, effLat, effLon), {
            sunAlt: altKey,
            cloudCoverPct: weather?.cloudCoverPct ?? DEFAULT_ATMOSPHERE.cloudCoverPct,
            warmth: extinction.sunsetWarmthFactor,
        });
    } catch { }

    return {
        xml: recolor(lightXml, sky, darkMix, weather ?? null, altKey, bodiesSvg),
        isNight: night,
        skyTop: sky.top,
        cycleTheme: {
            phase,
            textPrimary,
            textSecondary,
            isNight: night,
        },
    };
}

// ───────────────────────── Composant ─────────────────────────
export default function DynamicBanner({
    lightXml,
    lat,
    lon,
    sunrise,
    sunset,
    testAltitude = null,
    weather: propWeather,
    fit = "bottom",
    style,
    children,
}: Props) {
    const [now, setNow] = useState(() => new Date());
    const [cachedWeather, setCachedWeather] = useState<CurrentWeather | null>(null);

    // Horloge temps réel (rafraîchissement chaque minute)
    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 60_000);
        return () => clearInterval(id);
    }, []);

    // Chargement automatique du cache météo si non passé par les props
    useEffect(() => {
        if (propWeather) return;
        AsyncStorage.getItem("WALASR_WEATHER_CACHE")
            .then((raw) => {
                if (raw) {
                    try {
                        const parsed = JSON.parse(raw);
                        // Ignorer un cache périmé (> 6 h) ou sans horodatage
                        if (parsed?.fetchedAt && Date.now() - parsed.fetchedAt < 6 * 3600 * 1000) {
                            setCachedWeather(parsed);
                        }
                    } catch { }
                }
            })
            .catch(() => { });
    }, [propWeather]);

    const activeWeather = propWeather ?? cachedWeather;

    const { xml, isNight, skyTop, cycleTheme } = useMemo(() => {
        return computeDynamicBannerState(lightXml, now, lat, lon, activeWeather, testAltitude, sunrise, sunset);
    }, [lightXml, now, lat, lon, activeWeather, testAltitude, sunrise?.getTime(), sunset?.getTime()]);

    return (
        <View
            style={[
                styles.container,
                fit === "bottom" && { backgroundColor: skyTop },
                style,
            ]}
        >
            <View style={StyleSheet.absoluteFill}>
                <SvgXml
                    xml={xml}
                    width="100%"
                    height="100%"
                    preserveAspectRatio={fit === "bottom" ? "xMidYMax meet" : "xMidYMid slice"}
                />
            </View>

            {typeof children === "function" ? children(isNight, cycleTheme) : children}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        overflow: "hidden",
    },
});
