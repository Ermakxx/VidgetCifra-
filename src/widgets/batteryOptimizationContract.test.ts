import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const moduleRoot = join(__dirname, '../../modules/widget-alarm/android/src/main');
const manifestPath = join(moduleRoot, 'AndroidManifest.xml');
const modulePath = join(
  moduleRoot,
  'java/expo/modules/widgetalarm/WidgetAlarmModule.kt',
);
const batteryHelperPath = join(
  moduleRoot,
  'java/expo/modules/widgetalarm/BatteryOptimization.kt',
);
const screenPath = join(__dirname, '../ui/ScheduleScreen.tsx');
const wrapperPath = join(__dirname, '../runtime/batteryOptimizationNative.ts');

function read(path: string): string {
  return readFileSync(path, 'utf8');
}

describe('battery optimization request contract', () => {
  it('declares REQUEST_IGNORE_BATTERY_OPTIMIZATIONS in the module manifest', () => {
    expect(read(manifestPath)).toMatch(
      /android\.permission\.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS/,
    );
  });

  it('exposes check and request methods on the native WidgetAlarm module', () => {
    const module = read(modulePath);

    expect(module).toMatch(/AsyncFunction\("isIgnoringBatteryOptimizations"\)/);
    expect(module).toMatch(
      /AsyncFunction\("requestIgnoreBatteryOptimizations"\)/,
    );
  });

  it('checks PowerManager and opens the system dialog with a settings fallback', () => {
    expect(existsSync(batteryHelperPath)).toBe(true);
    const helper = read(batteryHelperPath);

    expect(helper).toMatch(/PowerManager/);
    expect(helper).toMatch(/isIgnoringBatteryOptimizations\s*\(/);
    expect(helper).toMatch(
      /Settings\.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS/,
    );
    expect(helper).toMatch(/package:\$\{/);
    expect(helper).toMatch(/Settings\.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS/);
    expect(helper).toMatch(/ActivityNotFoundException/);
    expect(helper).toMatch(/SecurityException/);
  });

  it('uses the JS wrapper and triggers the request when ScheduleScreen mounts', () => {
    const wrapper = read(wrapperPath);
    const screen = read(screenPath);

    expect(wrapper).toMatch(/requireNativeModule/);
    expect(wrapper).toMatch(/WidgetAlarm/);
    expect(wrapper).toMatch(/ensureBatteryOptimizationRequest/);
    expect(screen).toMatch(/ensureBatteryOptimizationRequest\s*\(/);
  });
});
