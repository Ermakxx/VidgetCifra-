import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import type { OfflineRefreshResult } from '../storage/offlineScheduleService';
import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import { InMemorySettingsRepository } from '../storage/settingsRepository';
import { InMemorySyncMetadataRepository } from '../storage/syncMetadataRepository';
import { createOfflineScheduleService } from '../storage/offlineScheduleService';
import { createWidgetUpdatePipeline } from '../widgets/widgetUpdatePipeline';
import {
  createScheduleRuntime,
  formatLocalDateTime,
} from './scheduleRuntime';

const week = weekWithLessonsAndEmptyDayFixture;

function makeRuntime(options: {
  group?: string;
  fetchSchedule?: () => Promise<typeof week>;
  now?: string;
} = {}) {
  const scheduleRepository = new InMemoryScheduleRepository();
  const metadataRepository = new InMemorySyncMetadataRepository();
  const settingsRepository = new InMemorySettingsRepository();
  const updates: string[] = [];
  const createdGroups: string[] = [];
  const now = options.now ?? '2026-12-14T09:15:00';
  const pipeline = createWidgetUpdatePipeline({
    scheduleRepository,
    target: {
      updateSnapshot: (props) => updates.push(props.statusTitle),
    },
    now: () => now,
  });
  const registerBackgroundTask = jest.fn(async () => {});
  const runtime = createScheduleRuntime({
    scheduleRepository,
    metadataRepository,
    settingsRepository,
    pipeline,
    now: () => now,
    createSyncService: (group) => {
      createdGroups.push(group);
      return createOfflineScheduleService({
        scheduleRepository,
        metadataRepository,
        fetchSchedule: options.fetchSchedule ?? (async () => week),
        now: () => now,
      });
    },
    registerBackgroundTask,
  });

  return {
    runtime,
    scheduleRepository,
    metadataRepository,
    settingsRepository,
    updates,
    createdGroups,
    registerBackgroundTask,
  };
}

describe('production schedule runtime orchestration (6.2/6.4)', () => {
  it('formats local timestamps as naive ISO strings for Schedule Core', () => {
    expect(formatLocalDateTime(new Date(2026, 11, 14, 9, 15, 5))).toBe(
      '2026-12-14T09:15:05',
    );
  });

  it('updates the widget from the cached SQLite week on load', async () => {
    const harness = makeRuntime();
    await harness.scheduleRepository.replaceSnapshot(week);

    const result = await harness.runtime.load();

    expect(result.widgetUpdated).toBe(true);
    expect(result.week?.weekStart).toBe(week.weekStart);
    expect(result.metadata).toEqual({ status: 'idle' });
    expect(harness.updates).toEqual(['Математика']);
  });

  it('saves the group from an authenticated session', async () => {
    const harness = makeRuntime();

    expect(
      await harness.runtime.saveGroupFromAuth({ status: 'unauthenticated' }),
    ).toBeUndefined();
    expect(
      await harness.runtime.saveGroupFromAuth({
        status: 'authenticated',
        user: { login: 'student' },
      }),
    ).toBeUndefined();
    expect(
      await harness.runtime.saveGroupFromAuth({
        status: 'authenticated',
        user: { fullName: 'Иван', group: ' Веб-221 ' },
      }),
    ).toBe('Веб-221');
    expect(await harness.settingsRepository.getGroup()).toBe('Веб-221');
  });

  it('syncs using the saved group and then updates the widget', async () => {
    const harness = makeRuntime();
    await harness.settingsRepository.setGroup('Веб-221');

    const result = await harness.runtime.refresh();

    expect(harness.createdGroups).toEqual(['Веб-221']);
    expect(result).toEqual({
      status: 'success',
      fromCache: false,
      widgetUpdated: true,
    });
    expect(harness.updates).toContain('Математика');
    expect((await harness.runtime.getStatus()).status).toBe('success');
  });

  it('skips the network call without a group but still refreshes the widget from cache', async () => {
    const harness = makeRuntime();
    await harness.scheduleRepository.replaceSnapshot(week);

    const result = await harness.runtime.refresh();

    expect(harness.createdGroups).toEqual([]);
    expect(result).toEqual({
      status: 'error',
      fromCache: true,
      widgetUpdated: true,
      error: 'Группа не выбрана. Войдите в расписание',
    });
    expect(harness.updates).toEqual(['Математика']);
  });

  it('keeps cached data and reports error status when the sync is offline', async () => {
    const harness = makeRuntime({
      fetchSchedule: async () => {
        throw new Error('Нет связи с сервером');
      },
    });
    await harness.settingsRepository.setGroup('Веб-221');
    await harness.scheduleRepository.replaceSnapshot(week);

    const result = await harness.runtime.refresh();

    expect(result).toEqual({
      status: 'error',
      fromCache: true,
      widgetUpdated: true,
      error: 'Нет связи с сервером',
    });
    expect(harness.updates).toEqual(['Математика']);
    expect(await harness.runtime.getStatus()).toMatchObject({
      status: 'error',
      lastError: 'Нет связи с сервером',
    });
  });

  it('registers the periodic background task when requested', async () => {
    const harness = makeRuntime();

    await harness.runtime.registerBackgroundSync();

    expect(harness.registerBackgroundTask).toHaveBeenCalledTimes(1);
  });
});
