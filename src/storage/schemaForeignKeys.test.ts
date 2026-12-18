import { SCHEMA_STATEMENTS } from './schema';

describe('SQLite schema replacement safety (real schedule refresh)', () => {
  it('enables foreign key cascades so replacing a week removes old lessons', () => {
    expect(SCHEMA_STATEMENTS.join('\n')).toMatch(/PRAGMA\s+foreign_keys\s*=\s*ON/i);
  });

  it('cleans up orphaned lessons left behind by an interrupted refresh', () => {
    expect(SCHEMA_STATEMENTS.join('\n')).toMatch(
      /DELETE FROM schedule_lessons\s+WHERE day_id NOT IN\s*\(SELECT id FROM schedule_days\)/i,
    );
  });
});
