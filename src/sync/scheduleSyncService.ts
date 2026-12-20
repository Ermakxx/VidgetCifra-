import {
  createOfflineScheduleService,
  type OfflineRefreshResult,
  type OfflineScheduleResult,
  type OfflineScheduleService,
} from '../storage/offlineScheduleService';
import type { ScheduleRepository } from '../storage/scheduleRepository';
import type { SyncMetadataRepository } from '../storage/syncMetadataRepository';
import type { LessonTimeSlot } from '../parser/scheduleParser';
import { localDateString } from '../domain/timing';
import {
  createZifraScheduleClient,
  type ScheduleTransport,
} from '../parser/zifraScheduleClient';

export interface ZifraSyncDependencies {
  transport: ScheduleTransport;
  group: string;
  times: LessonTimeSlot[];
  scheduleRepository: ScheduleRepository;
  metadataRepository: SyncMetadataRepository;
  now: () => string;
  fresh?: boolean;
}

/** Monday (YYYY-MM-DD) of the ISO week containing `nowIso` in local time. */
export function currentWeekStart(nowIso: string): string {
  const datePart = localDateString(nowIso);
  const [year, month, day] = datePart.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  const offset = (weekday + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

/** Fetch -> parse -> SQLite integration (task 5.4, SPEC.md 3.3). */
export function createZifraSyncService(
  dependencies: ZifraSyncDependencies,
): OfflineScheduleService {
  const { transport, group, times, scheduleRepository, metadataRepository, now, fresh } =
    dependencies;
  const client = createZifraScheduleClient({
    transport,
    group,
    times,
    ...(fresh !== undefined ? { fresh } : {}),
  });

  const offline = createOfflineScheduleService({
    scheduleRepository,
    metadataRepository,
    fetchSchedule: () => client.fetchWeek(currentWeekStart(now())),
    now,
  });

  return {
    load(): Promise<OfflineScheduleResult> {
      return offline.load();
    },
    refresh(): Promise<OfflineRefreshResult> {
      return offline.refresh();
    },
  };
}
