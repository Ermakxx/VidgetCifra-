import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { emptyWeekFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from '../domain/scheduleCore';
import { buildScheduleWidgetProps } from './widgetViewModel';
import {
  buildWidgetTimeline,
  computeWidgetTriggerTimes,
} from './widgetScheduler';

const week = weekWithLessonsAndEmptyDayFixture;

function at(
  day: number,
  hours: number,
  minutes: number,
  seconds = 0,
): number {
  return new Date(2026, 11, day, hours, minutes, seconds).getTime();
}

describe('widget alarm scheduler logic (6.1, SPEC.md 5.1)', () => {
  it('lists lesson start and end boundaries strictly after now, sorted', () => {
    const triggers = computeWidgetTriggerTimes(
      week,
      '2026-12-14T08:00:00',
    );

    expect(triggers).toEqual([
      at(14, 9, 0),
      at(14, 10, 30),
      at(14, 10, 45),
      at(14, 12, 15),
      at(14, 12, 30),
      at(14, 14, 0),
      at(14, 14, 15),
      at(14, 15, 45),
      at(15, 0, 1),
      at(16, 0, 1),
      at(17, 0, 1),
      at(18, 0, 1),
      at(18, 9, 0),
      at(18, 10, 30),
      at(18, 10, 45),
      at(18, 12, 15),
      at(19, 0, 1),
      at(20, 0, 1),
      at(21, 0, 1),
    ]);
  });

  it('excludes boundaries already reached and empty days', () => {
    const triggers = computeWidgetTriggerTimes(
      week,
      '2026-12-14T10:30:00',
    );

    expect(triggers[0]).toBe(at(14, 10, 45));
    expect(triggers).not.toContain(at(14, 10, 30));
    expect(triggers).toHaveLength(17);
  });

  it('includes a mandatory 00:01 rollover from Sunday to Monday', () => {
    const triggers = computeWidgetTriggerTimes(
      week,
      '2026-12-20T12:00:00',
    );

    expect(triggers).toEqual([at(21, 0, 1)]);
  });

  it('returns day rollover triggers after the last lesson but none for an empty week', () => {
    expect(
      computeWidgetTriggerTimes(week, '2026-12-18T13:00:00'),
    ).toEqual([at(19, 0, 1), at(20, 0, 1), at(21, 0, 1)]);
    expect(
      computeWidgetTriggerTimes(emptyWeekFixture, '2026-12-14T08:00:00'),
    ).toEqual([]);
  });

  it('drops duplicate moments and honours the maximum alarm count', () => {
    const triggers = computeWidgetTriggerTimes(
      week,
      '2026-12-14T08:00:00',
      3,
    );
    expect(triggers).toEqual([
      at(14, 9, 0),
      at(14, 10, 30),
      at(14, 10, 45),
    ]);
  });

  it('precomputes widget props for every trigger boundary', () => {
    const timeline = buildWidgetTimeline(
      week,
      '2026-12-14T08:00:00',
      4,
    );

    expect(timeline.map((entry) => entry.at)).toEqual([
      at(14, 8, 1),
      at(14, 8, 2),
      at(14, 8, 3),
      at(14, 8, 4),
    ]);
    expect(timeline[0].props.kind).toBe('break');
    expect(timeline[0].props.statusTitle).toBe('Математика');
    expect(timeline[0].props.statusDetail).toBe('09:00 - 10:30');
    expect(timeline[0].props.countdown).toBe('59 минут до начала');
  });

  it('matches Schedule Core + view model at each trigger time', () => {
    const timeline = buildWidgetTimeline(week, '2026-12-18T08:00:00', 300);

    expect(timeline[0].props).toEqual(
      buildScheduleWidgetProps(
        resolveScheduleState(week, '2026-12-18T08:01:00'),
      ),
    );
    const endOfDay = timeline.find((entry) => entry.at === at(18, 12, 15));
    expect(endOfDay?.props.kind).toBe('day-finished');

    const evening = buildWidgetTimeline(week, '2026-12-18T12:30:00');
    expect(evening.map((entry) => entry.at)).toEqual([
      at(19, 0, 1),
      at(20, 0, 1),
      at(21, 0, 1),
    ]);
    expect(evening[0].props.kind).toBe('day-off');
  });
});
