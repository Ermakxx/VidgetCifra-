import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from './scheduleCore';
import {
  formatBreakRange,
  formatCountdown,
  formatTimeRange,
  minutesUntil,
  pluralizeMinutes,
  progressRatio,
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

    it('formats the countdown to the first lesson of the day', () => {
      expect(formatCountdown(510, 'waiting')).toBe('8 часов 30 минут до начала');
      expect(formatCountdown(1, 'waiting')).toBe('1 минута до начала');
    });
  });

  describe('progressRatio', () => {
    it('is 0 at the start, 0.5 in the middle and 1 at the end', () => {
      expect(progressRatio('09:00', '10:30', '2026-12-14T09:00:00')).toBe(0);
      expect(progressRatio('09:00', '10:30', '2026-12-14T09:45:00')).toBe(0.5);
      expect(progressRatio('09:00', '10:30', '2026-12-14T10:30:00')).toBe(1);
    });

    it('computes the elapsed fraction from source times', () => {
      expect(progressRatio('09:00', '10:30', '2026-12-14T09:15:00')).toBeCloseTo(
        15 / 90,
      );
      expect(progressRatio('10:30', '10:45', '2026-12-14T10:35:00')).toBeCloseTo(
        5 / 15,
      );
    });

    it('clamps before the start and after the end to 0..1', () => {
      expect(progressRatio('09:00', '10:30', '2026-12-14T08:50:00')).toBe(0);
      expect(progressRatio('09:00', '10:30', '2026-12-14T10:40:00')).toBe(1);
    });

    it('returns 0 for an invalid zero-length interval', () => {
      expect(progressRatio('09:00', '09:00', '2026-12-14T09:00:00')).toBe(0);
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
      expect(state.countdown).toBe('1 час 15 минут до конца');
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

    it('adds elapsed progress to the resolved lesson and break states', () => {
      const lesson = resolveScheduleState(week, '2026-12-14T09:15:00');
      const breakState = resolveScheduleState(week, '2026-12-14T10:35:00');
      const dayFinished = resolveScheduleState(week, '2026-12-14T18:00:00');
      const dayOff = resolveScheduleState(week, '2026-12-16T12:00:00');

      expect(lesson.progress).toBeCloseTo(15 / 90);
      expect(breakState.progress).toBeCloseTo(5 / 15);
      expect(dayFinished.progress).toBeUndefined();
      expect(dayOff.progress).toBeUndefined();
    });
  });
});
