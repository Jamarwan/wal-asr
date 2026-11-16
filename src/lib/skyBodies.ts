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
import {
    smoothstep,
    calculateOpticalAirmass,
    computeDustFactor,
    DEFAULT_ATMOSPHERE,
    CLEAN_AIR_AOD,
    BASE_EXTINCTION_MAG_PER_AIRMASS,
    computeEffectiveAod,
    MOON_RISE_ALTITUDE,
} from './astronomyPhysics';
import { getMoonView } from './moonDisplay';
import { BRIGHT_STARS } from './celestialService';
import { STAR_SPECTRA } from './starSpectra';
import { buildPolylinePath } from './skyPath';

const DEG2RAD = Math.PI / 180;

/** Repère de la bannière (viewBox 1470 × 500). yHorizon aligné au ras du sol (y=375.15). */
export const BANNER_SKY = {
    width: 1470,
    xMin: 80,
    xMax: 1390,
    yHorizon: 375.15, // centre de l'astre à 0° de hauteur, exactement au bord du terrain
    yTop: -55,     // centre de l'astre au zénith (haute voûte céleste étendue)
    pxPerDegBelow: 225, // Immersion complète du disque (r≈48.5px) dès le coucher franc (alt ≈ -0.22°)
};

export const BANNER_DAY_ALTITUDE = -0.22;
export const BANNER_NIGHT_ALTITUDE = -6;

const BANNER_ARC_HORIZON_ALTITUDE = BANNER_DAY_ALTITUDE;
const BANNER_SUN_HORIZON_CONTACT_ALTITUDE = 2.65;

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

// ───────────────────────── Constantes astrophysiques réelles ─────────────────────────
const AU_KM = 149597870.7;
const R_SUN_KM = 696340;
const R_MOON_KM = 1737.4;
const R_REF = 36.0; // Rayon de référence au zénith pour la voûte céleste étendue (hauteur 360px)
const THETA_SUN_REF = Math.asin(R_SUN_KM / AU_KM);
export const BANNER_SUN_RADIUS_AT_HORIZON = R_REF * 1.017 * 1.35;

/**
 * Calcul du rayon apparent d'un astre sur l'écran selon sa distance topocentrique réelle
 * et l'illusion cognitive de l'horizon (Ponzo / diffraction atmosphérique).
 */
export function calculateAstronomicalRadius(
    body: 'Sun' | 'Moon',
    distAu: number,
    alt: number
): { screenRadius: number; angularRadiusDeg: number; distKm: number } {
    const distKm = distAu * AU_KM;
    const bodyR = body === 'Sun' ? R_SUN_KM : R_MOON_KM;
    const theta = Math.asin(bodyR / distKm);
    const angularRadiusDeg = (theta * 180) / Math.PI;

    // Rayon nominal strictement proportionnel au diamètre angulaire apparent réel
    const rNominal = R_REF * (theta / THETA_SUN_REF);

    // Effet d'agrandissement perceptif à l'horizon (Illusion lunaire / Ponzo atmosphérique)
    // Facteur strictement identique pour le Soleil et la Lune (préserve inviolablement le ratio en toute altitude)
    const horizonMag = 1.0 + 0.35 * (1.0 - smoothstep(0, 20, alt));

    return {
        screenRadius: rNominal * horizonMag,
        angularRadiusDeg,
        distKm,
    };
}

// ───────────────────────── Calculs ─────────────────────────

export interface SkyBodyState {
    alt: number;
    az: number;
    x: number;
    y: number;
    distAu: number;
    distKm: number;
    screenRadius: number;
    angularRadiusDeg: number;
}

export interface SolarEclipseState {
    kind: Astronomy.EclipseKind;
    obscuration: number; // 0..1 (fraction de la surface masquée)
    isTotality: boolean; // vrai si totalité active
    isAnnular: boolean;  // vrai si annularité active
}

export interface LunarEclipseState {
    kind: Astronomy.EclipseKind;
    phase: 'total' | 'partial' | 'penumbral';
    obscuration: number; // Fraction instantanée du disque lunaire couverte par l'ombre centrale
    isTotality: boolean;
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
    solarEclipse?: SolarEclipseState | null;
    lunarEclipse?: LunarEclipseState | null;
}

// ───────────────────── Objectif panoramique (projection azimutale) ─────────────────────
// Objectif à ÉCHELLE ANGULAIRE UNIFORME (px/° constant, aucune déformation), fixe par lieu :
// le champ est calibré sur la latitude pour que les levers/couchers extrêmes de la LUNE
// (déclinaison ±28.7°, lunistice majeur, englobe le Soleil ±23.44°) tiennent dans le cadre.
// Azimut de lever/coucher compté depuis le méridien : cos(e) = −sin(δ)/cos(φ) ⇒ e ∈ [acos(k), acos(−k)].
// Le paysage s'adapte au lieu (voir mosqueLayout) : aucun astre ne se couche derrière la mosquée.
const X_CENTER = (BANNER_SKY.xMin + BANNER_SKY.xMax) / 2; // 735 : méridien (Sud au N, Nord au S)
const OFF_SET_OUTER = 1420 - X_CENTER; // coucher le plus septentrional (Lune au lunistice)
const MAX_DECL = 28.7;                 // déclinaison lunaire maximale (+ parallaxe topocentrique)
const OBLIQUITY = 23.44;               // déclinaison solaire maximale

interface Lens { s: number; e1: number; e2: number }
const lensCache = new Map<number, Lens>();

