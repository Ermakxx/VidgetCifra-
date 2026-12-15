import {
  SCHEMA_STATEMENTS,
  SCHEMA_VERSION,
  initializeSchema,
} from './schema';

const allSql = SCHEMA_STATEMENTS.join('\n');

describe('SQLite schema (3.1, SPEC.md 3.3/5.3)', () => {
  it('has an explicit version for future migrations', () => {
    expect(SCHEMA_VERSION).toBe(1);
  });

  it('creates tables for weeks, days, lessons and sync metadata', () => {
    expect(allSql).toContain('CREATE TABLE IF NOT EXISTS schedule_weeks');
    expect(allSql).toContain('CREATE TABLE IF NOT EXISTS schedule_days');
    expect(allSql).toContain('CREATE TABLE IF NOT EXISTS schedule_lessons');
    expect(allSql).toContain('CREATE TABLE IF NOT EXISTS sync_metadata');
  });

  it('stores all source lesson fields without hard-coded timing data', () => {
    expect(allSql).toContain('start_time TEXT NOT NULL');
    expect(allSql).toContain('end_time TEXT NOT NULL');
    expect(allSql).toContain('room TEXT');
    expect(allSql).toContain('subgroup TEXT');
    expect(allSql).toContain('format TEXT');
  });

  it('stores sync status, last success and last error', () => {
    expect(allSql).toContain('status TEXT NOT NULL');
    expect(allSql).toContain('last_success_at TEXT');
    expect(allSql).toContain('last_error TEXT');
  });

  it('keeps lessons attached to days and days attached to weeks', () => {
    expect(allSql).toContain(
      ' REFERENCES schedule_days(id) ON DELETE CASCADE',
    );
    expect(allSql).toContain(
      ' REFERENCES schedule_weeks(week_start) ON DELETE CASCADE',
    );
  });

  it('indexes lookups by week and by day', () => {
    expect(allSql).toContain('CREATE INDEX IF NOT EXISTS idx_schedule_days_week');
    expect(allSql).toContain('CREATE INDEX IF NOT EXISTS idx_schedule_lessons_day');
  });

  it('executes every statement in order during initialization', async () => {
    const executed: string[] = [];
    const db = {
      execAsync: async (sql: string) => {
        executed.push(sql);
      },
    };

    await initializeSchema(db);

    expect(executed).toEqual(SCHEMA_STATEMENTS);
  });
});
