import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AppState, AppStateStatus, Dimensions, LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
export const DYNAMIC_BANNER_HEIGHT = 150;
const DEFAULT_CONTAINER_RATIO = Math.max(300, SCREEN_WIDTH - 24) / DYNAMIC_BANNER_HEIGHT;
import { SvgXml } from "react-native-svg";
import * as Astronomy from "astronomy-engine";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CurrentWeather, MIN_RAIN_RATE_MMH, STALE_AFTER_MS, isRainingWeather, normalizeCachedWeather } from "../lib/weatherService";
import {
    DEFAULT_ATMOSPHERE,
    getApparentAltitude,
    calculateAtmosphericExtinction,
    computeDustFactor,
    smoothstep,
    getEffectiveCloudCover,
    isMoonUp,
} from "../lib/astronomyPhysics";
import {
    BANNER_DAY_ALTITUDE,
    BANNER_NIGHT_ALTITUDE,
    computeSkyBodies,
    buildSkyBodiesSvg,
    skyTopForViewBox,
    mosqueLayout,
    MOSQUE_LOCAL,
} from "../lib/skyBodies";
import { getMoonView } from "../lib/moonDisplay";
import { DEFAULT_LOCATION } from "../lib/defaultLocation";

export type BannerCyclePhase = "day" | "twilight" | "night";

export interface BannerCycleTheme {
    phase: BannerCyclePhase;
    textPrimary: string;
    textSecondary: string;
    isNight: boolean;
    skyTop: string;
    isSkyDark: boolean;
    logoColor: string;
    /** Variante du logo Wal-Asr à afficher : crème sur fond sombre, bleu pétrole sur fond clair */
    logoVariant: "cream" | "petrol";
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    badgeIcon: string;
}

export function getHexLuminance(hex: string): number {
    try {
        const clean = hex.replace("#", "").trim();
        const r = parseInt(clean.substring(0, 2), 16) / 255;
        const g = parseInt(clean.substring(2, 4), 16) / 255;
        const b = parseInt(clean.substring(4, 6), 16) / 255;
        if (isNaN(r) || isNaN(g) || isNaN(b)) return 0.1;
        const R = r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
        const G = g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
        const B = b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);
        return 0.2126 * R + 0.7152 * G + 0.0722 * B;
    } catch {
        return 0.1;
    }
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

