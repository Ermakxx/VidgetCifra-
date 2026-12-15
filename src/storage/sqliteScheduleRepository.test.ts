import {
  emptyWeekFixture,
  weekWithLessonsAndEmptyDayFixture,
} from '../__fixtures__/schedule.fixtures';
import type { WeekSchedule } from '../domain/schedule';
import {
  buildReplaceStatements,
  createSqliteScheduleRepository,
  encodeLessonId,
  mapWeekRows,
  type LessonJoinRow,
  type SqliteDatabase,
  type SqliteParams,
  type WeekRow,
} from './sqliteScheduleRepository';

const week = weekWithLessonsAndEmptyDayFixture;
const newerWeek: WeekSchedule = { ...emptyWeekFixture };

interface FakeState {
  weekRows: WeekRow[];
  lessonRows: LessonJoinRow[];
}

class FakeSqliteDatabase implements SqliteDatabase {
  readonly calls: Array<{ sql: string; params: SqliteParams }> = [];

  constructor(private readonly state: FakeState) {}

  async runAsync(sql: string, params: SqliteParams): Promise<{ changes: number }> {
    this.calls.push({ sql, params });
    return { changes: 1 };
  }

  async getAllAsync<T>(sql: string, params: SqliteParams): Promise<T[]> {
    this.calls.push({ sql, params });

    if (sql.includes('ORDER BY week_start DESC LIMIT 1')) {
      return this.state.weekRows.slice(-1) as T[];
    }
    if (sql.includes('WHERE week_start = ?') && sql.includes('schedule_weeks')) {
      return this.state.weekRows.filter(
        (row) => row.weekStart === params[0],
      ) as T[];
    }
    if (sql.includes('LEFT JOIN schedule_lessons')) {
      return this.state.lessonRows as T[];
    }
    if (sql.includes('FROM schedule_weeks ORDER BY week_start')) {
      return this.state.weekRows.map((row) => ({
        weekStart: row.weekStart,
      })) as T[];
    }
    return [];
  }
}

function rowsForWeek(source: WeekSchedule): LessonJoinRow[] {
  const rows: LessonJoinRow[] = [];

  source.days.forEach((day, dayIndex) => {
    const dayId = dayIndex + 1;
    if (day.lessons.length === 0) {
      rows.push({
        dayId,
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
      return;
    }
    day.lessons.forEach((lesson, index) => {
      rows.push({
        dayId,
        date: day.date,
        lessonId: encodeLessonId(source.weekStart, day.date, lesson.id),
        position: index + 1,
        subject: lesson.subject,
        room: lesson.room ?? null,
        startTime: lesson.start,
        endTime: lesson.end,
        subgroup: lesson.subgroup ?? null,
        format: lesson.format ?? null,
      });
    });
  });

  return rows;
}

function weekRow(source: WeekSchedule): WeekRow {
  return { weekStart: source.weekStart, weekEnd: source.weekEnd };
}

describe('SQLite schedule repository (3.2, SPEC.md 5.2)', () => {
  describe('buildReplaceStatements', () => {
    it('upserts the week, clears old days and inserts all days and lessons', () => {
      const statements = buildReplaceStatements(week, '2026-12-16T10:00:00');
      const insertDays = statements.filter((s) =>
        s.sql.includes('INSERT INTO schedule_days'),
      );
      const insertLessons = statements.filter((s) =>
        s.sql.includes('INSERT INTO schedule_lessons'),
      );

      expect(statements).toHaveLength(11);
      expect(statements[0].sql).toContain(
        'ON CONFLICT(week_start) DO UPDATE',
      );
      expect(statements[0].params).toEqual([
        week.weekStart,
        week.weekEnd,
        '2026-12-16T10:00:00',
      ]);
      expect(statements[1].sql).toContain('DELETE FROM schedule_days');
      expect(insertDays).toHaveLength(3);
      expect(insertLessons).toHaveLength(6);
    });

    it('passes source lesson fields through as parameters', () => {
      const statements = buildReplaceStatements(week, '2026-12-16T10:00:00');
      const physics = statements.find((s) =>
        s.params.includes('Физика'),
      );

      expect(physics?.params).toEqual([
        encodeLessonId(week.weekStart, '2026-12-18', 'fri-1'),
        week.weekStart,
        '2026-12-18',
        1,
        'Физика',
        '305',
        '09:00',
        '10:30',
        '1 п/г',
        'дистанционно',
      ]);
    });
  });

  describe('mapWeekRows', () => {
    it('rebuilds the full week including days without lessons', () => {
      const mapped = mapWeekRows(weekRow(week), rowsForWeek(week));

      expect(mapped).toEqual(week);
    });

    it('returns undefined when the week row is missing', () => {
      expect(mapWeekRows(null, rowsForWeek(week))).toBeUndefined();
    });
  });

  describe('createSqliteScheduleRepository', () => {
    it('executes every replace statement through the database adapter', async () => {
      const db = new FakeSqliteDatabase({
        weekRows: [],
        lessonRows: [],
      });
      const repository = createSqliteScheduleRepository(db);

      await repository.replaceSnapshot(week);

      expect(db.calls).toHaveLength(11);
      expect(db.calls[0].sql).toContain('INSERT INTO schedule_weeks');
    });

    it('reads a saved week from SQLite rows', async () => {
      const db = new FakeSqliteDatabase({
        weekRows: [weekRow(week)],
        lessonRows: rowsForWeek(week),
      });
      const repository = createSqliteScheduleRepository(db);

      expect(await repository.getWeek(week.weekStart)).toEqual(week);
    });

    it('reads the newest week as latest', async () => {
      const db = new FakeSqliteDatabase({
        weekRows: [weekRow(week), weekRow(newerWeek)],
        lessonRows: [],
      });
      const repository = createSqliteScheduleRepository(db);

      expect(await repository.getLatest()).toEqual(newerWeek);
    });

    it('lists week starts in order and returns undefined for unknown weeks', async () => {
      const db = new FakeSqliteDatabase({
        weekRows: [weekRow(week), weekRow(newerWeek)],
        lessonRows: [],
      });
      const repository = createSqliteScheduleRepository(db);

      expect(await repository.listWeeks()).toEqual([
        week.weekStart,
        newerWeek.weekStart,
      ]);
      expect(await repository.getWeek('2026-01-01')).toBeUndefined();
    });
  });
});
