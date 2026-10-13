/**
 * skyBodies.ts — Soleil, Lune (phase + inclinaison) et leur trajectoire pour la bannière.
 *
 * - Hauteur : réelle (astronomy-engine), compressée près du zénith pour tenir dans la bannière.
 * - Axe horizontal : progression lever → coucher du jour (ou de la nuit pour la Lune),
 *   de l'Est (gauche) vers l'Ouest (droite) ; miroir dans l'hémisphère Sud.
 * - La phase de la Lune ne dépend que de la date ; sa position, son inclinaison et sa trajectoire
 *   dépendent de la latitude / longitude.
 */

import * as Astronomy from 'astronomy-engine';
import { calculateMoonLimbOrientation, smoothstep } from './astronomyPhysics';
import { BRIGHT_STARS } from './celestialService';
import { STAR_SPECTRA } from '../components/StarAstroIcon';

const DEG2RAD = Math.PI / 180;

/** Repère de la bannière (viewBox 1470 × 500). yHorizon est choisi pour des collines d'échelle 0,45. */
export const BANNER_SKY = {
    width: 1470,
    xMin: 90,
    xMax: 1380,
    yHorizon: 300, // centre de l'astre à 0° de hauteur (collines : sommets entre y≈220 et y≈323)
    yTop: 45,      // centre de l'astre au zénith
    pxPerDegBelow: 16,
};

const SAMPLE_MIN = 12;
const HALF_WINDOW_H = 16;
const THRESH = -0.8; // hauteur apparente du centre à laquelle l'astre est considéré levé / couché

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function parseHex(hex: string): number[] {
    const h = hex.replace('#', '');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function lerpHex(a: string, b: string, t: number): string {
    const pa = parseHex(a);
    const pb = parseHex(b);
    return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, '0')).join('');
}

// ───────────────────────── Calculs ─────────────────────────
interface Arc {
    t0: number;
    t1: number;
    points: Array<{ t: number; alt: number }>;
}

export interface SkyBodyState {
    alt: number;
    x: number;
    y: number;
}

export interface SkyStar {
    key: string;
    alt: number;
    az: number;
    x: number;
    y: number;
    mag: number;
    distLy: number;
    coreR: number;
    haloR: number;
    glowR: number;
    spikeLen: number;
    coreColor: string;
    glowColor: string;
    tintColor: string;
    isSuper: boolean;
}

export interface SkyBodies {
    sun: SkyBodyState;
    moon: SkyBodyState & {
        illuminatedFraction: number; // 0..1
        rotationDeg: number;         // rotate() horaire ; côté éclairé vers le haut à 0°
    };
    sunArc: Array<[number, number]>;
    moonArc: Array<[number, number]>;
    stars: SkyStar[];
}

function bodyAlt(body: Astronomy.Body, date: Date, obs: Astronomy.Observer): number {
    const eq = Astronomy.Equator(body, date, obs, true, true);
    return Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal').altitude;
}

function findArc(body: Astronomy.Body, nowMs: number, obs: Astronomy.Observer): Arc | null {
    const step = SAMPLE_MIN * 60000;
    const n = Math.round((HALF_WINDOW_H * 60) / SAMPLE_MIN);
    const s: Array<{ t: number; alt: number }> = [];
    for (let k = -n; k <= n; k++) {
        const t = nowMs + k * step;
        s.push({ t, alt: bodyAlt(body, new Date(t), obs) });
    }
    if (s[n].alt < THRESH) return null;

    let a = n;
    while (a > 0 && s[a - 1].alt >= THRESH) a--;
    let b = n;
    while (b < s.length - 1 && s[b + 1].alt >= THRESH) b++;

    let t0 = s[a].t;
    if (a > 0) {
        const p = s[a - 1], q = s[a];
        t0 = p.t + ((THRESH - p.alt) / (q.alt - p.alt)) * (q.t - p.t);
    }
    let t1 = s[b].t;
    if (b < s.length - 1) {
        const p = s[b], q = s[b + 1];
        t1 = p.t + ((p.alt - THRESH) / (p.alt - q.alt)) * (q.t - p.t);
    }
    return { t0, t1, points: s.slice(a, b + 1) };
}

const arcCache = new Map<string, Arc | null>();
function cachedArc(body: Astronomy.Body, nowMs: number, lat: number, lon: number, obs: Astronomy.Observer) {
    const key = `${body}|${Math.floor(nowMs / 600000)}|${lat.toFixed(2)}|${lon.toFixed(2)}`;
    if (arcCache.has(key)) return arcCache.get(key)!;
    const arc = findArc(body, nowMs, obs);
    arcCache.set(key, arc);
    if (arcCache.size > 12) arcCache.delete(arcCache.keys().next().value as string);
    return arc;
}