function getLens(lat: number): Lens {
    const key = Math.round(lat * 10);
    const cached = lensCache.get(key);
    if (cached) return cached;
    const cosLat = Math.max(0.05, Math.cos((key / 10) * DEG2RAD));
    const k = Math.min(0.97, Math.sin(MAX_DECL * DEG2RAD) / cosLat);
    // Réfraction + demi-diamètre au seuil −0.8° : décalage azimutal ≈ 0.83°/cos φ (+ marge de sûreté)
    const margin = 0.5 + 1.5 / cosLat;
    const e1 = Math.max(5, Math.acos(k) / DEG2RAD - margin);
    const e2 = Math.min(178, Math.acos(-k) / DEG2RAD + margin);
    const L = { s: OFF_SET_OUTER / e2, e1, e2 };
    lensCache.set(key, L);
    return L;
}

export function getAzCenter(lat: number): number {
    return lat < 0 ? 0 : 180;
}

export function azAltToX(az: number, lat: number): number {
    const deltaAz = ((az - getAzCenter(lat) + 540) % 360) - 180;
    // Hémisphère Sud : on regarde le Nord, l'Est reste à gauche
    return X_CENTER + getLens(lat).s * (lat < 0 ? -deltaAz : deltaAz);
}

/** Échelle horizontale de l'objectif (px par degré d'azimut) pour la latitude. */
export function azimuthScale(lat: number): number {
    return getLens(lat).s;
}

/** Abscisse du coucher le plus méridional de l'année, Soleil et Lune confondus. */
export function southernmostSetX(lat: number): number {
    const L = getLens(lat);
    return X_CENTER + L.s * L.e1;
}

// ── Géométrie de la mosquée (groupe « wa-mosque » de bg1, coordonnées locales du dessin) ──
export const MOSQUE_LOCAL = { left: 1011.0, right: 1269.06, top: 46.0, base: 455.0 };
const MOSQUE_REF_SCALE = 0.5;    // échelle d'origine dans l'illustration
const MOSQUE_REF_BASE_Y = 452.5; // base d'origine (premier plan)
const MOSQUE_MIN_SCALE = 0.3;    // au-delà, la mosquée deviendrait illisible
const SET_CLEARANCE = 52;        // disque au ras de l'horizon (illusion ×1.35) + liseré

/** Rayon apparent du Soleil selon sa hauteur (même loi que calculateAstronomicalRadius, périhélie). */
function sunScreenRadius(alt: number): number {
    return R_REF * 1.017 * (1.0 + 0.35 * (1.0 - smoothstep(0, 20, alt)));
}

export interface MosqueLayout { scale: number; right: number; baseY: number; tx: number; ty: number }
const mosqueCache = new Map<string, MosqueLayout>();

/**
 * Placement réaliste de la mosquée pour le lieu :
 *  1. bord droit à gauche du coucher le plus méridional (Soleil et Lune) ;
 *  2. perspective de distance : plus elle est lointaine, plus elle est petite et proche de
 *     l'horizon. L'échelle est la plus grande qui laisse passer la trajectoire du solstice
 *     d'hiver (Soleil le plus bas de l'année) AU-DESSUS du minaret, disque compris.
 */
export function mosqueLayout(lat: number, originalRight: number, yTop: number = BANNER_SKY.yTop): MosqueLayout {
    const cacheKey = `${Math.round(lat * 10)}|${Math.round(yTop)}|${Math.round(originalRight)}`;
    const hit = mosqueCache.get(cacheKey);
    if (hit) return hit;

    const { yHorizon } = BANNER_SKY;

    // Trajectoire du solstice d'hiver local (δ = −23.44° vu de |φ|), échantillonnée par angle horaire
    const phi = Math.abs(lat) * DEG2RAD;
    const dec = -OBLIQUITY * DEG2RAD;
    const s = getLens(lat).s;
    const path: Array<{ x: number; y: number; r: number }> = [];
    for (let H = -180; H <= 180; H += 0.5) {
        const h = H * DEG2RAD;
        const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(h);
        const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / DEG2RAD;
        if (alt < 0) continue;
        // Azimut compté depuis le méridien (positif vers l'Ouest)
        const e = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / DEG2RAD;
        path.push({ x: X_CENTER + s * e, y: altitudeToY(alt, yTop), r: sunScreenRadius(alt) });
    }

    const mosqueW = (sc: number) => sc * (MOSQUE_LOCAL.right - MOSQUE_LOCAL.left);
    const baseAt = (sc: number) => yHorizon + (MOSQUE_REF_BASE_Y - yHorizon) * (sc / MOSQUE_REF_SCALE);
    const topAt = (sc: number) => baseAt(sc) - sc * (MOSQUE_LOCAL.base - MOSQUE_LOCAL.top);
    const blockedCount = (right: number, sc: number) => {
        const left = right - mosqueW(sc), topY = topAt(sc);
        let n = 0;
        for (const p of path) if (p.x + p.r > left && p.x - p.r < right && p.y + p.r > topY) n++;
        return n;
    };

    // Couloir autorisé : à gauche de tous les couchers, à droite de tous les levers (symétrie)
    const rightMax = Math.min(originalRight, southernmostSetX(lat) - SET_CLEARANCE);
    const leftMin = 2 * X_CENTER - rightMax;

    let best = { right: rightMax, scale: MOSQUE_MIN_SCALE, blocked: Number.POSITIVE_INFINITY };
    for (let right = rightMax; right - mosqueW(MOSQUE_MIN_SCALE) >= leftMin; right -= 8) {
        let sc = MOSQUE_REF_SCALE;
        while (sc > MOSQUE_MIN_SCALE && (right - mosqueW(sc) < leftMin || blockedCount(right, sc) > 0)) sc -= 0.005;
        sc = Math.max(MOSQUE_MIN_SCALE, sc);
        const blocked = right - mosqueW(sc) < leftMin ? Number.POSITIVE_INFINITY : blockedCount(right, sc);
        // Priorité : aucun masquage, puis la plus grande échelle, puis le moins de masquage, puis la plus à droite
        const better =
            (blocked === 0 && best.blocked > 0) ||
            (blocked === 0 && best.blocked === 0 && sc > best.scale + 1e-9) ||
            (blocked > 0 && best.blocked > 0 && blocked < best.blocked);
        if (better) best = { right, scale: sc, blocked };
        if (blocked === 0 && sc >= MOSQUE_REF_SCALE - 1e-9) break; // optimum atteint
    }

    const { right, scale } = best;
    const baseY = baseAt(scale);
    const layout = {
        scale,
        right,
        baseY,
        tx: right - scale * MOSQUE_LOCAL.right,
        ty: baseY - scale * MOSQUE_LOCAL.base,
    };
    mosqueCache.set(cacheKey, layout);
    return layout;
}

