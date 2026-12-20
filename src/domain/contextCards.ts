import type { Lesson, WidgetLessonCard } from './schedule';

export type CardContext =
  | { kind: 'lesson'; index: number }
  | { kind: 'break'; nextIndex: number }
  | { kind: 'day-finished' }
  | { kind: 'day-off' };

type Cards = [WidgetLessonCard, WidgetLessonCard, WidgetLessonCard];

function card(state: WidgetLessonCard['state'], lesson?: Lesson): WidgetLessonCard {
  return lesson ? { state, lesson } : { state };
}

function neighbor(
  state: 'past' | 'next',
  lesson?: Lesson,
): WidgetLessonCard {
  return lesson ? card(state, lesson) : card('empty');
}

function at(lessons: Lesson[], index: number): Lesson | undefined {
  return index >= 0 && index < lessons.length ? lessons[index] : undefined;
}

function emptyCards(): Cards {
  return [card('empty'), card('empty'), card('empty')];
}

/** Pure selector for the 3-card context strip (SPEC.md 4.1.2).
 * Missing neighbours become explicit empty cards so the layout never breaks.
 */
export function selectContextCards(
  lessons: Lesson[],
  context: CardContext,
): Cards {
  switch (context.kind) {
    case 'lesson': {
      const current = at(lessons, context.index);
      if (!current) {
        return emptyCards();
      }
      const samePair = (other: Lesson) =>
        other.start === current.start && other.end === current.end;
      let runStart = context.index;
      while (runStart > 0 && samePair(lessons[runStart - 1])) {
        runStart -= 1;
      }
      let runEnd = context.index;
      while (runEnd < lessons.length - 1 && samePair(lessons[runEnd + 1])) {
        runEnd += 1;
      }
      // Parallel subgroup lessons during the same pair are all "current".
      if (runEnd > runStart) {
        const parallel = lessons.slice(runStart, runEnd + 1);
        const previous = at(lessons, runStart - 1);
        return [
          neighbor('past', previous),
          card('current', parallel[0]),
          card('current', parallel[1]),
        ];
      }
      return [
        neighbor('past', at(lessons, context.index - 1)),
        card('current', current),
        neighbor('next', at(lessons, context.index + 1)),
      ];
    }
    case 'break': {
      const next = at(lessons, context.nextIndex);
      if (!next) {
        return selectContextCards(lessons, { kind: 'day-finished' });
      }
      return [
        neighbor('past', at(lessons, context.nextIndex - 1)),
        card('next', next),
        neighbor('next', at(lessons, context.nextIndex + 1)),
      ];
    }
    case 'day-finished': {
      const last = lessons.length - 1;
      if (last < 0) {
        return emptyCards();
      }
      return [
        neighbor('past', at(lessons, last - 1)),
        card('past', lessons[last]),
        card('empty'),
      ];
    }
    case 'day-off':
      return emptyCards();
  }
}