export function altitudeToY(alt: number): number {
    const { yHorizon, yTop, pxPerDegBelow } = BANNER_SKY;
    if (alt >= 0) return yHorizon - (yHorizon - yTop) * Math.pow(Math.min(alt, 90) / 90, 0.75);
    return yHorizon - alt * pxPerDegBelow;
}

function progressToX(p: number, lat: number): number {
    const { xMin, xMax, width } = BANNER_SKY;
    const x = xMin + (xMax - xMin) * clamp(p, 0, 1);
    return lat < 0 ? width - x : x; // hémisphère Sud : on regarde vers le Nord, l'Est est à droite
}

function bodyState(
    body: Astronomy.Body,
    date: Date,
    lat: number,
    lon: number,
    obs: Astronomy.Observer
): { state: SkyBodyState; arc: Array<[number, number]> } {
    const nowMs = date.getTime();
    const alt = bodyAlt(body, date, obs);
    const arc = cachedArc(body, nowMs, lat, lon, obs);

    let progress = 0.5;
    let arcPts: Array<[number, number]> = [];
    if (arc && arc.t1 > arc.t0) {
        progress = (nowMs - arc.t0) / (arc.t1 - arc.t0);
        arcPts = arc.points
            .filter((p) => p.alt >= 0)
            .map((p) => [
                progressToX((p.t - arc.t0) / (arc.t1 - arc.t0), lat),
                altitudeToY(p.alt),
            ] as [number, number]);
    }
    return { state: { alt, x: progressToX(progress, lat), y: altitudeToY(alt) }, arc: arcPts };
}

/** Phase de la Lune à une date et un lieu donnés (pour les icônes). */
export function getMoonPhaseInfo(date: Date, lat: number, lon: number) {
    const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
    const phaseAngle = Astronomy.MoonPhase(date); // 0 nouvelle, 90 premier quartier, 180 pleine, 270 dernier quartier
    const orient = calculateMoonLimbOrientation(date, lat, lon);
    return {
        fraction: clamp(illum.phase_fraction, 0, 1),
        phaseAngle,
        waxing: phaseAngle < 180,
        skyRotationDeg: orient.rotationDeg,
    };
}

export function computeSkyBodies(date: Date, lat: number, lon: number): SkyBodies {
    const obs = new Astronomy.Observer(lat, lon, 0);
    const sun = bodyState(Astronomy.Body.Sun, date, lat, lon, obs);
    const moon = bodyState(Astronomy.Body.Moon, date, lat, lon, obs);
    const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
    const orient = calculateMoonLimbOrientation(date, lat, lon);

    // ── Étoiles authentiques au-dessus de l'horizon en temps réel ──
    const stars: SkyStar[] = [];
    const azCenter = lat < 0 ? 0 : 180; // Hémisphère Sud regarde vers le Nord (0°), Hémisphère Nord vers le Sud (180°)
    const fovAz = 220; // 220° de panorama azimutal étendu
    const pxPerAzDeg = (BANNER_SKY.xMax - BANNER_SKY.xMin) / fovAz;
    const xCenter = (BANNER_SKY.xMin + BANNER_SKY.xMax) / 2;

    for (const s of BRIGHT_STARS) {
        try {
            const h0 = Astronomy.Horizon(date, obs, s.ra, s.dec, 'normal');
            if (h0.altitude > 0) {
                let deltaAz = ((h0.azimuth - azCenter + 540) % 360) - 180;
                const x = xCenter + (lat < 0 ? -deltaAz : deltaAz) * pxPerAzDeg;
                const y = altitudeToY(h0.altitude);

                // Cadre visible de la bannière
                if (x >= 30 && x <= BANNER_SKY.width - 30) {
                    const spec = STAR_SPECTRA[s.key] || {
                        core: '#FFFFFF',
                        glow: '#E2E8F0',
                        tint: 'rgba(226, 232, 240, 0.35)',
                        isSuperBright: false,
                    };

                    // Règle Mix Proximité & Magnitude (Échelle 2.0x adaptée au viewBox 1470×500) :
                    // 1. Proximité : Plus l'étoile est proche (ex: Sirius 8.6 al), plus le point central est grand
                    const logMin = Math.log(8.0);
                    const logMax = Math.log(3000.0);
                    const logD = Math.log(Math.max(8.0, s.distLy));
                    const proximityNorm = Math.max(0, Math.min(1, (logMax - logD) / (logMax - logMin)));
                    const coreR = (1.6 + 2.2 * proximityNorm) * 2.0; // 3.2px à 7.6px

                    // 2. Magnitude visuelle : Plus la magnitude est faible/négative, plus le halo rayonne
                    const magWeight = Math.max(0, Math.min(1, (2.5 - s.mag) / 4.0));
                    const glowR = (coreR / 2.0 + 1.8 + 4.5 * magWeight) * 2.0;
                    const haloR = (coreR / 2.0 + 0.8 + 2.2 * magWeight) * 2.0;
                    const isSuper = spec.isSuperBright || s.mag <= 0.6;
                    const spikeLen = isSuper ? glowR * 1.35 : 0;

                    stars.push({
                        key: s.key,
                        alt: h0.altitude,
                        az: h0.azimuth,
                        x,
                        y,
                        mag: s.mag,
                        distLy: s.distLy,
                        coreR,
                        haloR,
                        glowR,
                        spikeLen,
                        coreColor: spec.core,
                        glowColor: spec.glow,
                        tintColor: spec.tint,
                        isSuper,
                    });
                }
            }
        } catch { }
    }

    return {
        sun: sun.state,
        moon: {
            ...moon.state,
            illuminatedFraction: clamp(illum.phase_fraction, 0, 1),
            rotationDeg: orient.rotationDeg,
        },
        sunArc: sun.arc,
        moonArc: moon.arc,
        stars,
    };
}

