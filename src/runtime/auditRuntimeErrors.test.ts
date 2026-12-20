import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import { InMemorySettingsRepository } from '../storage/settingsRepository';
import { InMemorySyncMetadataRepository } from '../storage/syncMetadataRepository';
import { createWidgetUpdatePipeline } from '../widgets/widgetUpdatePipeline';
import { createScheduleRuntime } from './scheduleRuntime';

function makeRuntime(options: {
  syncError?: Error;
  withGroup?: boolean;
} = {}) {
  const scheduleRepository = new InMemoryScheduleRepository();
  const metadataRepository = new InMemorySyncMetadataRepository();
  const settingsRepository = new InMemorySettingsRepository();
  const now = '2026-12-14T09:15:00';
  const pipeline = createWidgetUpdatePipeline({
    scheduleRepository,
    target: { updateSnapshot: () => {} },
    now: () => now,
  });
  const runtime = createScheduleRuntime({
    scheduleRepository,
    metadataRepository,
    settingsRepository,
    pipeline,
    now: () => now,
    createSyncService: () => ({
      refresh: async () => {
        throw options.syncError ?? new Error('Сбой синхронизации');
      },
    }),
  });
  return {
    runtime,
    scheduleRepository,
    metadataRepository,
    settingsRepository,
  };
}

describe('audit: runtime errors must be reflected in sync metadata', () => {
  it('records a visible error when refresh is pressed before a group is chosen', async () => {
    const harness = makeRuntime({ withGroup: false });
    await harness.scheduleRepository.replaceSnapshot(weekWithLessonsAndEmptyDayFixture);

    const result = await harness.runtime.refresh();

    expect(result.status).toBe('error');
    expect(result.fromCache).toBe(true);
    expect(result.error).toContain('Группа не выбрана');
    expect(await harness.metadataRepository.get()).toMatchObject({
      status: 'error',
      lastError: result.error,
    });
  });

  it('records an error when the sync service itself throws unexpectedly', async () => {
    const harness = makeRuntime({
      withGroup: true,
      syncError: new Error('Сбой слоя сети'),
    });
    await harness.settingsRepository.setGroup('ИС-251');
    await harness.scheduleRepository.replaceSnapshot(weekWithLessonsAndEmptyDayFixture);

    const result = await harness.runtime.refresh();

    expect(result.status).toBe('error');
    expect(result.error).toBe('Сбой слоя сети');
    expect(await harness.metadataRepository.get()).toMatchObject({
      status: 'error',
      lastError: 'Сбой слоя сети',
    });
  });
});
