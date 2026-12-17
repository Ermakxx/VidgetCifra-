import {
  buildApiRequestScript,
  createWebViewBridgeController,
  parseBridgeMessage,
} from './webViewBridge';

describe('WebView bridge (5.2/5.4, SPEC.md 3.2/5.2)', () => {
  it('builds an injected script that fetches with cookies and posts JSON back', () => {
    const script = buildApiRequestScript({
      id: 'req-1',
      url: 'https://j.zifra42.ru/dist/api/1c/schedule.php',
      method: 'POST',
      body: { type: 'group', group: 'Веб-221', date: '2026-12-14' },
    });

    expect(script).toContain('https://j.zifra42.ru/dist/api/1c/schedule.php');
    expect(script).toContain('credentials:"include"');
    expect(script).toContain('"type":"group"');
    expect(script).toContain('ReactNativeWebView.postMessage');
    expect(script).toContain('"req-1"');
    expect(script.trim().endsWith('true;')).toBe(true);
  });

  it('builds a GET probe without a request body', () => {
    const script = buildApiRequestScript({
      id: 'auth-1',
      url: 'https://j.zifra42.ru/dist/api/auth/me.php',
      method: 'GET',
    });

    expect(script).toContain('method:"GET"');
    expect(script).not.toContain('body:JSON.stringify');
  });

  it('parses valid bridge messages and ignores malformed ones', () => {
    expect(
      parseBridgeMessage(
        JSON.stringify({
          __myvidget: true,
          kind: 'api',
          id: 'req-1',
          status: 200,
          body: { lessons: [] },
        }),
      ),
    ).toEqual({
      kind: 'api',
      id: 'req-1',
      status: 200,
      body: { lessons: [] },
    });

    expect(parseBridgeMessage('not json')).toBeNull();
    expect(parseBridgeMessage(JSON.stringify({ hello: 'world' }))).toBeNull();
    expect(
      parseBridgeMessage(
        JSON.stringify({ __myvidget: true, kind: 'api', status: 200 }),
      ),
    ).toBeNull();
  });

  it('injects a request and resolves it when the matching message arrives', async () => {
    const injected: string[] = [];
    const controller = createWebViewBridgeController({
      injectScript: (script) => injected.push(script),
      baseUrl: 'https://j.zifra42.ru/dist/api/',
      makeId: () => 'req-1',
    });

    const pending = controller.request('1c/schedule.php', {
      method: 'POST',
      body: { type: 'group', group: 'Веб-221', date: '2026-12-14' },
    });

    expect(injected).toHaveLength(1);
    expect(injected[0]).toContain(
      'https://j.zifra42.ru/dist/api/1c/schedule.php',
    );
    expect(controller.pendingCount()).toBe(1);

    const handled = controller.handleMessage(
      JSON.stringify({
        __myvidget: true,
        kind: 'api',
        id: 'req-1',
        status: 200,
        body: [{ number: 1 }],
      }),
    );

    expect(handled).toBe(true);
    await expect(pending).resolves.toEqual({
      status: 200,
      body: [{ number: 1 }],
    });
    expect(controller.pendingCount()).toBe(0);
  });

  it('resolves 401 responses so callers can detect an expired session', async () => {
    const controller = createWebViewBridgeController({
      injectScript: () => {},
      makeId: () => 'req-401',
    });

    const pending = controller.request('1c/schedule.php', {
      method: 'POST',
      body: {},
    });
    controller.handleMessage(
      JSON.stringify({
        __myvidget: true,
        kind: 'api',
        id: 'req-401',
        status: 401,
        body: { error: 'Не авторизован' },
      }),
    );

    await expect(pending).resolves.toEqual({
      status: 401,
      body: { error: 'Не авторизован' },
    });
  });

  it('rejects network failures (status 0) with a clear error', async () => {
    const controller = createWebViewBridgeController({
      injectScript: () => {},
      makeId: () => 'req-net',
    });

    const pending = controller.request('1c/schedule.php', {
      method: 'POST',
      body: {},
    });
    controller.handleMessage(
      JSON.stringify({
        __myvidget: true,
        kind: 'api',
        id: 'req-net',
        status: 0,
        body: null,
        error: 'Failed to fetch',
      }),
    );

    await expect(pending).rejects.toThrow('Нет связи с сервером');
  });

  it('ignores messages for unknown request ids and rejects pending on teardown', async () => {
    let counter = 0;
    const controller = createWebViewBridgeController({
      injectScript: () => {},
      makeId: () => `req-${++counter}`,
    });

    const pending = controller.request('1c/schedule.php', {
      method: 'POST',
      body: {},
    });

    expect(
      controller.handleMessage(
        JSON.stringify({
          __myvidget: true,
          kind: 'api',
          id: 'unknown',
          status: 200,
          body: {},
        }),
      ),
    ).toBe(false);

    controller.rejectAll(new Error('WebView closed'));
    await expect(pending).rejects.toThrow('WebView closed');
    expect(controller.pendingCount()).toBe(0);
  });
});
