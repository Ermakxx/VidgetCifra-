/** SQLite schema for offline schedule storage (3.1).
 *
 * Times and lesson metadata are stored exactly as they come from the source;
 * no durations are encoded in the schema (SPEC.md 3.4).
 */
export const SCHEMA_VERSION = 1;

export const SCHEMA_STATEMENTS: string[] = [
  `PRAGMA foreign_keys = ON;`,
  `CREATE TABLE IF NOT EXISTS schedule_weeks (
    week_start TEXT PRIMARY KEY,
    week_end TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS schedule_days (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    week_start TEXT NOT NULL REFERENCES schedule_weeks(week_start) ON DELETE CASCADE,
    date TEXT NOT NULL,
    UNIQUE(week_start, date)
  );`,
  `CREATE TABLE IF NOT EXISTS schedule_lessons (
    id TEXT PRIMARY KEY,
    day_id INTEGER NOT NULL REFERENCES schedule_days(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    subject TEXT NOT NULL,
    room TEXT,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    subgroup TEXT,
    format TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS sync_metadata (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    status TEXT NOT NULL,
    last_success_at TEXT,
    last_error TEXT,
    updated_at TEXT NOT NULL
  );`,
  `DELETE FROM schedule_lessons
    WHERE day_id NOT IN (SELECT id FROM schedule_days);`,
  `CREATE INDEX IF NOT EXISTS idx_schedule_days_week
    ON schedule_days(week_start);`,
  `CREATE INDEX IF NOT EXISTS idx_schedule_lessons_day
    ON schedule_lessons(day_id, position);`,
];

export interface SchemaExecutor {
  execAsync(source: string): Promise<void>;
}

export async function initializeSchema(db: SchemaExecutor): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) {
    await db.execAsync(statement);
  }
}