// ───────────────────────── Rendu SVG ─────────────────────────
function arcPath(points: Array<[number, number]>): string {
    if (points.length < 2) return '';
    return 'M' + points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');
}

/**
 * Croissant / gibbeuse : disque sombre + zone éclairée.
 * Repère local : côté éclairé vers le HAUT. Terminateur = demi-ellipse de demi-axe vertical b = r(1 − 2k).
 */
export function moonLitPath(cx: number, cy: number, r: number, k: number): string {
    if (k <= 0.005) return '';
    if (k >= 0.995) return `M${cx - r},${cy} A${r},${r} 0 1 1 ${cx + r},${cy} A${r},${r} 0 1 1 ${cx - r},${cy} Z`;
    const b = r * (1 - 2 * k);
    const absB = Math.abs(b);
    const sweep = b > 0 ? 0 : 1;
    const returnLeg = absB < 0.08
        ? `L${cx - r},${cy}`
        : `A${r},${absB.toFixed(2)} 0 0 ${sweep} ${cx - r},${cy}`;
    return (
        `M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy} ` +
        `${returnLeg} Z`
    );
}

export interface SkyBodiesRenderOptions {
    /** Hauteur apparente du Soleil (degrés) : sert à la luminosité du ciel */
    sunAlt: number;
    cloudCoverPct: number;
    /** sunsetWarmthFactor (0..1) */
    warmth: number;
}

