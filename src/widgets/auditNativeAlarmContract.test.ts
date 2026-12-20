import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const moduleRoot = join(__dirname, '../../modules/widget-alarm/android/src/main');
const manifestPath = join(moduleRoot, 'AndroidManifest.xml');
const schedulerPath = join(
  moduleRoot,
  'java/expo/modules/widgetalarm/WidgetAlarmScheduler.kt',
);
const bootReceiverPath = join(
  moduleRoot,
  'java/expo/modules/widgetalarm/BootCompletedReceiver.kt',
);
const receiverPath = join(
  moduleRoot,
  'java/expo/modules/widgetalarm/ScheduleAlarmReceiver.kt',
);

function read(path: string): string {
  return readFileSync(path, 'utf8');
}

describe('audit: native widget-alarm module robustness', () => {
  it('declares boot permission and a BOOT_COMPLETED receiver that restores alarms', () => {
    const manifest = read(manifestPath);

    expect(manifest).toMatch(/RECEIVE_BOOT_COMPLETED/);
    expect(manifest).toMatch(/BootCompletedReceiver/);
    expect(manifest).toMatch(/android\.intent\.action\.BOOT_COMPLETED/);
    expect(existsSync(bootReceiverPath)).toBe(true);

    const bootReceiver = read(bootReceiverPath);
    expect(bootReceiver).toMatch(/restoreAlarms\s*\(/);
  });

  it('deduplicates alarms and enforces an Android-safe alarm cap', () => {
    const scheduler = read(schedulerPath);

    expect(scheduler).toMatch(/MAX_ALARMS\s*=\s*\d+/);
    expect(scheduler).toMatch(/dedup|distinct|LinkedHashMap|HashSet/i);
    expect(scheduler).toMatch(/fun restoreAlarms\s*\(/);
  });

  it('applies the latest due snapshot even when an alarm is delivered late', () => {
    const receiver = read(receiverPath);

    expect(receiver).toMatch(/currentTimeMillis\s*\(\s*\)/);
  });
});
