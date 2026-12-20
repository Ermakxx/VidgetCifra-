import {
  createBatteryOptimizationRequester,
  type BatteryOptimizationNative,
} from './batteryOptimization';

function nativeModule(
  ignored: boolean | Promise<boolean>,
  requestResult: boolean | Promise<boolean> = true,
): BatteryOptimizationNative & {
  isIgnoringBatteryOptimizations: jest.Mock;
  requestIgnoreBatteryOptimizations: jest.Mock;
} {
  return {
    isIgnoringBatteryOptimizations: jest.fn(async () => ignored),
    requestIgnoreBatteryOptimizations: jest.fn(async () => requestResult),
  };
}

describe('battery optimization exemption request', () => {
  it('requests the system dialog once when optimizations are enabled', async () => {
    const native = nativeModule(false);
    const request = createBatteryOptimizationRequester(native);

    await expect(request()).resolves.toEqual({ status: 'requested' });

    expect(native.isIgnoringBatteryOptimizations).toHaveBeenCalledTimes(1);
    expect(native.requestIgnoreBatteryOptimizations).toHaveBeenCalledTimes(1);
  });

  it('does not show the dialog when the app is already exempt', async () => {
    const native = nativeModule(true);
    const request = createBatteryOptimizationRequester(native);

    await expect(request()).resolves.toEqual({ status: 'already-ignored' });

    expect(native.requestIgnoreBatteryOptimizations).not.toHaveBeenCalled();
  });

  it('does not prompt more than once per session', async () => {
    const native = nativeModule(false);
    const request = createBatteryOptimizationRequester(native);

    await expect(request()).resolves.toEqual({ status: 'requested' });
    await expect(request()).resolves.toEqual({ status: 'skipped' });

    expect(native.requestIgnoreBatteryOptimizations).toHaveBeenCalledTimes(1);
  });

  it('stops skipping if the user grants the exemption after the prompt', async () => {
    const native = nativeModule(false);
    const request = createBatteryOptimizationRequester(native);

    await request();
    native.isIgnoringBatteryOptimizations.mockResolvedValueOnce(true);

    await expect(request()).resolves.toEqual({ status: 'already-ignored' });
    expect(native.requestIgnoreBatteryOptimizations).toHaveBeenCalledTimes(1);
  });

  it('falls back safely when the native request is blocked or throws', async () => {
    const blocked = nativeModule(false, false);
    await expect(
      createBatteryOptimizationRequester(blocked)(),
    ).resolves.toEqual({ status: 'unavailable' });

    const throwing = nativeModule(false);
    throwing.requestIgnoreBatteryOptimizations.mockRejectedValueOnce(
      new Error('Activity not found'),
    );
    await expect(
      createBatteryOptimizationRequester(throwing)(),
    ).resolves.toEqual({ status: 'unavailable' });

    const checkFails = nativeModule(false);
    checkFails.isIgnoringBatteryOptimizations.mockRejectedValueOnce(
      new Error('Native module unavailable'),
    );
    await expect(
      createBatteryOptimizationRequester(checkFails)(),
    ).resolves.toEqual({ status: 'unavailable' });
  });
});
