import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from './scheduleCore';

const week = weekWithLessonsAndEmptyDayFixture;

describe('Schedule Core — resolveScheduleState (2.2, SPEC.md 6.1)', () => {
  it('reports a current lesson during the first lesson and keeps context cards', () => {
    const state = resolveScheduleState(week, '2026-12-14T09:15:00');

    expect(state.kind).toBe('lesson');
    expect(state.title).toBe('Математика');
    expect(state.cards).toEqual([
      { state: 'empty' },
      { state: 'current', lesson: week.days[0].lessons[0] },
      { state: 'next', lesson: week.days[0].lessons[1] },
    ]);
  });

  it('reports a break between lessons and uses the next lesson in the centre card', () => {
    const state = resolveScheduleState(week, '2026-12-14T10:35:00');

    expect(state.kind).toBe('break');
    expect(state.title).toBe('ПЕРЕМЕНА');
    expect(state.cards).toEqual([
      { state: 'past', lesson: week.days[0].lessons[0] },
      { state: 'next', lesson: week.days[0].lessons[1] },
      { state: 'next', lesson: week.days[0].lessons[2] },
    ]);
  });

  it('waits for the first lesson before it starts instead of reporting day finished', () => {
    const state = resolveScheduleState(week, '2026-12-14T00:30:00');

    expect(state.kind).toBe('break');
    expect(state.title).toBe('Математика');
    expect(state.subtitle).toBe('09:00 - 10:30');
    expect(state.countdown).toBe('8 часов 30 минут до начала');
    expect(state.progress).toBe(0);
    expect(state.cards).toEqual([
      { state: 'empty' },
      { state: 'next', lesson: week.days[0].lessons[0] },
      { state: 'next', lesson: week.days[0].lessons[1] },
    ]);
  });

  it('reports the last lesson of the day and fills the previous slots', () => {
    const state = resolveScheduleState(week, '2026-12-14T15:00:00');

    expect(state.kind).toBe('lesson');
    expect(state.title).toBe('Английский язык');
    expect(state.cards.map((card) => card.lesson?.id)).toEqual([
      'mon-3',
      'mon-4',
      undefined,
    ]);
  });

  it('reports the end of a school day and keeps the latest lessons', () => {
    const state = resolveScheduleState(week, '2026-12-14T18:00:00');

    expect(state.kind).toBe('day-finished');
    expect(state.title).toBe('Учебный день окончен');
    expect(state.cards.map((card) => card.lesson?.id)).toEqual([
      'mon-3',
      'mon-4',
      undefined,
    ]);
    expect(state.nextSchoolDay?.date).toBe('2026-12-18');
  });

  it('reports a day off for an empty day inside a known week', () => {
    const state = resolveScheduleState(week, '2026-12-16T12:00:00');

    expect(state.kind).toBe('day-off');
    expect(state.title).toBe('Учебный день окончен');
    expect(state.cards).toEqual([
      { state: 'empty' },
      { state: 'empty' },
      { state: 'empty' },
    ]);
    expect(state.nextSchoolDay?.date).toBe('2026-12-18');
  });

  it('reports a day off when the date is outside the loaded week', () => {
    const state = resolveScheduleState(week, '2026-12-25T12:00:00');

    expect(state.kind).toBe('day-off');
    expect(state.cards.every((card) => card.state === 'empty')).toBe(true);
    expect(state.nextSchoolDay).toBeUndefined();
  });
});
