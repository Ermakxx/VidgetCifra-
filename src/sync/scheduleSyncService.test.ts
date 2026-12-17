import day14 from '../__fixtures__/zifra/day-2026-12-14.json';
import day15 from '../__fixtures__/zifra/day-2026-12-15.json';
import day16 from '../__fixtures__/zifra/day-2026-12-16.json';
import day17 from '../__fixtures__/zifra/day-2026-12-17.json';
import day18 from '../__fixtures__/zifra/day-2026-12-18.json';
import unauthorizedJson from '../__fixtures__/zifra/unauthorized.json';
import { resolveScheduleState } from '../domain/scheduleCore';
import type { WeekSchedule } from '../domain/schedule';
import {
  createZifraScheduleClient,
  type ScheduleTransport,
} from '../parser/zifraScheduleClient';
import { ZIFRA_LESSON_TIMES } from '../parser/zifraLessonTimes';
import type { LessonTimeSlot } from '../parser/scheduleParser';
import {
  createSqliteScheduleRepository,
  type LessonJoinRow,
  type SqliteDatabase,
  type SqliteParams,
  type WeekRow,
} from '../storage/sqliteScheduleRepository';
import {
  createSqliteSyncMetadataRepository,
  type SyncRow,
} from '../storage/syncMetadataRepository';
import {
  createZifraSyncService,
  currentWeekStart,
} from './scheduleSyncService';

const times = ZIFRA_LESSON_TIMES as LessonTimeSlot[];

const dayResponses: Record<string, unknown> = {
  '2026-12-14': day14,
  '2026-12-15': day15,
  '2026-12-16': day16,
  '2026-12-17': day17,
  '2026-12-18': day18,
  '2026-12-19': [],
  '2026-12-20': [],
};

/** Minimal stateful SQLite stand-in for the repository contracts used here. */
class StatefulSqliteDatabase implements SqliteDatabase {
  private readonly weeks = new Map<string, WeekRow & { updatedAt: string }>();
  private readonly days: Array<{ id: number; weekStart: string; date: string }> = [];
  private readonly lessons: LessonJoinRow[] = [];
  private syncRow: SyncRow | null = null;
  private nextDayId = 1;

  async runAsync(sql: string, params: SqliteParams): Promise<{ changes: number }> {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    if (normalized.startsWith('INSERT INTO schedule_weeks')) {
      const [weekStart, weekEnd, updatedAt] = params as string[];
      this.weeks.set(weekStart, { weekStart, weekEnd, updatedAt });
      return { changes: 1 };
    }
    if (normalized.startsWith('DELETE FROM schedule_days')) {
      const weekStart = params[0] as string;
      const dayIds = new Set(
        this.days.filter((day) => day.weekStart === weekStart).map((day) => day.id),
      );
      for (let i = this.days.length - 1; i >= 0; i -= 1) {
        if (dayIds.has(this.days[i].id)) {
          this.days.splice(i, 1);
        }
      }
      for (let i = this.lessons.length - 1; i >= 0; i -= 1) {
        if (dayIds.has(this.lessons[i].dayId)) {
          this.lessons.splice(i, 1);
        }
      }
      return { changes: 1 };
    }
    if (normalized.startsWith('INSERT INTO schedule_days')) {
      const [weekStart, date] = params as string[];
      this.days.push({ id: this.nextDayId++, weekStart, date });
      return { changes: 1 };
    }
    if (normalized.startsWith('INSERT INTO schedule_lessons')) {
      const [
        encodedId,
        weekStart,
        date,
        position,
        subject,
        room,
        startTime,
        endTime,
        subgroup,
        format,
      ] = params as [string, string, string, number, string, string | null, string, string, string | null, string | null];
      const day = this.days.find(
        (entry) => entry.weekStart === weekStart && entry.date === date,
      );
      if (day) {
        this.lessons.push({
          dayId: day.id,
          date,
          lessonId: encodedId,
          position,
          subject,
          room,
          startTime,
          endTime,
          subgroup,
          format,
        });
      }
      return { changes: 1 };
    }
    if (normalized.startsWith('INSERT INTO sync_metadata')) {
      const [, status, lastSuccessAt, lastError, updatedAt] = params as [
        number,
        string,
        string | null,
        string | null,
        string | null,
      ];
      this.syncRow = {
        status,
        lastSuccessAt,
        lastError,
        updatedAt,
      };
      return { changes: 1 };
    }
    return { changes: 1 };
  }

