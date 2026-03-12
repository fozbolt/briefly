import { useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { colors } from './colors';
import {
  getAppTheme,
  subscribeToPreferenceChanges,
  type AppTheme,
} from '../services/preferencesService';

export interface AppPalette {
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  divider: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  overlay: string;
}

export function useAppPalette() {
  const systemScheme = useColorScheme();
  const [themePreference, setThemePreference] = useState<AppTheme>('system');

  useEffect(() => {
    let mounted = true;
    getAppTheme()
      .then((theme) => {
        if (mounted) {
          setThemePreference(theme);
        }
      })
      .catch(() => {
        if (mounted) {
          setThemePreference('system');
        }
      });

    const unsubscribe = subscribeToPreferenceChanges((preferences) => {
      if (mounted) {
        setThemePreference(preferences.appTheme);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const resolvedTheme =
    themePreference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  const isDark = resolvedTheme === 'dark';

  const palette = useMemo<AppPalette>(
    () =>
      isDark
        ? {
            background: '#020817',
            backgroundAlt: '#0F172A',
            surface: '#111827',
            surfaceAlt: '#1F2937',
            border: '#334155',
            divider: '#1E293B',
            textPrimary: '#F8FAFC',
            textSecondary: '#CBD5E1',
            textMuted: '#94A3B8',
            overlay: 'rgba(2, 6, 23, 0.72)',
          }
        : {
            background: colors.background,
            backgroundAlt: colors.backgroundAlt,
            surface: colors.white,
            surfaceAlt: colors.backgroundAlt,
            border: colors.border,
            divider: colors.divider,
            textPrimary: colors.textPrimary,
            textSecondary: colors.textSecondary,
            textMuted: colors.textMuted,
            overlay: colors.overlay,
          },
    [isDark]
  );

  return {
    themePreference,
    resolvedTheme,
    isDark,
    palette,
  };
}
