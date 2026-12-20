import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import {
  buildWidgetTimeline,
  DEFAULT_MAX_WIDGET_TRIGGERS,
} from './widgetScheduler';
import {
  createWidgetAlarmScheduler,
  type WidgetAlarmBridge,
} from './widgetAlarmScheduler';

const week = weekWithLessonsAndEmptyDayFixture;

function at(day: number, hours: number, minutes: number, seconds = 0): number {
  return new Date(2026, 11, day, hours, minutes, seconds).getTime();
}

describe('widget live minute ticks (SPEC.md 4.1.1/5.1)', () => {
  it('ticks every minute inside an active lesson so countdown and progress update live', () => {
    const timeline = buildWidgetTimeline(week, '2026-12-14T09:15:00');
    const times = timeline.map((entry) => entry.at);

    expect(times.slice(0, 5)).toEqual([
      at(14, 9, 16),
      at(14, 9, 17),
      at(14, 9, 18),
      at(14, 9, 19),
      at(14, 9, 20),
    ]);
    expect(times).toContain(at(14, 10, 30));
    expect(timeline[0].props.kind).toBe('lesson');
    expect(timeline[0].props.countdown).toBe('1 час 14 минут до конца');
    expect(timeline[1].props.progress).toBeGreaterThan(
      timeline[0].props.progress,
    );
  });

  it('ticks every minute inside an active break', () => {
    const timeline = buildWidgetTimeline(week, '2026-12-14T10:35:00');
    const times = timeline.map((entry) => entry.at);

    expect(times.slice(0, 10)).toEqual([
      at(14, 10, 36),
      at(14, 10, 37),
      at(14, 10, 38),
      at(14, 10, 39),
      at(14, 10, 40),
      at(14, 10, 41),
      at(14, 10, 42),
      at(14, 10, 43),
      at(14, 10, 44),
      at(14, 10, 45),
    ]);
    expect(timeline[0].props.kind).toBe('break');
    expect(timeline[0].props.countdown).toBe(
      '9 минут до следующей пары',
    );
  });

  it('ticks every 15 minutes during the long night wait and every minute in the last hour', () => {
    const timeline = buildWidgetTimeline(week, '2026-12-14T06:00:00');
    const times = timeline.map((entry) => entry.at);
    const lastHourStart = at(14, 8, 0);

    expect(times[0]).toBe(at(14, 6, 15));
    expect(times).toContain(at(14, 7, 0));
    expect(times).not.toContain(at(14, 7, 1));
    expect(times).toContain(at(14, 8, 0));
    expect(times).toContain(at(14, 8, 1));
    expect(times).toContain(at(14, 9, 0));

    const longWaitTicks = times.filter((time) => time < lastHourStart);
    expect(longWaitTicks.length).toBeGreaterThan(0);
    for (const time of longWaitTicks) {
      expect(new Date(time).getMinutes() % 15).toBe(0);
    }
  });

  it('keeps the nearest ticks within the safe alarm budget', async () => {
    const times = buildWidgetTimeline(
      week,
      '2026-12-14T09:00:00',
    ).map((entry) => entry.at);

    expect(DEFAULT_MAX_WIDGET_TRIGGERS).toBeLessThanOrEqual(180);
    expect(times).toHaveLength(DEFAULT_MAX_WIDGET_TRIGGERS);
    expect(times).toEqual([...times].sort((a, b) => a - b));

    let scheduled = [] as Parameters<WidgetAlarmBridge['scheduleTimeline']>[0];
    const bridge: WidgetAlarmBridge = {
      cancelAlarms: () => {},
      scheduleTimeline: (entries) => {
        scheduled = entries;
      },
    };
    const scheduler = createWidgetAlarmScheduler(bridge);

    await scheduler(week, '2026-12-14T09:00:00');

    expect(scheduled.length).toBeLessThanOrEqual(180);
    expect(scheduled).toHaveLength(DEFAULT_MAX_WIDGET_TRIGGERS);
    expect(scheduled.map((entry) => entry.at)).toEqual(times);
  });
});
