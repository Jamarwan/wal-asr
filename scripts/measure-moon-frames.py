#!/usr/bin/env python3
"""
measure-moon-frames.py — mesure, sur chacune des photos NASA (moon.0001.jpg … moon.0236.jpg), :
  - la fraction éclairée réelle de l'image,
  - la direction réelle du limbe éclairé (angle HORAIRE depuis le haut de l'image),
  - si la phase est croissante ou décroissante (ordre des frames : nouvelle lune → pleine lune → nouvelle lune).
Écrit src/lib/moonFrameData.ts, utilisé par moonFrameMath.ts / moonDisplay.ts.

Pourquoi : les photos viennent d'UNE lunaison de référence. Leur inclinaison propre dépend de la position
de la Lune sur l'écliptique à cette date et s'écarte de 90°/270° jusqu'à ±30°. Au lieu de supposer 90/270,
on MESURE l'angle de chaque image et on applique   rotation = angle voulu dans le ciel − angle propre de l'image.

Usage (depuis la racine du projet) :
    pip install pillow numpy
    python scripts/measure-moon-frames.py
    python scripts/measure-moon-frames.py --dir src/assets/moonPhases --out src/lib/moonFrameData.ts --threshold 8
    python scripts/measure-moon-frames.py --report moon-frames-report.json
"""
import argparse, glob, json, math, os, re, sys
import numpy as np
from PIL import Image

if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass


def load_gray(path):
    return np.asarray(Image.open(path).convert("L"), dtype=np.float32)


def frame_number(path):
    m = re.search(r"moon\.(\d+)\.jpe?g$", os.path.basename(path), re.I)
    return int(m.group(1)) if m else None


def lit_mask(gray, threshold):
    return gray > threshold


def estimate_center(gray_full, threshold):
    """Centre du disque = centroïde de la frame la plus éclairée (pleine lune)."""
    m = lit_mask(gray_full, threshold)
    ys, xs = np.nonzero(m)
    return float(xs.mean()), float(ys.mean()), math.sqrt(m.sum() / math.pi)