export function buildSkyBodiesSvg(b: SkyBodies, opt: SkyBodiesRenderOptions): string {
    const cloudDim = 1 - 0.35 * clamp(opt.cloudCoverPct / 100, 0, 1);
    let out = '';

    // ── Étoiles réelles au-dessus de l'horizon (Harvard spectra, magnitude, distance) ──
    if (b.stars && b.stars.length > 0 && opt.sunAlt < 0) {
        let starsGroup = '';
        for (const st of b.stars) {
            // Réalisme optique absolu identique à CelestialMeridianSkyChart :
            // 1. Plein jour (sunAlt >= 0°) : disparaissent totalement (opacité = 0).
            // 2. Crépuscule (0° > sunAlt > -12°) : émergence graduelle selon la magnitude apparente.
            // 3. Nuit noire (sunAlt <= -12°) : opacité et rayonnement à 100%.
            let starOpacity = 0;
            const altStart = Math.min(-0.5, -1.0 - (st.mag + 1.5) * 1.5);
            const altFull = -12.0;
            if (opt.sunAlt <= altFull) {
                starOpacity = 1.0;
            } else if (opt.sunAlt < altStart) {
                const t = (altStart - opt.sunAlt) / (altStart - altFull);
                starOpacity = Math.min(1.0, Math.max(0, 0.5 - 0.5 * Math.cos(t * Math.PI)));
            }

            // Extinction douce à l'horizon terrestre (masse d'air atmosphérique au ras de l'horizon)
            const horizonFade = smoothstep(0.5, 3.5, st.alt);
            const effectiveStarOp = starOpacity * horizonFade * cloudDim;

            if (effectiveStarOp <= 0.01) continue;

            const opStr = effectiveStarOp.toFixed(2);
            starsGroup +=
                `<g opacity="${opStr}">` +
                // Halo externe diffus de la couleur spectrale Harvard
                `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.glowR.toFixed(1)}" fill="${st.tintColor}"/>` +
                // Halo interne concentré
                `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.haloR.toFixed(1)}" fill="${st.glowColor}" opacity="0.65"/>` +
                // Aigrettes de diffraction télescopique ✦ pour étoiles très brillantes
                (st.spikeLen > 0
                    ? `<g stroke="${st.coreColor}" stroke-width="1.3" opacity="0.8" stroke-linecap="round">` +
                      `<line x1="${(st.x - st.spikeLen).toFixed(1)}" y1="${st.y.toFixed(1)}" x2="${(st.x + st.spikeLen).toFixed(1)}" y2="${st.y.toFixed(1)}"/>` +
                      `<line x1="${st.x.toFixed(1)}" y1="${(st.y - st.spikeLen).toFixed(1)}" x2="${st.x.toFixed(1)}" y2="${(st.y + st.spikeLen).toFixed(1)}"/>` +
                      `</g>`
                    : '') +
                // Cœur lumineux intense dont la dimension est proportionnelle à la proximité réelle
                `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.coreR.toFixed(1)}" fill="${st.coreColor}"/>` +
                `</g>`;
        }
        if (starsGroup) {
            out += `<g id="wa-real-stars">${starsGroup}</g>`;
        }
    }

    // Trajectoires (pointillés discrets)
    const sunArcVis = smoothstep(-6, 0, opt.sunAlt);
    const sunD = arcPath(b.sunArc);
    if (sunD && sunArcVis > 0.02) {
        out += `<path d="${sunD}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1 9" opacity="${(0.22 * sunArcVis).toFixed(2)}"/>`;
    }
    const moonD = arcPath(b.moonArc);
    if (moonD) {
        const nightness = 1 - smoothstep(-8, 2, opt.sunAlt);
        // Masquer la trajectoire lunaire de jour (soleil bien levé + lune sous l'horizon)
        const moonArcOp = (opt.sunAlt > 2 && b.moon.alt < -2) ? 0 : (0.1 + 0.14 * nightness);
        if (moonArcOp > 0.01) {
            out += `<path d="${moonD}" fill="none" stroke="#dbe7ff" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1 9" opacity="${moonArcOp.toFixed(2)}"/>`;
        }
    }

    // Soleil
    const sunFade = smoothstep(-2, 0.5, b.sun.alt);
    if (sunFade > 0.01) {
        const warm = clamp(opt.warmth, 0, 1);
        const core = lerpHex('#fff6d5', '#ff9a3c', warm);
        const halo = lerpHex('#fff1b8', '#ff7a2a', warm);
        const r = 36 + 16 * (1 - smoothstep(0, 20, b.sun.alt));
        const op = (sunFade * cloudDim).toFixed(2);
        out +=
            `<defs><radialGradient id="wa-sun-glow"><stop offset="0" stop-color="${halo}" stop-opacity="0.75"/>` +
            `<stop offset="0.35" stop-color="${halo}" stop-opacity="0.28"/><stop offset="1" stop-color="${halo}" stop-opacity="0"/></radialGradient></defs>` +
            `<g id="wa-sun" opacity="${op}">` +
            `<circle cx="${b.sun.x.toFixed(1)}" cy="${b.sun.y.toFixed(1)}" r="${(r * 4.5).toFixed(1)}" fill="url(#wa-sun-glow)"/>` +
            `<circle cx="${b.sun.x.toFixed(1)}" cy="${b.sun.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${core}"/>` +
            `</g>`;
    }

    // Lune
    const moonFade = smoothstep(-2, 0.5, b.moon.alt);
    if (moonFade > 0.01) {
        const nightness = 1 - smoothstep(-8, 4, opt.sunAlt);
        const moonOp = moonFade * cloudDim * lerp(0.55, 1, nightness);
        const r = 30 + 8 * (1 - smoothstep(0, 20, b.moon.alt));
        const cx = b.moon.x;
        const cy = b.moon.y;
        const lit = moonLitPath(cx, cy, r, b.moon.illuminatedFraction);
        out +=
            `<defs><radialGradient id="wa-moon-glow"><stop offset="0" stop-color="#cfe0ff" stop-opacity="0.45"/>` +
            `<stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></radialGradient></defs>` +
            `<g id="wa-moon" opacity="${moonOp.toFixed(2)}">` +
            `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 3.4).toFixed(1)}" fill="url(#wa-moon-glow)" opacity="${(0.25 + 0.75 * b.moon.illuminatedFraction).toFixed(2)}"/>` +
            `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#2a3a52" opacity="0.6"/>` +
            (lit
                ? `<g transform="rotate(${b.moon.rotationDeg.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})"><path d="${lit}" fill="#f2ecd6"/></g>`
                : '') +
            `</g>`;
    }

    return out;
}