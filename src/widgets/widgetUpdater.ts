import { buildScenarioProps, type WidgetScenarioId } from './widgetScenarios';
import type { ScheduleWidgetProps } from './widgetViewModel';

/** Narrow interface so the updater can be unit-tested without native code. */
export interface WidgetUpdateTarget {
  updateSnapshot(props: ScheduleWidgetProps): void;
}

/** Applies a demo scenario to the widget from the app (Stage 4 prototype). */
export function createWidgetUpdater(target: WidgetUpdateTarget) {
  return {
    apply(id: WidgetScenarioId): void {
      target.updateSnapshot(buildScenarioProps(id));
    },
  };
}
