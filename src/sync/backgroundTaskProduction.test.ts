import {
  createProductionBackgroundTaskExecutor,
  defineProductionBackgroundTask,
  type BackgroundTaskResultValues,
} from './backgroundSyncTask';

const resultValues: BackgroundTaskResultValues = {
  Success: 1,
  Failed: 2,
};

describe('expo-background-task production adapter (6.2)', () => {
  it('maps successful and failed runner outcomes to BackgroundTaskResult values', async () => {
    const success = createProductionBackgroundTaskExecutor(
      {
        async run() {
          return {
            status: 'success',
            fromCache: false,
            widgetUpdated: true,
          };
        },
      },
      resultValues,
    );
    await expect(success()).resolves.toBe(1);

    const failed = createProductionBackgroundTaskExecutor(
      {
        async run() {
          return {
            status: 'error',
            fromCache: true,
            widgetUpdated: true,
            error: 'offline',
          };
        },
      },
      resultValues,
    );
    await expect(failed()).resolves.toBe(2);

    const throwing = createProductionBackgroundTaskExecutor(
      {
        async run() {
          throw new Error('boom');
        },
      },
      resultValues,
    );
    await expect(throwing()).resolves.toBe(2);
  });

  it('defines the named global task with a BackgroundTaskResult-returning executor', async () => {
    const defined: Array<{
      name: string;
      executor: () => Promise<number>;
    }> = [];
    defineProductionBackgroundTask(
      {
        defineTask(name, executor) {
          defined.push({ name, executor });
        },
      },
      {
        async run() {
          return {
            status: 'success',
            fromCache: false,
            widgetUpdated: true,
          };
        },
      },
      resultValues,
    );

    expect(defined).toHaveLength(1);
    expect(defined[0].name).toBe('myvidget-background-sync');
    await expect(defined[0].executor()).resolves.toBe(1);
  });
});
