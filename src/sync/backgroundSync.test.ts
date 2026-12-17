import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import {
  InMemorySyncMetadataRepository,
} from '../storage/syncMetadataRepository';
import { createOfflineScheduleService } from '../storage/offlineScheduleService';
import { createWidgetUpdatePipeline } from '../widgets/widgetUpdatePipeline';
import {
  BACKGROUND_SYNC_INTERVAL_MINUTES,
  createBackgroundSyncRunner,
} from './backgroundSync';

const week = weekWithLessonsAndEmptyDayFixture;

describe('periodic background sync runner (6.2, SPEC.md 3.3)', () => {
  it('uses a 15-minute fallback period within the required 15-30 minute range', () => {
    expect(BACKGROUND_SYNC_INTERVAL_MINUTES).toBeGreaterThanOrEqual(15);
    expect(BACKGROUND_SYNC_INTERVAL_MINUTES).toBeLessThanOrEqual(30);
  });

  it('refreshes the schedule and then updates the widget from the stored week', async () => {
    const repository = new InMemoryScheduleRepository();
    const metadata = new InMemorySyncMetadataRepository();
    const order: string[] = [];
    const updates: Array<{ kind: string; statusTitle: string }> = [];
    const scheduled: string[] = [];
    const syncService = createOfflineScheduleService({
      scheduleRepository: repository,
      metadataRepository: metadata,
      fetchSchedule: async () => {
        order.push('fetch');
        return week;
      },
      now: () => '2026-12-16T10:30:00',
    });
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: {
        updateSnapshot: (props) => {
          order.push('widget');
          updates.push({ kind: props.kind, statusTitle: props.statusTitle });
        },
      },
      now: () => '2026-12-16T10:30:00',
      scheduler: async () => {
        order.push('alarms');
        scheduled.push('scheduled');
      },
    });
    const runner = createBackgroundSyncRunner({
      syncService,
      pipeline,
      now: () => '2026-12-16T10:30:00',
    });

    const result = await runner.run();

    expect(result).toEqual({
      status: 'success',
      fromCache: false,
      widgetUpdated: true,
    });
    expect(order).toEqual(['fetch', 'widget', 'alarms']);
    expect(scheduled).toHaveLength(1);
    expect(updates).toHaveLength(1);
    expect(await metadata.get()).toEqual({
      status: 'success',
      lastSuccessAt: '2026-12-16T10:30:00',
      updatedAt: '2026-12-16T10:30:00',
    });
  });

  it('keeps the cached widget working when offline and reports the error status', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);
    const metadata = new InMemorySyncMetadataRepository();
    const updates: string[] = [];
    const syncService = createOfflineScheduleService({
      scheduleRepository: repository,
      metadataRepository: metadata,
      fetchSchedule: async () => {
        throw new Error('Нет связи с сервером');
      },
      now: () => '2026-12-14T09:15:00',
    });
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: {
        updateSnapshot: (props) => updates.push(props.statusTitle),
      },
      now: () => '2026-12-14T09:15:00',
    });
    const runner = createBackgroundSyncRunner({
      syncService,
      pipeline,
      now: () => '2026-12-14T09:15:00',
    });

    const result = await runner.run();

    expect(result).toEqual({
      status: 'error',
      fromCache: true,
      widgetUpdated: true,
      error: 'Нет связи с сервером',
    });
    expect(updates).toEqual(['Математика']);
    expect((await metadata.get()).status).toBe('error');
  });

  it('still updates from cache when refresh rejects unexpectedly', async () => {
    const repository = new InMemoryScheduleRepository();
    await repository.replaceSnapshot(week);
    const updates: string[] = [];
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: {
        updateSnapshot: (props) => updates.push(props.kind),
      },
      now: () => '2026-12-14T10:35:00',
    });
    const runner = createBackgroundSyncRunner({
      syncService: {
        refresh: async () => {
          throw new Error('Unexpected crash');
        },
      },
      pipeline,
      now: () => '2026-12-14T10:35:00',
    });

    const result = await runner.run();

    expect(result).toEqual({
      status: 'error',
      fromCache: true,
      widgetUpdated: true,
      error: 'Unexpected crash',
    });
    expect(updates).toEqual(['break']);
  });

  it('reports an unsuccessful widget update when there is no cached week yet', async () => {
    const repository = new InMemoryScheduleRepository();
    const metadata = new InMemorySyncMetadataRepository();
    const syncService = createOfflineScheduleService({
      scheduleRepository: repository,
      metadataRepository: metadata,
      fetchSchedule: async () => {
        throw new Error('Нет связи с сервером');
      },
      now: () => '2026-12-14T09:15:00',
    });
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: { updateSnapshot: () => {} },
      now: () => '2026-12-14T09:15:00',
    });
    const runner = createBackgroundSyncRunner({
      syncService,
      pipeline,
      now: () => '2026-12-14T09:15:00',
    });

    const result = await runner.run();

    expect(result).toEqual({
      status: 'error',
      fromCache: true,
      widgetUpdated: false,
      error: 'Нет связи с сервером',
    });
  });
});