/** Marge entre le haut du cadre et le centre d'un astre au zénith (rayon max ≈ 37 px + liseré). */
export const ZENITH_MARGIN = 44;

/** Zénith aligné sur le haut réel du ciel visible (viewBox dépendant du ratio du conteneur). */
export function skyTopForViewBox(viewBoxY: number): number {
    return viewBoxY + ZENITH_MARGIN;
}

export function altitudeToY(alt: number, yTop: number = BANNER_SKY.yTop): number {
    const { yHorizon, pxPerDegBelow } = BANNER_SKY;
    const skyHeight = yHorizon - yTop;
    if (alt >= 0) {
        // Calibrate the responsive projection so the enlarged solar disk meets the horizon at chart scale.
        const horizonContactOffset = sunScreenRadius(BANNER_SUN_HORIZON_CONTACT_ALTITUDE);
        const projectionPower = skyHeight > horizonContactOffset
            ? Math.log(horizonContactOffset / skyHeight) /
            Math.log(BANNER_SUN_HORIZON_CONTACT_ALTITUDE / 90)
            : 1;
        return yHorizon - skyHeight * Math.pow(Math.min(alt, 90) / 90, projectionPower);
    }
    return yHorizon - Math.max(-5, alt) * pxPerDegBelow;
}

/**
 * Calcul rigoureux de la Trajectoire Réelle d'un astre (Diurnal Path).
 * Identique au calcul de la Voûte Céleste (CelestialMeridianSkyChart) : échantillonnage azimutal et altitudinal
 * d'un horizon à l'autre autour du transit méridien, reliant fidèlement les positions réelles de l'astre
 * avec ancrage exact sur la ligne d'horizon (y = 375) au lever comme au coucher.
 */
function computeRealDiurnalArc(
    body: Astronomy.Body,
    date: Date,
    lat: number,
    lon: number,
    obs: Astronomy.Observer,
    yTop: number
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
        let prevSample: { t: number; alt: number; az: number } | null = null;

        // Échantillonnage fin et continu (pas de 0.08h = 4.8 min) d'un horizon à l'autre
        for (let t = -14.0; t <= 14.0; t += 0.08) {
            const sampleTime = new Date(transitTime.getTime() + t * 3600000);
            const eq = Astronomy.Equator(body, sampleTime, obs, true, true);
            const h = Astronomy.Horizon(sampleTime, obs, eq.ra, eq.dec, 'normal');

            // Le centre reste visible jusqu'à ce que le bord supérieur du disque touche le terrain.
            if (prevSample && prevSample.alt < BANNER_ARC_HORIZON_ALTITUDE && h.altitude >= BANNER_ARC_HORIZON_ALTITUDE) {
                const frac = (BANNER_ARC_HORIZON_ALTITUDE - prevSample.alt) / (h.altitude - prevSample.alt);
                const az0 = prevSample.az + frac * (h.azimuth - prevSample.az);
                const x0 = azAltToX(az0, lat);
                const y0 = altitudeToY(BANNER_ARC_HORIZON_ALTITUDE, yTop);
                if (x0 >= 40 && x0 <= BANNER_SKY.width - 40) {
                    pts.push([x0, y0]);
                }
            }

            if (h.altitude >= BANNER_ARC_HORIZON_ALTITUDE) {
                const x = azAltToX(h.azimuth, lat);
                const y = altitudeToY(h.altitude, yTop);
                if (x >= 40 && x <= BANNER_SKY.width - 40) {
                    pts.push([x, y]);
                }
            }

            // Même seuil au coucher : l'arc et le fondu de l'astre partagent une limite apparente.
            if (prevSample && prevSample.alt >= BANNER_ARC_HORIZON_ALTITUDE && h.altitude < BANNER_ARC_HORIZON_ALTITUDE) {
                const frac = (BANNER_ARC_HORIZON_ALTITUDE - prevSample.alt) / (h.altitude - prevSample.alt);
                const az0 = prevSample.az + frac * (h.azimuth - prevSample.az);
                const x0 = azAltToX(az0, lat);
                const y0 = altitudeToY(BANNER_ARC_HORIZON_ALTITUDE, yTop);
                if (x0 >= 40 && x0 <= BANNER_SKY.width - 40) {
                    pts.push([x0, y0]);
                }
            }

            prevSample = { t, alt: h.altitude, az: h.azimuth };
        }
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
    obs: Astronomy.Observer,
    yTop: number
): Array<[number, number]> {
    const key = `${body}|${Math.floor(nowMs / 600000)}|${lat.toFixed(2)}|${lon.toFixed(2)}|${Math.round(yTop)}`;
    if (realArcCache.has(key)) return realArcCache.get(key)!;
    const arc = computeRealDiurnalArc(body, new Date(nowMs), lat, lon, obs, yTop);
    realArcCache.set(key, arc);
    if (realArcCache.size > 12) realArcCache.delete(realArcCache.keys().next().value as string);
    return arc;
}

