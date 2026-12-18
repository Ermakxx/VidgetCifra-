import { APP_THEMES, resolveTheme, type AppTheme } from './theme';

function srgbChannel(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return (
    0.2126 * srgbChannel(red) +
    0.7152 * srgbChannel(green) +
    0.0722 * srgbChannel(blue)
  );
}

function contrast(first: string, second: string): number {
  const a = luminance(first);
  const b = luminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

function themes(): AppTheme[] {
  return [APP_THEMES.light, APP_THEMES.dark];
}

describe('app theme tokens (7.1)', () => {
  it('resolves the light palette for missing or unknown schemes', () => {
    expect(resolveTheme(undefined).scheme).toBe('light');
    expect(resolveTheme(null).scheme).toBe('light');
    expect(resolveTheme('unspecified').scheme).toBe('light');
    expect(resolveTheme('light').scheme).toBe('light');
    expect(resolveTheme('dark').scheme).toBe('dark');
  });

  it('keeps the app palette aligned with the widget palette', () => {
    expect(APP_THEMES.light.page).toBe('#F4F6FA');
    expect(APP_THEMES.light.surface).toBe('#FFFFFF');
    expect(APP_THEMES.light.accent).toBe('#3B49B4');
    expect(APP_THEMES.dark.page).toBe('#181A20');
    expect(APP_THEMES.dark.surface).toBe('#21252E');
    expect(APP_THEMES.dark.accent).toBe('#A9B4FF');
  });

  it('keeps primary, secondary and muted text readable on surfaces', () => {
    for (const theme of themes()) {
      expect(contrast(theme.textPrimary, theme.surface)).toBeGreaterThanOrEqual(7);
      expect(contrast(theme.textPrimary, theme.page)).toBeGreaterThanOrEqual(7);
      expect(
        contrast(theme.textSecondary, theme.surface),
      ).toBeGreaterThanOrEqual(4.5);
      expect(contrast(theme.textMuted, theme.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(theme.onAccent, theme.accent)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(theme.chipText, theme.chipBg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('defines semantic colors, radii and surface tokens', () => {
    for (const theme of themes()) {
      expect(theme.surfaceMuted).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.surfaceAccent).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.border).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.success).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.warning).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.danger).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.progressTrack).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.radius.card).toBeGreaterThan(0);
      expect(theme.radius.chip).toBeGreaterThan(0);
      expect(theme.radius.page).toBeGreaterThan(0);
    }
  });

  it('uses different surfaces for light and dark schemes', () => {
    expect(APP_THEMES.light.page).not.toBe(APP_THEMES.dark.page);
    expect(APP_THEMES.light.surface).not.toBe(APP_THEMES.dark.surface);
    expect(APP_THEMES.light.textPrimary).not.toBe(APP_THEMES.dark.textPrimary);
  });
});
