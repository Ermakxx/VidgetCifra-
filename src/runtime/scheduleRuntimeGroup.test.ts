import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import { InMemorySettingsRepository } from '../storage/settingsRepository';
import { InMemorySyncMetadataRepository } from '../storage/syncMetadataRepository';
import { createWidgetUpdatePipeline } from '../widgets/widgetUpdatePipeline';
import { createScheduleRuntime } from './scheduleRuntime';

function makeRuntime() {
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
        throw new Error('not used');
      },
    }),
  });
  return { runtime, settingsRepository };
}

describe('schedule runtime group accessor (7.2)', () => {
  it('reports no group before the user signs in', async () => {
    const { runtime } = makeRuntime();
    expect(await runtime.getGroup()).toBeUndefined();
  });

  it('returns the group saved from an authenticated session', async () => {
    const { runtime, settingsRepository } = makeRuntime();
    await settingsRepository.setGroup('Веб-221');

    expect(await runtime.getGroup()).toBe('Веб-221');
  });

  it('returns the trimmed group after saving it from auth', async () => {
    const { runtime } = makeRuntime();
    await runtime.saveGroupFromAuth({
      status: 'authenticated',
      user: { fullName: 'Иван', group: ' Веб-221 ' },
    });

    expect(await runtime.getGroup()).toBe('Веб-221');
  });
});