  async getAllAsync<T>(sql: string, params: SqliteParams): Promise<T[]> {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    if (normalized.includes('FROM sync_metadata')) {
      return (this.syncRow ? [this.syncRow] : []) as T[];
    }
    if (normalized.includes('FROM schedule_weeks')) {
      const weekRows = [...this.weeks.values()]
        .map(({ weekStart, weekEnd }) => ({ weekStart, weekEnd }))
        .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
      if (normalized.includes('WHERE week_start = ?')) {
        return weekRows.filter((row) => row.weekStart === params[0]) as T[];
      }
      if (normalized.includes('ORDER BY week_start DESC LIMIT 1')) {
        return weekRows.slice(-1) as T[];
      }
      return weekRows as T[];
    }
    if (normalized.includes('LEFT JOIN schedule_lessons')) {
      const weekStart = params[0] as string;
      const weekDays = this.days
        .filter((day) => day.weekStart === weekStart)
        .sort((a, b) => a.date.localeCompare(b.date));
      const rows: LessonJoinRow[] = [];
      for (const day of weekDays) {
        const dayLessons = this.lessons.filter((lesson) => lesson.dayId === day.id);
        if (dayLessons.length === 0) {
          rows.push({
            dayId: day.id,
            date: day.date,
            lessonId: null,
            position: null,
            subject: null,
            room: null,
            startTime: null,
            endTime: null,
            subgroup: null,
            format: null,
          });
        } else {
          rows.push(...dayLessons);
        }
      }
      return rows as T[];
    }
    return [];
  }
}

describe('Zifra sync service fetch -> parse -> SQLite (5.4, SPEC.md 3.3)', () => {
  it('computes the Monday of the current ISO week', () => {
    expect(currentWeekStart('2026-12-16T10:30:00')).toBe('2026-12-14');
    expect(currentWeekStart('2026-12-20T23:59:00')).toBe('2026-12-14');
    expect(currentWeekStart('2026-12-14T00:00:00')).toBe('2026-12-14');
  });

  it('loads the site lesson-times snapshot from the input bundle', () => {
    expect(ZIFRA_LESSON_TIMES).toHaveLength(6);
    expect(ZIFRA_LESSON_TIMES[0]).toEqual({
      lessonNumber: 1,
      startTime: '08:30',
      endTime: '09:45',
    });
  });

  it('fetches, parses and stores a week in SQLite, then reads it offline', async () => {
    const db = new StatefulSqliteDatabase();
    const scheduleRepository = createSqliteScheduleRepository(db);
    const metadataRepository = createSqliteSyncMetadataRepository(db);
    let online = true;
    const transport: ScheduleTransport = {
      async postJson(_path, body) {
        if (!online) {
          throw new Error('Нет связи с сервером');
        }
        const request = body as { date: string };
        return { status: 200, body: dayResponses[request.date] ?? [] };
      },
    };
    const now = () => '2026-12-16T10:30:00';
    const service = createZifraSyncService({
      transport,
      group: 'Веб-221',
      times,
      scheduleRepository,
      metadataRepository,
      now,
    });

    const refreshed = await service.refresh();

    expect(refreshed.fromCache).toBe(false);
    expect(refreshed.week?.weekStart).toBe('2026-12-14');
    expect(refreshed.week?.days.map((day) => day.lessons.length)).toEqual([
      4, 2, 0, 2, 1, 0, 0,
    ]);
    expect(refreshed.metadata).toEqual({
      status: 'success',
      lastSuccessAt: '2026-12-16T10:30:00',
      updatedAt: '2026-12-16T10:30:00',
    });
    expect(
      await scheduleRepository.getWeek('2026-12-14'),
    ).toEqual(refreshed.week);

    // Domain core can consume the parsed real-format week.
    const state = resolveScheduleState(
      refreshed.week as WeekSchedule,
      '2026-12-14T08:45:00',
    );
    expect(state.kind).toBe('lesson');
    expect(state.title).toBe('Математика');

    online = false;
    const offlineRefresh = await service.refresh();

    expect(offlineRefresh.fromCache).toBe(true);
    expect(offlineRefresh.week).toEqual(refreshed.week);
    expect(offlineRefresh.metadata).toEqual({
      status: 'error',
      lastSuccessAt: '2026-12-16T10:30:00',
      lastError: 'Нет связи с сервером',
      updatedAt: '2026-12-16T10:30:00',
    });

    const offlineLoad = await service.load();
    expect(offlineLoad.week).toEqual(refreshed.week);
  });

  it('reports an expired session from the real 401 payload through sync metadata', async () => {
    const db = new StatefulSqliteDatabase();
    const service = createZifraSyncService({
      transport: {
        async postJson() {
          return { status: 401, body: unauthorizedJson };
        },
      },
      group: 'Веб-221',
      times,
      scheduleRepository: createSqliteScheduleRepository(db),
      metadataRepository: createSqliteSyncMetadataRepository(db),
      now: () => '2026-12-16T10:30:00',
    });

    const result = await service.refresh();

    expect(result.fromCache).toBe(true);
    expect(result.week).toBeUndefined();
    expect(result.metadata.status).toBe('error');
    expect(result.metadata.lastError).toContain('Сессия истекла');
  });

  it('client wraps HTTP errors with the server error text', async () => {
    const client = createZifraScheduleClient({
      transport: {
        async postJson() {
          return { status: 500, body: { error: 'Ошибка сервера' } };
        },
      },
      group: 'Веб-221',
      times,
    });

    await expect(client.fetchWeek('2026-12-14')).rejects.toThrow(
      'Ошибка сервера',
    );
  });
});
