import type { WeekSchedule } from '../domain/schedule';
import type { ScheduleRepository } from './scheduleRepository';
import type {
  SyncMetadata,
  SyncMetadataRepository,
} from './syncMetadataRepository';

export interface OfflineScheduleDependencies {
  scheduleRepository: ScheduleRepository;
  metadataRepository: SyncMetadataRepository;
  fetchSchedule: () => Promise<WeekSchedule>;
  now: () => string;
}

export interface OfflineScheduleResult {
  week: WeekSchedule | undefined;
  metadata: SyncMetadata;
}

export interface OfflineRefreshResult extends OfflineScheduleResult {
  fromCache: boolean;
}

export interface OfflineScheduleService {
  load(): Promise<OfflineScheduleResult>;
  refresh(): Promise<OfflineRefreshResult>;
}

/** Reads the local cache and keeps it usable when sync fails (SPEC.md 3.3). */
export function createOfflineScheduleService(
  dependencies: OfflineScheduleDependencies,
): OfflineScheduleService {
  const { scheduleRepository, metadataRepository, fetchSchedule, now } =
    dependencies;

  async function readLocal(): Promise<OfflineScheduleResult> {
    const [week, metadata] = await Promise.all([
      scheduleRepository.getLatest(),
      metadataRepository.get(),
    ]);
    return { week, metadata };
  }

  return {
    async load(): Promise<OfflineScheduleResult> {
      return readLocal();
    },

    async refresh(): Promise<OfflineRefreshResult> {
      try {
        const week = await fetchSchedule();
        await scheduleRepository.replaceSnapshot(week);
        await metadataRepository.markSuccess(now());
        return {
          week,
          metadata: await metadataRepository.get(),
          fromCache: false,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await metadataRepository.markFailure(message, now());
        return { ...(await readLocal()), fromCache: true };
      }
    },
  };
}
