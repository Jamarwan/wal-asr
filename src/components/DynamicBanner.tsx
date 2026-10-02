import React, { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";
import * as Astronomy from "astronomy-engine";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CurrentWeather } from "../lib/weatherService";
import {
    getApparentAltitude,
    calculateAtmosphericExtinction,
} from "../lib/astronomyPhysics";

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
    testAltitude?: number | null; // TEST : force la hauteur du soleil (en degrés)
    weather?: CurrentWeather | null; // Données météo & atmosphériques en ligne
    fit?: "bottom" | "cover";
    style?: StyleProp<ViewStyle>;
    // Reçoit isNight en 1er paramètre (rétrocompatible), et le thème du cycle jour/crépuscules/nuit en 2nd paramètre
    children?: React.ReactNode | ((isNight: boolean, cycleTheme: BannerCycleTheme) => React.ReactNode);
};

// ───────────────────────── Utilitaires couleur ─────────────────────────
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function parseHex(hex: string): number[] {
    const h = hex.replace("#", "");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function lerpHex(a: string, b: string, t: number): string {
    const pa = parseHex(a);
    const pb = parseHex(b);
    const c = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
    return "#" + c.map((x) => x.toString(16).padStart(2, "0")).join("");
}

// ───────────────────────── Hauteur géométrique du soleil ─────────────────────────
export function getSunAltitude(date: Date, lat: number, lon: number): number {
    try {
        const obs = new Astronomy.Observer(lat, lon, 0);
        const eq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
        // Hauteur géométrique sans réfraction : évite la double réfraction avec getApparentAltitude
        return Astronomy.Horizon(date, obs, eq.ra, eq.dec).altitude;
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

    if (weather) {
        const cloudCover = weather.cloudCoverPct ?? 0;
        const code = weather.conditionCode ?? 800;
        const dust = weather.dustUgM3 ?? 20;
        const aod = weather.aerosolOpticalDepth ?? 0.15;
        const isRain = (code >= 500 && code < 600) || (code >= 300 && code < 400) || (weather.precipitationMm ?? 0) > 0.1;
        const isStorm = code >= 200 && code < 300;

        // 1. Modulation atmosphérique selon les nuages et la pluie
        if (isStorm) {
            const stormBlend = alt >= 0 ? 0.85 : 0.65;
            pal.top = lerpHex(pal.top, "#1e293b", stormBlend);
            pal.mid = lerpHex(pal.mid, "#334155", stormBlend);
            pal.bot = lerpHex(pal.bot, "#475569", stormBlend * 0.95);
        } else if (isRain) {
            const rainBlend = alt >= 0 ? 0.75 : 0.60;
            pal.top = lerpHex(pal.top, "#334155", rainBlend);
            pal.mid = lerpHex(pal.mid, "#475569", rainBlend);
            pal.bot = lerpHex(pal.bot, "#64748b", rainBlend * 0.95);
        } else if (cloudCover >= 20) {
            const overcastIntensity = Math.min(1.0, (cloudCover - 15) / 75);
            if (alt >= 6) {
                // Plein jour : ardoise argentée / nacre
                pal.top = lerpHex(pal.top, "#475569", overcastIntensity * 0.85);
                pal.mid = lerpHex(pal.mid, "#64748b", overcastIntensity * 0.80);
                pal.bot = lerpHex(pal.bot, "#cbd5e1", overcastIntensity * 0.75);
            } else if (alt > -6) {
                // Transition crépusculaire douce : interpolation entre teintes diurnes et pourpres/ambrées
                const t = (6 - alt) / 12; // 0 à 6°, 1 à -6°
                const duskTop = lerpHex("#475569", "#1e1b4b", t);
                const duskMid = lerpHex("#64748b", "#701a75", t);
                const duskBot = lerpHex("#cbd5e1", "#c2410c", t);
                pal.top = lerpHex(pal.top, duskTop, overcastIntensity * 0.80);
                pal.mid = lerpHex(pal.mid, duskMid, overcastIntensity * 0.75);
                pal.bot = lerpHex(pal.bot, duskBot, overcastIntensity * 0.70);
            } else {
                // Nuit : ciel couvert sombre atténué
                const nightFade = Math.min(0.60, overcastIntensity * 0.60);
                pal.top = lerpHex(pal.top, "#090d16", nightFade);
                pal.mid = lerpHex(pal.mid, "#0f172a", nightFade);
                pal.bot = lerpHex(pal.bot, "#1e293b", nightFade);
            }
        }

        // 2. Chaleur atmosphérique naturelle du coucher de soleil (séparée des poussières)
        if (warmthFactor > 0.05 && alt > -6 && alt < 12) {
            const glowT = alt >= 0 ? Math.min(1.0, (12 - alt) / 12) : Math.max(0, (alt - (-6)) / 6);
            const sunsetGlow = Math.min(0.45, warmthFactor * 0.45 * glowT);
            pal.bot = lerpHex(pal.bot, "#ea580c", sunsetGlow);
        }

        // 3. Brume saharienne & Harmattan (spécifique à Dakar et aux régions désertiques)
        const dustFactor = Math.min(1.0, Math.max(0, (dust - 25) / 80) + Math.max(0, (aod - 0.25) * 1.5));
        if (dustFactor > 0.05 && alt > -12) {
            // Atténuation douce en approchant de la nuit astronomique (-12°)
            const altFade = alt >= 0 ? 1.0 : Math.max(0, (alt - (-12)) / 12);
            const effectiveDust = dustFactor * altFade;
            if (alt >= 6) {
                const dayHaze = Math.min(0.55, effectiveDust * 0.6);
                pal.mid = lerpHex(pal.mid, "#b45309", dayHaze * 0.35);
                pal.bot = lerpHex(pal.bot, "#fde68a", dayHaze * 0.65);
            } else {
                const sunsetHaze = Math.min(0.7, effectiveDust * 0.75);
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
];

const ACCENTS: Array<[string, string]> = [
    ["#088575", "#147E6F"], // minaret / dôme vert
    ["#098375", "#107565"],
    ["#045963", "#114550"], // portes
    ["#026666", "#0C4F45"],
    ["#ffcf00", "#FBBF24"], // lune
    ["#fdb63d", "#FBBF24"],
    ["#f5aa2e", "#D97706"],
    ["#ffbf00", "#F59E0B"],
];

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
    alt: number,
    isNight: boolean
): string {
    if (!weather) return "";

    const cloudCover = weather.cloudCoverPct ?? 0;
    const low = weather.cloudCoverLowPct ?? 0;
    const high = weather.cloudCoverHighPct ?? 0;
    const effectiveCloud = Math.max(cloudCover, low, high);
    const aod = weather.aerosolOpticalDepth ?? 0.15;
    const dust = weather.dustUgM3 ?? 20;
    const precip = weather.precipitationMm ?? 0;
    const code = weather.conditionCode ?? 800;

    let elements = "";

    // Teintes adaptatives jour / crépuscule / nuit pour les formations nuageuses
    const isSunset = alt > -6 && alt < 6;
    const cloudHighlight = isNight ? "#334155" : isSunset ? "#fed7aa" : "#ffffff";
    const cloudBase = isNight ? "#0f172a" : isSunset ? "#9a3412" : "#cbd5e1";
    const deckColor = isNight ? "#1e293b" : isSunset ? "#c2410c" : "#e2e8f0";
    const deckShade = isNight ? "#090d16" : isSunset ? "#7c2d12" : "#94a3b8";

    // 1. Cirrus fins d'altitude (haut du ciel : y = 15 à 60)
    if (high > 15 || effectiveCloud >= 20) {
        const opHigh = Math.min(0.55, Math.max(0.18, (Math.max(high, effectiveCloud * 0.6) / 100) * 0.55)).toFixed(2);
        const cirrusColor = isNight ? "#64748b" : isSunset ? "#fca5a5" : "#ffffff";

        elements +=
            `<g opacity="${opHigh}">` +
            `<path d="M-50,30 Q300,18 680,28 T1520,22 L1520,52 Q1100,58 720,44 T-50,46 Z" fill="${cirrusColor}"/>` +
            `<path d="M80,55 Q500,42 900,56 T1550,48 L1550,72 Q1150,80 750,68 T80,70 Z" fill="${cirrusColor}" opacity="0.65"/>` +
            `</g>`;
    }

    // 2. Formations de Cumulus volumétriques (zone visible du ciel : y = 25 à 125)
    // Présentes dès que le ciel est partiellement nuageux ou couvert (effectiveCloud >= 18)
    if (effectiveCloud >= 18) {
        const cumulusOp = Math.min(0.92, 0.45 + (effectiveCloud / 100) * 0.47).toFixed(2);
        const shadowOp = (Number(cumulusOp) * 0.72).toFixed(2);

        // Trois grappes naturelles de cumulus réparties sur la largeur du ciel au-dessus des dunes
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

    // 3. Couverture stratocumulus continue pour ciel très nuageux / couvert (effectiveCloud >= 50, ex: Dakar 91%)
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

    // 4. Voile d'aérosols sahariens / Harmattan à l'horizon (caractéristique de Dakar et du Sahel)
    if (dust > 25 || aod > 0.25) {
        const hazeIntensity = Math.min(0.55, Math.max(0.15, ((dust - 20) / 120) + ((aod - 0.2) * 0.8))).toFixed(2);
        const hazeColor = alt > 3 ? "#fef3c7" : "#fdba74";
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
        precip > 0.05 ||
        (code >= 200 && code < 600) ||
        (weather.precipitationProbabilityPct >= 75 && effectiveCloud > 50);

    if (isRain) {
        const intensity = Math.min(1.0, Math.max(0.25, precip > 0 ? precip / 2.5 : 0.35));
        const rainColor = isNight ? "#94a3b8" : "#e2e8f0";
        const mistColor = isNight ? "#0f172a" : "#94a3b8";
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
    if (code === 741 || code === 701 || (weather.visibilityM ?? 25000) < 3000) {
        const fogColor = isNight ? "#1e293b" : "#f1f5f9";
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
    /#(?:fbd7b2|eebe8b|b9864f|ad6e2e|a36325|088575|098375|045963|026666|ffcf00|fdb63d|f5aa2e|ffbf00)\b/gi;
const PATH_RE = /<path\b[^>]*\/>/g;
const STAR_D_RE =
    /\bd="M-?[\d.]+,-?[\d.]+c(?:0,(?:\.52|1\.4|1\.16)|\.23-\.05|\.38-\.08)/;

function recolor(
    xml: string,
    sky: SkyPalette,
    darkMix: number,
    weather: CurrentWeather | null,
    alt: number,
    isNight: boolean
): string {
    // 1. Fond de ciel : rectangle plein -> dégradé + couches atmosphériques dynamiques
    const atmosphericSvg = buildAtmosphericSvgLayers(weather, alt, isNight);

    const gradient =
        `<defs><linearGradient id="wa-sky" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0" stop-color="${sky.top}"/>` +
        `<stop offset="0.5" stop-color="${sky.mid}"/>` +
        `<stop offset="0.78" stop-color="${sky.bot}"/>` +
        `<stop offset="1" stop-color="${sky.bot}"/>` +
        `</linearGradient></defs>` +
        `<rect x="0" y="0" width="1470" height="500" fill="url(#wa-sky)"/>` +
        atmosphericSvg;

    let out = xml.replace(SKY_RECT_RE, gradient);

    // 2. Paysage et accents : couleurs d'origine, assombries selon le soleil et modulées par l'éclairage diffus (ciel couvert)
    const cloudTotal = weather?.cloudCoverPct ?? 0;
    const isCloudyDay = !isNight && cloudTotal >= 50;
    const diffuseSandTint = "#d4bfa8";
    const overcastDampen = isCloudyDay ? Math.min(0.22, ((cloudTotal - 45) / 55) * 0.22) : 0;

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

    // 3. Étoiles blanches : atténuées par la couverture nuageuse totale
    const effectiveStar = sky.star * Math.max(0, 1 - cloudTotal / 75);

    if (effectiveStar < 0.999) {
        const op = effectiveStar.toFixed(2);
        out = out.replace(PATH_RE, (el) =>
            el.includes('fill="#fff"') && STAR_D_RE.test(el)
                ? el.replace('fill="#fff"', `fill="#fff" opacity="${op}"`)
                : el
        );
    }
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
                        setCachedWeather(JSON.parse(raw));
                    } catch {}
                }
            })
            .catch(() => {});
    }, [propWeather]);

    const activeWeather = propWeather ?? cachedWeather;

    // Hauteur astronomique du Soleil corrigée de la réfraction barométrique/thermique réelle (Bennett / XEphem)
    const altitude = useMemo(() => {
        if (testAltitude !== null && testAltitude !== undefined) return testAltitude;
        const trueAlt =
            lat !== undefined && lon !== undefined
                ? getSunAltitude(now, lat, lon)
                : altitudeFromSunTimes(now, sunrise, sunset);

        return getApparentAltitude(
            trueAlt,
            activeWeather?.surfacePressureHpa ?? 1013.25,
            activeWeather?.tempC ?? 25
        );
    }, [now, lat, lon, sunrise?.getTime(), sunset?.getTime(), testAltitude, activeWeather?.surfacePressureHpa, activeWeather?.tempC]);

    const altKey = Math.round(altitude * 4) / 4;

    const { xml, isNight, skyTop, cycleTheme } = useMemo(() => {
        // Facteur de réchauffement atmosphérique (AOD saharien / brume de poussière)
        const extinction = calculateAtmosphericExtinction(
            altKey,
            activeWeather?.aerosolOpticalDepth ?? 0.15,
            activeWeather?.dustUgM3 ?? 20
        );

        const sky = getSkyPalette(altKey, activeWeather, extinction.sunsetWarmthFactor);
        let darkMix = getDarkMix(altKey);
        const night = altKey <= -6;

        // Illumination nocturne par la clarté lunaire (Pleine Lune sur les dunes)
        if (night && lat !== undefined && lon !== undefined) {
            try {
                const obs = new Astronomy.Observer(lat, lon, 0);
                const mEq = Astronomy.Equator(Astronomy.Body.Moon, now, obs, true, true);
                const mHor = Astronomy.Horizon(now, obs, mEq.ra, mEq.dec, "normal");
                const mIllum = Astronomy.Illumination(Astronomy.Body.Moon, now);
                if (mHor.altitude > 0 && mIllum.phase_fraction > 0.5) {
                    const moonClarity =
                        (mIllum.phase_fraction - 0.5) *
                        0.25 *
                        Math.sin(Math.max(0, mHor.altitude) * (Math.PI / 180));
                    // Atténue le noir sans forcer un plancher artificiel supérieur au crépuscule
                    darkMix = Math.max(0.35, darkMix - moonClarity);
                }
            } catch {}
        }

        // Cycle jour / crépuscules / nuit basé sur la hauteur apparente du soleil
        let phase: BannerCyclePhase;
        let textPrimary: string;
        let textSecondary: string;

        if (altKey >= 0) {
            // JOUR : Soleil au-dessus de l'horizon
            phase = "day";
            textPrimary = "#F2E7D2"; // Crème officiel Wal-Asr
            textSecondary = "#F8E8AC"; // Or éclat zénithal Wal-Asr
        } else if (altKey > -12) {
            // CRÉPUSCULES : Civil et Nautique
            phase = "twilight";
            textPrimary = "#FFF7ED"; // Blanc chaud / crème lumineux
            textSecondary = "#F8E8AC"; // Or éclat zénithal Wal-Asr
        } else {
            // NUIT : Nuit astronomique (alt <= -12°)
            phase = "night";
            textPrimary = "#F2E7D2"; // Crème officiel Wal-Asr
            textSecondary = "#CFAE68"; // Or rayonnant officiel Wal-Asr
        }

        return {
            xml: recolor(lightXml, sky, darkMix, activeWeather, altKey, night),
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