// Seuil unique jour / nuit (fin du crépuscule civil), utilisé partout
const NIGHT_ALT = BANNER_NIGHT_ALTITUDE;
const DAY_ALT = BANNER_DAY_ALTITUDE; // le bord supérieur du disque apparent touche le terrain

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
    { alt: 1, top: "#33639f", mid: "#8fb0d6", bot: "#f6d9a8", star: 0.04 },
    { alt: 0, top: "#2f5a96", mid: "#86a4cc", bot: "#f4c98f", star: 0.1 },
    { alt: -3, top: "#28497f", mid: "#7a8fbd", bot: "#eca98a", star: 0.2 },
    { alt: -6, top: "#1c3463", mid: "#4f5e92", bot: "#b97f8e", star: 0.35 },
    { alt: -12, top: "#070e24", mid: "#0c1736", bot: "#16244a", star: 0.8 },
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
        const cloudCover = getEffectiveCloudCover(weather);
        const code = weather.conditionCode ?? 800;
        const dust = weather.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3;
        const aod = weather.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
        const isRain = isRainingWeather(weather) && !(code >= 200 && code < 300);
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
            // Ciel couvert : voile gris nacré uniforme. Dès ~65 % de nébulosité, le bleu du ciel clair a totalement disparu.
            const overcastFactor = clamp01((cloudCover - 10) / 55) * W.day;
            pal.top = lerpHex(pal.top, "#adb7c3", overcastFactor);
            pal.mid = lerpHex(pal.mid, "#bdc5cf", overcastFactor);
            pal.bot = lerpHex(pal.bot, "#d3d8df", overcastFactor);
        }

        // Crépuscule : les nuages sont éclairés par le Soleil (rose, ambre) ; le fond du ciel reste bleu en haut
        const duskCloud = Math.min(0.5, cloudCover / 100) * smoothstep(10, 40, cloudCover) * W.dusk;
        if (duskCloud > 0) {
            pal.mid = lerpHex(pal.mid, "#c98a9a", duskCloud * 0.35);
            pal.bot = lerpHex(pal.bot, "#f59e5b", duskCloud * 0.50);
        }

        // Nuit : ciel couvert plus sombre
        const nightCloud = Math.min(0.55, cloudCover / 100) * smoothstep(15, 45, cloudCover) * W.night;
        if (nightCloud > 0) {
            pal.top = lerpHex(pal.top, "#090d16", nightCloud);
            pal.mid = lerpHex(pal.mid, "#0f172a", nightCloud);
            pal.bot = lerpHex(pal.bot, "#1e293b", nightCloud);
        }

        // 2. Brume saharienne & Harmattan (poussières, aérosols et visibilité)
        const dustFactor = computeDustFactor(dust, aod, weather.visibilityM ?? DEFAULT_ATMOSPHERE.visibilityM);
        if (dustFactor > 0.05) {
            const dayHaze = Math.min(0.40, dustFactor * 0.5) * W.day;
            if (dayHaze > 0) {
                pal.mid = lerpHex(pal.mid, "#cbd5e1", dayHaze * 0.25);
                pal.bot = lerpHex(pal.bot, "#e0f2fe", dayHaze * 0.45);
            }
            // Plafonné : la brume ambre l'horizon sans brûler tout le ciel
            const sunsetHaze = Math.min(0.35, dustFactor * 0.45) * W.dusk;
            if (sunsetHaze > 0) {
                pal.mid = lerpHex(pal.mid, "#c2410c", sunsetHaze * 0.6);
                pal.bot = lerpHex(pal.bot, "#f59e0b", sunsetHaze);
            }
            const nightHaze = Math.min(0.65, dustFactor * 0.70) * W.night;
            if (nightHaze > 0) {
                pal.top = lerpHex(pal.top, "#14151f", nightHaze * 0.40);
                pal.mid = lerpHex(pal.mid, "#221d24", nightHaze * 0.65);
                pal.bot = lerpHex(pal.bot, "#3d2e20", nightHaze * 0.85);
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

    // bg5 (bannière de l'observatoire de la Kaaba) : façades, toits et lumières
    ["#354266", "#1B2539"],
    ["#1f2e48", "#111A2B"],
    ["#2c3b5d", "#18243A"],
    ["#1b2741", "#0E1728"],
    ["#a57059", "#49342E"],
    ["#c9876b", "#5A3E31"],
    ["#fcd191", "#6C5431"],
    ["#fff6e7", "#526175"],
    ["#f4ebd4", "#4B5B70"],
    ["#f4e2d6", "#405168"],
    ["#fbc772", "#73562B"],
    ["#f5a566", "#65422E"],
    ["#a7daef", "#3C5B6E"],
    ["#a5d8e2", "#355265"],
    ["#88cee0", "#34576B"],
    ["#98d5ed", "#3B6073"],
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
    [0, 0.1],
    [-3, 0.28],
    [-6, 0.55],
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
    alt: number,
    viewBoxY: number = -80
): string {
    if (!weather) return "";

    const W = getTimeWeights(alt);

    const effectiveCloud = getEffectiveCloudCover(weather);
    const low = weather.cloudCoverLowPct ?? 0;
    const mid = weather.cloudCoverMidPct ?? 0;
    const high = weather.cloudCoverHighPct ?? 0;
    const aod = weather.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
    const dust = weather.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3;
    const precip = weather.precipitationRateMmH ?? 0;
    const code = weather.conditionCode ?? 800;

    let elements = "";

    // Teintes jour / crépuscule / nuit, interpolées en continu
    const cloudHighlight = mixByWeights(W, "#ffffff", "#fed7aa", "#475569");
    const cloudSunRim = mixByWeights(W, "#ffffff", "#fef08a", "#64748b");
    const cloudMid = mixByWeights(W, "#f1f5f9", "#f3d6c4", "#334155");
    const cloudBase = mixByWeights(W, "#cbd5e1", "#a58a92", "#0f172a");
    const deckColor = mixByWeights(W, "#e2e8f0", "#dccfd0", "#1e293b");
    const deckShade = mixByWeights(W, "#bcc7d6", "#b3a2aa", "#090d16");

    // 1. Cirrus fins soyeux d'altitude (haute troposphère 7-13 km, ancrés à la crête dynamique du ciel)
    if (high > 15 || (effectiveCloud >= 12 && effectiveCloud < 55)) {
        const opHigh = Math.min(0.35, Math.max(0.08, ((Math.max(high, effectiveCloud * 0.6) - 8) / 100) * 0.40)).toFixed(2);
        const cirrusColor = mixByWeights(W, "#ffffff", "#fca5a5", "#64748b");
        const yC1 = Math.round(viewBoxY + 32);
        const yC2 = Math.round(viewBoxY + 48);

        elements +=
            `<g opacity="${opHigh}">` +
            `<path d="M-50,${yC1} C180,${yC1 - 8} 420,${yC1 + 4} 680,${yC1 - 4} C940,${yC1 - 10} 1220,${yC1 + 2} 1520,${yC1 - 6} L1520,${yC1 + 16} C1200,${yC1 + 24} 920,${yC1 + 10} 680,${yC1 + 14} C440,${yC1 + 18} 180,${yC1 + 8} -50,${yC1 + 16} Z" fill="${cirrusColor}"/>` +
            `<path d="M120,${yC2} C380,${yC2 - 8} 680,${yC2 + 4} 940,${yC2 - 2} C1200,${yC2 - 8} 1380,${yC2 + 4} 1550,${yC2 - 4} L1550,${yC2 + 18} C1350,${yC2 + 24} 1120,${yC2 + 14} 920,${yC2 + 18} C680,${yC2 + 22} 380,${yC2 + 12} 120,${yC2 + 20} Z" fill="${cirrusColor}" opacity="0.6"/>` +
            `</g>`;
    }

    // 2. Altocumulus / Altostratus (étage moyen 2-7 km, tiers supérieur médian)
    // Nappes ondulées de lamelles moutonnées semi-translucides (undulatus / stratiformis)
    if (mid > 15 || (effectiveCloud >= 26 && mid >= 10)) {
        const midFactor = smoothstep(10, 75, mid > 0 ? mid : effectiveCloud * 0.55);
        const opMid = (0.08 + midFactor * 0.40).toFixed(2);
        const altoColor = mixByWeights(W, "#f8fafc", "#fed7aa", "#475569");
        const altoShade = mixByWeights(W, "#e2e8f0", "#ea580c", "#1e293b");
        const yA1 = Math.round(Math.min(30, viewBoxY * 0.45 + 15));
        const yA2 = yA1 + 22;

        elements +=
            `<g id="wa-altocumulus" opacity="${opMid}">` +
            `<path d="M-50,${yA1} C160,${yA1 - 8} 380,${yA1 + 6} 620,${yA1 - 2} C860,${yA1 - 10} 1120,${yA1 + 4} 1360,${yA1 - 4} C1440,${yA1 - 6} 1480,${yA1 - 3} 1520,${yA1 - 4} L1520,${yA1 + 20} C1320,${yA1 + 26} 1080,${yA1 + 16} 840,${yA1 + 22} C600,${yA1 + 28} 360,${yA1 + 18} 140,${yA1 + 24} C40,${yA1 + 27} -20,${yA1 + 25} -50,${yA1 + 23} Z" fill="${altoColor}"/>` +
            `<path d="M-50,${yA2} C180,${yA2 - 6} 420,${yA2 + 6} 680,${yA2 - 2} C940,${yA2 - 10} 1180,${yA2 + 4} 1420,${yA2 - 4} C1480,${yA2 - 6} 1500,${yA2 - 4} 1520,${yA2 - 5} L1520,${yA2 + 22} C1280,${yA2 + 28} 1020,${yA2 + 18} 780,${yA2 + 24} C520,${yA2 + 30} 260,${yA2 + 20} 60,${yA2 + 26} C10,${yA2 + 27} -30,${yA2 + 26} -50,${yA2 + 24} Z" fill="${altoShade}" opacity="0.65"/>` +
            `</g>`;
    }

    // 3. Formations de Cumulus volumétriques à morphologie réaliste & étagement paysager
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

        // --- BANCS DE STRATOCUMULUS BAS EN PERSPECTIVE (Tranches Asr & Coucher, y ≈ 160 à 300) ---
        // Profils aplatis par la perspective atmosphérique, s'activant dès 16% (SCT / BKN)
        if (effectiveCloud >= 16 || low >= 12) {
            const hFactor = smoothstep(12, 70, Math.max(low, effectiveCloud * 0.85));
            const hOp = (0.10 + hFactor * 0.68).toFixed(2);
            const hOpDistant = (0.08 + hFactor * 0.58).toFixed(2);

            // 1. Banc Ouest d'après-midi / Asr (x ≈ 680 à 1080, y ≈ 165-205) : intersecte l'arc solaire descendant
            cumulusElements +=
                `<g id="wa-cumulus-asr-west">` +
                `<path d="M 680,186 C 665,178 690,168 735,165 C 780,162 840,166 895,172 C 950,178 1010,174 1055,182 C 1085,188 1075,198 1040,202 C 980,206 910,200 850,202 C 790,204 720,202 680,186 Z" ` +
                `fill="url(#wa-cumulus-body)" opacity="${hOp}"/>` +
                `<path d="M 750,170 C 800,164 855,168 905,174 C 950,178 1000,176 1030,182 C 990,176 940,174 895,172 C 845,170 790,168 750,170 Z" ` +
                `fill="url(#wa-cumulus-crest)" opacity="${(Number(hOp) * 0.75).toFixed(2)}"/>` +
                `</g>`;

            // 2. Banc lointain d'horizon pré-coucher (x ≈ 820 à 1320, y ≈ 225-275) : masque le Soleil couchant
            if (effectiveCloud >= 24 || low >= 18) {
                cumulusElements +=
                    `<g id="wa-cumulus-sunset-horizon">` +
                    `<path d="M 830,248 C 815,242 845,232 905,230 C 975,226 1065,232 1145,238 C 1225,244 1285,240 1315,248 C 1335,254 1315,264 1275,268 C 1195,272 1105,266 1025,268 C 945,270 870,266 830,248 Z" ` +
                    `fill="url(#wa-cumulus-body)" opacity="${hOpDistant}"/>` +
                    `<path d="M 920,234 C 985,230 1060,234 1130,240 C 1200,244 1260,242 1290,248 C 1250,242 1190,240 1120,238 C 1050,236 980,232 920,234 Z" ` +
                    `fill="url(#wa-cumulus-crest)" opacity="${(Number(hOpDistant) * 0.70).toFixed(2)}"/>` +
                    `</g>`;
            }

            // 3. Banc d'équilibre oriental bas (x ≈ 60 à 460, y ≈ 185-230) : profondeur à l'Est
            cumulusElements +=
                `<g id="wa-cumulus-east-low">` +
                `<path d="M 70,208 C 55,202 85,194 135,190 C 195,186 265,192 335,198 C 405,204 445,202 460,210 C 470,216 450,224 415,228 C 345,232 275,226 205,228 C 135,230 85,226 70,208 Z" ` +
                `fill="url(#wa-cumulus-body)" opacity="${(Number(hOp) * 0.82).toFixed(2)}"/>` +
                `</g>`;
        }

        elements += `<g id="wa-cumulus">${cumulusElements}</g>`;
    }

    // 4. Couverture stratocumulus continue (effectiveCloud >= 50)
    // S'étend désormais de façon continue du zénith jusqu'au ras des collines d'horizon (y = 48 à 318)
    if (effectiveCloud >= 50) {
        const deckFactor = Math.min(1.0, (effectiveCloud - 45) / 55);
        const deckOp1 = (0.35 + deckFactor * 0.40).toFixed(2);
        const deckOp2 = (0.15 + deckFactor * 0.22).toFixed(2);
        const deckOp3 = (0.20 + deckFactor * 0.32).toFixed(2);
        const deckOp4 = (0.10 + deckFactor * 0.18).toFixed(2);

        const zenithDeck = viewBoxY < 48
            ? `<path d="M-50,${viewBoxY - 20} L 1520,${viewBoxY - 20} L 1520,70 C 1280,54 1020,38 750,48 C 480,58 220,38 -50,65 Z" fill="${deckColor}" opacity="${deckOp1}"/>`
            : "";

        // Chaque bande s'estompe en haut ET en bas (dégradé vertical) : aucun bord net dans le ciel
        const fade = (id: string, color: string) =>
            `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${color}" stop-opacity="0"/>` +
            `<stop offset="0.5" stop-color="${color}" stop-opacity="1"/>` +
            `<stop offset="1" stop-color="${color}" stop-opacity="0"/>` +
            `</linearGradient>`;

        elements +=
            `<defs>${fade("wa-deck-light", deckColor)}${fade("wa-deck-shade", deckShade)}</defs>` +
            `<g id="wa-overcast-deck">` +
            zenithDeck +
            `<path d="M-50,65 C 220,38 480,58 750,48 C 1020,38 1280,54 1520,48 L 1520,118 C 1200,132 850,112 550,120 C 280,126 80,116 -50,122 Z" fill="url(#wa-deck-light)" opacity="${deckOp1}"/>` +
            `<path d="M-50,110 C 280,88 620,112 900,98 C 1180,86 1380,108 1520,102 L 1520,165 C 1120,180 720,160 420,172 C 180,180 50,165 -50,170 Z" fill="url(#wa-deck-shade)" opacity="${deckOp2}"/>` +
            `<path d="M-50,158 C 240,140 580,164 880,150 C 1160,138 1360,160 1520,152 L 1520,225 C 1160,238 780,218 460,230 C 200,238 60,225 -50,228 Z" fill="url(#wa-deck-light)" opacity="${deckOp3}"/>` +
            `<path d="M-50,215 C 260,198 620,220 920,208 C 1200,196 1380,218 1520,212 L 1520,310 C 1180,325 820,305 480,318 C 220,326 70,312 -50,316 Z" fill="url(#wa-deck-shade)" opacity="${deckOp4}"/>` +
            `</g>`;
    }

    // 5. Voile d'aérosols (modulé par la visibilité réelle)
    const dustFactor = computeDustFactor(dust, aod, weather.visibilityM);
    if (dustFactor > 0.05) {
        const hazeColor = mixByWeights(W, "#f1f5f9", "#f6dcc8", "#453424");
        const hazeNightDamp = 1 - 0.35 * W.night;
        const hazeIntensity = (Math.min(0.5, 0.12 + dustFactor * 0.40) * hazeNightDamp).toFixed(2);
        elements +=
            `<defs><linearGradient id="wa-harmattan-haze" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${hazeColor}" stop-opacity="0"/>` +
            `<stop offset="0.6" stop-color="${hazeColor}" stop-opacity="${hazeIntensity}"/>` +
            `<stop offset="1" stop-color="${hazeColor}" stop-opacity="${hazeIntensity}"/>` +
            `</linearGradient></defs>` +
            `<rect x="0" y="80" width="1470" height="360" fill="url(#wa-harmattan-haze)"/>`;

        if (W.night > 0.15) {
            const nOp = (Math.min(0.28, dustFactor * 0.30) * W.night).toFixed(2);
            if (parseFloat(nOp) > 0.03) {
                elements +=
                    `<defs><linearGradient id="wa-night-dust-haze" x1="0" y1="0" x2="0" y2="1">` +
                    `<stop offset="0%" stop-color="#b45309" stop-opacity="0"/>` +
                    `<stop offset="50%" stop-color="#92400e" stop-opacity="${(Number(nOp) * 0.5).toFixed(2)}"/>` +
                    `<stop offset="100%" stop-color="#78350f" stop-opacity="${nOp}"/>` +
                    `</linearGradient></defs>` +
                    `<rect x="0" y="160" width="1470" height="280" fill="url(#wa-night-dust-haze)"/>`;
            }
        }
    }

    // 5. Précipitations réelles (pluie fine / bruine, pluie, averses, orage)
    const isDrizzle = code >= 300 && code < 400;
    const isRain = isRainingWeather(weather);

    if (isRain) {
        const isLight = isDrizzle || (precip > 0 && precip < 1.0);
        const intensity = isLight ? 0.35 : Math.min(1.0, Math.max(0.45, precip > 0 ? precip / 2.5 : 0.55));
        const rainColor = mixByWeights(W, isLight ? "#cbd5e1" : "#e2e8f0", isLight ? "#cbd5e1" : "#e2e8f0", "#94a3b8");
        const mistColor = mixByWeights(W, "#94a3b8", "#94a3b8", "#0f172a");
        const windTilt = Math.min(24, Math.max(8, (weather.windKph ?? 15) * 0.65));
        const rainOp = (isLight ? 0.58 : 0.35 + intensity * 0.35).toFixed(2);
        const strokeW = isLight ? "1.25" : (intensity > 0.6 ? "1.7" : "1.35");

        // Voile de brume de pluie à l'horizon
        elements +=
            `<defs><linearGradient id="wa-rain-mist" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${mistColor}" stop-opacity="0"/>` +
            `<stop offset="0.6" stop-color="${mistColor}" stop-opacity="${(isLight ? 0.28 : 0.25 + intensity * 0.25).toFixed(2)}"/>` +
            `<stop offset="1" stop-color="${mistColor}" stop-opacity="${(isLight ? 0.38 : 0.35 + intensity * 0.30).toFixed(2)}"/>` +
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
            const actualLen = isLight ? Math.round(len * 0.85) : len;
            const x2 = x - windTilt * (isLight ? 0.85 : 1.0);
            const y2 = y + actualLen;
            rainPaths += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}"/>`;
        }

        elements +=
            `<g stroke="${rainColor}" stroke-width="${strokeW}" opacity="${rainOp}" stroke-linecap="round">` +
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
    /#(?:fbd7b2|eebe8b|b9864f|ad6e2e|a36325|088575|098375|045963|026666|ffcf00|fdb63d|f5aa2e|ffbf00|004649|cae3e1|f1c774|f4c764|e8b25d|e4ae57|eed89e|ddc997|c29676|86705c|91624c|b99a7e|964f35|a99fa1|949ea2|93817a|7e5738|9d5b0f|76450f|ab6306|bbb1a8|d1c7b6|a6d5d4|284e19|505919|2d6424|2b551e|214b1c|1d3a14|6a7933|59652a|285422|2f5b1d|6fb03e|305f21|375121|4e5925|5e4c13|ffe7c7|f7d5a4|e8c47c|d8b76c|c19356|ad7e45|dbccaf|354266|1f2e48|2c3b5d|1b2741|a57059|c9876b|fcd191|fff6e7|f4ebd4|f4e2d6|fbc772|f5a566|a7daef|a5d8e2|88cee0|98d5ed)\b/gi;
