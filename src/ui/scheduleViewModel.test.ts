import type { WeekSchedule } from '../domain/schedule';
import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import {
  buildWeekViewModel,
  describeSession,
  describeSyncStatus,
  formatDayLabel,
  formatRelativeDateTime,
  formatWeekRange,
  lessonCountLabel,
  needsRelogin,
} from './scheduleViewModel';

const week = weekWithLessonsAndEmptyDayFixture;

function cloneWeek(): WeekSchedule {
  return JSON.parse(JSON.stringify(week)) as WeekSchedule;
}

describe('schedule view model (7.1)', () => {
  it('formats a week range with years only when they differ', () => {
    expect(formatWeekRange('2026-12-14', '2026-12-20')).toBe('14.12 — 20.12');
    expect(formatWeekRange('2026-12-28', '2027-01-03')).toBe(
      '28.12.2026 — 03.01.2027',
    );
  });

  it('formats day labels with Russian weekday names', () => {
    expect(formatDayLabel('2026-12-14')).toBe('Пн, 14.12');
    expect(formatDayLabel('2026-12-20')).toBe('Вс, 20.12');
    expect(formatDayLabel('not-a-date')).toBe('not-a-date');
  });

  it('pluralizes the lesson count in Russian', () => {
    expect(lessonCountLabel(0)).toBe('Нет пар');
    expect(lessonCountLabel(1)).toBe('1 пара');
    expect(lessonCountLabel(2)).toBe('2 пары');
    expect(lessonCountLabel(4)).toBe('4 пары');
    expect(lessonCountLabel(5)).toBe('5 пар');
    expect(lessonCountLabel(11)).toBe('11 пар');
    expect(lessonCountLabel(21)).toBe('21 пара');
    expect(lessonCountLabel(22)).toBe('22 пары');
  });

  it('builds a sorted week with today, lesson state and lesson details', () => {
    const view = buildWeekViewModel(week, '2026-12-14T10:00:00');

    expect(view.rangeLabel).toBe('14.12 — 20.12');
    expect(view.isCurrentWeek).toBe(true);
    expect(view.staleLabel).toBeUndefined();
    expect(view.totalLessons).toBe(6);
    expect(view.days.map((day) => day.date)).toEqual([
      '2026-12-14',
      '2026-12-16',
      '2026-12-18',
    ]);

    const monday = view.days[0];
    expect(monday.label).toBe('Пн, 14.12');
    expect(monday.isToday).toBe(true);
    expect(monday.isWeekend).toBe(false);
    expect(monday.isPast).toBe(false);
    expect(monday.lessonCountLabel).toBe('4 пары');
    expect(monday.emptyLabel).toBe('');
    expect(monday.lessons).toHaveLength(4);

    const first = monday.lessons[0];
    expect(first.number).toBe(1);
    expect(first.subject).toBe('Математика');
    expect(first.timeRange).toBe('09:00 - 10:30');
    expect(first.room).toBe('101');
    expect(first.notes).toEqual([]);
    expect(first.isCurrent).toBe(true);
    expect(first.isPast).toBe(false);

    const second = monday.lessons[1];
    expect(second.isCurrent).toBe(false);
    expect(second.isPast).toBe(false);

    const wednesday = view.days[1];
    expect(wednesday.isToday).toBe(false);
    expect(wednesday.lessonCountLabel).toBe('Нет пар');
    expect(wednesday.emptyLabel).toBe('Нет пар');
    expect(wednesday.lessons).toEqual([]);

    const fridayLesson = view.days[2].lessons[0];
    expect(fridayLesson.room).toBe('305');
    expect(fridayLesson.notes).toEqual(['1 п/г', 'дистанционно']);
  });

  it('marks past days, past lessons and weekend days', () => {
    const view = buildWeekViewModel(week, '2026-12-20T12:00:00');

    const monday = view.days[0];
    expect(monday.isPast).toBe(true);
    expect(monday.lessons.every((lesson) => lesson.isPast)).toBe(true);

    const sunday = view.days.find((day) => day.date === '2026-12-20');
    expect(sunday).toBeUndefined();

    const emptyWeekend: WeekSchedule = {
      weekStart: '2026-12-14',
      weekEnd: '2026-12-20',
      days: [{ date: '2026-12-19', lessons: [] }],
    };
    const weekendView = buildWeekViewModel(emptyWeekend, '2026-12-19T12:00:00');
    expect(weekendView.days[0].isWeekend).toBe(true);
    expect(weekendView.days[0].isToday).toBe(true);
    expect(weekendView.days[0].emptyLabel).toBe('Выходной');
  });

  it('marks a cached week as stale when it is not the current week', () => {
    const view = buildWeekViewModel(week, '2026-12-21T09:00:00');

    expect(view.isCurrentWeek).toBe(false);
    expect(view.staleLabel).toBe('Показаны данные за 14.12 — 20.12');
  });

  it('does not mutate the source week', () => {
    const source = cloneWeek();
    const snapshot = JSON.stringify(source);

    buildWeekViewModel(source, '2026-12-14T10:00:00');

    expect(JSON.stringify(source)).toBe(snapshot);
  });
});

