import { createWebViewBridgeController } from './webViewBridge';
import { createBridgeScheduleTransport } from './webViewTransport';

describe('WebView schedule transport (5.2/5.4)', () => {
  it('adapts bridge controller requests to ScheduleTransport.postJson', async () => {
    const injected: string[] = [];
    const controller = createWebViewBridgeController({
      injectScript: (script) => injected.push(script),
      baseUrl: 'https://j.zifra42.ru/dist/api/',
      makeId: () => 'req-1',
    });
    const transport = createBridgeScheduleTransport(controller);

    const pending = transport.postJson('1c/schedule.php', {
      type: 'group',
      group: 'Веб-221',
      date: '2026-12-14',
    });
    controller.handleMessage(
      JSON.stringify({
        __myvidget: true,
        kind: 'api',
        id: 'req-1',
        status: 200,
        body: [],
      }),
    );

    await expect(pending).resolves.toEqual({ status: 200, body: [] });
    expect(injected[0]).toContain(
      'https://j.zifra42.ru/dist/api/1c/schedule.php',
    );
  });
});
