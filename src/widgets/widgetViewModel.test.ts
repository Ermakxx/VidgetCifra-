import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from '../domain/scheduleCore';
import { buildScheduleWidgetProps, formatShortDate } from './widgetViewModel';

const week = weekWithLessonsAndEmptyDayFixture;

describe('widget view model (4.x, SPEC.md 4.1)', () => {
  it('maps a current lesson into the left card and 3 context cards', () => {
    const state = resolveScheduleState(week, '2026-12-14T09:15:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('lesson');
    expect(props.statusTitle).toBe('Математика');
    expect(props.statusDetail).toBe('09:00 - 10:30');
    expect(props.countdown).toBe('1 час 15 минут до конца');
    expect(props.cards).toEqual([
      {
        label: 'НЕТ ПАРЫ',
        subject: '—',
        room: '',
        detail: '',
        timeRange: '',
        tone: 'empty',
      },
      {
        label: 'ТЕКУЩАЯ',
        subject: 'Математика',
        room: '101',
        detail: '',
        timeRange: '09:00 - 10:30',
        tone: 'current',
      },
      {
        label: 'СЛЕДУЮЩАЯ',
        subject: 'История',
        room: '102',
        detail: '',
        timeRange: '10:45 - 12:15',
        tone: 'upcoming',
      },
    ]);
  });

  it('shows waiting for the first lesson with title, time, room and countdown', () => {
    const state = resolveScheduleState(week, '2026-12-14T00:30:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('break');
    expect(props.statusTitle).toBe('Математика');
    expect(props.statusDetail).toBe('09:00 - 10:30');
    expect(props.countdown).toBe('8 часов 30 минут до начала');
    expect(props.roomLine).toBe('след. ауд. 101');
    expect(props.progress).toBe(0);
    expect(props.cards.map((card) => card.subject)).toEqual([
      '—',
      'Математика',
      'История',
    ]);
  });

  it('separates the room badge from the subgroup/format details', () => {
    const state = resolveScheduleState(week, '2026-12-18T09:15:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.cards[1]).toEqual({
      label: 'ТЕКУЩАЯ',
      subject: 'Физика',
      room: '305',
      detail: '1 п/г · дистанционно',
      timeRange: '09:00 - 10:30',
      tone: 'current',
    });
  });

  it('mutes past cards and highlights the current one', () => {
    const state = resolveScheduleState(week, '2026-12-14T12:40:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.cards.map((card) => card.tone)).toEqual([
      'past',
      'current',
      'upcoming',
    ]);
  });

  it('does not label two upcoming cards identically', () => {
    const state = resolveScheduleState(week, '2026-12-14T10:35:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.cards.map((card) => card.label)).toEqual([
      'ПРОШЛАЯ',
      'СЛЕДУЮЩАЯ',
      'ДАЛЬШЕ',
    ]);
    expect(props.cards.map((card) => card.tone)).toEqual([
      'past',
      'upcoming',
      'upcoming',
    ]);
  });

  it('shows the last lessons of the day when the day is over', () => {
    const state = resolveScheduleState(week, '2026-12-14T18:00:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('day-finished');
    expect(props.statusTitle).toBe('Учебный день окончен');
    expect(props.nextDaySummary).toBe('18.12 · Физика · 09:00');
    expect(props.cards.map((card) => card.label)).toEqual([
      'ПРОШЛАЯ',
      'ПРОШЛАЯ',
      'НЕТ ПАРЫ',
    ]);
    expect(props.cards.map((card) => card.tone)).toEqual([
      'past',
      'past',
      'empty',
    ]);
  });

  it('shows no next day summary when the week ends', () => {
    const state = resolveScheduleState(week, '2026-12-18T18:00:00');

    expect(buildScheduleWidgetProps(state).nextDaySummary).toBe('');
  });

  it('maps an empty day to three empty cards', () => {
    const state = resolveScheduleState(week, '2026-12-16T12:00:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('day-off');
    expect(props.cards.every((card) => card.label === 'НЕТ ПАРЫ')).toBe(true);
    expect(props.cards.every((card) => card.tone === 'empty')).toBe(true);
    expect(props.nextDaySummary).toBe('18.12 · Физика · 09:00');
  });

  it('maps progress and the current room for an active lesson', () => {
    const state = resolveScheduleState(week, '2026-12-14T09:15:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.progress).toBeCloseTo(15 / 90);
    expect(props.roomLine).toBe('ауд. 101');
  });

  it('maps progress and the next room for a break', () => {
    const state = resolveScheduleState(week, '2026-12-14T10:35:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('break');
    expect(props.progress).toBeCloseTo(5 / 15);
    expect(props.roomLine).toBe('след. ауд. 102');
  });

  it('has no room line or progress for a finished day or day off', () => {
    const finished = buildScheduleWidgetProps(
      resolveScheduleState(week, '2026-12-14T18:00:00'),
    );
    const dayOff = buildScheduleWidgetProps(
      resolveScheduleState(week, '2026-12-16T12:00:00'),
    );

    expect(finished.progress).toBe(0);
    expect(finished.roomLine).toBe('');
    expect(dayOff.progress).toBe(0);
    expect(dayOff.roomLine).toBe('');
  });

  it('formats an ISO date as a short day/month label', () => {
    expect(formatShortDate('2026-12-18')).toBe('18.12');
    expect(formatShortDate('2026-01-05')).toBe('05.01');
    expect(formatShortDate('')).toBe('');
    expect(formatShortDate('18.12')).toBe('18.12');
  });
});
