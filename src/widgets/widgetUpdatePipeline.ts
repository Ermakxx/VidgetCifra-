import type { WeekSchedule } from '../domain/schedule';
import { resolveScheduleState } from '../domain/scheduleCore';
import type { ScheduleRepository } from '../storage/scheduleRepository';
import { currentWeekStart } from '../sync/scheduleSyncService';
import type { WidgetUpdateTarget } from './widgetUpdater';
import {
  buildScheduleWidgetProps,
  type ScheduleWidgetProps,
} from './widgetViewModel';

/** Unified production widget pipeline (task 6.4, SPEC.md 5.2):
 * SQLite cache -> Schedule Core -> view model -> native widget snapshot.
 */

export type WidgetAlarmSchedulerCallback = (
  week: WeekSchedule,
  nowIso: string,
) => void | Promise<void>;

export interface WidgetUpdatePipelineDependencies {
  scheduleRepository: ScheduleRepository;
  target: WidgetUpdateTarget;
  now: () => string;
  scheduler?: WidgetAlarmSchedulerCallback;
  /** Neutral props pushed when the local database has no week yet. */
  emptyProps?: ScheduleWidgetProps;
  /** Called after pushing empty props, e.g. to clear stale native alarms. */
  onEmpty?: () => void | Promise<void>;
}

export interface WidgetUpdateResult {
  updated: boolean;
  nowIso: string;
  week?: WeekSchedule;
  props?: ScheduleWidgetProps;
}

export interface WidgetUpdatePipeline {
  update(nowIso?: string): Promise<WidgetUpdateResult>;
}

export function createWidgetUpdatePipeline(
  dependencies: WidgetUpdatePipelineDependencies,
): WidgetUpdatePipeline {
  const { scheduleRepository, target, now, scheduler, emptyProps, onEmpty } =
    dependencies;

  return {
    async update(explicitNowIso?: string): Promise<WidgetUpdateResult> {
      const nowIso = explicitNowIso ?? now();
      const currentWeek = await scheduleRepository.getWeek(
        currentWeekStart(nowIso),
      );
      const week = currentWeek ?? (await scheduleRepository.getLatest());
      if (!week) {
        if (!emptyProps) {
          return { updated: false, nowIso };
        }
        target.updateSnapshot(emptyProps);
        if (onEmpty) {
          await onEmpty();
        }
        return { updated: true, nowIso, props: emptyProps };
      }

      const state = resolveScheduleState(week, nowIso);
      const props = buildScheduleWidgetProps(state);
      target.updateSnapshot(props);
      if (scheduler) {
        await scheduler(week, nowIso);
      }

      return { updated: true, nowIso, week, props };
    },
  };
}
