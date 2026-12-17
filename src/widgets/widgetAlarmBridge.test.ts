import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { buildWidgetTimeline } from './widgetScheduler';
import {
  createWidgetAlarmBridge,
  type RawWidgetAlarmNativeModule,
} from './widgetAlarmBridge';

describe('native widget alarm bridge adapter (6.1)', () => {
  it('serializes timeline entries and forwards cancel calls to the native module', async () => {
    const calls: unknown[] = [];
    const native: RawWidgetAlarmNativeModule = {
      async scheduleTimeline(payload: string) {
        calls.push(['scheduleTimeline', payload]);
      },
      async cancelAlarms() {
        calls.push(['cancelAlarms']);
      },
    };
    const bridge = createWidgetAlarmBridge(native);
    const timeline = buildWidgetTimeline(
      weekWithLessonsAndEmptyDayFixture,
      '2026-12-14T08:00:00',
      2,
    );

    await bridge.cancelAlarms();
    await bridge.scheduleTimeline(timeline);

    expect(calls).toEqual([
      ['cancelAlarms'],
      ['scheduleTimeline', JSON.stringify(timeline)],
    ]);
  });
});