def measure_frame(gray, threshold, center, global_radius, per_frame_radius=True):  # noqa
    h, w = gray.shape
    yy, xx = np.mgrid[0:h, 0:w]
    dx, dy = xx - center[0], yy - center[1]
    r = np.hypot(dx, dy)
    m = lit_mask(gray, threshold) & (r <= global_radius * 1.15)
    n = int(m.sum())
    if n < 40:
        return dict(n=n, fraction=0.0, limb=None, radius=global_radius)
    radius = global_radius
    if per_frame_radius and n > 400:
        radius = float(np.percentile(r[m], 99.5))
        if abs(radius - global_radius) / global_radius > 0.15:  # valeur aberrante -> rayon global
            radius = global_radius
    disc = math.pi * radius * radius
    f1 = n / disc
    # Le terminateur est progressif : un seuil de luminance sous-estime la zone éclairée.
    # On mesure à t et à 2t, puis on extrapole linéairement vers un seuil nul (f0 = 2·f(t) − f(2t)).
    n2 = int((lit_mask(gray, 2 * threshold) & (r <= global_radius * 1.15)).sum())
    fraction = min(1.0, max(f1, 2 * f1 - n2 / disc))
    cx, cy = float(dx[m].mean()), float(dy[m].mean())
    # angle HORAIRE depuis le haut (y de l'image vers le bas)
    limb = math.degrees(math.atan2(cx, -cy)) % 360.0
    return dict(n=n, fraction=fraction, limb=limb, radius=radius)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", default="src/assets/moonPhases")
    ap.add_argument("--out", default="src/lib/moonFrameData.ts")
    ap.add_argument("--threshold", type=float, default=8.0, help="seuil de luminance (0-255) au-dessus duquel un pixel est éclairé")
    ap.add_argument("--min-fraction", type=float, default=0.004)
    ap.add_argument("--max-fraction", type=float, default=0.985)
    ap.add_argument("--report", default=None)
    ap.add_argument("--no-per-frame-radius", action="store_true")
    a = ap.parse_args()

    files = sorted(glob.glob(os.path.join(a.dir, "moon.*.jp*g")), key=lambda p: frame_number(p) or 0)
    nums = [frame_number(p) for p in files]
    if not files or nums != list(range(1, len(files) + 1)):
        sys.exit(f"Frames introuvables ou numérotation non continue dans {a.dir} ({len(files)} fichiers)")
    count = len(files)
    grays = [load_gray(p) for p in files]
    areas = [int(lit_mask(g, a.threshold).sum()) for g in grays]
    cx, cy, R0 = estimate_center(grays[int(np.argmax(areas))], a.threshold)
    print(f"{count} frames · centre ({cx:.1f}, {cy:.1f}) · rayon {R0:.1f}px · seuil {a.threshold}")

    meas = [measure_frame(g, a.threshold, (cx, cy), R0, not a.no_per_frame_radius) for g in grays]
    frac = [m["fraction"] for m in meas]

    # Croissante / décroissante : de la nouvelle lune à la pleine lune, cycliquement.
    # Autour de ces deux extrêmes la fraction est quasi constante : on prend le CENTRE du plateau, pas un simple argmax.
    def plateau_center(extreme_idx, test):
        rel = [0]
        for step in (1, -1):
            d = 1
            while d < count and test(frac[(extreme_idx + step * d) % count]):
                rel.append(step * d)
                d += 1
        return (extreme_idx + int(round(sum(rel) / len(rel)))) % count

    fmax, fmin = max(frac), min(frac)
    i_full = plateau_center(int(np.argmax(frac)), lambda v: v >= fmax - 0.004)
    i_new = plateau_center(int(np.argmin(frac)), lambda v: v <= fmin + 0.004)
    waxing = [False] * count
    i = i_new
    while True:
        waxing[i] = True
        if i == i_full:
            break
        i = (i + 1) % count

    measured = [m["limb"] is not None and a.min_fraction < m["fraction"] < a.max_fraction and m["n"] >= 150 for m in meas]
    limb = [m["limb"] if ok else None for m, ok in zip(meas, measured)]

    # Remplir les frames sans limbe mesurable (nouvelle / pleine lune) avec le plus proche voisin mesuré du même côté
    filled = list(limb)
    for k in range(count):
        if filled[k] is not None:
            continue
        for d in range(1, count):
            for j in ((k - d) % count, (k + d) % count):
                if limb[j] is not None and waxing[j] == waxing[k]:
                    filled[k] = limb[j]
                    break
            if filled[k] is not None:
                break
        if filled[k] is None:
            filled[k] = 90.0 if waxing[k] else 270.0

    # Contrôles de cohérence
    wax_ok = [l for l, w in zip(limb, waxing) if l is not None and w]
    wan_ok = [l for l, w in zip(limb, waxing) if l is not None and not w]
    right = sum(1 for l in wax_ok if 0 < l < 180) / max(1, len(wax_ok))
    left = sum(1 for l in wan_ok if 180 < l < 360) / max(1, len(wan_ok))
    print(f"nouvelle lune : frame {i_new + 1} · pleine lune : frame {i_full + 1}")
    print(f"croissante : éclairée à DROITE dans {right:.0%} des frames mesurées ; décroissante : à GAUCHE dans {left:.0%}")
    if right < 0.9 or left < 0.9:
        print("⚠ ATTENTION : l'image semble en miroir (est/ouest inversés) ou l'ordre des frames n'est pas nouvelle→pleine→nouvelle.")
    dw = [((l - 90 + 180) % 360) - 180 for l in wax_ok]
    dn = [((l - 270 + 180) % 360) - 180 for l in wan_ok]
    if dw and dn:
        print(f"écart propre au 90°/270° supposé jusqu'ici : croissante {min(dw):+.1f}° … {max(dw):+.1f}° · décroissante {min(dn):+.1f}° … {max(dn):+.1f}°")
    bad = [k + 1 for k in range(1, count) if (waxing[k] == waxing[k - 1]) and abs(frac[k] - frac[k - 1]) > 0.06]
    if bad:
        print(f"⚠ sauts de fraction anormaux aux frames : {bad[:12]}")

    def arr(vals, fmt):
        rows = [", ".join(fmt(v) for v in vals[i:i + 10]) for i in range(0, len(vals), 10)]
        return "[\n  " + ",\n  ".join(rows) + ",\n]"

    ts = f"""// AUTO-GENERATED par scripts/measure-moon-frames.py — ne pas éditer à la main.
// Mesures réalisées sur les {count} photos NASA SVS 4310 (seuil de luminance {a.threshold}).
// Indice i = frame (i + 1).

export const MOON_FRAME_COUNT = {count};

/** 'measured' = mesuré sur les images ; 'analytic' = valeurs théoriques de repli (90°/270°). */
export const MOON_FRAME_DATA_SOURCE: 'measured' | 'analytic' = 'measured';

/** Fraction éclairée (0..1) de chaque photo. */
export const MOON_FRAME_FRACTION: number[] = {arr(frac, lambda v: f"{v:.4f}")};

/** true = Lune croissante (éclairée à l'ouest), false = décroissante. */
export const MOON_FRAME_WAXING: boolean[] = {arr(waxing, lambda v: 'true' if v else 'false')};

/** Angle HORAIRE (0..360°) depuis le haut de la photo vers le milieu du limbe éclairé. */
export const MOON_FRAME_LIMB_CW: number[] = {arr(filled, lambda v: f"{v:.2f}")};

/** true = limbe réellement mesuré ; false = recopié du voisin (nouvelle / pleine lune). */
export const MOON_FRAME_LIMB_MEASURED: boolean[] = {arr(measured, lambda v: 'true' if v else 'false')};
"""
    with open(a.out, "w", encoding="utf-8") as fh:
        fh.write(ts)
    print(f"écrit : {a.out}")
    if a.report:
        with open(a.report, "w", encoding="utf-8") as fh:
            json.dump([dict(frame=k + 1, fraction=frac[k], waxing=waxing[k], limbCW=filled[k], measured=measured[k], pixels=meas[k]["n"]) for k in range(count)], fh, indent=1)
        print(f"rapport : {a.report}")


if __name__ == "__main__":
    main()
