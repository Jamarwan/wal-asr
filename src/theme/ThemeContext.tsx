import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { getThemeColors, ThemeColors } from './colors';
import { ThemeModeKey } from '../lib/settingsService';

export interface ThemeContextType {
  isDark: boolean;
  theme: ThemeColors;
  themeMode: ThemeModeKey;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: true,
  theme: getThemeColors(true),
  themeMode: 'auto',
});

export const ThemeProvider: React.FC<{
  themeMode: ThemeModeKey;
  children: React.ReactNode;
}> = ({ themeMode, children }) => {
  const systemScheme = useColorScheme();

  const isDark =
    themeMode === 'auto'
      ? systemScheme !== 'light'
      : themeMode === 'dark';

  const theme = getThemeColors(isDark);

  return (
    <ThemeContext.Provider value={{ isDark, theme, themeMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);