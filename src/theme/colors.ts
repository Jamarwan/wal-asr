export const DarkColors = {
  bg: '#121316',
  card: '#1C1E22',
  cardBorder: '#2E323B',
  cardAlt: '#25282F',
  emerald: '#46A081',
  emeraldLight: '#62B89A',
  emeraldMuted: 'rgba(70, 160, 129, 0.15)',
  emeraldTint: '#13382C',
  gold: '#F59E0B',
  goldLight: '#FBBF24',
  goldMuted: 'rgba(245, 158, 11, 0.15)',
  goldText: '#FDE68A',
  cyan: '#38BDF8',
  cyanMuted: 'rgba(56, 189, 248, 0.15)',
  indigo: '#818CF8',
  indigoMuted: 'rgba(129, 140, 248, 0.15)',
  textPrimary: '#F8FAFC',
  textSecondary: '#A1A7B4',
  textMuted: '#666C77',
  line: '#2E323B',
  badgeBg: '#1C1E22',
  border: '#2E323B',
  borderGold: '#F59E0B',
  bgPrimary: '#121316',
  bgSecondary: '#1C1E22',
  bgCard: '#25282F',
  modalOverlay: 'rgba(0, 0, 0, 0.80)',
  isDark: true,
};

export const LightColors = {
  bg: '#FAF7F2',
  card: '#FFFFFF',
  cardBorder: '#E5E0D8',
  cardAlt: '#F3EFEA',
  emerald: '#1F5F4A',
  emeraldLight: '#1A5240',
  emeraldMuted: 'rgba(31, 95, 74, 0.12)',
  emeraldTint: '#E2EEE9',
  gold: '#D97706',
  goldLight: '#B45309',
  goldMuted: 'rgba(217, 119, 6, 0.12)',
  goldText: '#92400E',
  cyan: '#0284C7',
  cyanMuted: 'rgba(2, 132, 199, 0.12)',
  indigo: '#4F46E5',
  indigoMuted: 'rgba(79, 70, 229, 0.12)',
  textPrimary: '#1A1814',
  textSecondary: '#475569',
  textMuted: '#6B6660',
  line: '#EDE8DF',
  badgeBg: '#EFEAE2',
  border: '#E5E0D8',
  borderGold: '#D97706',
  bgPrimary: '#FAF7F2',
  bgSecondary: '#FFFFFF',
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
