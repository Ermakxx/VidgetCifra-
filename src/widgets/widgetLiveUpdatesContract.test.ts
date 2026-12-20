import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const schedulerPath = join(
  __dirname,
  '../../modules/widget-alarm/android/src/main/java/expo/modules/widgetalarm/WidgetAlarmScheduler.kt',
);
const widgetPath = join(__dirname, 'ScheduleWidget.tsx');

describe('live widget updates contract', () => {
  it('caps native alarms at 180 and refills the window after each fired alarm', () => {
    const scheduler = readFileSync(schedulerPath, 'utf8');

    expect(scheduler).toMatch(/MAX_ALARMS\s*=\s*180/);
    expect(scheduler).toMatch(/fun scheduleUpcoming\s*\(/);
    expect(scheduler).toMatch(/scheduleUpcoming\(appContext\)/);
  });

  it('keeps the long countdown readable inside the left card without truncation', () => {
    const source = readFileSync(widgetPath, 'utf8');
    const countdownIndex = source.indexOf('{props.countdown}');
    expect(countdownIndex).toBeGreaterThan(-1);
    const countdownBlock = source.slice(countdownIndex - 250, countdownIndex);

    expect(countdownBlock).toMatch(/fontSize: 16, fontWeight: 'bold'/);
    expect(countdownBlock).toMatch(/maxLines=\{2\}/);
  });
});
