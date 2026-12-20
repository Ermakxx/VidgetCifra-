import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import { InMemorySyncMetadataRepository } from '../storage/syncMetadataRepository';
import { createZifraSyncService } from '../sync/scheduleSyncService';
import { needsRelogin } from '../ui/scheduleViewModel';
import { isSessionExpiredPayload } from './authSession';
import { createZifraScheduleClient, SessionExpiredError } from '../parser/zifraScheduleClient';

const times = [
  { lessonNumber: 1, startTime: '09:00', endTime: '10:30' },
];

describe('audit: session expiry on 403 during background sync', () => {
  it('treats HTTP 403 as an expired session in the shared session helper', () => {
    expect(isSessionExpiredPayload(403, { error: 'Нет доступа к расписанию' })).toBe(
      true,
    );
    expect(isSessionExpiredPayload(403, null)).toBe(true);
  });

  it('throws SessionExpiredError on a 403 response from schedule.php', async () => {
    const client = createZifraScheduleClient({
      transport: {
        async postJson() {
          return { status: 403, body: { error: 'Нет доступа к расписанию' } };
        },
      },
      group: 'ИС-251',
      times,
    });

    await expect(client.fetchWeek('2026-12-14')).rejects.toBeInstanceOf(
      SessionExpiredError,
    );
  });

  it('keeps the cached week and records a relogin-worthy error during background sync', async () => {
    const scheduleRepository = new InMemoryScheduleRepository();
    await scheduleRepository.replaceSnapshot(weekWithLessonsAndEmptyDayFixture);
    const metadataRepository = new InMemorySyncMetadataRepository();
    await metadataRepository.markSuccess('2026-12-14T08:00:00');
    const service = createZifraSyncService({
      transport: {
        async postJson() {
          return { status: 403, body: { error: 'Нет доступа к расписанию' } };
        },
      },
      group: 'ИС-251',
      times,
      scheduleRepository,
      metadataRepository,
      now: () => '2026-12-14T09:15:00',
    });

    const result = await service.refresh();

    expect(result.fromCache).toBe(true);
    expect(result.week).toEqual(weekWithLessonsAndEmptyDayFixture);
    expect(result.metadata.status).toBe('error');
    expect(result.metadata.lastError).toContain('Сессия истекла');
    expect(needsRelogin(result.metadata.lastError)).toBe(true);
    expect(await scheduleRepository.getWeek('2026-12-14')).toEqual(
      weekWithLessonsAndEmptyDayFixture,
    );
  });
});
