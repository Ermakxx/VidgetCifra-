import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Contract test for the widget layout source (4.4).
 *
 * `expo-widgets` on Android serialises the layout component as **source text**
 * and re-evaluates it in a separate Hermes runtime that only knows the bundle
 * globals (`node_modules/expo-widgets/android/src/main/cpp/WidgetsHermesRuntime.cpp`).
 * Imported runtime helpers are therefore unavailable inside the widget, so the
 * design tokens must stay inside the component body.
 *
 * The Glance converter only implements a subset of Expo UI modifiers
 * (`padding`, `size`, `width`, `height`, `fillMax*`, `background`,
 * `cornerRadius`, `clickable`; see `ExpoWidgetEmittableTree.kt`), everything
 * else — including `weight()` and percentages — is silently dropped. These
 * assertions keep the design within that subset and protect it from drift.
 */
const source = readFileSync(join(__dirname, 'ScheduleWidget.tsx'), 'utf8');

function numberOf(name: string): number {
  const match = new RegExp(`const ${name} = ([0-9.]+);`).exec(source);
  expect(match).not.toBeNull();
  return Number(match?.[1]);
}

const LIGHT_PAGE = '#F4F6FA';
const DARK_PAGE = '#181A20';
const LESSON_ACCENT_LIGHT = '#3B49B4';
const LESSON_ACCENT_DARK = '#A9B4FF';
const BREAK_ACCENT_LIGHT = '#A35F00';
const BREAK_ACCENT_DARK = '#FFC46B';
const PAST_SURFACE_LIGHT = '#ECEFF5';
const PAST_SURFACE_DARK = '#1B1F26';
const CURRENT_SURFACE_LIGHT = '#EEF0FE';
const CURRENT_SURFACE_DARK = '#252B3D';

describe('widget layout source (4.4, SPEC.md 4.1)', () => {
  it('keeps the layout self-contained for the Hermes widget runtime', () => {
    expect(source).toContain("'widget'");
    expect(source).not.toContain('widgetTheme');

    const valueImports = Array.from(
      source.matchAll(/^import\s+(?!type\b)[\s\S]*?from\s+'([^']+)';$/gm),
    ).map((match) => match[1]);

    expect(valueImports).toEqual([
      '@expo/ui/jetpack-compose',
      '@expo/ui/jetpack-compose/modifiers',
      'expo-widgets',
      './widgetScenarios',
    ]);
  });

  it('never uses modifiers that the Glance converter silently ignores', () => {
    expect(source).not.toMatch(/\bweight\s*\(/);
    expect(source).not.toMatch(/\balign\s*\(/);
    expect(source).not.toContain('verticalArrangement');
    expect(source).not.toContain('horizontalArrangement');
    expect(source).not.toMatch(/fillMaxWidth\(\s*0\./);
  });

  it('splits the widget into a 58% focus card and a 42% context column', () => {
    const focus = numberOf('focusWidth');
    const column = numberOf('columnWidth');
    const gap = numberOf('gap');

    expect(source).toMatch(/width\(focusWidth\)/);
    expect(source).toMatch(/width\(columnWidth\)/);
    expect(focus / (focus + gap + column)).toBeGreaterThan(0.56);
    expect(focus / (focus + gap + column)).toBeLessThan(0.6);
    expect(column / (focus + gap + column)).toBeGreaterThan(0.39);
    expect(column / (focus + gap + column)).toBeLessThan(0.43);
  });

  it('rounds the backdrop to 22dp and the cards less aggressively', () => {
    expect(numberOf('radius')).toBe(22);
    expect(numberOf('cardRadius')).toBe(14);
    expect(source).toMatch(/cornerRadius\(radius\)/);
    expect(source).toMatch(/cornerRadius\(cardRadius\)/);
  });

  it('uses graphite backdrop in dark mode and a light backdrop in light mode', () => {
    expect(source).toContain(`'${DARK_PAGE}'`);
    expect(source).toContain(`'${LIGHT_PAGE}'`);
    expect(source).toMatch(/const page = dark \?/);
  });

  it('uses indigo for lessons and amber for breaks in both schemes', () => {
    expect(source).toContain(`'${LESSON_ACCENT_LIGHT}'`);
    expect(source).toContain(`'${LESSON_ACCENT_DARK}'`);
    expect(source).toContain(`'${BREAK_ACCENT_LIGHT}'`);
    expect(source).toContain(`'${BREAK_ACCENT_DARK}'`);
    expect(source).toMatch(/const accent = isLesson/);
  });

  it('mutes past cards and tints the current one', () => {
    expect(source).toContain(`'${PAST_SURFACE_LIGHT}'`);
    expect(source).toContain(`'${PAST_SURFACE_DARK}'`);
    expect(source).toContain(`'${CURRENT_SURFACE_LIGHT}'`);
    expect(source).toContain(`'${CURRENT_SURFACE_DARK}'`);
    expect(source).toMatch(
      /item\.tone === 'past'\s*\?\s*surfacePast\s*:\s*item\.tone === 'current'\s*\?\s*surfaceCurrent\s*:\s*surface/,
    );
  });

  it('gives the three context cards equal height with an 8dp gap between them', () => {
    const cardHeight = numberOf('cardHeight');
    const gap = numberOf('gap');

    expect(cardHeight).toBeGreaterThan(50);
    expect(cardHeight).toBeLessThan(65);
    expect(source).toMatch(/height\(cardHeight \+ gap\)/);
    expect(source).toMatch(
      /padding\(0, 0, 0, index === cards\.length - 1 \? 0 : gap\)/,
    );
  });

  it('anchors the countdown to the bottom of the focus card', () => {
    expect(source).toMatch(/contentAlignment="topStart"/);
    expect(source).toMatch(/contentAlignment="bottomStart"/);
    expect(source).toMatch(/fontSize: 15, fontWeight: 'bold'/);
  });

  it('builds a readable typographic scale without overlapping text', () => {
    expect(source).toMatch(/fontSize: 17, fontWeight: 'bold'/);
    expect(source).toMatch(/fontSize: 13, fontWeight: 'bold'/);
    expect(source).toMatch(/maxLines=\{2\}/);
    expect(source).toContain('badgeBg');
    expect(source).toContain('cornerRadius(5)');
    expect(source).toMatch(
      /item\.tone === 'past'\s*\?\s*textSecondary\s*:\s*textPrimary/,
    );
  });
});
