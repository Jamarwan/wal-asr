import { GoldThemeKey } from '../lib/settingsService';

export interface WalAsrGoldPalette {
  colors: readonly [string, string, string, string, string, string, string];
  locations: readonly [number, number, number, number, number, number, number];
  specular: string; // Éclat spéculaire zénithal
  radiant: string;  // Teinte or principale
  warm: string;     // Or chaud intermédiaire
  deep: string;     // Or profond d'ombre
}

/**
 * Palette dorée 24K Céleste (03_walasr-logo-gold.svg)
 * 7 points d'arrêt (stops) pour un rendu métallique haute fidélité
 */
export const WALASR_GOLD_PALETTE: WalAsrGoldPalette = {
  colors: [
    '#835e24',
    '#b18336',
    '#cfae68',
    '#f8e8ac',
    '#d4b672',
    '#bb8b39',
    '#835e24',
  ] as const,
  locations: [0, 0.16, 0.34, 0.51, 0.69, 0.84, 1.0] as const,
  specular: '#f8e8ac',
  radiant: '#cfae68',
  warm: '#b18336',
  deep: '#835e24',
};

/**
 * Palette Or Rose Impérial extraite de Fichier 3.svg
 * 7 points d'arrêt (stops) pour un rendu haute joaillerie
 */
export const WALASR_ROSE_GOLD_PALETTE: WalAsrGoldPalette = {
  colors: [
    '#a9554c',
    '#c2837a',
    '#d6a69d',
    '#fff1e8',
    '#dfb0a6',
    '#c47a70',
    '#a9554c',
  ] as const,
  locations: [0, 0.16, 0.34, 0.51, 0.69, 0.84, 1.0] as const,
  specular: '#fff1e8',
  radiant: '#d6a69d',
  warm: '#c2837a',
  deep: '#a9554c',
};

export { WALASR_GOLD_PALETTE as defaultGoldPalette };

export const DarkColors = {
  bg: '#121316',
  card: '#1C1E22',
  cardBorder: '#2E323B',
  cardAlt: '#25282F',
  emerald: '#46A081',
  emeraldLight: '#62B89A',
  emeraldMuted: 'rgba(70, 160, 129, 0.15)',
  emeraldTint: '#13382C',
  gold: WALASR_GOLD_PALETTE.radiant, // Or rayonnant Wal-Asr (03_walasr-logo-gold.svg)
  goldLight: WALASR_GOLD_PALETTE.specular, // Éclat or blanc zénithal
  goldMuted: 'rgba(207, 174, 104, 0.16)',
  goldText: WALASR_GOLD_PALETTE.specular,
  goldWarm: WALASR_GOLD_PALETTE.warm,
  goldDeep: WALASR_GOLD_PALETTE.deep,
  goldPalette: WALASR_GOLD_PALETTE, // Dégradé or métallique complet (7 stops)
  cyan: '#38BDF8',
  cyanMuted: 'rgba(56, 189, 248, 0.15)',
  indigo: '#818CF8',
  indigoMuted: 'rgba(129, 140, 248, 0.15)',
  textPrimary: '#F2E7D2',
  textSecondary: '#C5BEB3',
  textMuted: '#8E887E',
  line: '#2E323B',
  badgeBg: '#0f4d44',
  sectionBadgeBg: '#0f4d44',
  sectionBadgeBorder: WALASR_GOLD_PALETTE.radiant,
  sectionBadgeText: '#f2e7d2',
  sectionBadgeIcon: '#f2e7d2',
  border: '#2E323B',
  borderGold: WALASR_GOLD_PALETTE.radiant,
  bgPrimary: '#121316',
  bgSecondary: '#1C1E22',
  bgCard: '#25282F',
  modalOverlay: 'rgba(0, 0, 0, 0.80)',
  isDark: true,
};

