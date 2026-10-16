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
import { smoothstep } from './astronomyPhysics';
import { getMoonView } from './moonDisplay';
import { BRIGHT_STARS } from './celestialService';
import { STAR_SPECTRA } from '../components/StarAstroIcon';

const DEG2RAD = Math.PI / 180;

/** Repère de la bannière (viewBox 1470 × 500). yHorizon aligné au ras du sol (y=375.15). */
export const BANNER_SKY = {
    width: 1470,
    xMin: 60,
    xMax: 1410,
    yHorizon: 375, // centre de l'astre à 0° de hauteur (aligné au ras du sol)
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
        frameNumber?: number;
    };
    sunArc: Array<[number, number]>;
    moonArc: Array<[number, number]>;
    stars: SkyStar[];
}

const FOV_AZ = 360; // Panorama azimutal 360° unrollé (comme la voûte céleste de l'Observatoire)

export function getAzCenter(lat: number): number {
    return lat < 0 ? 0 : 180;
}

export function azAltToX(az: number, lat: number): number {
    const { xMin, xMax } = BANNER_SKY;
    const pxPerAzDeg = (xMax - xMin) / FOV_AZ;
    const xCenter = (xMin + xMax) / 2;
    const azCenter = getAzCenter(lat);
    const deltaAz = ((az - azCenter + 540) % 360) - 180;
    return xCenter + (lat < 0 ? -deltaAz : deltaAz) * pxPerAzDeg;
}

export function altitudeToY(alt: number): number {
    const { yHorizon, yTop, pxPerDegBelow } = BANNER_SKY;
    if (alt >= 0) return yHorizon - (yHorizon - yTop) * Math.pow(Math.min(alt, 90) / 90, 0.85);
    return yHorizon - alt * pxPerDegBelow;
}

/**
 * Calcul rigoureux de la Trajectoire Réelle d'un astre (Diurnal Path).
 * Identique au calcul de la Voûte Céleste (CelestialMeridianSkyChart) : échantillonnage azimutal et altitudinal
 * d'un horizon à l'autre autour du transit méridien, reliant fidèlement les positions réelles de l'astre.
 */
function computeRealDiurnalArc(
    body: Astronomy.Body,
    date: Date,
    lat: number,
    lon: number,
    obs: Astronomy.Observer
): Array<[number, number]> {
    try {
        const searchStart = new Date(date.getTime() - 14 * 3600000);
        const t1 = Astronomy.SearchHourAngle(body, obs, 0, searchStart);
        let transitTime = t1.time.date;
        if (date.getTime() - transitTime.getTime() > 14 * 3600000) {
            const t2 = Astronomy.SearchHourAngle(body, obs, 0, new Date(transitTime.getTime() + 3600000));
            transitTime = t2.time.date;
        }

        const pts: Array<[number, number]> = [];
        // Échantillonnage continu d'un horizon à l'autre (-8h à +8h autour du transit)
        for (let t = -8.0; t <= 8.0; t += 0.15) {
            const sampleTime = new Date(transitTime.getTime() + t * 3600000);
            const eq = Astronomy.Equator(body, sampleTime, obs, true, true);
            const h = Astronomy.Horizon(sampleTime, obs, eq.ra, eq.dec, 'normal');

            if (h.altitude >= -0.8) {
                const alt = Math.max(0, h.altitude);
                const x = azAltToX(h.azimuth, lat);
                const y = altitudeToY(alt);
                if (x >= 20 && x <= BANNER_SKY.width - 20) {
                    pts.push([x, y]);
                }
            }
        }
        pts.sort((a, b) => a[0] - b[0]);
        return pts;
    } catch {
        return [];
    }
}