describe('relative date formatting (7.2)', () => {
  it('formats today, yesterday and older timestamps', () => {
    expect(formatRelativeDateTime('2026-12-18T14:32:05', '2026-12-18T15:00:00')).toBe(
      'Сегодня, 14:32',
    );
    expect(formatRelativeDateTime('2026-12-17T14:32:05', '2026-12-18T15:00:00')).toBe(
      'Вчера, 14:32',
    );
    expect(formatRelativeDateTime('2026-12-01T08:05:00', '2026-12-18T15:00:00')).toBe(
      '01.12, 08:05',
    );
    expect(formatRelativeDateTime('2025-12-31T23:50:00', '2026-12-18T15:00:00')).toBe(
      '31.12.2025, 23:50',
    );
  });

  it('returns an empty string for missing or malformed timestamps', () => {
    expect(formatRelativeDateTime(undefined, '2026-12-18T15:00:00')).toBe('');
    expect(formatRelativeDateTime('', '2026-12-18T15:00:00')).toBe('');
    expect(formatRelativeDateTime('bad-value', '2026-12-18T15:00:00')).toBe('');
  });
});

describe('sync status description (7.2)', () => {
  it('describes the idle state', () => {
    const status = describeSyncStatus({
      metadata: { status: 'idle' },
      nowIso: '2026-12-18T15:00:00',
    });

    expect(status.tone).toBe('idle');
    expect(status.title).toBe('Синхронизация не выполнялась');
    expect(status.needsRelogin).toBe(false);
  });

  it('describes a successful sync with the last update time', () => {
    const status = describeSyncStatus({
      metadata: { status: 'success', lastSuccessAt: '2026-12-18T14:32:00' },
      nowIso: '2026-12-18T15:00:00',
    });

    expect(status.tone).toBe('success');
    expect(status.title).toBe('Синхронизировано');
    expect(status.detail).toBe('Обновлено: Сегодня, 14:32');
  });

  it('describes cached data explicitly', () => {
    const status = describeSyncStatus({
      metadata: { status: 'success', lastSuccessAt: '2026-12-17T18:05:00' },
      nowIso: '2026-12-18T15:00:00',
      fromCache: true,
    });

    expect(status.tone).toBe('cached');
    expect(status.title).toBe('Данные из кеша');
    expect(status.detail).toBe('Последнее обновление: Вчера, 18:05');
  });

  it('describes a network error and keeps the last success time', () => {
    const status = describeSyncStatus({
      metadata: {
        status: 'error',
        lastError: 'Нет связи с сервером',
        lastSuccessAt: '2026-12-17T18:05:00',
      },
      nowIso: '2026-12-18T15:00:00',
      fromCache: true,
    });

    expect(status.tone).toBe('error');
    expect(status.title).toBe('Ошибка синхронизации');
    expect(status.detail).toBe(
      'Нет связи с сервером · последний успех: Вчера, 18:05',
    );
    expect(status.needsRelogin).toBe(false);
  });

  it('flags an expired session as requiring a new login', () => {
    const status = describeSyncStatus({
      metadata: {
        status: 'error',
        lastError: 'Сессия истекла. Войдите заново',
      },
      nowIso: '2026-12-18T15:00:00',
    });

    expect(status.needsRelogin).toBe(true);
  });
});

describe('session description (7.2)', () => {
  it('describes the initial state', () => {
    const session = describeSession(undefined);
    expect(session.tone).toBe('unknown');
    expect(session.title).toBe('Вход не выполнялся');
  });

  it('describes an authenticated session with name and group', () => {
    const session = describeSession({
      status: 'authenticated',
      user: { fullName: 'Иван Петров', group: 'Веб-221' },
    });
    expect(session.tone).toBe('authenticated');
    expect(session.title).toBe('Вы вошли как Иван Петров');
    expect(session.detail).toBe('Группа: Веб-221');
  });

  it('falls back to a generic title without a user name', () => {
    const session = describeSession({
      status: 'authenticated',
      user: { login: 'student' },
    });
    expect(session.title).toBe('Сессия активна');
    expect(session.detail).toBe('Группа не определена');
  });

  it('describes unauthenticated and offline sessions', () => {
    expect(describeSession({ status: 'unauthenticated' })).toMatchObject({
      tone: 'unauthenticated',
      title: 'Требуется вход',
    });
    expect(describeSession({ status: 'offline' })).toMatchObject({
      tone: 'offline',
      title: 'Нет связи с сайтом',
    });
  });

  it('recognises errors that require a new login', () => {
    expect(needsRelogin('Сессия истекла. Войдите заново')).toBe(true);
    expect(needsRelogin('Не авторизован')).toBe(true);
    expect(needsRelogin('Ошибка 401')).toBe(true);
    expect(needsRelogin('Группа не выбрана. Войдите в расписание')).toBe(true);
    expect(needsRelogin('Нет связи с сервером')).toBe(false);
    expect(needsRelogin(undefined)).toBe(false);
  });
});