const PATH_RE = /<path\b[^>]*\/>/g;
const STAR_D_RE =
    /\bd="M-?[\d.]+,-?[\d.]+c(?:0,(?:\.52|1\.4|1\.16)|\.23-\.05|\.38-\.08)/;

// Mosquée (bg1) : groupe « wa-mosque » dont la transformation d'origine est matrix(0.5, 0, 0, 0.5, 613, 225)
const MOSQUE_GROUP_RE =
    /(<g\b[^>]*\bid="wa-mosque"[^>]*\btransform="matrix\()([-\d.]+),\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)(\)")/;

/**
 * Place la mosquée selon le lieu : à gauche du coucher le plus méridional (Soleil et Lune),
 * avec une échelle de perspective qui laisse passer le Soleil d'hiver au-dessus du minaret.
 */
function placeMosque(xml: string, lat: number, yTop: number): string {
    return xml.replace(MOSQUE_GROUP_RE, (_m, pre, a, _b, _c, _d, e, _f, post) => {
        const originalRight = parseFloat(a) * MOSQUE_LOCAL.right + parseFloat(e);
        const L = mosqueLayout(lat, originalRight, yTop);
        const sc = L.scale.toFixed(3);
        return `${pre}${sc}, 0, 0, ${sc}, ${L.tx.toFixed(1)}, ${L.ty.toFixed(1)}${post}`;
    });
}

