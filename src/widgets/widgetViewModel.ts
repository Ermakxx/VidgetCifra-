import type { Lesson, WidgetLessonCard, WidgetState } from '../domain/schedule';

/** Visual weight of a card in the context column (SPEC.md 4.1.2). */
export type WidgetCardTone = 'past' | 'current' | 'upcoming' | 'empty';

export interface WidgetCardProps {
  label: string;
  subject: string;
  /** Room badge ("101"), empty when the source has no room. */
  room: string;
  /** Subgroup / distance-learning notes without the room. */
  detail: string;
  timeRange: string;
  tone: WidgetCardTone;
}

export interface ScheduleWidgetProps {
  kind: WidgetState['kind'];
  statusTitle: string;
  statusDetail: string;
  countdown: string;
  /** Elapsed fraction of the active lesson/break (0..1); 0 when inactive. */
  progress: number;
  /** "ауд. 101" during a lesson, "след. ауд. 102" during a break. */
  roomLine: string;
  nextDaySummary: string;
  cards: [WidgetCardProps, WidgetCardProps, WidgetCardProps];
}

const CARD_LABELS: Record<WidgetLessonCard['state'], string> = {
  past: 'ПРОШЛАЯ',
  current: 'ТЕКУЩАЯ',
  next: 'СЛЕДУЮЩАЯ',
  empty: 'НЕТ ПАРЫ',
};

const CARD_TONES: Record<WidgetLessonCard['state'], WidgetCardTone> = {
  past: 'past',
  current: 'current',
  next: 'upcoming',
  empty: 'empty',
};

/** The third card is the lesson after the next one — it must not repeat "СЛЕДУЮЩАЯ". */
const FOLLOW_UP_LABEL = 'ДАЛЬШЕ';
/** Parallel subgroup lessons of the same upcoming pair share the time slot. */
const SAME_PAIR_LABEL = 'ТА ЖЕ ПАРА';

function lessonDetail(lesson: Lesson): string {
  return [lesson.subgroup, lesson.format].filter(Boolean).join(' · ');
}

function mapCard(card: WidgetLessonCard, label: string): WidgetCardProps {
  const lesson = card.lesson;
  if (!lesson) {
    return {
      label,
      subject: '—',
      room: '',
      detail: '',
      timeRange: '',
      tone: CARD_TONES[card.state],
    };
  }
  return {
    label,
    subject: lesson.subject,
    room: lesson.room ?? '',
    detail: lessonDetail(lesson),
    timeRange: `${lesson.start} - ${lesson.end}`,
    tone: CARD_TONES[card.state],
  };
}

/** `2026-12-18` -> `18.12`; anything unexpected is returned untouched. */
export function formatShortDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return isoDate;
  }
  return `${match[3]}.${match[2]}`;
}

function nextDaySummary(state: WidgetState): string {
  const day = state.nextSchoolDay;
  const first = day
    ? [...day.lessons].sort((a, b) => a.start.localeCompare(b.start))[0]
    : undefined;
  if (!day || !first) {
    return '';
  }
  return `${formatShortDate(day.date)} · ${first.subject} · ${first.start}`;
}

function roomLine(state: WidgetState): string {
  if (state.kind === 'lesson') {
    const room = state.cards.find((card) => card.state === 'current')?.lesson?.room;
    return room ? `ауд. ${room}` : '';
  }
  if (state.kind === 'break') {
    const room = state.cards.find((card) => card.state === 'next')?.lesson?.room;
    return room ? `след. ауд. ${room}` : '';
  }
  return '';
}

/** Pure adapter: Schedule Core state -> serialisable widget props (SPEC.md 5.2). */
export function buildScheduleWidgetProps(
  state: WidgetState,
): ScheduleWidgetProps {
  const labels = state.cards.map((card, index) => {
    if (card.state !== 'next') {
      return CARD_LABELS[card.state];
    }
    const previousNext = state.cards
      .slice(0, index)
      .find((previous) => previous.state === 'next');
    if (!previousNext) {
      return CARD_LABELS.next;
    }
    const previousLesson = previousNext.lesson;
    const currentLesson = card.lesson;
    const samePair =
      previousLesson !== undefined &&
      currentLesson !== undefined &&
      previousLesson.start === currentLesson.start &&
      previousLesson.end === currentLesson.end;
    return samePair ? SAME_PAIR_LABEL : FOLLOW_UP_LABEL;
  });

  return {
    kind: state.kind,
    statusTitle: state.title,
    statusDetail: state.subtitle ?? '',
    countdown: state.countdown ?? '',
    progress: state.progress ?? 0,
    roomLine: roomLine(state),
    nextDaySummary: nextDaySummary(state),
    cards: [
      mapCard(state.cards[0], labels[0]),
      mapCard(state.cards[1], labels[1]),
      mapCard(state.cards[2], labels[2]),
    ],
  };
}
