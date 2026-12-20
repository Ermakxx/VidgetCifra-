/** Pure controller for requesting Android battery-optimization exemption.
 * Keeps the native dialog single-shot per app session and tolerates shells
 * where the direct system dialog is blocked.
 */

export interface BatteryOptimizationNative {
  isIgnoringBatteryOptimizations(): boolean | Promise<boolean>;
  requestIgnoreBatteryOptimizations(): boolean | Promise<boolean>;
}

export type BatteryOptimizationStatus =
  | 'already-ignored'
  | 'requested'
  | 'skipped'
  | 'unavailable';

export interface BatteryOptimizationResult {
  status: BatteryOptimizationStatus;
}

export function createBatteryOptimizationRequester(
  native: BatteryOptimizationNative,
): () => Promise<BatteryOptimizationResult> {
  let attempted = false;

  return async () => {
    let ignored: boolean;
    try {
      ignored = Boolean(await native.isIgnoringBatteryOptimizations());
    } catch {
      return { status: 'unavailable' };
    }
    if (ignored) {
      return { status: 'already-ignored' };
    }
    if (attempted) {
      return { status: 'skipped' };
    }
    attempted = true;
    try {
      const opened = Boolean(await native.requestIgnoreBatteryOptimizations());
      return { status: opened ? 'requested' : 'unavailable' };
    } catch {
      return { status: 'unavailable' };
    }
  };
}
