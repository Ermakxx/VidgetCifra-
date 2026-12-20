import type { AuthProbeResult } from '../auth/authSession';
import type { WeekSchedule } from '../domain/schedule';
import type {
  OfflineRefreshResult,
  OfflineScheduleService,
} from '../storage/offlineScheduleService';
import type { ScheduleRepository } from '../storage/scheduleRepository';
import type { SettingsRepository } from '../storage/settingsRepository';
import type {
  SyncMetadata,
  SyncMetadataRepository,
} from '../storage/syncMetadataRepository';
import {
  createBackgroundSyncRunner,
  type BackgroundSyncResult,
} from '../sync/backgroundSync';
import type { WidgetUpdatePipeline } from '../widgets/widgetUpdatePipeline';

/** Application-level orchestration shared by the UI and the headless
 * background task (tasks 6.2/6.4, SPEC.md 3.3/5.2). All platform/native
 * dependencies are injected so it stays unit-testable.
 */

export interface ScheduleRuntimeDependencies {
  scheduleRepository: ScheduleRepository;
  metadataRepository: SyncMetadataRepository;
  settingsRepository: SettingsRepository;
  pipeline: WidgetUpdatePipeline;
  createSyncService: (
    group: string,
  ) => Pick<OfflineScheduleService, 'refresh'>;
  now: () => string;
  registerBackgroundTask?: () => Promise<void>;
}

export interface ScheduleLoadResult {
  week?: WeekSchedule;
  metadata: SyncMetadata;
  widgetUpdated: boolean;
}

export interface ScheduleRuntime {
  load(): Promise<ScheduleLoadResult>;
  refresh(): Promise<BackgroundSyncResult>;
  getStatus(): Promise<SyncMetadata>;
  getGroup(): Promise<string | undefined>;
  saveGroupFromAuth(result: AuthProbeResult): Promise<string | undefined>;
  registerBackgroundSync(): Promise<void>;
}

export function formatLocalDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
}

export function createScheduleRuntime(
  dependencies: ScheduleRuntimeDependencies,
): ScheduleRuntime {
  const {
    metadataRepository,
    settingsRepository,
    pipeline,
    createSyncService,
    now,
    registerBackgroundTask,
  } = dependencies;

  // The background runner and the manual refresh share the same flow; the
  // group setting is resolved lazily so an authenticated login is picked up.
  const runner = createBackgroundSyncRunner({
    syncService: {
      async refresh(): Promise<OfflineRefreshResult> {
        try {
          const group = (await settingsRepository.getGroup())?.trim();
          if (!group) {
            throw new Error('Группа не выбрана. Войдите в расписание');
          }
          return await createSyncService(group).refresh();
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          await metadataRepository.markFailure(message, now());
          throw error;
        }
      },
    },
    pipeline,
    now,
  });

  return {
    async load(): Promise<ScheduleLoadResult> {
      const updated = await pipeline.update(now());
      return {
        ...(updated.week ? { week: updated.week } : {}),
        metadata: await metadataRepository.get(),
        widgetUpdated: updated.updated,
      };
    },

    async refresh(): Promise<BackgroundSyncResult> {
      return runner.run();
    },

    async getStatus(): Promise<SyncMetadata> {
      return metadataRepository.get();
    },

    async getGroup(): Promise<string | undefined> {
      return settingsRepository.getGroup();
    },

    async saveGroupFromAuth(
      result: AuthProbeResult,
    ): Promise<string | undefined> {
      if (result.status !== 'authenticated') {
        return undefined;
      }
      const group = result.user?.group?.trim();
      if (!group) {
        return undefined;
      }
      await settingsRepository.setGroup(group);
      return group;
    },

    async registerBackgroundSync(): Promise<void> {
      if (registerBackgroundTask) {
        await registerBackgroundTask();
      }
    },
  };
}
