import { BACKGROUND_SYNC_INTERVAL_MINUTES } from './backgroundSync';
import type { BackgroundSyncRunner } from './backgroundSync';

/** expo-task-manager / expo-background-task wrappers (task 6.2).
 * Task definitions and registration APIs are injected so the adapter stays
 * unit-testable without native modules.
 */

export const BACKGROUND_SYNC_TASK_NAME = 'myvidget-background-sync';
export const BACKGROUND_SYNC_MIN_INTERVAL_MINUTES = 15;
export const BACKGROUND_SYNC_MAX_INTERVAL_MINUTES = 30;

export type BackgroundTaskOutcome = 'success' | 'failed';

export interface BackgroundTaskDefinitionApi<T = BackgroundTaskOutcome> {
  defineTask(name: string, executor: () => Promise<T>): void;
}

export interface BackgroundTaskResultValues {
  Success: number;
  Failed: number;
}

export type BackgroundSyncRunnerLike = Pick<BackgroundSyncRunner, 'run'>;

export interface BackgroundSyncRegistrationApi {
  registerTaskAsync(
    name: string,
    options: { minimumInterval: number },
  ): Promise<void>;
}

export interface BackgroundSyncRegistrationOptions {
  intervalMinutes?: number;
}

export function createBackgroundSyncTaskExecutor(
  runner: Pick<BackgroundSyncRunner, 'run'>,
): () => Promise<BackgroundTaskOutcome> {
  return async (): Promise<BackgroundTaskOutcome> => {
    try {
      const result = await runner.run();
      return result.status === 'success' ? 'success' : 'failed';
    } catch {
      return 'failed';
    }
  };
}

export function defineBackgroundSyncTask(
  definitions: BackgroundTaskDefinitionApi,
  runner: Pick<BackgroundSyncRunner, 'run'>,
): () => Promise<BackgroundTaskOutcome> {
  const executor = createBackgroundSyncTaskExecutor(runner);
  definitions.defineTask(BACKGROUND_SYNC_TASK_NAME, executor);
  return executor;
}

/** Maps the string outcome to expo-background-task's numeric result enum. */
export function createProductionBackgroundTaskExecutor(
  runner: Pick<BackgroundSyncRunner, 'run'>,
  resultValues: BackgroundTaskResultValues,
): () => Promise<number> {
  const executor = createBackgroundSyncTaskExecutor(runner);
  return async (): Promise<number> => {
    const outcome = await executor();
    return outcome === 'success'
      ? resultValues.Success
      : resultValues.Failed;
  };
}

export function defineProductionBackgroundTask(
  definitions: BackgroundTaskDefinitionApi<number>,
  runner: Pick<BackgroundSyncRunner, 'run'>,
  resultValues: BackgroundTaskResultValues,
): () => Promise<number> {
  const executor = createProductionBackgroundTaskExecutor(
    runner,
    resultValues,
  );
  definitions.defineTask(BACKGROUND_SYNC_TASK_NAME, executor);
  return executor;
}

function clampInterval(minutes: number | undefined): number {
  const value = minutes ?? BACKGROUND_SYNC_INTERVAL_MINUTES;
  return Math.min(
    BACKGROUND_SYNC_MAX_INTERVAL_MINUTES,
    Math.max(BACKGROUND_SYNC_MIN_INTERVAL_MINUTES, value),
  );
}

export async function registerBackgroundSync(
  registration: BackgroundSyncRegistrationApi,
  options: BackgroundSyncRegistrationOptions = {},
): Promise<void> {
  await registration.registerTaskAsync(BACKGROUND_SYNC_TASK_NAME, {
    minimumInterval: clampInterval(options.intervalMinutes),
  });
}
