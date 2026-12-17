import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const source = readFileSync(join(__dirname, 'ScheduleWidget.tsx'), 'utf8');

describe('widget tap action layout (6.3, SPEC.md 4.1.3)', () => {
  it('imports openURL from the existing modifiers module', () => {
    expect(source).toMatch(
      /import\s*\{[\s\S]*?\bopenURL\b[\s\S]*?\}\s*from\s*'@expo\/ui\/jetpack-compose\/modifiers';/,
    );
  });

  it('applies openURL on the root widget Box using the schedule site URL', () => {
    const widgetBodyStart = source.indexOf("'widget'");
    expect(widgetBodyStart).toBeGreaterThan(-1);
    const widgetBody = source.slice(widgetBodyStart);

    expect(widgetBody).toContain("'https://j.zifra42.ru/dist/'");
    expect(source).toMatch(/openURL\([A-Za-z0-9_]+\)/);
    expect(source).toMatch(
      /<Box\s+modifiers=\{\[[\s\S]*?openURL\([A-Za-z0-9_]+\)[\s\S]*?\]\}\s*>/,
    );
  });
});
