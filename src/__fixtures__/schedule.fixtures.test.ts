import {
  emptyWeekFixture,
  weekWithLessonsAndEmptyDayFixture,
} from './schedule.fixtures';

describe('schedule fixtures (2.1, SPEC.md 6.1)', () => {
  it('contains a week with lessons, a break-friendly schedule and an empty day', () => {
    const week = weekWithLessonsAndEmptyDayFixture;

    expect(week.days).toHaveLength(3);
    expect(week.days.map((day) => day.date)).toEqual([
      '2026-12-14',
      '2026-12-16',
      '2026-12-18',
    ]);

    const monday = week.days[0];
    expect(monday.lessons).toHaveLength(4);
    expect(monday.lessons[0]).toMatchObject({
      subject: 'Математика',
      room: '101',
      start: '09:00',
      end: '10:30',
    });
    expect(monday.lessons[1].start).toBe('10:45');
    expect(monday.lessons[1].end).toBe('12:15');

    const wednesday = week.days[1];
    expect(wednesday.lessons).toEqual([]);

    const friday = week.days[2];
    expect(friday.lessons).toHaveLength(2);
    expect(friday.lessons[0]).toMatchObject({
      subject: 'Физика',
      subgroup: '1 п/г',
      format: 'дистанционно',
    });
  });

  it('contains an empty week fixture for offline/empty-source scenarios', () => {
    expect(emptyWeekFixture.days).toEqual([]);
    expect(emptyWeekFixture.weekStart).toBe('2026-12-21');
    expect(emptyWeekFixture.weekEnd).toBe('2026-12-27');
  });
});
