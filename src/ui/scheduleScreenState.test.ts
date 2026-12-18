import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import {
  initialScheduleScreenState,
  scheduleScreenReducer,
  type ScheduleScreenState,
} from './scheduleScreenState';

const week = weekWithLessonsAndEmptyDayFixture;

function ready(): ScheduleScreenState {
  return scheduleScreenReducer(initialScheduleScreenState, {
    type: 'initialized',
    week,
    metadata: { status: 'success', lastSuccessAt: '2026-12-14T09:00:00' },
    group: 'Веб-221',
  });
}

describe('schedule screen state machine (7.1/7.2)', () => {
  it('starts in a loading state without data', () => {
    expect(initialScheduleScreenState).toEqual({
      phase: 'loading',
      metadata: { status: 'idle' },
      fromCache: false,
      authOpen: false,
    });
  });

  it('becomes ready with cached data and an informational notice', () => {
    const state = ready();

    expect(state.phase).toBe('ready');
    expect(state.week?.weekStart).toBe(week.weekStart);
    expect(state.group).toBe('Веб-221');
    expect(state.fromCache).toBe(true);
    expect(state.notice).toEqual({
      tone: 'info',
      text: 'Расписание загружено из локального кеша',
    });
  });

  it('becomes ready without data and asks to sign in', () => {
    const state = scheduleScreenReducer(initialScheduleScreenState, {
      type: 'initialized',
      metadata: { status: 'idle' },
    });

    expect(state.phase).toBe('ready');
    expect(state.week).toBeUndefined();
    expect(state.fromCache).toBe(false);
    expect(state.notice).toEqual({
      tone: 'warning',
      text: 'Расписание ещё не загружено. Войдите и нажмите «Обновить».',
    });
  });

  it('reports an initialization failure as an error notice', () => {
    const state = scheduleScreenReducer(initialScheduleScreenState, {
      type: 'init-failed',
      message: 'Не удалось открыть базу данных',
    });

    expect(state.phase).toBe('ready');
    expect(state.notice).toEqual({
      tone: 'error',
      text: 'Не удалось открыть базу данных',
    });
  });

  it('enters the refreshing phase and keeps the current week', () => {
    const state = scheduleScreenReducer(ready(), { type: 'refresh-started' });

    expect(state.phase).toBe('refreshing');
    expect(state.week).toBeDefined();
    expect(state.notice).toEqual({
      tone: 'info',
      text: 'Обновляем расписание…',
    });
  });

  it('applies a successful refresh and clears the cache flag', () => {
    const state = scheduleScreenReducer(
      scheduleScreenReducer(ready(), { type: 'refresh-started' }),
      {
        type: 'refresh-finished',
        week,
        metadata: { status: 'success', lastSuccessAt: '2026-12-14T10:00:00' },
        status: 'success',
        fromCache: false,
      },
    );

    expect(state.phase).toBe('ready');
    expect(state.fromCache).toBe(false);
    expect(state.metadata.lastSuccessAt).toBe('2026-12-14T10:00:00');
    expect(state.notice).toEqual({
      tone: 'success',
      text: 'Расписание обновлено',
    });
  });

  it('keeps the previous week and explains offline fallback on error', () => {
    const state = scheduleScreenReducer(ready(), {
      type: 'refresh-finished',
      metadata: {
        status: 'error',
        lastError: 'Нет связи с сервером',
        lastSuccessAt: '2026-12-14T09:00:00',
      },
      status: 'error',
      fromCache: true,
      error: 'Нет связи с сервером',
    });

    expect(state.phase).toBe('ready');
    expect(state.week?.weekStart).toBe(week.weekStart);
    expect(state.fromCache).toBe(true);
    expect(state.notice).toEqual({
      tone: 'error',
      text: 'Нет связи с сервером · показаны данные из кеша',
    });
  });

  it('offers a relogin action when the session expired', () => {
    const state = scheduleScreenReducer(ready(), {
      type: 'refresh-finished',
      metadata: {
        status: 'error',
        lastError: 'Сессия истекла. Войдите заново',
      },
      status: 'error',
      fromCache: true,
      error: 'Сессия истекла. Войдите заново',
    });

    expect(state.notice).toEqual({
      tone: 'error',
      text: 'Сессия истекла. Войдите заново · показаны данные из кеша',
      action: 'relogin',
    });
  });

  it('turns an unexpected refresh exception into an error notice', () => {
    const state = scheduleScreenReducer(
      scheduleScreenReducer(ready(), { type: 'refresh-started' }),
      { type: 'refresh-failed', message: 'Сбой чтения базы' },
    );

    expect(state.phase).toBe('ready');
    expect(state.notice).toEqual({ tone: 'error', text: 'Сбой чтения базы' });
  });

  it('stores the probed session and its group', () => {
    const state = scheduleScreenReducer(ready(), {
      type: 'session-updated',
      result: {
        status: 'authenticated',
        user: { fullName: 'Иван Петров', group: 'Веб-221' },
      },
    });

    expect(state.session).toMatchObject({ status: 'authenticated' });
    expect(state.group).toBe('Веб-221');
  });

  it('keeps the known group when a session probe returns none', () => {
    const state = scheduleScreenReducer(ready(), {
      type: 'session-updated',
      result: { status: 'offline' },
    });

    expect(state.group).toBe('Веб-221');
    expect(state.session).toEqual({ status: 'offline' });
  });

  it('opens and closes the embedded login screen', () => {
    const opened = scheduleScreenReducer(ready(), { type: 'auth-opened' });
    expect(opened.authOpen).toBe(true);

    const closed = scheduleScreenReducer(opened, { type: 'auth-closed' });
    expect(closed.authOpen).toBe(false);
  });

  it('updates the group after it is saved from the login screen', () => {
    const state = scheduleScreenReducer(ready(), {
      type: 'group-updated',
      group: 'ИС-301',
    });

    expect(state.group).toBe('ИС-301');
  });

  it('allows dismissing a notice', () => {
    const state = scheduleScreenReducer(ready(), { type: 'notice-dismissed' });
    expect(state.notice).toBeUndefined();
  });
});
