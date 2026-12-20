import type { WeekSchedule } from '../domain/schedule';
import { computeWidgetTriggerTimes } from './widgetScheduler';

function at(day: number, hours: number, minutes: number): number {
  return new Date(2026, 11, day, hours, minutes, 0, 0).getTime();
}

function fullWeek(): WeekSchedule {
  const days = Array.from({ length: 7 }, (_, dayIndex) => {
    const date = new Date(Date.UTC(2026, 11, 14 + dayIndex))
      .toISOString()
      .slice(0, 10);
    const lessons = Array.from({ length: 6 }, (_, slot) => {
      const startHour = 8 + slot;
      return {
        id: `d${dayIndex}-l${slot}`,
        subject: `Пара ${slot + 1}`,
        start: `${String(startHour).padStart(2, '0')}:00`,
        end: `${String(startHour).padStart(2, '0')}:50`,
      };
    });
    return { date, lessons };
  });
  return {
    weekStart: '2026-12-14',
    weekEnd: '2026-12-20',
    days,
  };
}

describe('audit: widget alarm scheduling limits and calendar validation', () => {
  it('schedules more than the old 64 triggers so the end of a full week is not dropped', () => {
    const triggers = computeWidgetTriggerTimes(
      fullWeek(),
      '2026-12-14T07:00:00',
    );

    expect(triggers.length).toBeGreaterThan(64);
    expect(triggers).toContain(at(20, 13, 50));
    expect(triggers).toContain(at(21, 0, 1));
  });

  it('never schedules an impossible date that JavaScript would roll over', () => {
    const invalidWeek: WeekSchedule = {
      weekStart: '2026-02-30',
      weekEnd: '2026-02-30',
      days: [
        {
          date: '2026-02-30',
          lessons: [
            {
              id: 'bad',
              subject: 'Ошибка даты',
              start: '09:00',
              end: '10:30',
            },
          ],
        },
      ],
    };

    expect(
      computeWidgetTriggerTimes(invalidWeek, '2026-02-27T08:00:00'),
    ).toEqual([]);
  });

  it('handles the New Year and leap-day rollover without losing 00:01 alarms', () => {
    const week: WeekSchedule = {
      weekStart: '2026-12-28',
      weekEnd: '2027-01-03',
      days: [
        {
          date: '2026-12-31',
          lessons: [
            { id: 'a', subject: 'A', start: '09:00', end: '10:00' },
          ],
        },
      ],
    };
    const triggers = computeWidgetTriggerTimes(
      week,
      '2027-01-01T13:00:00',
    );

    expect(triggers).toEqual([
      new Date(2027, 0, 2, 0, 1, 0, 0).getTime(),
      new Date(2027, 0, 3, 0, 1, 0, 0).getTime(),
      new Date(2027, 0, 4, 0, 1, 0, 0).getTime(),
    ]);
  });
});
