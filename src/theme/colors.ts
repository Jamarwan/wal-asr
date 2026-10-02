import { WALASR_GOLD_PALETTE } from '../components/GoldBorderCard';
export { WALASR_GOLD_PALETTE };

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
  gold: WALASR_GOLD_PALETTE.radiant, // Or rayonnant officiel Wal-Asr (identique en mode clair et sombre)
  goldLight: WALASR_GOLD_PALETTE.specular, // Éclat or blanc zénithal
  goldMuted: 'rgba(207, 174, 104, 0.16)',
  goldText: WALASR_GOLD_PALETTE.radiant,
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

export function getThemeColors(isDark: boolean): ThemeColors {
  return isDark ? DarkColors : LightColors;
}
