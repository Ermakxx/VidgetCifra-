import { ZIFRA_API_BASE, ZIFRA_SITE_URL } from '../auth/authSession';
import {
  createFetchScheduleTransport,
  type FetchLike,
} from './fetchScheduleTransport';

describe('schedule fetch transport site origin check (7.2)', () => {
  it('sends Origin and Referer required by the college site', async () => {
    const calls: Array<{ url: string; init: Parameters<FetchLike>[1] }> = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return {
        status: 401,
        async text() {
          return JSON.stringify({ error: 'Не авторизован' });
        },
      };
    };
    const transport = createFetchScheduleTransport(fetchImpl);

    await transport.postJson('1c/schedule.php', {
      type: 'group',
      group: 'Веб-221',
      date: '2026-12-18',
    });

    expect(calls[0].url).toBe(`${ZIFRA_API_BASE}1c/schedule.php`);
    expect(calls[0].init.headers).toMatchObject({
      'Content-Type': 'application/json',
      Origin: 'https://j.zifra42.ru',
      Referer: ZIFRA_SITE_URL,
    });
  });
});
