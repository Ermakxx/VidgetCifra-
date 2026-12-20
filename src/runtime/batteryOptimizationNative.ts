import { requireNativeModule } from 'expo';
import {
  createBatteryOptimizationRequester,
  type BatteryOptimizationNative,
} from './batteryOptimization';

export interface WidgetAlarmNativeModule extends BatteryOptimizationNative {
  scheduleTimeline(payload: string): void | Promise<void>;
  cancelAlarms(): void | Promise<void>;
}

export function getWidgetAlarmNativeModule(): WidgetAlarmNativeModule {
  return requireNativeModule<WidgetAlarmNativeModule>('WidgetAlarm');
}

let requester:
  | ReturnType<typeof createBatteryOptimizationRequester>
  | undefined;

/** Checks the exemption on the first ScheduleScreen launch of the session and
 * opens the system dialog once if battery optimizations are still enabled. */
export function ensureBatteryOptimizationRequest() {
  if (!requester) {
    requester = createBatteryOptimizationRequester(
      getWidgetAlarmNativeModule(),
    );
  }
  return requester();
}
