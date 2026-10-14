// AUTO-GENERATED par scripts/measure-moon-frames.py — ne pas éditer à la main.
// Mesures réalisées sur les 236 photos NASA SVS 4310 (seuil de luminance 20.0).
// Indice i = frame (i + 1).

export const MOON_FRAME_COUNT = 236;

/** 'measured' = mesuré sur les images ; 'analytic' = valeurs théoriques de repli (90°/270°). */
export const MOON_FRAME_DATA_SOURCE: 'measured' | 'analytic' = 'measured';

/** Fraction éclairée (0..1) de chaque photo. */
export const MOON_FRAME_FRACTION: number[] = [
  0.0000, 0.0000, 0.0003, 0.0019, 0.0038, 0.0060, 0.0073, 0.0090, 0.0122, 0.0153,
  0.0180, 0.0215, 0.0257, 0.0296, 0.0344, 0.0398, 0.0452, 0.0504, 0.0557, 0.0610,
  0.0677, 0.0753, 0.0828, 0.0912, 0.1001, 0.1080, 0.1157, 0.1242, 0.1320, 0.1398,
  0.1487, 0.1594, 0.1683, 0.1773, 0.1888, 0.2007, 0.2118, 0.2230, 0.2346, 0.2458,
  0.2571, 0.2701, 0.2836, 0.2967, 0.3098, 0.3210, 0.3334, 0.3446, 0.3566, 0.3677,
  0.3798, 0.3919, 0.4059, 0.4198, 0.4333, 0.4454, 0.4578, 0.4719, 0.4843, 0.4975,
  0.5093, 0.5241, 0.5365, 0.5497, 0.5653, 0.5804, 0.5959, 0.6095, 0.6223, 0.6366,
  0.6511, 0.6640, 0.6774, 0.6885, 0.7006, 0.7140, 0.7272, 0.7387, 0.7487, 0.7615,
  0.7737, 0.7852, 0.7959, 0.8072, 0.8186, 0.8279, 0.8385, 0.8484, 0.8609, 0.8709,
  0.8785, 0.8876, 0.8963, 0.9037, 0.9120, 0.9206, 0.9280, 0.9355, 0.9429, 0.9487,
  0.9536, 0.9600, 0.9656, 0.9704, 0.9761, 0.9813, 0.9859, 0.9896, 0.9926, 0.9960,
  0.9990, 1.0000, 1.0000, 1.0000, 1.0000, 1.0000, 1.0000, 1.0000, 1.0000, 1.0000,
  1.0000, 1.0000, 1.0000, 1.0000, 1.0000, 1.0000, 0.9980, 0.9956, 0.9926, 0.9889,
  0.9851, 0.9809, 0.9764, 0.9709, 0.9652, 0.9600, 0.9541, 0.9469, 0.9406, 0.9329,
  0.9267, 0.9184, 0.9090, 0.9008, 0.8923, 0.8829, 0.8746, 0.8663, 0.8565, 0.8471,
  0.8388, 0.8287, 0.8186, 0.8075, 0.7965, 0.7843, 0.7731, 0.7622, 0.7512, 0.7383,
  0.7255, 0.7121, 0.6982, 0.6845, 0.6722, 0.6583, 0.6462, 0.6330, 0.6216, 0.6083,
  0.5947, 0.5809, 0.5668, 0.5531, 0.5405, 0.5272, 0.5141, 0.5008, 0.4883, 0.4756,
  0.4644, 0.4530, 0.4387, 0.4271, 0.4137, 0.4009, 0.3868, 0.3727, 0.3592, 0.3468,
  0.3332, 0.3219, 0.3095, 0.2969, 0.2841, 0.2718, 0.2613, 0.2487, 0.2374, 0.2274,
  0.2162, 0.2045, 0.1949, 0.1840, 0.1750, 0.1658, 0.1544, 0.1453, 0.1362, 0.1260,
  0.1177, 0.1094, 0.1020, 0.0939, 0.0859, 0.0782, 0.0709, 0.0655, 0.0594, 0.0522,
  0.0470, 0.0416, 0.0347, 0.0299, 0.0250, 0.0220, 0.0183, 0.0146, 0.0123, 0.0102,
  0.0077, 0.0054, 0.0037, 0.0016, 0.0000, 0.0000,
];

