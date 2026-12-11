import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';

import {
  type ThemePalette,
  type ThemePreference,
  themeTokens,
} from '@/theme/tokens';

const THEME_STORAGE_KEY = 'app.theme-preference';

interface ThemeContextValue {
  preference: ThemePreference;
  palette: ThemePalette;
  isDark: boolean;
  isReady: boolean;
  storageError: string | null;
  setPreference: (preference: ThemePreference) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: React.PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [isReady, setIsReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((storedPreference) => {
        if (!active) return;
        if (storedPreference === 'system' || storedPreference === 'light' || storedPreference === 'dark') {
          setPreferenceState(storedPreference);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to restore the saved theme preference.', error);
        if (active) {
          setStorageError('Postavka teme nije se mogla učitati. Koristi se tema uređaja.');
        }
      })
      .finally(() => {
        if (active) setIsReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback(async (nextPreference: ThemePreference) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextPreference);
      setPreferenceState(nextPreference);
      setStorageError(null);
    } catch (error) {
      console.error('Unable to save the theme preference.', error);
      setStorageError('Postavka teme nije se mogla spremiti.');
      throw error;
    }
  }, []);

  const isDark = preference === 'system'
    ? systemScheme === 'dark'
    : preference === 'dark';
  const palette = isDark ? themeTokens.dark : themeTokens.light;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--app-background', palette.background.primary);
    root.style.setProperty('--accent-primary', palette.accent.primary);
    root.style.setProperty('--accent-strong', palette.accent.strong);
  }, [palette]);

  const value = useMemo(
    () => ({ preference, palette, isDark, isReady, storageError, setPreference }),
    [preference, palette, isDark, isReady, storageError, setPreference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return context;
}

export function useTheme(): ThemePalette {
  return useThemeContext().palette;
}
