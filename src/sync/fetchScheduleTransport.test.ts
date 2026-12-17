import { ZIFRA_API_BASE } from '../auth/authSession';
import {
  createFetchScheduleTransport,
  type FetchLike,
} from './fetchScheduleTransport';

describe('RN fetch schedule transport for background sync (6.2)', () => {
  it('posts JSON with WebView-backed cookies and parses the response body', async () => {
    const calls: Array<{ url: string; init: Parameters<FetchLike>[1] }> = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return {
        status: 200,
        async text() {
          return JSON.stringify([{ subject: 'Математика' }]);
        },
      };
    };
    const transport = createFetchScheduleTransport(fetchImpl);

    const response = await transport.postJson('1c/schedule.php', {
      type: 'group',
      group: 'Веб-221',
      date: '2026-12-14',
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`${ZIFRA_API_BASE}1c/schedule.php`);
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.credentials).toBe('include');
    expect(calls[0].init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(calls[0].init.body)).toEqual({
      type: 'group',
      group: 'Веб-221',
      date: '2026-12-14',
    });
    expect(response).toEqual({
      status: 200,
      body: [{ subject: 'Математика' }],
    });
  });

  it('keeps non-JSON response text as a raw body', async () => {
    const fetchImpl: FetchLike = async () => ({
      status: 502,
      async text() {
        return '<html>Bad gateway</html>';
      },
    });
    const transport = createFetchScheduleTransport(fetchImpl);

    await expect(transport.postJson('1c/schedule.php', {})).resolves.toEqual({
      status: 502,
      body: { raw: '<html>Bad gateway</html>' },
    });
  });

  it('turns network failures into a readable offline error', async () => {
    const fetchImpl: FetchLike = async () => {
      throw new Error('Network request failed');
    };
    const transport = createFetchScheduleTransport(fetchImpl);

    await expect(transport.postJson('1c/schedule.php', {})).rejects.toThrow(
      'Нет связи с сервером',
    );
  });
});
