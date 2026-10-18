import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { Appearance, AppState } from 'react-native';
import { getThemeColors, ThemeColors } from './colors';
import { ThemeModeKey, GoldThemeKey } from '../lib/settingsService';

export interface ThemeContextType {
  isDark: boolean;
  theme: ThemeColors;
  themeMode: ThemeModeKey;
  goldTheme: GoldThemeKey;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: true,
  theme: getThemeColors(true, 'gold_24k'),
  themeMode: 'auto',
  goldTheme: 'gold_24k',
});

export const ThemeProvider: React.FC<{
  themeMode: ThemeModeKey;
  goldTheme?: GoldThemeKey;
  children: React.ReactNode;
}> = ({ themeMode, goldTheme = 'gold_24k', children }) => {
  const [systemScheme, setSystemScheme] = useState(() => Appearance.getColorScheme());

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme);
    });

    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setSystemScheme(Appearance.getColorScheme());
      }
    });

    return () => {
      sub.remove();
      appSub.remove();
    };
  }, []);

  const isDark =
    themeMode === 'auto'
      ? systemScheme !== 'light'
      : themeMode === 'dark';

  const theme = useMemo(() => getThemeColors(isDark, goldTheme), [isDark, goldTheme]);

  return (
    <ThemeContext.Provider value={{ isDark, theme, themeMode, goldTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);