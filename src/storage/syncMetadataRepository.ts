import type { SqliteDatabase, SqliteParams } from './sqliteScheduleRepository';
export type { SqliteDatabase, SqliteParams } from './sqliteScheduleRepository';

export type SyncStatus = 'idle' | 'success' | 'error';

export interface SyncMetadata {
  status: SyncStatus;
  lastSuccessAt?: string;
  lastError?: string;
  updatedAt?: string;
}

export interface SyncRow {
  status: string;
  lastSuccessAt: string | null;
  lastError: string | null;
  updatedAt: string | null;
}

export interface SyncMetadataRepository {
  get(): Promise<SyncMetadata>;
  markSuccess(nowIso: string): Promise<void>;
  markFailure(error: string, nowIso: string): Promise<void>;
}

export class InMemorySyncMetadataRepository implements SyncMetadataRepository {
  private metadata: SyncMetadata = { status: 'idle' };

  async get(): Promise<SyncMetadata> {
    return { ...this.metadata };
  }

  async markSuccess(nowIso: string): Promise<void> {
    this.metadata = {
      status: 'success',
      lastSuccessAt: nowIso,
      updatedAt: nowIso,
    };
  }

  async markFailure(error: string, nowIso: string): Promise<void> {
    this.metadata = {
      status: 'error',
      ...(this.metadata.lastSuccessAt
        ? { lastSuccessAt: this.metadata.lastSuccessAt }
        : {}),
      lastError: error,
      updatedAt: nowIso,
    };
  }
}

export function mapSyncRow(row: SyncRow | null): SyncMetadata {
  if (!row) {
    return { status: 'idle' };
  }
  return {
    status: row.status as SyncStatus,
    ...(row.lastSuccessAt !== null
      ? { lastSuccessAt: row.lastSuccessAt }
      : {}),
    ...(row.lastError !== null ? { lastError: row.lastError } : {}),
    ...(row.updatedAt !== null ? { updatedAt: row.updatedAt } : {}),
  };
}

interface Statement {
  sql: string;
  params: SqliteParams;
}

export function buildSyncUpsertStatement(metadata: SyncMetadata): Statement {
  return {
    sql: `INSERT INTO sync_metadata (id, status, last_success_at, last_error, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        status = excluded.status,
        last_success_at = excluded.last_success_at,
        last_error = excluded.last_error,
        updated_at = excluded.updated_at`,
    params: [
      1,
      metadata.status,
      metadata.lastSuccessAt ?? null,
      metadata.lastError ?? null,
      metadata.updatedAt ?? null,
    ],
  };
}

const SELECT_SYNC =
  'SELECT status, last_success_at AS lastSuccessAt, last_error AS lastError, updated_at AS updatedAt FROM sync_metadata WHERE id = 1';

/** SQLite-backed sync metadata store with the same contract as in-memory. */
export function createSqliteSyncMetadataRepository(
  db: SqliteDatabase,
): SyncMetadataRepository {
  async function write(metadata: SyncMetadata): Promise<void> {
    const statement = buildSyncUpsertStatement(metadata);
    await db.runAsync(statement.sql, statement.params);
  }

  return {
    async get(): Promise<SyncMetadata> {
      const rows = await db.getAllAsync<SyncRow>(SELECT_SYNC, []);
      return mapSyncRow(rows[0] ?? null);
    },

    async markSuccess(nowIso: string): Promise<void> {
      await write({
        status: 'success',
        lastSuccessAt: nowIso,
        updatedAt: nowIso,
      });
    },

    async markFailure(error: string, nowIso: string): Promise<void> {
      const current = await this.get();
      await write({
        status: 'error',
        ...(current.lastSuccessAt
          ? { lastSuccessAt: current.lastSuccessAt }
          : {}),
        lastError: error,
        updatedAt: nowIso,
      });
    },
  };
}
