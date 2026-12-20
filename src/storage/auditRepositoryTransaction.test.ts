import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import {
  createSqliteScheduleRepository,
  type SqliteDatabase,
  type SqliteParams,
} from './sqliteScheduleRepository';

class TransactionalFakeDatabase implements SqliteDatabase {
  readonly calls: Array<{ sql: string; inTransaction: boolean }> = [];
  transactions = 0;
  private active = false;

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    this.transactions += 1;
    this.active = true;
    try {
      await task();
    } finally {
      this.active = false;
    }
  }

  async runAsync(sql: string, _params: SqliteParams): Promise<{ changes: number }> {
    this.calls.push({ sql, inTransaction: this.active });
    return { changes: 1 };
  }

  async getAllAsync<T>(_sql: string, _params: SqliteParams): Promise<T[]> {
    return [];
  }
}

describe('audit: atomic schedule snapshot replacement', () => {
  it('runs all replacement statements inside a database transaction when available', async () => {
    const db = new TransactionalFakeDatabase();
    const repository = createSqliteScheduleRepository(db);

    await repository.replaceSnapshot(weekWithLessonsAndEmptyDayFixture);

    expect(db.transactions).toBe(1);
    expect(db.calls.length).toBeGreaterThan(1);
    expect(db.calls.every((call) => call.inTransaction)).toBe(true);
  });
});
