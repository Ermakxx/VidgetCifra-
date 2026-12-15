import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import type { WidgetLessonCard } from './schedule';
import { selectContextCards, type CardContext } from './contextCards';

const lessons = weekWithLessonsAndEmptyDayFixture.days[0].lessons;

function ids(cards: WidgetLessonCard[]): Array<string | null> {
  return cards.map((card) => card.lesson?.id ?? null);
}

function states(cards: WidgetLessonCard[]): string[] {
  return cards.map((card) => card.state);
}

describe('selectContextCards (2.3, SPEC.md 4.1.2)', () => {
  it('first lesson: empty / current 1st / next 2nd', () => {
    const cards = selectContextCards(lessons, { kind: 'lesson', index: 0 });

    expect(states(cards)).toEqual(['empty', 'current', 'next']);
    expect(ids(cards)).toEqual([null, 'mon-1', 'mon-2']);
  });

  it('second lesson: past 1st / current 2nd / next 3rd', () => {
    const cards = selectContextCards(lessons, { kind: 'lesson', index: 1 });

    expect(states(cards)).toEqual(['past', 'current', 'next']);
    expect(ids(cards)).toEqual(['mon-1', 'mon-2', 'mon-3']);
  });

  it('middle lesson: past 2nd / current 3rd / next 4th', () => {
    const cards = selectContextCards(lessons, { kind: 'lesson', index: 2 });

    expect(states(cards)).toEqual(['past', 'current', 'next']);
    expect(ids(cards)).toEqual(['mon-2', 'mon-3', 'mon-4']);
  });

  it('last lesson: past 3rd / current 4th / empty', () => {
    const cards = selectContextCards(lessons, { kind: 'lesson', index: 3 });

    expect(states(cards)).toEqual(['past', 'current', 'empty']);
    expect(ids(cards)).toEqual(['mon-3', 'mon-4', null]);
  });

  it('single-lesson day never breaks the layout', () => {
    const cards = selectContextCards(lessons.slice(0, 1), {
      kind: 'lesson',
      index: 0,
    });

    expect(states(cards)).toEqual(['empty', 'current', 'empty']);
    expect(ids(cards)).toEqual([null, 'mon-1', null]);
  });

  it('break after 1st lesson: past 1st / next 2nd / next 3rd', () => {
    const cards = selectContextCards(lessons, { kind: 'break', nextIndex: 1 });

    expect(states(cards)).toEqual(['past', 'next', 'next']);
    expect(ids(cards)).toEqual(['mon-1', 'mon-2', 'mon-3']);
  });

  it('break before 1st lesson: empty / next 1st / next 2nd', () => {
    const cards = selectContextCards(lessons, { kind: 'break', nextIndex: 0 });

    expect(states(cards)).toEqual(['empty', 'next', 'next']);
    expect(ids(cards)).toEqual([null, 'mon-1', 'mon-2']);
  });

  it('break before last lesson: past 3rd / next 4th / empty', () => {
    const cards = selectContextCards(lessons, { kind: 'break', nextIndex: 3 });

    expect(states(cards)).toEqual(['past', 'next', 'empty']);
    expect(ids(cards)).toEqual(['mon-3', 'mon-4', null]);
  });

  it('end of day keeps the last two lessons', () => {
    const cards = selectContextCards(lessons, { kind: 'day-finished' });

    expect(states(cards)).toEqual(['past', 'past', 'empty']);
    expect(ids(cards)).toEqual(['mon-3', 'mon-4', null]);
  });

  it('end of day with a single lesson keeps it in the centre', () => {
    const cards = selectContextCards(lessons.slice(0, 1), {
      kind: 'day-finished',
    });

    expect(states(cards)).toEqual(['empty', 'past', 'empty']);
    expect(ids(cards)).toEqual([null, 'mon-1', null]);
  });

  it('day off renders three empty cards', () => {
    const cards = selectContextCards(lessons, { kind: 'day-off' });

    expect(states(cards)).toEqual(['empty', 'empty', 'empty']);
    expect(ids(cards)).toEqual([null, null, null]);
  });

  it('empty lesson list never breaks the layout', () => {
    const cards = selectContextCards([], { kind: 'lesson', index: 0 });

    expect(states(cards)).toEqual(['empty', 'empty', 'empty']);
  });
});