function bodyState(
    body: Astronomy.Body,
    date: Date,
    lat: number,
    lon: number,
    obs: Astronomy.Observer,
    yTop: number
): { state: SkyBodyState; arc: Array<[number, number]> } {
    const nowMs = date.getTime();
    const eq = Astronomy.Equator(body, date, obs, true, true);
    const hor = Astronomy.Horizon(date, obs, eq.ra, eq.dec, 'normal');
    const x = azAltToX(hor.azimuth, lat);
    const y = altitudeToY(hor.altitude, yTop);
    const arcPts = cachedRealArc(body, nowMs, lat, lon, obs, yTop);

    const astroRad = calculateAstronomicalRadius(
        body === Astronomy.Body.Sun ? 'Sun' : 'Moon',
        eq.dist,
        hor.altitude
    );

    return {
        state: {
            alt: hor.altitude,
            az: hor.azimuth,
            x,
            y,
            distAu: eq.dist,
            distKm: astroRad.distKm,
            screenRadius: astroRad.screenRadius,
            angularRadiusDeg: astroRad.angularRadiusDeg,
        },
        arc: arcPts,
    };
}

interface EclipseEvents {
    solar: Astronomy.LocalSolarEclipseInfo | null;
    lunar: Astronomy.LunarEclipseInfo | null;
}

const eclipseEventCache = new Map<string, EclipseEvents>();

