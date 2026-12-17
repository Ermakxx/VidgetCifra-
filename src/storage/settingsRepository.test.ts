import type { SqliteDatabase, SqliteParams } from './sqliteScheduleRepository';
import {
  createSqliteSettingsRepository,
  InMemorySettingsRepository,
} from './settingsRepository';

describe('group settings repository (6.2/6.4)', () => {
  it('stores and overwrites the selected group in memory', async () => {
    const settings = new InMemorySettingsRepository();
    expect(await settings.getGroup()).toBeUndefined();

    await settings.setGroup('Веб-221');
    expect(await settings.getGroup()).toBe('Веб-221');

    await settings.setGroup('Веб-222');
    expect(await settings.getGroup()).toBe('Веб-222');
  });

  it('creates the settings table and persists the group in SQLite', async () => {
    const calls: Array<{ sql: string; params: SqliteParams }> = [];
    const rows: Array<{ value: string }> = [];
    const db: SqliteDatabase = {
      async runAsync(sql, params) {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO app_settings')) {
          rows.splice(0, rows.length, { value: String(params[1]) });
        }
        return { changes: 1 };
      },
      async getAllAsync<T>(sql: string, params: SqliteParams) {
        calls.push({ sql, params });
        return [...rows] as T[];
      },
    };
    const settings = createSqliteSettingsRepository(db);

    expect(await settings.getGroup()).toBeUndefined();
    await settings.setGroup('Веб-221');
    expect(await settings.getGroup()).toBe('Веб-221');

    expect(calls[0].sql).toContain('CREATE TABLE IF NOT EXISTS app_settings');
    expect(calls[1]).toMatchObject({ params: ['group'] });
    expect(calls[2].sql).toContain('INSERT INTO app_settings');
    expect(calls[2].params).toEqual(['group', 'Веб-221']);
  });
});
