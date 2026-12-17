import day14 from '../__fixtures__/zifra/day-2026-12-14.json';
import day15 from '../__fixtures__/zifra/day-2026-12-15.json';
import day16 from '../__fixtures__/zifra/day-2026-12-16.json';
import day17 from '../__fixtures__/zifra/day-2026-12-17.json';
import day18 from '../__fixtures__/zifra/day-2026-12-18.json';
import lessonTimesJson from '../__fixtures__/zifra/lesson-times.json';
import unauthorizedJson from '../__fixtures__/zifra/unauthorized.json';
import {
  createZifraScheduleClient,
  SessionExpiredError,
  type ScheduleTransport,
  type ScheduleTransportResponse,
} from './zifraScheduleClient';
import type { LessonTimeSlot } from './scheduleParser';

const times = lessonTimesJson as LessonTimeSlot[];

const dayResponses: Record<string, unknown> = {
  '2026-12-14': day14,
  '2026-12-15': day15,
  '2026-12-16': day16,
  '2026-12-17': day17,
  '2026-12-18': day18,
  '2026-12-19': [],
  '2026-12-20': [],
};

function fakeTransport(
  handler?: (body: unknown) => ScheduleTransportResponse,
): { transport: ScheduleTransport; calls: Array<{ path: string; body: unknown }> } {
  const calls: Array<{ path: string; body: unknown }> = [];
  const transport: ScheduleTransport = {
    async postJson(path, body) {
      calls.push({ path, body });
      if (handler) {
        return handler(body);
      }
      const request = body as { date: string };
      return { status: 200, body: dayResponses[request.date] ?? [] };
    },
  };
  return { transport, calls };
}

describe('Zifra schedule client (5.4, SPEC.md 3.1/3.2)', () => {
  it('requests seven days of the selected group and parses the week', async () => {
    const { transport, calls } = fakeTransport();
    const client = createZifraScheduleClient({
      transport,
      group: 'Веб-221',
      times,
      fresh: true,
    });

    const week = await client.fetchWeek('2026-12-14');

    expect(calls).toHaveLength(7);
    expect(calls[0]).toEqual({
      path: '1c/schedule.php',
      body: {
        type: 'group',
        group: 'Веб-221',
        date: '2026-12-14',
        fresh: 1,
      },
    });
    expect(calls[6]).toMatchObject({
      body: {
        type: 'group',
        group: 'Веб-221',
        date: '2026-12-20',
      },
    });
    expect(week.weekStart).toBe('2026-12-14');
    expect(week.weekEnd).toBe('2026-12-20');
    expect(week.days.map((day) => day.lessons.length)).toEqual([
      4, 2, 0, 2, 1, 0, 0,
    ]);
  });

  it('throws SessionExpiredError on 401 / the real unauthorized fixture', async () => {
    const { transport } = fakeTransport(() => ({
      status: 401,
      body: unauthorizedJson,
    }));
    const client = createZifraScheduleClient({
      transport,
      group: 'Веб-221',
      times,
    });

    await expect(client.fetchWeek('2026-12-14')).rejects.toBeInstanceOf(
      SessionExpiredError,
    );
  });

  it('throws a readable error when the server responds with HTTP 500', async () => {
    const { transport } = fakeTransport(() => ({
      status: 500,
      body: { error: 'Ошибка сервера' },
    }));
    const client = createZifraScheduleClient({
      transport,
      group: 'Веб-221',
      times,
    });

    await expect(client.fetchWeek('2026-12-14')).rejects.toThrow(
      'Ошибка сервера',
    );
  });
});
