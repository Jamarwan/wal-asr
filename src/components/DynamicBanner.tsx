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
    const cloudHighlight = mixByWeights(W, "#ffffff", "#fed7aa", "#334155");
    const cloudBase = mixByWeights(W, "#cbd5e1", "#9a3412", "#0f172a");
    const deckColor = mixByWeights(W, "#e2e8f0", "#c2410c", "#1e293b");
    const deckShade = mixByWeights(W, "#94a3b8", "#7c2d12", "#090d16");

    // 1. Cirrus fins d'altitude (haut du ciel : y = 15 à 60)
    if (high > 15 || effectiveCloud >= 20) {
        const opHigh = Math.min(0.55, Math.max(0.18, (Math.max(high, effectiveCloud * 0.6) / 100) * 0.55)).toFixed(2);
        const cirrusColor = mixByWeights(W, "#ffffff", "#fca5a5", "#64748b");

        elements +=
            `<g opacity="${opHigh}">` +
            `<path d="M-50,30 Q300,18 680,28 T1520,22 L1520,52 Q1100,58 720,44 T-50,46 Z" fill="${cirrusColor}"/>` +
            `<path d="M80,55 Q500,42 900,56 T1550,48 L1550,72 Q1150,80 750,68 T80,70 Z" fill="${cirrusColor}" opacity="0.65"/>` +
            `</g>`;
    }

    // 2. Formations de Cumulus volumétriques (zone visible du ciel : y = 25 à 125)
    if (effectiveCloud >= 18) {
        const cumulusOp = Math.min(0.92, 0.45 + (effectiveCloud / 100) * 0.47).toFixed(2);
        const shadowOp = (Number(cumulusOp) * 0.72).toFixed(2);

        // Cluster 1 (Ciel gauche : x = 90 à 460)
        const c1Base = `<path d="M 120,95 Q 120,68 155,62 Q 180,38 220,38 Q 255,22 300,25 Q 345,18 385,42 Q 430,48 435,78 Q 445,95 410,98 L 140,98 Q 115,98 120,95 Z" fill="${cloudBase}" opacity="${shadowOp}" transform="translate(0, 6)"/>`;
        const c1Top = `<path d="M 120,95 Q 120,68 155,62 Q 180,38 220,38 Q 255,22 300,25 Q 345,18 385,42 Q 430,48 435,78 Q 445,95 410,98 L 140,98 Q 115,98 120,95 Z" fill="${cloudHighlight}" opacity="${cumulusOp}"/>`;

        // Cluster 2 (Ciel centre-gauche : x = 510 à 880)
        const c2Base = `<path d="M 540,90 Q 535,65 570,58 Q 595,35 635,32 Q 675,18 720,20 Q 765,14 805,38 Q 850,45 855,72 Q 865,90 830,92 L 560,92 Q 535,92 540,90 Z" fill="${cloudBase}" opacity="${shadowOp}" transform="translate(0, 5)"/>`;
        const c2Top = `<path d="M 540,90 Q 535,65 570,58 Q 595,35 635,32 Q 675,18 720,20 Q 765,14 805,38 Q 850,45 855,72 Q 865,90 830,92 L 560,92 Q 535,92 540,90 Z" fill="${cloudHighlight}" opacity="${cumulusOp}"/>`;

        // Cluster 3 (Ciel droit / au-dessus du minaret : x = 950 à 1380)
        const c3Base = `<path d="M 970,95 Q 965,72 1000,64 Q 1025,42 1065,38 Q 1105,25 1150,28 Q 1195,22 1235,45 Q 1280,52 1285,78 Q 1295,95 1260,98 L 990,98 Q 965,98 970,95 Z" fill="${cloudBase}" opacity="${shadowOp}" transform="translate(0, 5)"/>`;
        const c3Top = `<path d="M 970,95 Q 965,72 1000,64 Q 1025,42 1065,38 Q 1105,25 1150,28 Q 1195,22 1235,45 Q 1280,52 1285,78 Q 1295,95 1260,98 L 990,98 Q 965,98 970,95 Z" fill="${cloudHighlight}" opacity="${cumulusOp}"/>`;

        elements += `<g id="wa-cumulus">${c1Base}${c1Top}${c2Base}${c2Top}${c3Base}${c3Top}</g>`;
    }

    // 3. Couverture stratocumulus continue (effectiveCloud >= 50)
    if (effectiveCloud >= 50) {
        const deckFactor = Math.min(1.0, (effectiveCloud - 45) / 55);
        const deckOp1 = (0.35 + deckFactor * 0.40).toFixed(2);
        const deckOp2 = (0.25 + deckFactor * 0.35).toFixed(2);

        elements +=
            `<g id="wa-overcast-deck">` +
            `<path d="M-50,65 Q 220,38 480,58 T 1020,48 T 1520,60 L 1520,118 Q 1200,132 850,112 T -50,122 Z" fill="${deckColor}" opacity="${deckOp1}"/>` +
            `<path d="M-50,110 Q 280,88 620,112 T 1180,102 T 1520,115 L 1520,165 Q 1120,180 720,160 T -50,170 Z" fill="${deckShade}" opacity="${deckOp2}"/>` +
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
            `<rect x="0" y="80" width="1470" height="200" fill="url(#wa-harmattan-haze)"/>`;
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
            `<rect x="0" y="100" width="1470" height="260" fill="url(#wa-fog-bank)"/>`;
    }

    return elements;
}

// ───────────────────────── Recoloration du SVG ─────────────────────────
const SKY_RECT_RE =
    /<rect\b(?=[^>]*\bwidth="1470")(?=[^>]*\bheight="500")(?=[^>]*fill="#fbd7b2")[^>]*\/>/i;
