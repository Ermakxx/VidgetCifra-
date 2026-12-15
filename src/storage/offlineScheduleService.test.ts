import {
  emptyWeekFixture,
  weekWithLessonsAndEmptyDayFixture,
} from '../__fixtures__/schedule.fixtures';
import { createOfflineScheduleService } from './offlineScheduleService';
import { InMemoryScheduleRepository } from './scheduleRepository';
import {
  InMemorySyncMetadataRepository,
  type SyncMetadataRepository,
} from './syncMetadataRepository';

const cachedWeek = weekWithLessonsAndEmptyDayFixture;
const fetchedWeek = { ...emptyWeekFixture };
const now = () => '2026-12-16T10:30:00';

function createService(
  fetchSchedule: () => Promise<typeof cachedWeek>,
  scheduleRepository = new InMemoryScheduleRepository(),
  metadataRepository: SyncMetadataRepository = new InMemorySyncMetadataRepository(),
) {
  return {
    service: createOfflineScheduleService({
      scheduleRepository,
      metadataRepository,
      fetchSchedule,
      now,
    }),
    scheduleRepository,
    metadataRepository,
  };
}

describe('OfflineScheduleService (3.3, SPEC.md 3.3)', () => {
  it('loads the cached week together with sync metadata', async () => {
    const scheduleRepository = new InMemoryScheduleRepository();
    const metadataRepository = new InMemorySyncMetadataRepository();
    await scheduleRepository.replaceSnapshot(cachedWeek);
    await metadataRepository.markSuccess('2026-12-16T09:00:00');
    const { service } = createService(
      async () => fetchedWeek,
      scheduleRepository,
      metadataRepository,
    );

    const result = await service.load();

    expect(result.week).toEqual(cachedWeek);
    expect(result.metadata).toEqual({
      status: 'success',
      lastSuccessAt: '2026-12-16T09:00:00',
      updatedAt: '2026-12-16T09:00:00',
    });
  });

  it('returns idle metadata and no week when storage is empty', async () => {
    const { service } = createService(async () => fetchedWeek);

    expect(await service.load()).toEqual({
      week: undefined,
      metadata: { status: 'idle' },
    });
  });

  it('saves a successful refresh and marks the sync time', async () => {
    const { service, scheduleRepository, metadataRepository } = createService(
      async () => fetchedWeek,
    );

    const result = await service.refresh();

    expect(result.week).toEqual(fetchedWeek);
    expect(result.fromCache).toBe(false);
    expect(result.metadata).toEqual({
      status: 'success',
      lastSuccessAt: now(),
      updatedAt: now(),
    });
    expect(await scheduleRepository.getLatest()).toEqual(fetchedWeek);
    expect(await metadataRepository.get()).toEqual(result.metadata);
  });

  it('falls back to the cached week when the network fails', async () => {
    const scheduleRepository = new InMemoryScheduleRepository();
    const metadataRepository = new InMemorySyncMetadataRepository();
    await scheduleRepository.replaceSnapshot(cachedWeek);
    await metadataRepository.markSuccess('2026-12-16T09:00:00');
    const { service } = createService(
      async () => {
        throw new Error('network unavailable');
      },
      scheduleRepository,
      metadataRepository,
    );

    const result = await service.refresh();

    expect(result.week).toEqual(cachedWeek);
    expect(result.fromCache).toBe(true);
    expect(result.metadata).toEqual({
      status: 'error',
      lastSuccessAt: '2026-12-16T09:00:00',
      lastError: 'network unavailable',
      updatedAt: now(),
    });
    expect(await scheduleRepository.getLatest()).toEqual(cachedWeek);
  });

  it('returns no week after a failed refresh with an empty cache', async () => {
    const { service } = createService(async () => {
      throw new Error('network unavailable');
    });

    const result = await service.refresh();

    expect(result.week).toBeUndefined();
    expect(result.fromCache).toBe(true);
    expect(result.metadata.status).toBe('error');
  });

  it('handles non-Error throws without losing the cached week', async () => {
    const scheduleRepository = new InMemoryScheduleRepository();
    await scheduleRepository.replaceSnapshot(cachedWeek);
    const { service } = createService(
      async () => {
        throw 'offline';
      },
      scheduleRepository,
    );

    const result = await service.refresh();

    expect(result.week).toEqual(cachedWeek);
    expect(result.metadata.lastError).toBe('offline');
  });
});
