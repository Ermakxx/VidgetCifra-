import {
  emptyWeekFixture,
  weekWithLessonsAndEmptyDayFixture,
} from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from '../domain/scheduleCore';
import type { WeekSchedule } from '../domain/schedule';
import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import { createWidgetUpdatePipeline } from './widgetUpdatePipeline';
import type { WidgetUpdateTarget } from './widgetUpdater';
import { buildScheduleWidgetProps } from './widgetViewModel';

const week = weekWithLessonsAndEmptyDayFixture;

describe('SQLite -> Schedule Core -> widget update pipeline (6.4)', () => {
  it('reads the latest stored week and pushes resolved props to the widget', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);
    const updates: unknown[] = [];
    const target: WidgetUpdateTarget = {
      updateSnapshot: (props) => updates.push(props),
    };
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target,
      now: () => '2026-12-14T09:15:00',
    });

    const result = await pipeline.update();

    expect(result.updated).toBe(true);
    expect(updates).toEqual([
      buildScheduleWidgetProps(
        resolveScheduleState(week, '2026-12-14T09:15:00'),
      ),
    ]);
    expect(result.props).toEqual(updates[0]);
  });

  it('resolves a different state on a later update', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);
    const updates: Array<{ kind: string; statusTitle: string }> = [];
    const target: WidgetUpdateTarget = {
      updateSnapshot: (props) =>
        updates.push({ kind: props.kind, statusTitle: props.statusTitle }),
    };
    let now = '2026-12-14T09:15:00';
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target,
      now: () => now,
    });

    await pipeline.update();
    now = '2026-12-14T10:35:00';
    await pipeline.update();
    now = '2026-12-14T18:00:00';
    await pipeline.update();

    expect(updates).toEqual([
      { kind: 'lesson', statusTitle: 'Математика' },
      { kind: 'break', statusTitle: 'ПЕРЕМЕНА' },
      { kind: 'day-finished', statusTitle: 'Учебный день окончен' },
    ]);
  });

  it('prefers the week containing now over a newer cached week', async () => {
    const repository = new InMemoryScheduleRepository();
    const newerWeek: WeekSchedule = {
      weekStart: '2026-12-21',
      weekEnd: '2026-12-27',
      days: [],
    };
    await repository.replaceSnapshot(week);
    await repository.replaceSnapshot(newerWeek);
    const updates: Array<{ kind: string; statusTitle: string }> = [];
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: {
        updateSnapshot: (props) =>
          updates.push({ kind: props.kind, statusTitle: props.statusTitle }),
      },
      now: () => '2026-12-14T09:15:00',
    });

    await pipeline.update();

    expect(updates).toEqual([{ kind: 'lesson', statusTitle: 'Математика' }]);
  });

  it('resolves the new week waiting state at Monday 00:30 after refresh', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);
    await repository.replaceSnapshot({
      weekStart: '2026-12-21',
      weekEnd: '2026-12-27',
      days: [
        {
          date: '2026-12-21',
          lessons: [
            {
              id: 'mon-new-1',
              subject: 'Операционные системы',
              room: '2306',
              start: '08:30',
              end: '09:45',
            },
          ],
        },
      ],
    });
    const updates: Array<{ kind: string; statusTitle: string; countdown: string }> = [];
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: {
        updateSnapshot: (props) =>
          updates.push({
            kind: props.kind,
            statusTitle: props.statusTitle,
            countdown: props.countdown,
          }),
      },
      now: () => '2026-12-21T00:30:00',
    });

    const result = await pipeline.update();

    expect(result.week?.weekStart).toBe('2026-12-21');
    expect(updates).toEqual([
      {
        kind: 'break',
        statusTitle: 'Операционные системы',
        countdown: '480 минут до начала',
      },
    ]);
  });

  it('leaves the widget untouched when the database has no cached week', async () => {
    const repository = new InMemoryScheduleRepository();
    const updates: unknown[] = [];
    const target: WidgetUpdateTarget = {
      updateSnapshot: (props) => updates.push(props),
    };
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target,
      now: () => '2026-12-14T09:15:00',
    });

    const result = await pipeline.update();

    expect(result.updated).toBe(false);
    expect(updates).toEqual([]);
  });

  it('schedules alarm boundaries for the stored week after pushing props', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);
    const order: string[] = [];
    const scheduled: Array<{ week: WeekSchedule; nowIso: string }> = [];
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: {
        updateSnapshot: () => order.push('widget'),
      },
      now: () => '2026-12-14T09:15:00',
      scheduler: async (scheduledWeek, nowIso) => {
        order.push('alarms');
        scheduled.push({ week: scheduledWeek, nowIso });
      },
    });

    const result = await pipeline.update();

    expect(result.updated).toBe(true);
    expect(order).toEqual(['widget', 'alarms']);
    expect(scheduled).toEqual([
      { week, nowIso: '2026-12-14T09:15:00' },
    ]);
  });

  it('uses an explicitly supplied time without touching the repository', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);
    const updates: string[] = [];
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: {
        updateSnapshot: (props) => updates.push(props.kind),
      },
      now: () => '2026-12-14T09:15:00',
    });

    await pipeline.update('2026-12-14T10:35:00');

    expect(updates).toEqual(['break']);
  });
});
