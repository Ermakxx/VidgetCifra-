import { buildScenarioProps } from './widgetScenarios';
import { createWidgetUpdater, type WidgetUpdateTarget } from './widgetUpdater';
import type { ScheduleWidgetProps } from './widgetViewModel';

describe('widget updater (4.3)', () => {
  it('pushes the selected demo state to the native widget', () => {
    const updates: unknown[] = [];
    const target: WidgetUpdateTarget = {
      updateSnapshot: (props: ScheduleWidgetProps) => updates.push(props),
    };

    const updater = createWidgetUpdater(target);
    updater.apply('break');

    expect(updates).toEqual([buildScenarioProps('break')]);
  });

  it('can switch states repeatedly', () => {
    const updates: unknown[] = [];
    const target: WidgetUpdateTarget = {
      updateSnapshot: (props: ScheduleWidgetProps) => updates.push(props),
    };

    const updater = createWidgetUpdater(target);
    updater.apply('lesson');
    updater.apply('dayOff');

    expect(updates).toEqual([
      buildScenarioProps('lesson'),
      buildScenarioProps('dayOff'),
    ]);
  });
});
