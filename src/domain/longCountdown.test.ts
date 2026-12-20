import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from './scheduleCore';
import { formatCountdown, pluralizeHours } from './timing';

const week = weekWithLessonsAndEmptyDayFixture;

describe('long countdown formatting with hours and minutes', () => {
  it.each([
    [1, 'час'],
    [2, 'часа'],
    [4, 'часа'],
    [5, 'часов'],
    [11, 'часов'],
    [14, 'часов'],
    [21, 'час'],
    [22, 'часа'],
  ])('declines %i hours as "%s"', (hours, expected) => {
    expect(pluralizeHours(hours)).toBe(expected);
  });

  it('uses hours and minutes when at least 60 minutes remain', () => {
    expect(formatCountdown(841, 'waiting')).toBe(
      '14 часов 1 минута до начала',
    );
    expect(formatCountdown(90, 'lesson')).toBe('1 час 30 минут до конца');
    expect(formatCountdown(120, 'waiting')).toBe('2 часа до начала');
    expect(formatCountdown(60, 'break')).toBe('1 час до следующей пары');
    expect(formatCountdown(61, 'lesson')).toBe('1 час 1 минута до конца');
  });

  it('keeps the short minutes-only format below an hour', () => {
    expect(formatCountdown(45, 'lesson')).toBe('45 минут до конца');
    expect(formatCountdown(0, 'waiting')).toBe('0 минут до начала');
    expect(formatCountdown(1, 'waiting')).toBe('1 минута до начала');
  });

  it('propagates the long format through Schedule Core states', () => {
    expect(
      resolveScheduleState(week, '2026-12-14T09:15:00').countdown,
    ).toBe('1 час 15 минут до конца');
    expect(
      resolveScheduleState(week, '2026-12-14T00:30:00').countdown,
    ).toBe('8 часов 30 минут до начала');
    expect(
      resolveScheduleState(week, '2026-12-14T10:35:00').countdown,
    ).toBe('10 минут до следующей пары');
  });
});
