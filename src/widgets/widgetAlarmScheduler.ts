import type { WeekSchedule } from '../domain/schedule';
import {
  buildWidgetTimeline,
  DEFAULT_MAX_WIDGET_TRIGGERS,
  type WidgetTimelineEntry,
} from './widgetScheduler';

/** Adapter that turns computed schedule boundaries into native exact alarms
 * (task 6.1, SPEC.md 5.1). Platform calls are injected via WidgetAlarmBridge.
 */

export interface WidgetAlarmBridge {
  cancelAlarms(): void | Promise<void>;
  scheduleTimeline(entries: WidgetTimelineEntry[]): void | Promise<void>;
}

export interface WidgetAlarmSchedulerOptions {
  maxEntries?: number;
}

export type WidgetAlarmScheduler = (
  week: WeekSchedule,
  nowIso: string,
) => Promise<void>;

export function createWidgetAlarmScheduler(
  bridge: WidgetAlarmBridge,
  options: WidgetAlarmSchedulerOptions = {},
): WidgetAlarmScheduler {
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_WIDGET_TRIGGERS;

  return async (week: WeekSchedule, nowIso: string): Promise<void> => {
    await bridge.cancelAlarms();
    const entries = buildWidgetTimeline(week, nowIso, maxEntries);
    if (entries.length > 0) {
      await bridge.scheduleTimeline(entries);
    }
  };
}
