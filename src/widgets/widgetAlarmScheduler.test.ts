import {
  emptyWeekFixture,
  weekWithLessonsAndEmptyDayFixture,
} from '../__fixtures__/schedule.fixtures';
import {
  buildWidgetTimeline,
  type WidgetTimelineEntry,
} from './widgetScheduler';
import {
  createWidgetAlarmScheduler,
  type WidgetAlarmBridge,
  type WidgetAlarmSchedulerOptions,
} from './widgetAlarmScheduler';

const week = weekWithLessonsAndEmptyDayFixture;

describe('widget AlarmManager scheduler adapter (6.1)', () => {
  it('cancels previous alarms before scheduling the computed timeline', async () => {
    const calls: string[] = [];
    let scheduled: WidgetTimelineEntry[] | undefined;
    const bridge: WidgetAlarmBridge = {
      cancelAlarms: () => {
        calls.push('cancel');
      },
      scheduleTimeline: (entries) => {
        calls.push('schedule');
        scheduled = entries;
      },
    };
    const scheduler = createWidgetAlarmScheduler(bridge);

    await scheduler(week, '2026-12-14T08:00:00');

    expect(calls).toEqual(['cancel', 'schedule']);
    expect(scheduled).toEqual(
      buildWidgetTimeline(week, '2026-12-14T08:00:00'),
    );
  });

  it('cancels old alarms and skips scheduling when no future boundaries exist', async () => {
    const calls: string[] = [];
    const bridge: WidgetAlarmBridge = {
      cancelAlarms: () => {
        calls.push('cancel');
      },
      scheduleTimeline: () => {
        calls.push('schedule');
      },
    };
    const scheduler = createWidgetAlarmScheduler(bridge);

    await scheduler(emptyWeekFixture, '2026-12-14T08:00:00');

    expect(calls).toEqual(['cancel']);
  });

  it('caps the number of scheduled exact alarms', async () => {
    let scheduled: WidgetTimelineEntry[] = [];
    const options: WidgetAlarmSchedulerOptions = { maxEntries: 3 };
    const bridge: WidgetAlarmBridge = {
      cancelAlarms: () => {},
      scheduleTimeline: (entries) => {
        scheduled = entries;
      },
    };
    const scheduler = createWidgetAlarmScheduler(bridge, options);

    await scheduler(week, '2026-12-14T08:00:00');

    expect(scheduled).toHaveLength(3);
    expect(scheduled.map((entry) => entry.at)).toEqual(
      buildWidgetTimeline(week, '2026-12-14T08:00:00', 3).map(
        (entry) => entry.at,
      ),
    );
  });

  it('awaits asynchronous bridge operations in order', async () => {
    const events: string[] = [];
    const bridge: WidgetAlarmBridge = {
      async cancelAlarms() {
        await Promise.resolve();
        events.push('cancelled');
      },
      async scheduleTimeline() {
        await Promise.resolve();
        events.push('scheduled');
      },
    };
    const scheduler = createWidgetAlarmScheduler(bridge);

    const result = scheduler(week, '2026-12-14T08:00:00');
    await result;

    expect(events).toEqual(['cancelled', 'scheduled']);
  });
});