const COLOR_RE =
    /#(?:fbd7b2|eebe8b|b9864f|ad6e2e|a36325|088575|098375|045963|026666|ffcf00|fdb63d|f5aa2e|ffbf00|004649|cae3e1|f1c774|f4c764|e8b25d|e4ae57|eed89e|ddc997|c29676|86705c|91624c|b99a7e|964f35|a99fa1|949ea2|93817a|7e5738|9d5b0f|76450f|ab6306|bbb1a8|d1c7b6|a6d5d4|284e19|505919|2d6424|2b551e|214b1c|1d3a14|6a7933|59652a|285422|2f5b1d|6fb03e|305f21|375121|4e5925|5e4c13)\b/gi;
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
        `<stop offset="0.78" stop-color="${sky.bot}"/>` +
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

    // Éléments blancs : étoiles (atténuées par les nuages) ou façades des bâtiments (assombries la nuit)
    const wallColor = lerpHex(WALL_DAY, WALL_NIGHT, darkMix);
    const effectiveStar = sky.star * Math.max(0, 1 - cloudTotal / 75);
    const starOp = effectiveStar.toFixed(2);

    out = out.replace(PATH_RE, (el) => {
        if (!el.includes('fill="#fff"')) return el;
        if (STAR_D_RE.test(el)) {
            return effectiveStar < 0.999 ? el.replace('fill="#fff"', `fill="#fff" opacity="${starOp}"`) : el;
        }
        return el.replace('fill="#fff"', `fill="${wallColor}"`);
    });
    out = out.replace(WHITE_RECT_RE, (el) => el.replace('fill="#fff"', `fill="${wallColor}"`));
    return out;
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

    // Hauteur APPARENTE du soleil : hauteur géométrique + réfraction (Bennett) avec la pression / température réelles
    const altitude = useMemo(() => {
        if (testAltitude !== null && testAltitude !== undefined) return testAltitude;

        if (lat !== undefined && lon !== undefined) {
            return getApparentAltitude(
                getSunAltitude(now, lat, lon),
                activeWeather?.surfacePressureHpa ?? DEFAULT_ATMOSPHERE.pressureHpa,
                activeWeather?.tempC ?? DEFAULT_ATMOSPHERE.tempC
            );
        }
        // Repli approximatif (pas de réfraction : l'estimation est déjà grossière)
        return altitudeFromSunTimes(now, sunrise, sunset);
    }, [now, lat, lon, sunrise?.getTime(), sunset?.getTime(), testAltitude, activeWeather?.surfacePressureHpa, activeWeather?.tempC]);

    const altKey = Math.round(altitude * 4) / 4;

    const { xml, isNight, skyTop, cycleTheme } = useMemo(() => {
        // Rougeoiement lié au trajet optique (masse d'air + aérosols)
        const extinction = calculateAtmosphericExtinction(
            altKey,
            activeWeather?.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth,
            activeWeather?.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3
        );

        const sky = getSkyPalette(altKey, activeWeather, extinction.sunsetWarmthFactor);
        let darkMix = getDarkMix(altKey);
        const night = altKey <= NIGHT_ALT;

        // Clarté lunaire : éclaircit le paysage (jamais plus sombre), fondu continu sous l'horizon
        if (altKey < 0 && lat !== undefined && lon !== undefined) {
            try {
                const obs = new Astronomy.Observer(lat, lon, 0);
                const mEq = Astronomy.Equator(Astronomy.Body.Moon, now, obs, true, true);
                const mHor = Astronomy.Horizon(now, obs, mEq.ra, mEq.dec, "normal");
                const mIllum = Astronomy.Illumination(Astronomy.Body.Moon, now);
                if (mHor.altitude > 0 && mIllum.phase_fraction > 0.5) {
                    const moonClarity =
                        (mIllum.phase_fraction - 0.5) *
                        0.25 *
                        Math.sin(mHor.altitude * (Math.PI / 180));
                    const moonWeight = clamp01(-altKey / 6);
                    darkMix = Math.max(0, darkMix - moonClarity * darkMix * moonWeight);
                }
            } catch { }
        }

        // Cycle jour / crépuscules / nuit (mêmes seuils que isNight)
        let phase: BannerCyclePhase;
        let textPrimary: string;
        let textSecondary: string;

        if (altKey >= DAY_ALT) {
            phase = "day";
            textPrimary = "#F2E7D2"; // Crème officiel Wal-Asr
            textSecondary = "#F8E8AC"; // Or éclat zénithal Wal-Asr
        } else if (altKey > NIGHT_ALT) {
            phase = "twilight";
            textPrimary = "#FFF7ED"; // Blanc chaud / crème lumineux
            textSecondary = "#F8E8AC";
        } else {
            phase = "night";
            textPrimary = "#F2E7D2";
            textSecondary = "#CFAE68"; // Or rayonnant officiel Wal-Asr
        }

        // Soleil, Lune (phase + inclinaison) et trajectoires : dépendent de la position
        let bodiesSvg = "";
        if (lat !== undefined && lon !== undefined) {
            try {
                bodiesSvg = buildSkyBodiesSvg(computeSkyBodies(now, lat, lon), {
                    sunAlt: altKey,
                    cloudCoverPct: activeWeather?.cloudCoverPct ?? DEFAULT_ATMOSPHERE.cloudCoverPct,
                    warmth: extinction.sunsetWarmthFactor,
                });
            } catch { }
        }

        return {
            xml: recolor(lightXml, sky, darkMix, activeWeather, altKey, bodiesSvg),
            isNight: night,
            skyTop: sky.top,
            cycleTheme: {
                phase,
                textPrimary,
                textSecondary,
                isNight: night,
            },
        };
    }, [altKey, lightXml, activeWeather, lat, lon, now]);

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