export const LightColors = {
  bg: '#FAF7F2',
  card: '#F3EFEA',
  cardBorder: '#E5E0D8',
  cardAlt: '#F3EFEA',
  emerald: '#00798e',
  emeraldLight: '#0097b2',
  emeraldMuted: 'rgba(0, 121, 142, 0.14)',
  emeraldTint: 'rgba(0, 121, 142, 0.08)',
  gold: WALASR_GOLD_PALETTE.warm, // Or chaud officiel Wal-Asr (#B18336) pour lisibilité et éclat doré sur fond ivoire/sable
  goldLight: WALASR_GOLD_PALETTE.specular, // Éclat or blanc zénithal
  goldMuted: 'rgba(207, 174, 104, 0.16)',
  goldText: WALASR_GOLD_PALETTE.warm,
  goldWarm: WALASR_GOLD_PALETTE.warm,
  goldDeep: WALASR_GOLD_PALETTE.deep,
  goldPalette: WALASR_GOLD_PALETTE, // Dégradé or métallique complet (7 stops)
  cyan: '#0284C7',
  cyanMuted: 'rgba(2, 132, 199, 0.12)',
  indigo: '#4F46E5',
  indigoMuted: 'rgba(79, 70, 229, 0.12)',
  textPrimary: '#1A1814',
  textSecondary: '#475569',
  textMuted: '#6B6660',
  line: '#EDE8DF',
  badgeBg: '#00798e',
  sectionBadgeBg: '#00798e',
  sectionBadgeBorder: WALASR_GOLD_PALETTE.radiant,
  sectionBadgeText: '#f2e7d2',
  sectionBadgeIcon: '#f2e7d2',
  border: '#E5E0D8',
  borderGold: WALASR_GOLD_PALETTE.radiant,
  bgPrimary: '#FAF7F2',
  bgSecondary: '#F3EFEA',
  bgCard: '#F3EFEA',
  modalOverlay: 'rgba(26, 24, 20, 0.45)',
  isDark: false,
};

export type ThemeColors = typeof DarkColors;
export const Colors = DarkColors;
export const colors = DarkColors;

export function getThemeColors(isDark: boolean, goldTheme: GoldThemeKey = 'gold_24k'): ThemeColors {
  const isBordeaux = goldTheme === 'rose_gold';
  const isTerracotta = isBordeaux;
  const isCafe = goldTheme === 'cafe' || goldTheme === 'soft_pink';
  const isSoftPink = isCafe;

  const currentGoldPalette = isBordeaux ? WALASR_ROSE_GOLD_PALETTE : WALASR_GOLD_PALETTE;

  if (isDark) {
    return {
      ...DarkColors,
      gold: currentGoldPalette.radiant,
      goldLight: currentGoldPalette.specular,
      goldMuted: 'rgba(207, 174, 104, 0.16)',
      goldText: currentGoldPalette.specular,
      goldWarm: currentGoldPalette.warm,
      goldDeep: currentGoldPalette.deep,
      goldPalette: currentGoldPalette,
      sectionBadgeBorder: currentGoldPalette.radiant,
      borderGold: currentGoldPalette.radiant,
      badgeBg: '#0f4d44',
      sectionBadgeBg: '#0f4d44',
    };
  }

  // Mode Clair
  const accentColor = isCafe ? '#6F4E37' : isBordeaux ? '#7F1734' : '#00798e';
  const accentLight = isCafe ? '#8C6346' : isBordeaux ? '#9E2345' : '#0097b2';
  const accentMuted = isCafe
    ? 'rgba(111, 78, 55, 0.16)'
    : isBordeaux
    ? 'rgba(127, 23, 52, 0.16)'
    : 'rgba(0, 121, 142, 0.14)';
  const accentTint = isCafe
    ? 'rgba(111, 78, 55, 0.08)'
    : isBordeaux
    ? 'rgba(127, 23, 52, 0.08)'
    : 'rgba(0, 121, 142, 0.08)';

  return {
    ...LightColors,
    emerald: accentColor,
    emeraldLight: accentLight,
    emeraldMuted: accentMuted,
    emeraldTint: accentTint,
    badgeBg: accentColor,
    sectionBadgeBg: accentColor,
    gold: currentGoldPalette.warm, // Or chaud officiel Wal-Asr (#B18336) - éclat doré haute lisibilité
    goldLight: currentGoldPalette.specular,
    goldMuted: 'rgba(207, 174, 104, 0.16)',
    goldText: currentGoldPalette.warm,
    goldWarm: currentGoldPalette.warm,
    goldDeep: currentGoldPalette.deep,
    goldPalette: currentGoldPalette,
    sectionBadgeBorder: currentGoldPalette.radiant,
    borderGold: currentGoldPalette.radiant,
  };
}
