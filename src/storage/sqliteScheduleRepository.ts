import type { DaySchedule, Lesson, WeekSchedule } from '../domain/schedule';
import type { ScheduleRepository } from './scheduleRepository';

/** Minimal database surface used by the repository; implemented by expo-sqlite.
 * Keeping it narrow makes the repository unit-testable without native modules.
 */
export type SqliteParams = Array<string | number | null>;

export interface SqliteDatabase {
  runAsync(sql: string, params: SqliteParams): Promise<{ changes: number }>;
  getAllAsync<T>(sql: string, params: SqliteParams): Promise<T[]>;
  withTransactionAsync?(task: () => Promise<void>): Promise<void>;
}

export interface WeekRow {
  weekStart: string;
  weekEnd: string;
}

export interface LessonJoinRow {
  dayId: number;
  date: string;
  lessonId: string | null;
  position: number | null;
  subject: string | null;
  room: string | null;
  startTime: string | null;
  endTime: string | null;
  subgroup: string | null;
  format: string | null;
}

interface Statement {
  sql: string;
  params: SqliteParams;
}

export function encodeLessonId(
  weekStart: string,
  date: string,
  lessonId: string,
  number?: number,
): string {
  const body =
    number !== undefined ? `#${number}|${lessonId}` : lessonId;
  return `${weekStart}|${date}|${body}`;
}

function decodeLessonId(
  encoded: string,
  weekStart: string,
  date: string,
): { id: string; number?: number } {
  const prefix = `${weekStart}|${date}|`;
  const body = encoded.startsWith(prefix) ? encoded.slice(prefix.length) : encoded;
  const match = /^#(\d+)\|/.exec(body);
  if (match) {
    return {
      id: body.slice(match[0].length),
      number: Number(match[1]),
    };
  }
  return { id: body };
}

/** Build all statements needed to atomically replace one week snapshot. */
export function buildReplaceStatements(
  week: WeekSchedule,
  updatedAt: string,
): Statement[] {
  const statements: Statement[] = [
    {
      sql: `INSERT INTO schedule_weeks (week_start, week_end, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(week_start) DO UPDATE SET
          week_end = excluded.week_end,
          updated_at = excluded.updated_at`,
      params: [week.weekStart, week.weekEnd, updatedAt],
    },
    {
      sql: 'DELETE FROM schedule_days WHERE week_start = ?',
      params: [week.weekStart],
    },
  ];

  for (const day of week.days) {
    statements.push({
      sql: 'INSERT INTO schedule_days (week_start, date) VALUES (?, ?)',
      params: [week.weekStart, day.date],
    });

    day.lessons.forEach((lesson, index) => {
      statements.push({
        sql: `INSERT INTO schedule_lessons (
          id, day_id, position, subject, room,
          start_time, end_time, subgroup, format
        ) VALUES (
          ?, (SELECT id FROM schedule_days WHERE week_start = ? AND date = ?),
          ?, ?, ?, ?, ?, ?, ?
        )`,
        params: [
          encodeLessonId(
            week.weekStart,
            day.date,
            lesson.id,
            lesson.number,
          ),
          week.weekStart,
          day.date,
          index + 1,
          lesson.subject,
          lesson.room ?? null,
          lesson.start,
          lesson.end,
          lesson.subgroup ?? null,
          lesson.format ?? null,
        ],
      });
    });
  }

  return statements;
}

/** Pure mapping from joined SQLite rows back to the domain model. */
export function mapWeekRows(
  weekRow: WeekRow | null,
  rows: LessonJoinRow[],
): WeekSchedule | undefined {
  if (!weekRow) {
    return undefined;
  }

  const days = new Map<number, DaySchedule>();
  const positions = new Map<number, Array<{ position: number; lesson: Lesson }>>();

  for (const row of rows) {
    if (!days.has(row.dayId)) {
      days.set(row.dayId, { date: row.date, lessons: [] });
      positions.set(row.dayId, []);
    }
    if (
      row.lessonId === null ||
      row.position === null ||
      row.subject === null ||
      row.startTime === null ||
      row.endTime === null
    ) {
      continue;
    }

    const decodedId = decodeLessonId(
      row.lessonId,
      weekRow.weekStart,
      row.date,
    );
    const lesson: Lesson = {
      id: decodedId.id,
      ...(decodedId.number !== undefined
        ? { number: decodedId.number }
        : {}),
      subject: row.subject,
      start: row.startTime,
      end: row.endTime,
      ...(row.room !== null ? { room: row.room } : {}),
      ...(row.subgroup !== null ? { subgroup: row.subgroup } : {}),
      ...(row.format !== null ? { format: row.format } : {}),
    };
    positions.get(row.dayId)?.push({ position: row.position, lesson });
  }

  const sortedDays = [...days.entries()]
    .sort(([, a], [, b]) => a.date.localeCompare(b.date))
    .map(([dayId, day]) => ({
      ...day,
      lessons: (positions.get(dayId) ?? [])
        .sort((a, b) => a.position - b.position)
        .map((entry) => entry.lesson),
    }));

  return {
    weekStart: weekRow.weekStart,
    weekEnd: weekRow.weekEnd,
    days: sortedDays,
  };
}

const WEEK_COLUMNS =
  'SELECT week_start AS weekStart, week_end AS weekEnd FROM schedule_weeks';

const LESSON_JOIN = `SELECT d.id AS dayId, d.date AS date,
  l.id AS lessonId, l.position AS position, l.subject AS subject,
  l.room AS room, l.start_time AS startTime, l.end_time AS endTime,
  l.subgroup AS subgroup, l.format AS format
  FROM schedule_days d LEFT JOIN schedule_lessons l ON l.day_id = d.id`;

async function readWeek(
  db: SqliteDatabase,
  weekSql: string,
  weekParams: SqliteParams,
): Promise<WeekSchedule | undefined> {
  const weekRows = await db.getAllAsync<WeekRow>(weekSql, weekParams);
  const weekRow = weekRows[0] ?? null;
  if (!weekRow) {
    return undefined;
  }
  const lessonRows = await db.getAllAsync<LessonJoinRow>(
    `${LESSON_JOIN} WHERE d.week_start = ? ORDER BY d.date, l.position`,
    [weekRow.weekStart],
  );
  return mapWeekRows(weekRow, lessonRows);
}

/** SQLite-backed repository. The native adapter is injected (3.2/5.2). */
export function createSqliteScheduleRepository(
  db: SqliteDatabase,
): ScheduleRepository {
  return {
    async replaceSnapshot(week: WeekSchedule): Promise<void> {
      const statements = buildReplaceStatements(
        week,
        new Date().toISOString(),
      );
      const runAll = async () => {
        for (const statement of statements) {
          await db.runAsync(statement.sql, statement.params);
        }
      };
      if (typeof db.withTransactionAsync === 'function') {
        await db.withTransactionAsync(runAll);
      } else {
        await runAll();
      }
    },

    async getWeek(weekStart: string): Promise<WeekSchedule | undefined> {
      return readWeek(
        db,
        `${WEEK_COLUMNS} WHERE week_start = ?`,
        [weekStart],
      );
    },

    async getLatest(): Promise<WeekSchedule | undefined> {
      return readWeek(
        db,
        `${WEEK_COLUMNS} ORDER BY week_start DESC LIMIT 1`,
        [],
      );
    },

    async listWeeks(): Promise<string[]> {
      const rows = await db.getAllAsync<{ weekStart: string }>(
        'SELECT week_start AS weekStart FROM schedule_weeks ORDER BY week_start',
        [],
      );
      return rows.map((row) => row.weekStart);
    },
  };
}
