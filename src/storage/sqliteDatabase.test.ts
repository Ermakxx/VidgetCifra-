jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

import { openDatabaseAsync } from 'expo-sqlite';
import { SCHEMA_STATEMENTS } from './schema';
import { DATABASE_NAME, openScheduleDatabase } from './sqliteDatabase';

const mockOpenDatabaseAsync = openDatabaseAsync as jest.Mock;

describe('openScheduleDatabase (3.2)', () => {
  beforeEach(() => {
    mockOpenDatabaseAsync.mockReset();
  });

  it('opens the app database and initializes the schema', async () => {
    const db = {
      execAsync: jest.fn().mockResolvedValue(undefined),
      runAsync: jest.fn(),
      getAllAsync: jest.fn(),
    };
    mockOpenDatabaseAsync.mockResolvedValue(db);

    const result = await openScheduleDatabase();

    expect(mockOpenDatabaseAsync).toHaveBeenCalledWith(DATABASE_NAME);
    expect(db.execAsync).toHaveBeenCalledTimes(SCHEMA_STATEMENTS.length);
    expect(result).toBe(db);
  });
});
