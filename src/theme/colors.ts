export const DarkColors = {
  bg: '#0A0E17',
  card: '#121826',
  cardBorder: '#1F293D',
  cardAlt: '#182032',
  gold: '#F59E0B',
  goldLight: '#FBBF24',
  goldMuted: 'rgba(245, 158, 11, 0.15)',
  goldText: '#FDE68A',
  cyan: '#38BDF8',
  cyanMuted: 'rgba(56, 189, 248, 0.15)',
  emerald: '#10B981',
  emeraldMuted: 'rgba(16, 185, 129, 0.15)',
  indigo: '#818CF8',
  indigoMuted: 'rgba(129, 140, 248, 0.15)',
  textPrimary: '#FFFFFF',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  line: '#1E293B',
  badgeBg: '#1A2337',
  border: '#1F293D',
  borderGold: '#F59E0B',
  bgPrimary: '#0A0E17',
  bgSecondary: '#121826',
  bgCard: '#182032',
  isDark: true,
};

export const LightColors = {
  bg: '#F8FAFC',
  card: '#FFFFFF',
  cardBorder: '#E2E8F0',
  cardAlt: '#F1F5F9',
  gold: '#D97706',
  goldLight: '#F59E0B',
  goldMuted: 'rgba(217, 119, 6, 0.12)',
  goldText: '#B45309',
  cyan: '#0284C7',
  cyanMuted: 'rgba(2, 132, 199, 0.12)',
  emerald: '#059669',
  emeraldMuted: 'rgba(5, 150, 105, 0.12)',
  indigo: '#6366F1',
  indigoMuted: 'rgba(99, 102, 241, 0.12)',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  line: '#E2E8F0',
  badgeBg: '#E2E8F0',
  border: '#E2E8F0',
  borderGold: '#D97706',
  bgPrimary: '#F8FAFC',
  bgSecondary: '#FFFFFF',
  bgCard: '#F1F5F9',
  isDark: false,
};

export type ThemeColors = typeof DarkColors;
export const Colors = DarkColors;
export const colors = DarkColors;

export function getThemeColors(isDark: boolean): ThemeColors {
  return isDark ? DarkColors : LightColors;
}