function computeEclipses(
    date: Date,
    obs: Astronomy.Observer
): { solar: SolarEclipseState | null; lunar: LunarEclipseState | null } {
    const dayStartMs = Math.floor(date.getTime() / 86400000) * 86400000;
    const dayEndMs = dayStartMs + 86400000;
    const key = `${dayStartMs}|${obs.latitude.toFixed(2)}|${obs.longitude.toFixed(2)}`;
    let events = eclipseEventCache.get(key);

    if (!events) {
        let solarEvent: Astronomy.LocalSolarEclipseInfo | null = null;
        let lunarEvent: Astronomy.LunarEclipseInfo | null = null;

        try {
            const candidate = Astronomy.SearchLocalSolarEclipse(new Date(dayStartMs - 6 * 3600000), obs);
            const beginsAt = candidate.partial_begin.time.date.getTime();
            const endsAt = candidate.partial_end.time.date.getTime();
            if (beginsAt < dayEndMs && endsAt >= dayStartMs) solarEvent = candidate;
        } catch { }

        try {
            const candidate = Astronomy.SearchLunarEclipse(new Date(dayStartMs - 24 * 3600000));
            const peakMs = candidate.peak.date.getTime();
            const eventStart = peakMs - candidate.sd_penum * 60000;
            const eventEnd = peakMs + candidate.sd_penum * 60000;
            if (eventStart < dayEndMs && eventEnd >= dayStartMs) lunarEvent = candidate;
        } catch { }

        events = { solar: solarEvent, lunar: lunarEvent };
        eclipseEventCache.set(key, events);
        if (eclipseEventCache.size > 64) {
            const oldestKey = eclipseEventCache.keys().next().value;
            if (oldestKey !== undefined) eclipseEventCache.delete(oldestKey);
        }
    }

    let solar: SolarEclipseState | null = null;
    let lunar: LunarEclipseState | null = null;

    const solarEvent = events.solar;
    if (solarEvent) {
        const beginsAt = solarEvent.partial_begin.time.date.getTime();
        const endsAt = solarEvent.partial_end.time.date.getTime();
        const now = date.getTime();
        if (now >= beginsAt && now <= endsAt) {
            const peakMs = solarEvent.peak.time.date.getTime();
            const halfDur = Math.max(1, (endsAt - beginsAt) / 2);
            const frac = 1 - Math.min(1, Math.abs(now - peakMs) / halfDur);
            const currentObscuration = solarEvent.obscuration * Math.sin((frac * Math.PI) / 2);
            const totalBegin = solarEvent.total_begin?.time.date.getTime();
            const totalEnd = solarEvent.total_end?.time.date.getTime();
            solar = {
                kind: solarEvent.kind,
                obscuration: clamp(currentObscuration, 0, 1),
                isTotality: solarEvent.kind === 'total' && totalBegin !== undefined && totalEnd !== undefined &&
                    now >= totalBegin && now <= totalEnd,
                isAnnular: solarEvent.kind === 'annular' && Math.abs(now - peakMs) < 180000,
            };
        }
    }

    const lunarEvent = events.lunar;
    if (lunarEvent) {
        const peakMs = lunarEvent.peak.date.getTime();
        const dtMin = Math.abs(date.getTime() - peakMs) / 60000;
        if (dtMin <= lunarEvent.sd_penum) {
            let phase: LunarEclipseState['phase'] = 'penumbral';
            if (lunarEvent.sd_total > 0 && dtMin <= lunarEvent.sd_total) phase = 'total';
            else if (lunarEvent.sd_partial > 0 && dtMin <= lunarEvent.sd_partial) phase = 'partial';

            const obscuration = phase === 'total'
                ? 1
                : phase === 'partial'
                    ? lunarEclipseObscuration(lunarEvent, dtMin)
                    : 0;

            lunar = {
                kind: lunarEvent.kind,
                phase,
                obscuration,
                isTotality: phase === 'total',
            };
        }
    }
    return { solar, lunar };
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

/** Aire de recouvrement de deux disques de rayons r1, r2 dont les centres sont à la distance d. */
function diskOverlapArea(r1: number, r2: number, d: number): number {
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a = r1 * r1 * Math.acos(clamp((d * d + r1 * r1 - r2 * r2) / (2 * d * r1), -1, 1));
    const b = r2 * r2 * Math.acos(clamp((d * d + r2 * r2 - r1 * r1) / (2 * d * r2), -1, 1));
    const c = 0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
    return a + b - c;
}

function lunarShadowOffset(moonRadius: number, obscuration: number): number {
    const shadowRadius = moonRadius * 1.25;
    let low = 0;
    let high = moonRadius + shadowRadius;
    const targetArea = Math.PI * moonRadius * moonRadius * clamp(obscuration, 0, 1);

    for (let i = 0; i < 24; i++) {
        const mid = (low + high) / 2;
        if (diskOverlapArea(moonRadius, shadowRadius, mid) > targetArea) low = mid;
        else high = mid;
    }
    return (low + high) / 2;
}

function lunarEclipseObscuration(eclipse: Astronomy.LunarEclipseInfo, elapsedMinutes: number): number {
    if (eclipse.sd_partial <= 0 || eclipse.obscuration <= 0) return 0;
    const peakOffset = lunarShadowOffset(1, eclipse.obscuration);
    const umbraRadius = 1.25;
    const externalContact = 1 + umbraRadius;
    const speed = Math.sqrt(Math.max(0, externalContact ** 2 - peakOffset ** 2)) / eclipse.sd_partial;
    const offset = Math.sqrt(peakOffset ** 2 + (elapsedMinutes * speed) ** 2);
    return clamp(diskOverlapArea(1, umbraRadius, offset) / Math.PI, 0, 1);
}

/** Au-delà du contact, distance angulaire (°) sur laquelle la direction rejoint la projection. */
const ECLIPSE_BLEND_DEG = 20;
/** Écart minimal ajouté au contact par degré de séparation réelle (raccord continu). */
const SEPARATION_FLOOR_PX_PER_DEG = 3;

/**
 * Position à l'écran de la Lune au voisinage du Soleil.
 * Les disques sont dessinés à ~135 px/° alors que l'objectif place les astres à ~6 px/° :
 * sans correction, les disques se chevaucheraient dès ~13° de séparation (fausse éclipse à
 * chaque nouvelle lune). Ici la géométrie locale est restituée À L'ÉCHELLE DES DISQUES :
 *  - séparation ≤ contact : distance = K · séparation, direction = direction réelle (repère local)
 *    ⇒ le recouvrement à l'écran est exactement celui du ciel (premier contact, totalité, anneau) ;
 *  - au-delà : raccord continu et monotone vers la position projetée, atteinte à contact + 20°.
 */
function eclipseAwareMoonXY(sun: SkyBodyState, moon: SkyBodyState, sepDeg: number, lat: number): { x: number; y: number } {
    const contact = sun.angularRadiusDeg + moon.angularRadiusDeg;
    const rPx = sun.screenRadius + moon.screenRadius;
    const px = moon.x - sun.x, py = moon.y - sun.y;
    const dProj = Math.hypot(px, py);
    // Plancher : les disques ne se touchent jamais à l'écran avant le contact réel
    const floor = rPx + (sepDeg - contact) * SEPARATION_FLOOR_PX_PER_DEG;
    if (sepDeg > contact && dProj >= floor && sepDeg >= contact + ECLIPSE_BLEND_DEG) {
        return { x: moon.x, y: moon.y };
    }

    const K = rPx / contact; // px par degré à l'échelle des disques

    // Direction projetée (objectif) et direction locale réelle (plan tangent, isotrope)
    let dAz = ((moon.az - sun.az + 540) % 360) - 180;
    if (lat < 0) dAz = -dAz;
    const lx = dAz * Math.cos(sun.alt * DEG2RAD);
    const ly = -(moon.alt - sun.alt);
    const ln = Math.hypot(lx, ly) || 1;
    const pn = dProj || 1;

    const sig = smoothstep(contact, contact + ECLIPSE_BLEND_DEG, sepDeg);
    let dx = lerp(lx / ln, px / pn, sig);
    let dy = lerp(ly / ln, py / pn, sig);
    const dn = Math.hypot(dx, dy) || 1;
    dx /= dn; dy /= dn;

    const D = sepDeg <= contact ? K * sepDeg : Math.max(dProj, floor);
    return { x: sun.x + dx * D, y: sun.y + dy * D };
}

export function computeSkyBodies(
    date: Date,
    lat: number,
    lon: number,
    yTop: number = BANNER_SKY.yTop
): SkyBodies {
    const obs = new Astronomy.Observer(lat, lon, 0);
    const sun = bodyState(Astronomy.Body.Sun, date, lat, lon, obs, yTop);
    const moon = bodyState(Astronomy.Body.Moon, date, lat, lon, obs, yTop);
    const moonView = getMoonView(date, lat, lon);
    const { solar, lunar } = computeEclipses(date, obs);

    // ── Géométrie Soleil–Lune réelle (topocentrique) : éclipses exactes ──
    let solarState = solar;
    let moonXY = { x: moon.state.x, y: moon.state.y };
    try {
        const sEq = Astronomy.Equator(Astronomy.Body.Sun, date, obs, true, true);
        const mEq = Astronomy.Equator(Astronomy.Body.Moon, date, obs, true, true);
        const sepDeg = Astronomy.AngleBetween(sEq.vec, mEq.vec);
        const thS = sun.state.angularRadiusDeg;
        const thM = moon.state.angularRadiusDeg;
        moonXY = eclipseAwareMoonXY(sun.state, moon.state, sepDeg, lat);
        if (solar) {
            solarState = {
                ...solar,
                // Fraction réelle de la surface solaire masquée à cet instant
                obscuration: clamp(diskOverlapArea(thS, thM, sepDeg) / (Math.PI * thS * thS), 0, 1),
                isTotality: sepDeg <= thM - thS,
                isAnnular: sepDeg <= thS - thM,
            };
        }
    } catch { }

    // ── Étoiles authentiques au-dessus de l'horizon en temps réel ──
    const stars: SkyStar[] = [];

    for (const s of BRIGHT_STARS) {
        try {
            const h0 = Astronomy.Horizon(date, obs, s.ra, s.dec, 'normal');
            if (h0.altitude > 0) {
                const x = azAltToX(h0.azimuth, lat);
                const y = altitudeToY(h0.altitude, yTop);

                // Cadre visible de la bannière (panorama d'envergure)
                if (x >= 20 && x <= BANNER_SKY.width - 20) {
                    const spec = STAR_SPECTRA[s.key] || {
                        core: '#FFFFFF',
                        glow: '#E2E8F0',
                        tint: 'rgba(226, 232, 240, 0.35)',
                        isSuperBright: false,
                    };

                    // Extinction atmosphérique physique (masse d'air Kasten & Young 1989 selon l'altitude réelle de l'étoile)
                    const airmass = calculateOpticalAirmass(h0.altitude);
                    const deltaMag = Math.min(3.5, BASE_EXTINCTION_MAG_PER_AIRMASS * airmass);
                    const effMag = s.mag + deltaMag;

                    // 1. Proximité : Plus l'étoile est proche (ex: Sirius 8.6 al), plus le cœur est défini
                    const logMin = Math.log(8.0);
                    const logMax = Math.log(3000.0);
                    const logD = Math.log(Math.max(8.0, s.distLy));
                    const proximityNorm = Math.max(0, Math.min(1, (logMax - logD) / (logMax - logMin)));

                    // 2. Magnitude visuelle effective : calcul calibré pour le nouvel espace céleste étendu
                    const magWeight = Math.max(0, Math.min(1, (2.8 - effMag) / 4.2));
                    const coreR = 1.8 + 2.2 * proximityNorm + 1.6 * magWeight; // 2.5px à 5.6px
                    const haloR = coreR * 0.65 + 1.2 + 2.4 * magWeight;
                    const glowR = coreR * 1.1 + 2.5 + 4.8 * magWeight;
                    const isSuper = spec.isSuperBright || effMag <= 0.6;
                    const spikeLen = isSuper ? glowR * 1.35 : 0;

                    stars.push({
                        key: s.key,
                        alt: h0.altitude,
                        az: h0.azimuth,
                        x,
                        y,
                        mag: effMag,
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
            x: moonXY.x,
            y: moonXY.y,
            illuminatedFraction: moonView.fraction,
            rotationDeg: moonView.limbClockAngleDeg,
            frameNumber: moonView.frameNumber,
        },
        sunArc: sun.arc,
        moonArc: moon.arc,
        stars,
        solarEclipse: solarState,
        lunarEclipse: lunar,
    };
}

// ───────────────────────── Rendu SVG ─────────────────────────
function arcPath(points: Array<[number, number]>): string {
    if (points.length < 2) return '';
    const zenithY = Math.min(...points.map(([, y]) => y));
    return buildPolylinePath(
        points.map(([x, y], index) => {
            if (index === 0) return { x, y, visible: true };

            const [previousX, previousY] = points[index - 1];
            const jump = Math.abs(x - previousX);
            const crossesZenith = jump <= 360 &&
                y <= zenithY + 12 &&
                previousY <= zenithY + 12;

            return { x, y, visible: jump <= 100 || crossesZenith };
        }),
        360
    );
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
    isRain?: boolean;
    conditionCode?: number;
    dustUgM3?: number;
    aerosolOpticalDepth?: number;
    visibilityM?: number;
}

export function buildSkyBodiesSvg(b: SkyBodies, opt: SkyBodiesRenderOptions): string {
    const isRain = !!opt.isRain || (opt.conditionCode !== undefined && opt.conditionCode >= 200 && opt.conditionCode < 600);
    const cloudCover = clamp(opt.cloudCoverPct / 100, 0, 1);
    // En cas de pluie ou de ciel couvert, le disque direct du Soleil est diffusé et voilé par la nébulosité
    const isDrizzleCode = opt.conditionCode !== undefined && opt.conditionCode >= 300 && opt.conditionCode < 400;
    const rainDim = isRain ? (isDrizzleCode ? 0.55 : 0.22) : 1.0;
    const cloudDim = (1 - 0.70 * cloudCover) * rainDim;

    const dust = opt.dustUgM3 ?? DEFAULT_ATMOSPHERE.dustUgM3;
    const aod = opt.aerosolOpticalDepth ?? DEFAULT_ATMOSPHERE.aerosolOpticalDepth;
    const vis = opt.visibilityM ?? DEFAULT_ATMOSPHERE.visibilityM;
    const dustFactor = computeDustFactor(dust, aod, vis);
    const effectiveAod = computeEffectiveAod(aod, dust);
    // Magnitude limite du ciel : la Lune haute et la brume diffusante noient les étoiles faibles
    const moonGlow = b.moon.illuminatedFraction * smoothstep(MOON_RISE_ALTITUDE, 25, b.moon.alt);
    const limitMag = 5.5 - 3.0 * moonGlow - 1.2 * dustFactor;
    let out = '';

    // ── Étoiles réelles au-dessus de l'horizon (Harvard spectra, magnitude, distance) ──
    const isSolarTotality = b.solarEclipse?.isTotality;
    if (b.stars && b.stars.length > 0 && (opt.sunAlt < 0 || isSolarTotality)) {
        let starsGroup = '';
        for (const st of b.stars) {
            let starOpacity = 0;
            if (isSolarTotality) {
                // En totalité d'éclipse solaire : les étoiles brillantes étincellent en plein jour
                starOpacity = Math.max(0, Math.min(1.0, (2.0 - st.mag) / 3.0));
            } else {
                const altStart = Math.min(-0.5, -1.0 - (st.mag + 1.5) * 1.5);
                const altFull = -12.0;
                if (opt.sunAlt <= altFull) {
                    starOpacity = 1.0;
                } else if (opt.sunAlt < altStart) {
                    const t = (altStart - opt.sunAlt) / (altStart - altFull);
                    starOpacity = Math.min(1.0, Math.max(0, 0.5 - 0.5 * Math.cos(t * Math.PI)));
                }
            }

            // Extinction douce à l'horizon terrestre
            const horizonFade = smoothstep(0.5, 3.5, st.alt);

            // Extinction par la colonne d'aérosols (Δm = 1,0857·ΔAOD·masse d'air) + magnitude limite du ciel
            let dustStarDim = 1.0;
            if (!isSolarTotality) {
                const dm = 1.0857 * Math.max(0, effectiveAod - CLEAN_AIR_AOD) * calculateOpticalAirmass(st.alt);
                const magFade = smoothstep(limitMag + 0.3, limitMag - 0.7, st.mag + dm);
                dustStarDim = Math.pow(10, -0.4 * dm) * magFade;
            }
            const effectiveStarOp = starOpacity * horizonFade * cloudDim * dustStarDim;

            if (effectiveStarOp <= 0.01) continue;

            const opStr = effectiveStarOp.toFixed(2);
            starsGroup +=
                `<g opacity="${opStr}">` +
                `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.glowR.toFixed(1)}" fill="${st.tintColor}"/>` +
                `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${st.haloR.toFixed(1)}" fill="${st.glowColor}" opacity="0.65"/>` +
                (st.spikeLen > 0
                    ? `<g stroke="${st.coreColor}" stroke-width="1.3" opacity="0.8" stroke-linecap="round">` +
                    `<line x1="${(st.x - st.spikeLen).toFixed(1)}" y1="${st.y.toFixed(1)}" x2="${(st.x + st.spikeLen).toFixed(1)}" y2="${st.y.toFixed(1)}"/>` +
                    `<line x1="${st.x.toFixed(1)}" y1="${(st.y - st.spikeLen).toFixed(1)}" x2="${st.x.toFixed(1)}" y2="${(st.y + st.spikeLen).toFixed(1)}"/>` +
                    `</g>`
                    : '') +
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
        const sunOp = (0.85 * sunArcVis).toFixed(2);
        out += `<path d="${sunD}" fill="none" stroke="#FDE047" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="6 7" opacity="${sunOp}"/>`;
    }
    const moonArcVis = smoothstep(-6, 0, b.moon.alt);
    const moonD = arcPath(b.moonArc);
    if (moonD && moonArcVis > 0.02) {
        const nightness = 1 - smoothstep(-8, 2, opt.sunAlt);
        const baseOp = 0.35 + 0.20 * nightness;
        const moonOp = (baseOp * moonArcVis).toFixed(2);
        if (parseFloat(moonOp) > 0.01) {
            out += `<path d="${moonD}" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="2 7" opacity="${moonOp}"/>`;
        }
    }

    // Rayons dynamiques selon distances astronomiques réelles
    const rSun = b.sun.screenRadius || 36;
    const rMoon = b.moon.screenRadius || 35;

    // Détection de conjonction / éclipse solaire à l'écran (géométrie à l'échelle des disques : exacte)
    const distToSunPx = Math.hypot(b.moon.x - b.sun.x, b.moon.y - b.sun.y);
    const isEclipsingSun = distToSunPx < (rSun + rMoon);
    const isTotality = b.solarEclipse?.isTotality || (isEclipsingSun && distToSunPx <= rMoon - rSun);

    // Seuil partagé avec le passage jour/crépuscule, calculé sur la même altitude apparente.
    const sunFade = smoothstep(BANNER_DAY_ALTITUDE, 0.4, opt.sunAlt);
    if (sunFade > 0.005) {
        const warm = clamp(opt.warmth, 0, 1);
        const core = lerpHex('#fffdf2', '#ff9a3c', warm);
        const halo = lerpHex('#fff1b8', '#ff7a2a', warm);
        // Le Soleil reste très lumineux à travers une couverture nuageuse non orageuse : voile léger seulement
        const sunDim = (1 - 0.30 * cloudCover) * rainDim;
        const op = (sunFade * (isTotality ? cloudDim : sunDim)).toFixed(2);

        if (isTotality) {
            // Couronne solaire majestueuse lors de la Totalité
            out +=
                `<defs>` +
                `<radialGradient id="wa-corona-outer">` +
                `<stop offset="0.25" stop-color="#ffffff" stop-opacity="0.85"/>` +
                `<stop offset="0.55" stop-color="#e0e7ff" stop-opacity="0.50"/>` +
                `<stop offset="0.80" stop-color="#818cf8" stop-opacity="0.22"/>` +
                `<stop offset="1" stop-color="#6366f1" stop-opacity="0"/>` +
                `</radialGradient>` +
                `<radialGradient id="wa-corona-inner">` +
                `<stop offset="0.55" stop-color="#ffffff" stop-opacity="1"/>` +
                `<stop offset="0.85" stop-color="#f8fafc" stop-opacity="0.75"/>` +
                `<stop offset="1" stop-color="#c7d2fe" stop-opacity="0"/>` +
                `</radialGradient>` +
                `</defs>` +
                `<g id="wa-sun-corona" opacity="${op}">` +
                `<circle cx="${b.sun.x.toFixed(1)}" cy="${b.sun.y.toFixed(1)}" r="${(rSun * 4.2).toFixed(1)}" fill="url(#wa-corona-outer)"/>` +
                `<circle cx="${b.sun.x.toFixed(1)}" cy="${b.sun.y.toFixed(1)}" r="${(rSun * 2.2).toFixed(1)}" fill="url(#wa-corona-inner)"/>` +
                // Protubérances chromosphériques roses/rubis aux bords du disque
                `<circle cx="${(b.sun.x + rSun * 0.95).toFixed(1)}" cy="${(b.sun.y - rSun * 0.31).toFixed(1)}" r="2.8" fill="#fb7185"/>` +
                `<circle cx="${(b.sun.x - rSun * 0.85).toFixed(1)}" cy="${(b.sun.y + rSun * 0.52).toFixed(1)}" r="2.4" fill="#fb7185"/>` +
                `</g>`;
        } else {
            out +=
                `<defs><radialGradient id="wa-sun-glow"><stop offset="0" stop-color="${halo}" stop-opacity="0.95"/>` +
                `<stop offset="0.25" stop-color="${halo}" stop-opacity="0.60"/>` +
                `<stop offset="0.55" stop-color="${halo}" stop-opacity="0.22"/><stop offset="1" stop-color="${halo}" stop-opacity="0"/></radialGradient></defs>` +
                `<g id="wa-sun" opacity="${op}">` +
                `<circle cx="${b.sun.x.toFixed(1)}" cy="${b.sun.y.toFixed(1)}" r="${(rSun * 6.5).toFixed(1)}" fill="url(#wa-sun-glow)"/>` +
                `<circle cx="${b.sun.x.toFixed(1)}" cy="${b.sun.y.toFixed(1)}" r="${rSun.toFixed(1)}" fill="${core}"/>` +
                `</g>`;
        }
    }

    // Lune : extinction complète dès le coucher effectif / Moonset (alt ≈ MOON_RISE_ALTITUDE)
    const moonFade = smoothstep(MOON_RISE_ALTITUDE, 0.4, b.moon.alt);
    if (moonFade > 0.005) {
        const nightness = 1 - smoothstep(-8, 4, opt.sunAlt);
        const moonOp = moonFade * cloudDim * lerp(0.55, 1, nightness);
        const cx = b.moon.x;
        const cy = b.moon.y;
        const r = rMoon;
        const lit = moonLitPath(cx, cy, r, b.moon.illuminatedFraction);

        const isLunarTotality = b.lunarEclipse?.isTotality;
        const isLunarPartial = b.lunarEclipse?.phase === 'partial';

        let darkSideFill = '#070b14';
        let darkSideOp = '1.0';
        let glowColor = '#cfe0ff';
        let glowOp = ((0.15 + 0.85 * nightness) * (0.20 + 0.80 * b.moon.illuminatedFraction) * nightness).toFixed(2);
        if (isLunarTotality) {
            glowColor = '#991b1b';
            glowOp = '0.55';
        } else if (isEclipsingSun) {
            glowOp = '0';
        } else if (dustFactor > 0.05) {
            // Diffusion vers l'avant (Mie scattering) par les aérosols de sable : halo chaud et plus étendu
            glowColor = lerpHex('#cfe0ff', '#fcd34d', dustFactor * 0.85);
            const boostedGlow = Math.min(0.85, parseFloat(glowOp) + dustFactor * 0.22 * nightness);
            glowOp = boostedGlow.toFixed(2);
        }

        const moonHaloR = (r * (dustFactor > 0.1 ? 4.2 : 3.4)).toFixed(1);

        const moonPath = Math.max(0, calculateOpticalAirmass(Math.max(0, b.moon.alt)) - 1);
        const moonRed = clamp(1 - Math.exp(-1.2 * Math.max(effectiveAod, 0.1) * moonPath * 0.8), 0, 1);
        const moonLitColor = lerpHex('#f2ecd6', '#fed7aa', moonRed * 0.8);

        const lunarObscuration = b.lunarEclipse?.obscuration ?? 0;
        const shadowOffset = lunarShadowOffset(r, lunarObscuration);

        out +=
            `<defs><radialGradient id="wa-moon-glow"><stop offset="0" stop-color="${glowColor}" stop-opacity="0.45"/>` +
            `<stop offset="1" stop-color="${glowColor}" stop-opacity="0"/></radialGradient>` +
            (isLunarPartial
                ? `<mask id="wa-moon-disc-mask" maskUnits="userSpaceOnUse"><rect x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(2 * r).toFixed(1)}" height="${(2 * r).toFixed(1)}" fill="#000"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff"/></mask>`
                : '') +
            `</defs>` +
            `<g id="wa-moon" opacity="${isEclipsingSun ? '1.00' : moonOp.toFixed(2)}">` +
            (parseFloat(glowOp) > 0.02
                ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${moonHaloR}" fill="url(#wa-moon-glow)" opacity="${glowOp}"/>`
                : '') +
            (lit && !isEclipsingSun && !isLunarTotality
                ? `<g transform="rotate(${b.moon.rotationDeg.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})"><path d="${lit}" fill="${moonLitColor}"/></g>`
                : '') +
            (isEclipsingSun
                ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${darkSideFill}" opacity="${darkSideOp}"/>`
                : '') +
            (isLunarTotality && !isEclipsingSun
                ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#b45309" opacity="0.92"/>`
                : '') +
            (isLunarPartial && !isEclipsingSun && lunarObscuration > 0.005
                ? `<circle cx="${(cx + shadowOffset).toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 1.25).toFixed(1)}" fill="#7f1d1d" opacity="0.88" mask="url(#wa-moon-disc-mask)"/>`
                : '') +
            `</g>`;
    }

    return out;
}