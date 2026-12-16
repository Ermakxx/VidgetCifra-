import type { Lesson, WidgetLessonCard, WidgetState } from '../domain/schedule';

export interface WidgetCardProps {
  label: string;
  subject: string;
  detail: string;
  timeRange: string;
}

export interface ScheduleWidgetProps {
  kind: WidgetState['kind'];
  statusTitle: string;
  statusDetail: string;
  countdown: string;
  nextDaySummary: string;
  cards: [WidgetCardProps, WidgetCardProps, WidgetCardProps];
}

const CARD_LABELS: Record<WidgetLessonCard['state'], string> = {
  past: 'ПРОШЛАЯ',
  current: 'ТЕКУЩАЯ',
  next: 'СЛЕДУЮЩАЯ',
  empty: 'НЕТ ПАРЫ',
};

function lessonDetail(lesson: Lesson): string {
  return [lesson.room, lesson.subgroup, lesson.format].filter(Boolean).join(' · ');
}

function mapCard(card: WidgetLessonCard): WidgetCardProps {
  const lesson = card.lesson;
  if (!lesson) {
    return {
      label: CARD_LABELS[card.state],
      subject: '—',
      detail: '—',
      timeRange: '—',
    };
  }
  return {
    label: CARD_LABELS[card.state],
    subject: lesson.subject,
    detail: lessonDetail(lesson),
    timeRange: `${lesson.start} - ${lesson.end}`,
  };
}

function nextDaySummary(state: WidgetState): string {
  const day = state.nextSchoolDay;
  const first = day?.lessons[0];
  if (!day || !first) {
    return '';
  }
  return `${day.date} · ${first.subject} · ${first.start}`;
}

/** Pure adapter: Schedule Core state -> serialisable widget props (SPEC.md 5.2). */
export function buildScheduleWidgetProps(
  state: WidgetState,
): ScheduleWidgetProps {
  return {
    kind: state.kind,
    statusTitle: state.title,
    statusDetail: state.subtitle ?? '',
    countdown: state.countdown ?? '',
    nextDaySummary: nextDaySummary(state),
    cards: [
      mapCard(state.cards[0]),
      mapCard(state.cards[1]),
      mapCard(state.cards[2]),
    ],
  };
}
