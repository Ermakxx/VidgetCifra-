/** Unified light/dark palette for the app screen (task 7.1).
 *
 * Kept in sync with the widget palette from `ScheduleWidget.tsx` so the app
 * and the home screen widget read as one product (SPEC.md 4.2/5.1).
 */

export type ColorScheme = 'light' | 'dark';

export interface AppTheme {
  scheme: ColorScheme;
  page: string;
  surface: string;
  surfaceMuted: string;
  surfaceAccent: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  warning: string;
  danger: string;
  chipBg: string;
  chipText: string;
  progressTrack: string;
  radius: {
    page: number;
    card: number;
    chip: number;
  };
}

const LIGHT_THEME: AppTheme = {
  scheme: 'light',
  page: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceMuted: '#ECEFF5',
  surfaceAccent: '#EEF0FE',
  border: '#DDE2E8',
  textPrimary: '#141821',
  textSecondary: '#5C6573',
  textMuted: '#7A8494',
  accent: '#3B49B4',
  accentSoft: '#E7EAFF',
  onAccent: '#FFFFFF',
  success: '#1E7A46',
  warning: '#A35F00',
  danger: '#B3261E',
  chipBg: '#E3E8F1',
  chipText: '#4E5A6B',
  progressTrack: '#E3E7EE',
  radius: { page: 22, card: 16, chip: 8 },
};

const DARK_THEME: AppTheme = {
  scheme: 'dark',
  page: '#181A20',
  surface: '#21252E',
  surfaceMuted: '#1B1F26',
  surfaceAccent: '#252B3D',
  border: '#2C323A',
  textPrimary: '#F3F5F9',
  textSecondary: '#A9B2C0',
  textMuted: '#8B94A3',
  accent: '#A9B4FF',
  accentSoft: '#2A2F49',
  onAccent: '#101322',
  success: '#6FD39A',
  warning: '#FFC46B',
  danger: '#FF8A80',
  chipBg: '#2A2F38',
  chipText: '#C4CCD8',
  progressTrack: '#343B48',
  radius: { page: 22, card: 16, chip: 8 },
};

export const APP_THEMES: Record<ColorScheme, AppTheme> = {
  light: LIGHT_THEME,
  dark: DARK_THEME,
};

/** Maps React Native's `useColorScheme()` result to a concrete palette. */
export function resolveTheme(scheme: string | null | undefined): AppTheme {
  return scheme === 'dark' ? DARK_THEME : LIGHT_THEME;
}
