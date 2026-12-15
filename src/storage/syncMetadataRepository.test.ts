import {
  buildSyncUpsertStatement,
  createSqliteSyncMetadataRepository,
  InMemorySyncMetadataRepository,
  mapSyncRow,
  type SqliteDatabase,
  type SqliteParams,
  type SyncRow,
} from './syncMetadataRepository';

class FakeSqliteDatabase implements SqliteDatabase {
  readonly calls: Array<{ sql: string; params: SqliteParams }> = [];

  constructor(private readonly row: SyncRow | null = null) {}

  async runAsync(sql: string, params: SqliteParams): Promise<{ changes: number }> {
    this.calls.push({ sql, params });
    return { changes: 1 };
  }

  async getAllAsync<T>(_sql: string, _params: SqliteParams): Promise<T[]> {
    return this.row ? [this.row as T] : [];
  }
}

describe('SyncMetadataRepository (3.3, SPEC.md 3.3)', () => {
  describe('InMemorySyncMetadataRepository', () => {
    it('starts in the idle state', async () => {
      const repository = new InMemorySyncMetadataRepository();

      expect(await repository.get()).toEqual({ status: 'idle' });
    });

    it('stores the time of a successful sync', async () => {
      const repository = new InMemorySyncMetadataRepository();

      await repository.markSuccess('2026-12-16T10:00:00');

      expect(await repository.get()).toEqual({
        status: 'success',
        lastSuccessAt: '2026-12-16T10:00:00',
        updatedAt: '2026-12-16T10:00:00',
      });
    });

    it('stores an error but preserves the last successful time', async () => {
      const repository = new InMemorySyncMetadataRepository();
      await repository.markSuccess('2026-12-16T10:00:00');

      await repository.markFailure('network unavailable', '2026-12-16T10:15:00');

      expect(await repository.get()).toEqual({
        status: 'error',
        lastSuccessAt: '2026-12-16T10:00:00',
        lastError: 'network unavailable',
        updatedAt: '2026-12-16T10:15:00',
      });
    });

    it('clears the previous error on a later success', async () => {
      const repository = new InMemorySyncMetadataRepository();
      await repository.markFailure('network unavailable', '2026-12-16T10:15:00');

      await repository.markSuccess('2026-12-16T10:30:00');

      const metadata = await repository.get();
      expect(metadata.status).toBe('success');
      expect(metadata.lastError).toBeUndefined();
      expect(metadata.lastSuccessAt).toBe('2026-12-16T10:30:00');
    });
  });

  describe('SQLite mapping and statements', () => {
    it('maps a missing row to the idle state', () => {
      expect(mapSyncRow(null)).toEqual({ status: 'idle' });
    });

    it('maps a stored row into domain metadata', () => {
      expect(
        mapSyncRow({
          status: 'error',
          lastSuccessAt: '2026-12-16T10:00:00',
          lastError: 'network unavailable',
          updatedAt: '2026-12-16T10:15:00',
        }),
      ).toEqual({
        status: 'error',
        lastSuccessAt: '2026-12-16T10:00:00',
        lastError: 'network unavailable',
        updatedAt: '2026-12-16T10:15:00',
      });
    });

    it('builds an upsert for the single sync row', () => {
      const statement = buildSyncUpsertStatement({
        status: 'success',
        lastSuccessAt: '2026-12-16T10:00:00',
        updatedAt: '2026-12-16T10:00:00',
      });

      expect(statement.sql).toContain('INSERT INTO sync_metadata');
      expect(statement.sql).toContain('ON CONFLICT(id) DO UPDATE');
      expect(statement.params).toEqual([
        1,
        'success',
        '2026-12-16T10:00:00',
        null,
        '2026-12-16T10:00:00',
      ]);
    });
  });

  describe('createSqliteSyncMetadataRepository', () => {
    it('reads metadata from SQLite', async () => {
      const db = new FakeSqliteDatabase({
        status: 'success',
        lastSuccessAt: '2026-12-16T10:00:00',
        lastError: null,
        updatedAt: '2026-12-16T10:00:00',
      });

      expect(await createSqliteSyncMetadataRepository(db).get()).toEqual({
        status: 'success',
        lastSuccessAt: '2026-12-16T10:00:00',
        updatedAt: '2026-12-16T10:00:00',
      });
    });

    it('writes success and error statuses through the adapter', async () => {
      const db = new FakeSqliteDatabase();
      const repository = createSqliteSyncMetadataRepository(db);

      await repository.markSuccess('2026-12-16T10:00:00');
      await repository.markFailure('network unavailable', '2026-12-16T10:15:00');

      expect(db.calls).toHaveLength(2);
      expect(db.calls[0].params).toEqual([
        1,
        'success',
        '2026-12-16T10:00:00',
        null,
        '2026-12-16T10:00:00',
      ]);
      expect(db.calls[1].params).toEqual([
        1,
        'error',
        null,
        'network unavailable',
        '2026-12-16T10:15:00',
      ]);
    });
  });
});
