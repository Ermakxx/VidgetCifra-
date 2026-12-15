import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import type { WeekSchedule } from '../domain/schedule';
import { InMemoryScheduleRepository } from './scheduleRepository';

const week = weekWithLessonsAndEmptyDayFixture;

function weekWithStart(weekStart: string, weekEnd: string): WeekSchedule {
  return { weekStart, weekEnd, days: [] };
}

describe('ScheduleRepository (3.2, SPEC.md 3.3/5.2)', () => {
  it('is empty before the first snapshot', async () => {
    const repository = new InMemoryScheduleRepository();

    expect(await repository.getLatest()).toBeUndefined();
    expect(await repository.listWeeks()).toEqual([]);
  });

  it('saves and reads a full snapshot', async () => {
    const repository = new InMemoryScheduleRepository();

    await repository.replaceSnapshot(week);

    expect(await repository.getWeek(week.weekStart)).toEqual(week);
    expect(await repository.getLatest()).toEqual(week);
    expect(await repository.listWeeks()).toEqual([week.weekStart]);
  });

  it('replaces an existing snapshot instead of duplicating lessons', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);

    const updated: WeekSchedule = {
      ...week,
      days: [
        {
          date: '2026-12-14',
          lessons: [week.days[0].lessons[0]],
        },
      ],
    };
    await repository.replaceSnapshot(updated);

    const stored = await repository.getWeek(week.weekStart);
    expect(stored?.days).toHaveLength(1);
    expect(stored?.days[0].lessons).toHaveLength(1);
    expect(await repository.listWeeks()).toEqual([week.weekStart]);
  });

  it('returns the newest week and keeps older snapshots readable', async () => {
    const repository = new InMemoryScheduleRepository();
    const newer = weekWithStart('2026-12-21', '2026-12-27');

    await repository.replaceSnapshot(week);
    await repository.replaceSnapshot(newer);

    expect(await repository.getLatest()).toEqual(newer);
    expect(await repository.getWeek(week.weekStart)).toEqual(week);
    expect(await repository.listWeeks()).toEqual([
      week.weekStart,
      newer.weekStart,
    ]);
  });

  it('does not regress to an older snapshot', async () => {
    const repository = new InMemoryScheduleRepository();
    const newer = weekWithStart('2026-12-21', '2026-12-27');

    await repository.replaceSnapshot(newer);
    await repository.replaceSnapshot(week);

    expect(await repository.getLatest()).toEqual(newer);
  });

  it('isolates stored data from later mutations of input and output', async () => {
    const repository = new InMemoryScheduleRepository();
    const input: WeekSchedule = JSON.parse(JSON.stringify(week));

    await repository.replaceSnapshot(input);
    input.days[0].lessons[0].subject = 'Изменено после сохранения';

    const stored = await repository.getWeek(week.weekStart);
    expect(stored?.days[0].lessons[0].subject).toBe('Математика');

    if (stored) {
      stored.days[0].lessons[0].subject = 'Изменено после чтения';
    }
    const again = await repository.getWeek(week.weekStart);
    expect(again?.days[0].lessons[0].subject).toBe('Математика');
  });
});
