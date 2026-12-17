import type {
  ScheduleTransport,
  ScheduleTransportResponse,
} from '../parser/zifraScheduleClient';
import type { BridgeController } from './webViewBridge';

/** Adapts the authenticated WebView bridge to the schedule transport
 * contract (SPEC.md 3.2/5.2).
 */
export function createBridgeScheduleTransport(
  controller: Pick<BridgeController, 'request'>,
): ScheduleTransport {
  return {
    async postJson(path, body): Promise<ScheduleTransportResponse> {
      const response = await controller.request(path, {
        method: 'POST',
        body,
      });
      return { status: response.status, body: response.body };
    },
  };
}