const realArcCache = new Map<string, Array<[number, number]>>();
function cachedRealArc(
    body: Astronomy.Body,
    nowMs: number,
    lat: number,
    lon: number,
    obs: Astronomy.Observer
): Array<[number, number]> {
    const key = `${body}|${Math.floor(nowMs / 600000)}|${lat.toFixed(2)}|${lon.toFixed(2)}`;
    if (realArcCache.has(key)) return realArcCache.get(key)!;
    const arc = computeRealDiurnalArc(body, new Date(nowMs), lat, lon, obs);
    realArcCache.set(key, arc);
    if (realArcCache.size > 12) realArcCache.delete(realArcCache.keys().next().value as string);
    return arc;
}

function bodyState(
    body: Astronomy.Body,
    date: Date,
    lat: number,
    lon: number,
    obs: Astronomy.Observer
): { state: SkyBodyState; arc: Array<[number, number]> } {
    const nowMs = date.getTime();
    const eq = Astronomy.Equator(body, date, obs, true, true);
    const hor = Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal');
    const x = azAltToX(hor.azimuth, lat);
    const y = altitudeToY(hor.altitude);
    const arcPts = cachedRealArc(body, nowMs, lat, lon, obs);

    return { state: { alt: hor.altitude, x, y }, arc: arcPts };
}

/** Phase de la Lune à une date et un lieu donnés (pour les icônes). */
export function getMoonPhaseInfo(date: Date, lat: number, lon: number) {
    const v = getMoonView(date, lat, lon);
    return {
        fraction: v.fraction,
        phaseAngle: v.moonPhaseDeg,
        waxing: v.isWaxing,
        skyRotationDeg: v.limbClockAngleDeg,
        frameNumber: v.frameNumber,
    };
}

export function computeSkyBodies(date: Date, lat: number, lon: number): SkyBodies {
    const obs = new Astronomy.Observer(lat, lon, 0);
    const sun = bodyState(Astronomy.Body.Sun, date, lat, lon, obs);
    const moon = bodyState(Astronomy.Body.Moon, date, lat, lon, obs);
    const moonView = getMoonView(date, lat, lon);

    // ── Étoiles authentiques au-dessus de l'horizon en temps réel ──
    const stars: SkyStar[] = [];

    for (const s of BRIGHT_STARS) {
        try {
            const h0 = Astronomy.Horizon(date, obs, s.ra, s.dec, 'normal');
            if (h0.altitude > 0) {
                const x = azAltToX(h0.azimuth, lat);
                const y = altitudeToY(h0.altitude);

                // Cadre visible de la bannière (panorama 360°)
                if (x >= 20 && x <= BANNER_SKY.width - 20) {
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
            illuminatedFraction: moonView.fraction,
            rotationDeg: moonView.limbClockAngleDeg,
            frameNumber: moonView.frameNumber,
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

    // Trajectoires célestes réelles (distinction Soleil Or Éclatant / Lune Argent, parfaitement lisibles)
    const sunArcVis = smoothstep(-6, 0, opt.sunAlt);
    const sunD = arcPath(b.sunArc);
    if (sunD && sunArcVis > 0.02) {
        // Trajectoire solaire : Or solaire éclatant (#FDE047), tirets longs et nets, haute visibilité
        const sunOp = (0.85 * sunArcVis).toFixed(2);
        out += `<path d="${sunD}" fill="none" stroke="#FDE047" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="6 7" opacity="${sunOp}"/>`;
    }
    const moonArcVis = smoothstep(-6, 0, b.moon.alt);
    const moonD = arcPath(b.moonArc);
    if (moonD && moonArcVis > 0.02) {
        const nightness = 1 - smoothstep(-8, 2, opt.sunAlt);
        // S'efface progressivement dès que la Lune se couche (altitude <= 0° vers -6°), exactement comme le Soleil
        const baseOp = 0.35 + 0.20 * nightness;
        const moonOp = (baseOp * moonArcVis).toFixed(2);
        if (parseFloat(moonOp) > 0.01) {
            // Trajectoire lunaire : Blanc nacré argenté céleste, perles fines
            out += `<path d="${moonD}" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="2 7" opacity="${moonOp}"/>`;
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