import day14 from '../__fixtures__/zifra/day-2026-12-14.json';
import day15 from '../__fixtures__/zifra/day-2026-12-15.json';
import day16 from '../__fixtures__/zifra/day-2026-12-16.json';
import day17 from '../__fixtures__/zifra/day-2026-12-17.json';
import day18 from '../__fixtures__/zifra/day-2026-12-18.json';
import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { ZIFRA_LESSON_TIMES } from '../parser/zifraLessonTimes';
import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import { InMemorySyncMetadataRepository } from '../storage/syncMetadataRepository';
import {
  createFetchScheduleTransport,
  type FetchLike,
} from './fetchScheduleTransport';
import {
  createZifraSyncService,
} from './scheduleSyncService';

const responses: Record<string, unknown> = {
  '2026-12-14': day14,
  '2026-12-15': day15,
  '2026-12-16': day16,
  '2026-12-17': day17,
  '2026-12-18': day18,
  '2026-12-19': [],
  '2026-12-20': [],
};

describe('audit: network failures on one of seven day requests', () => {
  it('aborts the week without overwriting cache when the 4th day request fails', async () => {
    const scheduleRepository = new InMemoryScheduleRepository();
    await scheduleRepository.replaceSnapshot(weekWithLessonsAndEmptyDayFixture);
    const metadataRepository = new InMemorySyncMetadataRepository();
    await metadataRepository.markSuccess('2026-12-14T08:00:00');
    const requested: string[] = [];
    const service = createZifraSyncService({
      transport: {
        async postJson(_path, body) {
          const date = (body as { date: string }).date;
          requested.push(date);
          if (date === '2026-12-17') {
            throw new Error('Нет связи с сервером');
          }
          return { status: 200, body: responses[date] ?? [] };
        },
      },
      group: 'ИС-251',
      times: ZIFRA_LESSON_TIMES,
      scheduleRepository,
      metadataRepository,
      now: () => '2026-12-14T09:15:00',
    });

    const result = await service.refresh();

    expect(requested).toHaveLength(7);
    expect(result.fromCache).toBe(true);
    expect(result.week).toEqual(weekWithLessonsAndEmptyDayFixture);
    expect(result.metadata.status).toBe('error');
    expect(result.metadata.lastError).toBe('Нет связи с сервером');
    expect(await scheduleRepository.getWeek('2026-12-14')).toEqual(
      weekWithLessonsAndEmptyDayFixture,
    );
  });

  it('times out a hanging HTTP request instead of blocking sync forever', async () => {
    const neverResolves: FetchLike = () => new Promise(() => {});
    const transport = createFetchScheduleTransport(neverResolves, {
      timeoutMs: 20,
    });
    const guard = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('transport did not time out')), 250);
    });

    await expect(
      Promise.race([transport.postJson('1c/schedule.php', {}), guard]),
    ).rejects.toThrow('Превышено время ожидания ответа сайта');
  });

  it('wraps body read failures as an offline error', async () => {
    const transport = createFetchScheduleTransport(async () => ({
      status: 200,
      async text() {
        throw new Error('connection reset');
      },
    }));

    await expect(transport.postJson('1c/schedule.php', {})).rejects.toThrow(
      'Нет связи с сервером',
    );
  });
});