function recolor(
    xml: string,
    sky: SkyPalette,
    darkMix: number,
    weather: CurrentWeather | null,
    alt: number,
    bodiesSvg: string,
    viewBoxY: number = -80,
    viewBoxHeight: number = 580,
    lat: number = DEFAULT_LOCATION.lat
): string {
    // 1. Fond de ciel : rectangle plein -> dégradé + couches atmosphériques dynamiques
    const atmosphericSvg = buildAtmosphericSvgLayers(weather, alt, viewBoxY);

    const gradient =
        `<defs><linearGradient id="wa-sky" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0" stop-color="${sky.top}"/>` +
        `<stop offset="0.5" stop-color="${sky.mid}"/>` +
        `<stop offset="0.75" stop-color="${sky.bot}"/>` +
        `<stop offset="1" stop-color="${sky.bot}"/>` +
        `</linearGradient></defs>` +
        `<rect x="0" y="${viewBoxY - 20}" width="1470" height="${viewBoxHeight + 40}" fill="url(#wa-sky)"/>` +
        `<g id="wa-sky-bodies" data-y-top="${skyTopForViewBox(viewBoxY)}">${bodiesSvg}</g>` +
        // Soleil / Lune / trajectoires : derrière les nuages et les collines
        atmosphericSvg;

    let out = xml.replace(SKY_RECT_RE, gradient);
    out = out.replace(/viewBox="[^"]*"/, `viewBox="0 ${viewBoxY} 1470 ${viewBoxHeight}"`);

    // Neutralisation absolue de tout clipPath interne qui tronquerait la voûte céleste (y < 0)
    out = out.replace(/<clipPath\b[^>]*>[\s\S]*?<\/clipPath>/gi, '');
    out = out.replace(/\s*clip-path="[^"]*"/gi, '');

    // Mosquée placée selon la latitude (à gauche du coucher de Soleil d'hiver)
    out = placeMosque(out, lat, skyTopForViewBox(viewBoxY));

    // Collines plus basses : plus de ciel visible pour le Soleil et la Lune
    for (const [orig, next] of HILLS_VARIANTS) {
        if (out.includes(orig)) {
            out = out.replace(orig, next);
            break;
        }
    }

    // 2. Paysage et accents : couleurs d'origine, assombries selon le soleil,
    //    adoucies par l'éclairage diffus (ciel couvert) — fondu continu autour du coucher
    const cloudTotal = getEffectiveCloudCover(weather);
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
    sunset?: Date | null,
    viewBoxY: number = -80,
    viewBoxHeight: number = 580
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
    const night = altitude <= NIGHT_ALT;

    if (altKey < 0 && lat !== undefined && lon !== undefined) {
        try {
            const obs = new Astronomy.Observer(lat, lon, 0);
            const mEq = Astronomy.Equator(Astronomy.Body.Moon, now, obs, true, true);
            const mHor = Astronomy.Horizon(now, obs, mEq.ra, mEq.dec, "normal");
            const moonView = getMoonView(now, lat, lon);
            if (isMoonUp(mHor.altitude, mEq.dist) && moonView.fraction > 0.5) {
                const moonClarity =
                    (moonView.fraction - 0.5) *
                    0.25 *
                    Math.sin(Math.max(0, mHor.altitude) * (Math.PI / 180));
                const moonWeight = clamp01(-altKey / 6);
                darkMix = Math.max(0, darkMix - moonClarity * darkMix * moonWeight);
            }
        } catch { }
    }

    const skyLuminance = getHexLuminance(sky.top);
    // Fond réellement visible sous le logo (coin haut-gauche) : ciel + voile nuageux continu qui l'éclaircit
    const effCloud = weather ? getEffectiveCloudCover(weather) : 0;
    let logoBg = sky.top;
    if (effCloud >= 50 && altitude >= DAY_ALT) {
        const deckFactor = Math.min(1, (effCloud - 45) / 55);
        logoBg = lerpHex(sky.top, "#e2e8f0", 0.35 + deckFactor * 0.40);
    }
    // Choix par contraste WCAG : on garde la variante la plus lisible (crème #F2E7D2 ou bleu pétrole #00798E)
    const LOGO_CREAM_LUM = getHexLuminance("#F2E7D2");
    const LOGO_PETROL_LUM = getHexLuminance("#00798E");
    const bgLum = getHexLuminance(logoBg);
    const contrastCream = (LOGO_CREAM_LUM + 0.05) / (bgLum + 0.05);
    const contrastPetrol = (bgLum + 0.05) / (LOGO_PETROL_LUM + 0.05);
    const logoVariant: "cream" | "petrol" = contrastPetrol > contrastCream ? "petrol" : "cream";
    const isSkyDark = skyLuminance < 0.45; // True pour ciel bleu azur (#0d47a1), crépuscule, nuit, pluie, etc.

    let phase: BannerCyclePhase;
    let textPrimary: string;
    let textSecondary: string;
    let logoColor: string;
    let badgeBg: string;
    let badgeBorder: string;
    let badgeText: string;
    let badgeIcon: string;

    if (altitude >= DAY_ALT) {
        phase = "day";
        // Ciel diurne (azur, pluie, brume, nuages) : respect strict des couleurs officielles de la charte Wal-Asr
        // Logo et textes illuminés en Crème officiel (#F2E7D2, 01_walasr-logo-cream.svg) avec accents dorés
        textPrimary = "#F2E7D2";
        textSecondary = "#E5C478";
        logoColor = "#F2E7D2";
        badgeBg = "rgba(255, 255, 255, 0.16)";
        badgeBorder = "rgba(229, 196, 120, 0.45)"; // Filet Or Wal-Asr 7-stops
        badgeText = "#F2E7D2";
        badgeIcon = "#E5C478"; // Croissant de lune or lumineux
    } else if (altitude > NIGHT_ALT) {
        phase = "twilight";
        textPrimary = "#FFF7ED"; // Blanc chaud / Crème lumineux au crépuscule
        textSecondary = "#F8E8AC";
        logoColor = "#FFF7ED";
        badgeBg = "rgba(255, 255, 255, 0.16)";
        badgeBorder = "rgba(248, 232, 172, 0.50)";
        badgeText = "#FFF7ED";
        badgeIcon = "#F8E8AC";
    } else {
        phase = "night";
        textPrimary = "#F2E7D2"; // Crème officiel Wal-Asr la nuit
        textSecondary = "#CFAE68";
        logoColor = "#F2E7D2";
        badgeBg = "rgba(207, 174, 104, 0.15)";
        badgeBorder = "rgba(207, 174, 104, 0.42)";
        badgeText = "#F2E7D2";
        badgeIcon = "#CFAE68";
    }

    let bodiesSvg = "";
    const effLat = lat !== undefined ? lat : DEFAULT_LOCATION.lat;
    const effLon = lon !== undefined ? lon : DEFAULT_LOCATION.lon;
    const isBannerRain = isRainingWeather(weather);

    try {
        bodiesSvg = buildSkyBodiesSvg(computeSkyBodies(now, effLat, effLon, skyTopForViewBox(viewBoxY)), {
            sunAlt: altitude,
            cloudCoverPct: getEffectiveCloudCover(weather),
            warmth: extinction.sunsetWarmthFactor,
            isRain: isBannerRain,
            conditionCode: weather?.conditionCode,
            dustUgM3: weather?.dustUgM3,
            aerosolOpticalDepth: weather?.aerosolOpticalDepth,
            visibilityM: weather?.visibilityM,
        });
    } catch { }

    return {
        xml: recolor(lightXml, sky, darkMix, weather ?? null, altKey, bodiesSvg, viewBoxY, viewBoxHeight, effLat),
        isNight: night,
        skyTop: sky.top,
        cycleTheme: {
            phase,
            textPrimary,
            textSecondary,
            isNight: night,
            skyTop: sky.top,
            isSkyDark,
            logoColor,
            logoVariant,
            badgeBg,
            badgeBorder,
            badgeText,
            badgeIcon,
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
    const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);
    const [cachedWeather, setCachedWeather] = useState<CurrentWeather | null>(null);
    const [containerRatio, setContainerRatio] = useState<number>(DEFAULT_CONTAINER_RATIO);

    const handleLayout = useCallback((e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 50 && height > 50) {
            const r = width / height;
            setContainerRatio((prev) => (Math.abs(prev - r) > 0.01 ? r : prev));
        }
    }, []);

    // Keep every banner calculation synchronized with the current second.
    useEffect(() => {
        const subscription = AppState.addEventListener("change", setAppState);
        return () => subscription.remove();
    }, []);

    useEffect(() => {
        if (appState !== "active") return;
        setNow(new Date());
        const id = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(id);
    }, [appState]);

    // Chargement automatique du cache météo si non passé par les props
    useEffect(() => {
        if (propWeather) return;
        AsyncStorage.getItem("WALASR_WEATHER_CACHE")
            .then((raw) => {
                if (!raw) return;
                try {
                    const p = normalizeCachedWeather(JSON.parse(raw));
                    if (!p) return;
                    const fresh = p.fetchedAt !== undefined && Date.now() - p.fetchedAt < STALE_AFTER_MS;
                    const sameSpot =
                        lat === undefined || lon === undefined ||
                        (p.lat !== undefined && p.lon !== undefined &&
                         Math.abs(p.lat - lat) <= 0.25 && Math.abs(p.lon - lon) <= 0.25);
                    if (fresh && sameSpot && !p.isSimulated) setCachedWeather(p);
                } catch { }
            })
            .catch(() => { });
    }, [propWeather, lat, lon]);

    const rawActive = propWeather ?? cachedWeather;
    const activeWeather = rawActive && !rawActive.isSimulated ? rawActive : null;

    const { xml, isNight, skyTop, cycleTheme } = useMemo(() => {
        const vh = Math.round(1470 / containerRatio);
        const vy = 500 - vh;
        return computeDynamicBannerState(lightXml, now, lat, lon, activeWeather, testAltitude, sunrise, sunset, vy, vh);
    }, [lightXml, now, lat, lon, activeWeather, testAltitude, sunrise?.getTime(), sunset?.getTime(), containerRatio]);

    return (
        <View
            onLayout={handleLayout}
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
                    preserveAspectRatio="xMidYMax meet"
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
