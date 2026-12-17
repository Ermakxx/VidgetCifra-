import {
  BACKGROUND_SYNC_TASK_NAME,
  createBackgroundSyncTaskExecutor,
  defineBackgroundSyncTask,
  registerBackgroundSync,
  type BackgroundSyncRegistrationApi,
  type BackgroundSyncRunnerLike,
  type BackgroundTaskDefinitionApi,
} from './backgroundSyncTask';

describe('periodic background sync task registration (6.2)', () => {
  it('defines the task once and registers it with a 15-30 minute interval', async () => {
    const defined: Array<{ name: string; executor: () => Promise<string> }> = [];
    const definitions: BackgroundTaskDefinitionApi = {
      defineTask(name, executor) {
        defined.push({ name, executor });
      },
    };
    const registrations: Array<{ name: string; minimumInterval: number }> = [];
    const registration: BackgroundSyncRegistrationApi = {
      async registerTaskAsync(name, options) {
        registrations.push({ name, minimumInterval: options.minimumInterval });
      },
    };
    const runner: BackgroundSyncRunnerLike = {
      async run() {
        return {
          status: 'success',
          fromCache: false,
          widgetUpdated: true,
        };
      },
    };

    defineBackgroundSyncTask(definitions, runner);
    await registerBackgroundSync(registration, {
      intervalMinutes: 15,
    });

    expect(defined).toHaveLength(1);
    expect(defined[0].name).toBe(BACKGROUND_SYNC_TASK_NAME);
    await expect(defined[0].executor()).resolves.toBe('success');
    expect(registrations).toEqual([
      { name: BACKGROUND_SYNC_TASK_NAME, minimumInterval: 15 },
    ]);
  });

  it('reports a failed outcome when the runner errors or returns error status', async () => {
    const executor = createBackgroundSyncTaskExecutor({
      async run() {
        return {
          status: 'error',
          fromCache: true,
          widgetUpdated: true,
          error: 'Нет связи',
        };
      },
    });
    await expect(executor()).resolves.toBe('failed');

    const throwing = createBackgroundSyncTaskExecutor({
      async run() {
        throw new Error('boom');
      },
    });
    await expect(throwing()).resolves.toBe('failed');
  });

  it('reports success only when the background sync result is successful', async () => {
    const executor = createBackgroundSyncTaskExecutor({
      async run() {
        return {
          status: 'success',
          fromCache: false,
          widgetUpdated: true,
        };
      },
    });
    await expect(executor()).resolves.toBe('success');
  });
});
