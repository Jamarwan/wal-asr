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
        return Astronomy.Horizon(date, obs, eq.ra, eq.dec, "normal").altitude;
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

// ───────────────────────── Ciel selon la hauteur du soleil & l'AOD ─────────────────────────
interface SkyPalette {
    top: string;
    mid: string;
    bot: string;   // horizon
    star: number;  // opacité des étoiles (0 à 1)
}

interface SkyKeyframe extends SkyPalette {
    alt: number;
}

// Ordre décroissant de hauteur (degrés)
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

function getSkyPalette(alt: number, warmthFactor: number = 0): SkyPalette {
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

    // Modulation atmosphérique selon les aérosols sahariens / Harmattan réels (AOD / poussières CAMS)
    if (warmthFactor > 0.05 && alt > -12) {
        if (alt >= 6) {
            const dayHaze = Math.min(0.35, warmthFactor * 0.45);
            pal.top = lerpHex(pal.top, "#1b4d89", dayHaze);
            pal.mid = lerpHex(pal.mid, "#3b7cbd", dayHaze);
            pal.bot = lerpHex(pal.bot, "#dbe7ea", dayHaze);
        } else if (alt > -6) {
            const sunsetHaze = Math.min(0.5, warmthFactor * 0.65);
            pal.mid = lerpHex(pal.mid, "#c84a14", sunsetHaze);
            pal.bot = lerpHex(pal.bot, "#ff7a18", sunsetHaze);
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

    const low = weather.cloudCoverLowPct ?? 0;
    const mid = weather.cloudCoverMidPct ?? 0;
    const high = weather.cloudCoverHighPct ?? 0;
    const aod = weather.aerosolOpticalDepth ?? 0.15;
    const dust = weather.dustUgM3 ?? 0;
    const precip = weather.precipitationMm ?? 0;

    let elements = "";

    // 1. Cirrus d'altitude (haut du ciel, captent la lueur dorée/rosée au crépuscule)
    if (high > 12) {
        const opHigh = Math.min(0.42, (high / 100) * 0.45).toFixed(2);
        const cirrusColor =
            alt > 6
                ? "#ffffff"
                : alt > -6
                ? "#fed7aa" // rose doré au coucher
                : isNight
                ? "#94a3b8"
                : "#fda4af";

        elements +=
            `<g opacity="${opHigh}">` +
            `<path d="M-50,60 Q300,45 680,65 T1520,55 L1520,95 Q1100,105 720,85 T-50,90 Z" fill="${cirrusColor}"/>` +
            `<path d="M100,110 Q500,95 900,115 T1550,105 L1550,135 Q1150,145 750,125 T100,130 Z" fill="${cirrusColor}" opacity="0.6"/>` +
            `</g>`;
    }

    // 2. Altocumulus moyens (milieu du ciel)
    if (mid > 18) {
        const opMid = Math.min(0.5, (mid / 100) * 0.55).toFixed(2);
        const midColor = isNight ? "#1e293b" : alt > 3 ? "#f8fafc" : "#e2e8f0";
        elements +=
            `<g opacity="${opMid}">` +
            `<ellipse cx="320" cy="180" rx="220" ry="32" fill="${midColor}"/>` +
            `<ellipse cx="440" cy="170" rx="160" ry="28" fill="${midColor}"/>` +
            `<ellipse cx="1080" cy="200" rx="280" ry="36" fill="${midColor}"/>` +
            `<ellipse cx="1240" cy="190" rx="180" ry="30" fill="${midColor}"/>` +
            `</g>`;
    }

    // 3. Stratus bas (proches de l'horizon)
    if (low > 22) {
        const opLow = Math.min(0.65, (low / 100) * 0.7).toFixed(2);
        const lowColor = isNight ? "#0f172a" : alt > 6 ? "#cbd5e1" : "#94a3b8";
        elements +=
            `<g opacity="${opLow}">` +
            `<path d="M0,280 Q360,260 740,285 T1470,270 L1470,360 L0,360 Z" fill="${lowColor}"/>` +
            `</g>`;
    }

    // 4. Brume atmosphérique saharienne / Harmattan / Haze
    if (aod > 0.35 || dust > 60) {
        const hazeOp = Math.min(0.35, ((aod - 0.2) * 0.6) + (dust / 300)).toFixed(2);
        const hazeColor = alt > 3 ? "#fef3c7" : "#fdba74";
        elements +=
            `<defs><linearGradient id="wa-haze" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${hazeColor}" stop-opacity="0"/>` +
            `<stop offset="0.6" stop-color="${hazeColor}" stop-opacity="${hazeOp}"/>` +
            `<stop offset="1" stop-color="${hazeColor}" stop-opacity="${hazeOp}"/>` +
            `</linearGradient></defs>` +
            `<rect x="0" y="220" width="1470" height="280" fill="url(#wa-haze)"/>`;
    }

    // 5. Micro-effet de pluie, bruine ou orage en temps réel
    const isRain =
        precip > 0.05 ||
        (weather.conditionCode >= 200 && weather.conditionCode < 600) ||
        (weather.precipitationProbabilityPct >= 75 && low > 50);

    if (isRain) {
        const intensity = Math.min(1.0, Math.max(0.25, precip > 0 ? precip / 2.5 : 0.35));
        const rainColor = isNight ? "#94a3b8" : "#e2e8f0";
        const mistColor = isNight ? "#0f172a" : "#94a3b8";
        const windTilt = Math.min(22, Math.max(8, (weather.windKph ?? 15) * 0.6));
        const rainOp = (0.22 + intensity * 0.25).toFixed(2);

        // Voile de brume pluvieuse à l'horizon
        elements +=
            `<defs><linearGradient id="wa-rain-mist" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="0" stop-color="${mistColor}" stop-opacity="0"/>` +
            `<stop offset="0.6" stop-color="${mistColor}" stop-opacity="${(0.12 + intensity * 0.18).toFixed(2)}"/>` +
            `<stop offset="1" stop-color="${mistColor}" stop-opacity="${(0.20 + intensity * 0.22).toFixed(2)}"/>` +
            `</linearGradient></defs>` +
            `<rect x="0" y="200" width="1470" height="280" fill="url(#wa-rain-mist)"/>`;

        // Rideau de pluie (traits inclinés selon la dynamique du vent)
        // Répartition harmonieuse sur toute la largeur (1470px)
        const drops = [
            [40, 50, 45], [95, 110, 55], [160, 60, 48], [220, 130, 52], [285, 80, 50],
            [350, 140, 58], [420, 70, 46], [485, 120, 54], [550, 65, 50], [615, 145, 56],
            [680, 75, 48], [745, 115, 52], [810, 60, 45], [875, 135, 55], [940, 80, 50],
            [1005, 125, 54], [1070, 70, 46], [1135, 140, 58], [1200, 85, 50], [1265, 110, 52],
            [1330, 65, 48], [1395, 130, 56], [1440, 75, 50],
            // Couche secondaire
            [70, 160, 38], [190, 190, 42], [320, 175, 40], [450, 200, 44], [580, 180, 38],
            [710, 210, 46], [840, 170, 40], [970, 195, 42], [1100, 180, 38], [1230, 205, 44],
            [1360, 175, 40]
        ];

        let rainPaths = "";
        for (const [x, y, len] of drops) {
            const x2 = x - windTilt;
            const y2 = y + len;
            rainPaths += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}"/>`;
        }

        elements +=
            `<g stroke="${rainColor}" stroke-width="${intensity > 0.6 ? '1.5' : '1.2'}" opacity="${rainOp}" stroke-linecap="round">` +
            rainPaths +
            `</g>`;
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

    // 2. Paysage et accents : couleurs d'origine, assombries selon le soleil
    const map: Record<string, string> = {};
    for (const [day, night] of LANDSCAPE) map[day] = lerpHex(day, night, darkMix);
    for (const [day, night] of ACCENTS) map[day] = lerpHex(day, night, darkMix);
    out = out.replace(COLOR_RE, (m) => map[m.toLowerCase()] ?? m);

    // 3. Étoiles blanches : atténuées par la couverture nuageuse totale
    const cloudTotal = weather?.cloudCoverPct ?? 0;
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

        const sky = getSkyPalette(altKey, extinction.sunsetWarmthFactor);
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
                    darkMix = Math.max(0.78, darkMix - moonClarity);
                }
            } catch {}
        }

        // Cycle jour / crépuscules / nuit basé sur la hauteur astronomique apparente du soleil
        let phase: BannerCyclePhase;
        let textPrimary: string;
        let textSecondary: string;

        if (altKey >= 1) {
            // JOUR : Ciel azur / dunes ensoleillées (textes clairs pour contraste maximal sur fond bleu)
            phase = "day";
            textPrimary = "#F2E7D2"; // Crème officiel Wal-Asr (contraste et lisibilité parfaits sur ciel bleu azur)
            textSecondary = "#F8E8AC"; // Or éclat zénithal Wal-Asr
        } else if (altKey > -12) {
            // CRÉPUSCULES : Teintes crépusculaires ambrées, orangées, pourpres
            phase = "twilight";
            textPrimary = "#FFF7ED"; // Blanc chaud / crème lumineux
            textSecondary = "#F8E8AC"; // Or éclat zénithal Wal-Asr
        } else {
            // NUIT : Ciel sombre étoilé (#0B131E)
            phase = "night";
            textPrimary = "#F2E7D2"; // Crème officiel Wal-Asr (identique App.tsx)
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
