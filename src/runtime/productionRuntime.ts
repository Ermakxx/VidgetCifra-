import { requireNativeModule } from 'expo';
import * as BackgroundTask from 'expo-background-task';
import ScheduleWidget from '../widgets/ScheduleWidget';
import { createSqliteScheduleRepository } from '../storage/sqliteScheduleRepository';
import { openScheduleDatabase } from '../storage/sqliteDatabase';
import { createSqliteSettingsRepository } from '../storage/settingsRepository';
import { createSqliteSyncMetadataRepository } from '../storage/syncMetadataRepository';
import { ZIFRA_LESSON_TIMES } from '../parser/zifraLessonTimes';
import { createZifraSyncService } from '../sync/scheduleSyncService';
import { createFetchScheduleTransport } from '../sync/fetchScheduleTransport';
import { registerBackgroundSync } from '../sync/backgroundSyncTask';
import { createWidgetAlarmBridge } from '../widgets/widgetAlarmBridge';
import {
  createWidgetAlarmScheduler,
  type WidgetAlarmScheduler,
} from '../widgets/widgetAlarmScheduler';
import { emptyWidgetProps } from '../widgets/widgetScenarios';
import { createWidgetUpdatePipeline } from '../widgets/widgetUpdatePipeline';
import {
  createScheduleRuntime,
  formatLocalDateTime,
  type ScheduleRuntime,
} from './scheduleRuntime';

/** Production DI wiring (task 6.4): SQLite -> Schedule Core -> view model ->
 * expo-widgets snapshot + exact AlarmManager triggers + background sync.
 */

export interface ProductionRuntimeOptions {
  now?: () => string;
  widgetTarget?: { updateSnapshot: typeof ScheduleWidget.updateSnapshot };
  alarmScheduler?: WidgetAlarmScheduler;
}

interface NativeWidgetAlarmModule {
  scheduleTimeline(payload: string): void | Promise<void>;
  cancelAlarms(): void | Promise<void>;
}

async function buildProductionRuntime(
  options: ProductionRuntimeOptions,
): Promise<ScheduleRuntime> {
  const now =
    options.now ?? (() => formatLocalDateTime(new Date()));

  const db = await openScheduleDatabase();
  const scheduleRepository = createSqliteScheduleRepository(db);
  const metadataRepository = createSqliteSyncMetadataRepository(db);
  const settingsRepository = createSqliteSettingsRepository(db);

  let cancelAlarms: (() => void | Promise<void>) | undefined;
  let scheduler: WidgetAlarmScheduler;
  if (options.alarmScheduler) {
    scheduler = options.alarmScheduler;
  } else {
    const bridge = createWidgetAlarmBridge(
      requireNativeModule<NativeWidgetAlarmModule>('WidgetAlarm'),
    );
    scheduler = createWidgetAlarmScheduler(bridge);
    cancelAlarms = () => bridge.cancelAlarms();
  }

  const target = options.widgetTarget ?? {
    updateSnapshot: (props: Parameters<typeof ScheduleWidget.updateSnapshot>[0]) =>
      ScheduleWidget.updateSnapshot(props),
  };

  const pipeline = createWidgetUpdatePipeline({
    scheduleRepository,
    target,
    now,
    scheduler,
    emptyProps: emptyWidgetProps,
    ...(cancelAlarms ? { onEmpty: cancelAlarms } : {}),
  });

  const transport = createFetchScheduleTransport((url, init) =>
    fetch(url, init),
  );

  return createScheduleRuntime({
    scheduleRepository,
    metadataRepository,
    settingsRepository,
    pipeline,
    now,
    createSyncService: (group) =>
      createZifraSyncService({
        transport,
        group,
        times: ZIFRA_LESSON_TIMES,
        scheduleRepository,
        metadataRepository,
        now,
      }),
    registerBackgroundTask: async () => {
      await registerBackgroundSync({
        registerTaskAsync: (name, taskOptions) =>
          BackgroundTask.registerTaskAsync(name, taskOptions),
      });
    },
  });
}

let runtimePromise: Promise<ScheduleRuntime> | undefined;

export function getProductionRuntime(
  options: ProductionRuntimeOptions = {},
): Promise<ScheduleRuntime> {
  if (!runtimePromise) {
    runtimePromise = buildProductionRuntime(options).catch((error) => {
      runtimePromise = undefined;
      throw error;
    });
  }
  return runtimePromise;
}
