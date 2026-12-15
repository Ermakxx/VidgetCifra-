import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from './scheduleCore';
import {
  formatBreakRange,
  formatCountdown,
  formatTimeRange,
  minutesUntil,
  pluralizeMinutes,
  remainingMinutes,
} from './timing';

describe('timing utilities (2.4, SPEC.md 4.1.1)', () => {
  describe('remainingMinutes', () => {
    it('counts minutes until the end of a lesson from fixture times', () => {
      expect(remainingMinutes('10:30', '2026-12-14T09:15:00')).toBe(75);
    });

    it('returns zero exactly at the end and never goes negative', () => {
      expect(remainingMinutes('10:30', '2026-12-14T10:30:00')).toBe(0);
      expect(remainingMinutes('10:30', '2026-12-14T10:45:00')).toBe(0);
    });
  });

  describe('minutesUntil', () => {
    it('counts minutes until the next lesson starts', () => {
      expect(minutesUntil('10:45', '2026-12-14T10:35:00')).toBe(10);
    });

    it('returns zero exactly at the start and never goes negative', () => {
      expect(minutesUntil('10:45', '2026-12-14T10:45:00')).toBe(0);
      expect(minutesUntil('10:45', '2026-12-14T11:00:00')).toBe(0);
    });
  });

  describe('pluralizeMinutes', () => {
    it.each([
      [0, 'минут'],
      [1, 'минута'],
      [2, 'минуты'],
      [4, 'минуты'],
      [5, 'минут'],
      [11, 'минут'],
      [21, 'минута'],
      [22, 'минуты'],
      [29, 'минут'],
      [44, 'минуты'],
      [75, 'минут'],
    ])('formats %i as "%s"', (minutes, expected) => {
      expect(pluralizeMinutes(minutes)).toBe(expected);
    });
  });

  describe('formatCountdown', () => {
    it('formats the countdown to the end of a lesson', () => {
      expect(formatCountdown(44, 'lesson')).toBe('44 минуты до конца');
      expect(formatCountdown(1, 'lesson')).toBe('1 минута до конца');
    });

    it('formats the countdown to the next lesson', () => {
      expect(formatCountdown(29, 'break')).toBe(
        '29 минут до следующей пары',
      );
      expect(formatCountdown(21, 'break')).toBe(
        '21 минута до следующей пары',
      );
    });
  });

  describe('range formatting', () => {
    it('formats a lesson time range from source data', () => {
      expect(formatTimeRange('10:40', '12:00')).toBe('10:40 - 12:00');
    });

    it('formats a break range from the previous end and next start', () => {
      expect(formatBreakRange('10:30', '10:45')).toBe('10:30 - 10:45');
    });
  });

  describe('integration with Schedule Core', () => {
    const week = weekWithLessonsAndEmptyDayFixture;

    it('adds a lesson countdown and time range to the resolved state', () => {
      const state = resolveScheduleState(week, '2026-12-14T09:15:00');

      expect(state.kind).toBe('lesson');
      expect(state.subtitle).toBe('09:00 - 10:30');
      expect(state.countdown).toBe('75 минут до конца');
    });

    it('adds a break countdown and range to the resolved state', () => {
      const state = resolveScheduleState(week, '2026-12-14T10:35:00');

      expect(state.kind).toBe('break');
      expect(state.subtitle).toBe('10:30 - 10:45');
      expect(state.countdown).toBe('10 минут до следующей пары');
    });

    it('leaves countdown empty when the day is finished', () => {
      const state = resolveScheduleState(week, '2026-12-14T18:00:00');

      expect(state.kind).toBe('day-finished');
      expect(state.countdown).toBeUndefined();
    });
  });
});