/** true = Lune croissante (éclairée à l'ouest), false = décroissante. */
export const MOON_FRAME_WAXING: boolean[] = [
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false,
];

/** Angle HORAIRE (0..360°) depuis le haut de la photo vers le milieu du limbe éclairé. */
export const MOON_FRAME_LIMB_CW: number[] = [
  86.45, 86.45, 86.45, 86.45, 86.45, 86.45, 87.60, 88.73, 88.52, 87.61,
  87.99, 89.30, 90.11, 90.52, 90.30, 89.87, 89.93, 89.78, 89.61, 89.36,
  89.25, 89.32, 89.41, 89.65, 89.96, 90.11, 90.23, 89.97, 89.67, 89.45,
  89.23, 89.09, 89.16, 89.22, 89.26, 89.44, 89.45, 89.19, 89.29, 89.46,
  89.67, 89.72, 89.48, 89.29, 89.25, 89.18, 89.18, 89.16, 89.16, 89.12,
  89.15, 89.05, 89.05, 89.17, 89.18, 89.21, 89.22, 88.94, 88.87, 89.07,
  89.22, 89.25, 89.23, 89.32, 89.47, 89.50, 89.42, 89.22, 89.19, 89.29,
  89.31, 89.34, 89.38, 89.46, 89.30, 89.14, 89.15, 89.19, 89.16, 89.35,
  89.43, 89.25, 89.08, 89.16, 89.35, 89.48, 89.48, 89.38, 89.56, 89.87,
  89.85, 89.83, 89.82, 89.77, 89.86, 89.83, 89.68, 89.65, 89.55, 89.16,
  89.21, 89.32, 89.57, 89.67, 90.54, 90.90, 90.90, 90.90, 90.90, 90.90,
  90.90, 90.90, 90.90, 90.90, 90.90, 90.90, 90.90, 90.90, 270.86, 270.86,
  270.86, 270.86, 270.86, 270.86, 270.86, 270.86, 270.86, 270.86, 270.86, 270.86,
  270.86, 270.86, 270.20, 270.55, 270.70, 270.61, 270.70, 270.44, 269.95, 269.91,
  269.98, 270.46, 270.68, 270.95, 270.95, 270.88, 270.78, 270.80, 270.63, 270.70,
  270.94, 270.89, 270.89, 270.79, 270.67, 270.55, 270.75, 270.90, 271.03, 270.92,
  270.82, 270.88, 270.78, 270.70, 270.71, 270.72, 270.75, 270.75, 270.66, 270.60,
  270.64, 270.70, 270.77, 270.86, 270.67, 270.55, 270.64, 270.72, 270.76, 270.65,
  270.65, 270.75, 270.71, 270.62, 270.53, 270.57, 270.77, 270.80, 270.70, 270.55,
  270.63, 270.57, 270.30, 270.32, 270.39, 270.47, 270.59, 270.61, 270.53, 270.35,
  270.57, 270.75, 270.72, 270.67, 270.39, 270.37, 270.72, 270.85, 270.90, 271.01,
  271.03, 271.00, 271.11, 271.10, 271.14, 270.79, 270.29, 270.17, 270.29, 270.73,
  270.95, 271.54, 272.83, 272.89, 272.73, 272.64, 273.11, 273.71, 273.85, 273.54,
  272.29, 270.45, 270.45, 270.45, 270.45, 270.45,
];

/** true = limbe réellement mesuré ; false = recopié du voisin (nouvelle / pleine lune). */
export const MOON_FRAME_LIMB_MEASURED: boolean[] = [
  false, false, false, false, false, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, false, false, false, false, false, false, false, false, false,
  false, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true,
  true, true, false, false, false, false,
];
