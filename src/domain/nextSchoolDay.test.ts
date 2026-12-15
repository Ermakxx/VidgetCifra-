import {
  emptyWeekFixture,
  weekWithLessonsAndEmptyDayFixture,
} from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from './scheduleCore';
import { selectNextSchoolDay } from './nextSchoolDay';

const week = weekWithLessonsAndEmptyDayFixture;

describe('selectNextSchoolDay (2.5, SPEC.md 4.1.1)', () => {
  it('skips an empty day and returns the next day with lessons', () => {
    const next = selectNextSchoolDay(week, '2026-12-14T18:00:00');

    expect(next?.date).toBe('2026-12-18');
    expect(next?.lessons).toHaveLength(2);
  });

  it('finds the next school day from an empty day', () => {
    const next = selectNextSchoolDay(week, '2026-12-16T12:00:00');

    expect(next?.date).toBe('2026-12-18');
  });

  it('returns undefined after the last school day of the week', () => {
    expect(selectNextSchoolDay(week, '2026-12-18T18:00:00')).toBeUndefined();
  });

  it('finds the first school day before the week starts', () => {
    const next = selectNextSchoolDay(week, '2026-12-13T08:00:00');

    expect(next?.date).toBe('2026-12-14');
  });

  it('skips an empty day later in the same week', () => {
    const next = selectNextSchoolDay(week, '2026-12-14T09:00:00');

    expect(next?.date).toBe('2026-12-18');
  });

  it('returns undefined for an empty week', () => {
    expect(
      selectNextSchoolDay(emptyWeekFixture, '2026-12-21T10:00:00'),
    ).toBeUndefined();
  });

  it('returns undefined when every day has no lessons', () => {
    const onlyEmptyDays = {
      ...week,
      days: week.days.map((day) => ({ ...day, lessons: [] })),
    };

    expect(
      selectNextSchoolDay(onlyEmptyDays, '2026-12-14T18:00:00'),
    ).toBeUndefined();
  });

  it('does not depend on the order of days in the week', () => {
    const reversed = { ...week, days: [...week.days].reverse() };

    expect(
      selectNextSchoolDay(reversed, '2026-12-14T18:00:00')?.date,
    ).toBe('2026-12-18');
  });

  it('is used by Schedule Core for the end-of-day state', () => {
    const state = resolveScheduleState(week, '2026-12-14T18:00:00');

    expect(state.nextSchoolDay).toEqual(week.days[2]);
  });

  it('is used by Schedule Core for the day-off state', () => {
    const state = resolveScheduleState(week, '2026-12-16T12:00:00');

    expect(state.nextSchoolDay).toEqual(week.days[2]);
  });
});
