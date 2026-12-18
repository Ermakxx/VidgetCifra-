import { needsRelogin } from './scheduleViewModel';

describe('access denied to a stale group error', () => {
  it('asks the user to re-open the personal cabinet to refresh the group', () => {
    expect(needsRelogin('Нет доступа к расписанию')).toBe(true);
    expect(needsRelogin('Нет доступа к расписанию · показаны данные из кеша')).toBe(
      true,
    );
  });
});
