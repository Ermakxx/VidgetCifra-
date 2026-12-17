import type { OfflineRefreshResult } from '../storage/offlineScheduleService';
import type { WidgetUpdatePipeline } from '../widgets/widgetUpdatePipeline';

/** Periodic background sync runner (task 6.2, SPEC.md 3.3/5.1).
 * Refreshes network data when possible and always refreshes the widget from
 * the local SQLite cache afterwards, so offline mode keeps working.
 */

export const BACKGROUND_SYNC_INTERVAL_MINUTES = 15;

export interface BackgroundSyncSyncService {
  refresh(): Promise<OfflineRefreshResult>;
}

export interface BackgroundSyncDependencies {
  syncService: BackgroundSyncSyncService;
  pipeline: WidgetUpdatePipeline;
  now: () => string;
}

export interface BackgroundSyncResult {
  status: 'success' | 'error';
  fromCache: boolean;
  widgetUpdated: boolean;
  error?: string;
}

export interface BackgroundSyncRunner {
  run(): Promise<BackgroundSyncResult>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function createBackgroundSyncRunner(
  dependencies: BackgroundSyncDependencies,
): BackgroundSyncRunner {
  const { syncService, pipeline, now } = dependencies;

  return {
    async run(): Promise<BackgroundSyncResult> {
      let status: 'success' | 'error' = 'success';
      let fromCache = false;
      let error: string | undefined;

      try {
        const refreshed = await syncService.refresh();
        fromCache = refreshed.fromCache;
        if (refreshed.metadata.status === 'error') {
          status = 'error';
          error = refreshed.metadata.lastError ?? 'Ошибка синхронизации';
        }
      } catch (caught) {
        status = 'error';
        fromCache = true;
        error = errorMessage(caught);
      }

      let widgetUpdated = false;
      try {
        const updated = await pipeline.update(now());
        widgetUpdated = updated.updated;
      } catch (caught) {
        if (status === 'success') {
          status = 'error';
          error = errorMessage(caught);
        }
      }

      return {
        status,
        fromCache,
        widgetUpdated,
        ...(error !== undefined ? { error } : {}),
      };
    },
  };
}
