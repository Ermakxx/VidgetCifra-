import type { WidgetAlarmBridge } from './widgetAlarmScheduler';
import type { WidgetTimelineEntry } from './widgetScheduler';

/** Bridge between the JS scheduler and the native Android AlarmManager module
 * (task 6.1). Kept as a thin adapter so the JSON contract is unit-testable.
 */

export interface RawWidgetAlarmNativeModule {
  scheduleTimeline(payload: string): void | Promise<void>;
  cancelAlarms(): void | Promise<void>;
}

export function createWidgetAlarmBridge(
  native: RawWidgetAlarmNativeModule,
): WidgetAlarmBridge {
  return {
    async cancelAlarms(): Promise<void> {
      await native.cancelAlarms();
    },
    async scheduleTimeline(entries: WidgetTimelineEntry[]): Promise<void> {
      await native.scheduleTimeline(JSON.stringify(entries));
    },
  };
}
