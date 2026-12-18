import authMeFixture from '../__fixtures__/zifra/auth-me-is-251.json';
import { ZIFRA_AUTH_ME_PATH } from './authSession';
import {
  probeAuthSession,
  probeSessionAndClose,
  type AuthProbeRequester,
} from './authProbe';

describe('WebView session probe and close flow (real auth/me.php shape)', () => {
  it('determines the real student group from the nested /api/auth/me.php response', async () => {
    const calls: Array<{ path: string; options: unknown }> = [];
    const requester: AuthProbeRequester = {
      async request(path, options) {
        calls.push({ path, options });
        return { status: 200, body: authMeFixture };
      },
    };

    const result = await probeAuthSession(requester);

    expect(calls).toEqual([
      { path: ZIFRA_AUTH_ME_PATH, options: { method: 'GET' } },
    ]);
    expect(result).toEqual({
      status: 'authenticated',
      user: {
        login: 'student-test',
        fullName: 'Иванов Иван Иванович',
        group: 'ИС-251',
      },
    });
  });

  it('reports offline when the in-page bridge request fails', async () => {
    const requester: AuthProbeRequester = {
      async request() {
        throw new Error('Нет связи с сервером');
      },
    };

    await expect(probeAuthSession(requester)).resolves.toEqual({
      status: 'offline',
    });
  });

  it('probes the session before closing the WebView so the group is not lost', async () => {
    const events: string[] = [];
    const requester: AuthProbeRequester = {
      async request() {
        events.push('probe');
        return { status: 200, body: authMeFixture };
      },
    };

    const result = await probeSessionAndClose(
      () => probeAuthSession(requester),
      async (probeResult) => {
        events.push(`result:${probeResult.user?.group ?? 'none'}`);
      },
      () => {
        events.push('close');
      },
    );

    expect(result.status).toBe('authenticated');
    expect(events).toEqual(['probe', 'result:ИС-251', 'close']);
  });

  it('still closes the WebView when the session probe rejects unexpectedly', async () => {
    const events: string[] = [];

    const result = await probeSessionAndClose(
      async () => {
        throw new Error('boom');
      },
      (probeResult) => {
        events.push(`result:${probeResult.status}`);
      },
      () => {
        events.push('close');
      },
    );

    expect(result).toEqual({ status: 'offline' });
    expect(events).toEqual(['result:offline', 'close']);
  });
});
