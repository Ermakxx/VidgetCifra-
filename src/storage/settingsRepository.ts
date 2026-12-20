import type { SqliteDatabase, SqliteParams } from './sqliteScheduleRepository';

/** Persisted user settings (task 6.2/6.4).
 * Currently only the selected college group is stored so background sync can
 * request the schedule without an open WebView.
 */

export interface SettingsRepository {
  getGroup(): Promise<string | undefined>;
  setGroup(group: string): Promise<void>;
}

export class InMemorySettingsRepository implements SettingsRepository {
  private group: string | undefined;

  async getGroup(): Promise<string | undefined> {
    return this.group;
  }

  async setGroup(group: string): Promise<void> {
    this.group = group;
  }
}

interface SettingRow {
  value: string;
}

const CREATE_SETTINGS_TABLE =
  'CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)';

export function createSqliteSettingsRepository(
  db: SqliteDatabase,
): SettingsRepository {
  let initialized: Promise<void> | undefined;

  function ensureTable(): Promise<void> {
    if (!initialized) {
      initialized = db
        .runAsync(CREATE_SETTINGS_TABLE, [] as SqliteParams)
        .then(() => undefined)
        .catch((error) => {
          // Allow a later call to retry after a transient database error.
          initialized = undefined;
          throw error;
        });
    }
    return initialized;
  }

  return {
    async getGroup(): Promise<string | undefined> {
      await ensureTable();
      const rows = await db.getAllAsync<SettingRow>(
        'SELECT value FROM app_settings WHERE key = ?',
        ['group'],
      );
      return rows[0]?.value;
    },

    async setGroup(group: string): Promise<void> {
      await ensureTable();
      await db.runAsync(
        `INSERT INTO app_settings (key, value) VALUES (?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        ['group', group],
      );
    },
  };
}
