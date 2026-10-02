import React, { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";
import * as Astronomy from "astronomy-engine";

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
    // 'bottom' (défaut) : SVG à sa taille réelle collé en bas, le ciel est prolongé
    //                     vers le haut si la bannière est plus haute (aucun zoom).
    // 'cover'           : ancien comportement, le SVG est agrandi / rogné.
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

function luminance(hex: string): number {
    const [r, g, b] = parseHex(hex).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// ───────────────────────── Hauteur du soleil ─────────────────────────
export function getSunAltitude(date: Date, lat: number, lon: number): number {
    try {
        const obs = new Astronomy.Observer(lat, lon, 0);
        const eq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
        return Astronomy.Horizon(date, obs, eq.ra, eq.dec, "normal").altitude;
    } catch {
        return -30;
    }
}

// Repli approximatif si lat/lon ne sont pas fournis (à éviter : passer lat/lon)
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
    return -Math.min(25, minutes * 0.25); // le soleil descend d'environ 0,25°/min
}

// ───────────────────────── Ciel selon la hauteur du soleil ─────────────────────────
interface SkyPalette {
    top: string;
    mid: string;
    bot: string;   // horizon
    star: number;  // opacité des étoiles (0 à 1)
}

interface SkyKeyframe extends SkyPalette {
    alt: number;
}

// Ordre décroissant de hauteur (degrés). Seul le ciel est défini ici.
const SKY_KEYFRAMES: SkyKeyframe[] = [
    { alt: 50, top: "#0d47a1", mid: "#1976d2", bot: "#90caf9", star: 0 },
    { alt: 20, top: "#1565c0", mid: "#2196f3", bot: "#b3e5fc", star: 0 },
    { alt: 6, top: "#1a4f8c", mid: "#4a97d0", bot: "#fce4a0", star: 0 },
    { alt: 1, top: "#0f2044", mid: "#c0561a", bot: "#ff8c00", star: 0.04 },
    { alt: 0, top: "#0c1a3a", mid: "#8b2e0a", bot: "#e85c0a", star: 0.1 },
    { alt: -3, top: "#090f2a", mid: "#5a2050", bot: "#c04028", star: 0.2 },
    { alt: -6, top: "#060a20", mid: "#2a1a48", bot: "#6a2030", star: 0.35 },
    { alt: -12, top: "#05091a", mid: "#0a1428", bot: "#111d38", star: 0.8 },
    // Nuit : exactement le ciel du SVG sombre d'origine
    { alt: -18, top: "#0B131E", mid: "#0B131E", bot: "#0B131E", star: 1 },
];

function getSkyPalette(alt: number): SkyPalette {
    const kf = SKY_KEYFRAMES;
    if (alt >= kf[0].alt) return kf[0];
    if (alt <= kf[kf.length - 1].alt) return kf[kf.length - 1];
    for (let i = 0; i < kf.length - 1; i++) {
        const hi = kf[i];
        const lo = kf[i + 1];
        if (alt <= hi.alt && alt >= lo.alt) {
            const t = (hi.alt - alt) / (hi.alt - lo.alt);
            return {
                top: lerpHex(hi.top, lo.top, t),
                mid: lerpHex(hi.mid, lo.mid, t),
                bot: lerpHex(hi.bot, lo.bot, t),
                star: lerp(hi.star, lo.star, t),
            };
        }
    }
    return kf[kf.length - 1];
}

// ───────────────────────── Paysage : couleurs d'origine ─────────────────────────
// Jour = couleurs du SVG clair (sable du désert), nuit = couleurs du SVG sombre.
// On ne change PAS ces teintes : on passe seulement progressivement de l'une à l'autre.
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

// Part d'obscurité du paysage (0 = couleurs du jour, 1 = couleurs de nuit)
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

// ───────────────────────── Recoloration du SVG ─────────────────────────
const SKY_RECT_RE =
    /<rect\b(?=[^>]*\bwidth="1470")(?=[^>]*\bheight="500")(?=[^>]*fill="#fbd7b2")[^>]*\/>/i;
const COLOR_RE =
    /#(?:fbd7b2|eebe8b|b9864f|ad6e2e|a36325|088575|098375|045963|026666|ffcf00|fdb63d|f5aa2e|ffbf00)\b/gi;
const PATH_RE = /<path\b[^>]*\/>/g;
const STAR_D_RE =
    /\bd="M-?[\d.]+,-?[\d.]+c(?:0,(?:\.52|1\.4|1\.16)|\.23-\.05|\.38-\.08)/;

function recolor(xml: string, sky: SkyPalette, darkMix: number): string {
    // 1. Fond de ciel : rectangle plein -> dégradé
    const gradient =
        `<defs><linearGradient id="wa-sky" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0" stop-color="${sky.top}"/>` +
        `<stop offset="0.5" stop-color="${sky.mid}"/>` +
        `<stop offset="0.78" stop-color="${sky.bot}"/>` +
        `<stop offset="1" stop-color="${sky.bot}"/>` +
        `</linearGradient></defs>` +
        `<rect x="0" y="0" width="1470" height="500" fill="url(#wa-sky)"/>`;
    let out = xml.replace(SKY_RECT_RE, gradient);

    // 2. Paysage et accents : couleurs d'origine, assombries selon le soleil
    const map: Record<string, string> = {};
    for (const [day, night] of LANDSCAPE) map[day] = lerpHex(day, night, darkMix);
    for (const [day, night] of ACCENTS) map[day] = lerpHex(day, night, darkMix);
    out = out.replace(COLOR_RE, (m) => map[m.toLowerCase()] ?? m);

    // 3. Étoiles blanches : points et scintillements uniquement
    if (sky.star < 0.999) {
        const op = sky.star.toFixed(2);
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
    fit = "bottom",
    style,
    children,
}: Props) {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 60_000);
        return () => clearInterval(id);
    }, []);

    const altitude = useMemo(() => {
        if (testAltitude !== null && testAltitude !== undefined) return testAltitude;
        if (lat !== undefined && lon !== undefined) return getSunAltitude(now, lat, lon);
        return altitudeFromSunTimes(now, sunrise, sunset);
    }, [now, lat, lon, sunrise?.getTime(), sunset?.getTime(), testAltitude]);

    // Pas de 0,25° : évite de recolorer le SVG pour rien
    const altKey = Math.round(altitude * 4) / 4;

    const { xml, isNight, skyTop, cycleTheme } = useMemo(() => {
        const sky = getSkyPalette(altKey);
        const darkMix = getDarkMix(altKey);
        const night = altKey <= -6;

        // Cycle jour / crépuscules / nuit basé sur la hauteur astronomique du soleil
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
            xml: recolor(lightXml, sky, darkMix),
            isNight: night,
            skyTop: sky.top,
            cycleTheme: {
                phase,
                textPrimary,
                textSecondary,
                isNight: night,
            },
        };
    }, [altKey, lightXml]);

    return (
        <View
            style={[
                styles.container,
                // En mode 'bottom', la bande au-dessus du SVG prend la couleur du haut du ciel
                fit === "bottom" && { backgroundColor: skyTop },
                style,
            ]}
        >
            <View style={StyleSheet.absoluteFill}>
                <SvgXml
                    xml={xml}
                    width="100%"
                    height="100%"
                    // meet + YMax : pas de zoom, SVG collé en bas, ciel prolongé vers le haut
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
