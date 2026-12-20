import { selectContextCards } from './contextCards';
import { selectNextSchoolDay } from './nextSchoolDay';
import type { DaySchedule, Lesson, WeekSchedule, WidgetState } from './schedule';
import {
  formatBreakRange,
  formatCountdown,
  formatTimeRange,
  minutesUntil,
  progressRatio,
  remainingMinutes,
} from './timing';

type TimeParts = { hours: number; minutes: number };

function parseDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function parseTime(time: string): TimeParts {
  const [hours, minutes] = time.split(':').map(Number);
  return { hours, minutes };
}

function minutesOfDay(parts: TimeParts): number {
  return parts.hours * 60 + parts.minutes;
}

function lessonStartMinutes(lesson: Lesson): number {
  return minutesOfDay(parseTime(lesson.start));
}

function lessonEndMinutes(lesson: Lesson): number {
  return minutesOfDay(parseTime(lesson.end));
}

function findDay(week: WeekSchedule, nowIso: string): DaySchedule | undefined {
  const currentDate = nowIso.slice(0, 10);
  return week.days.find((day) => day.date === currentDate);
}

/** Deterministic state resolver for the widget (Schedule Core, SPEC.md 5.2).
 * Uses only fixture/source data and the provided `now`; no platform APIs.
 */
export function resolveScheduleState(
  week: WeekSchedule,
  nowIso: string,
): WidgetState {
  const now = new Date(nowIso);
  const day = findDay(week, nowIso);
  const nextSchoolDay = selectNextSchoolDay(week, nowIso);
  const emptyCards = selectContextCards([], { kind: 'day-off' });

  if (!day || day.lessons.length === 0) {
    return {
      kind: 'day-off',
      title: 'Учебный день окончен',
      cards: emptyCards,
      ...(nextSchoolDay ? { nextSchoolDay } : {}),
    };
  }

  const lessons = [...day.lessons].sort(
    (a, b) => lessonStartMinutes(a) - lessonStartMinutes(b),
  );
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const currentIndex = lessons.findIndex(
    (lesson) =>
      nowMinutes >= lessonStartMinutes(lesson) &&
      nowMinutes < lessonEndMinutes(lesson),
  );

  if (currentIndex >= 0) {
    const current = lessons[currentIndex];
    return {
      kind: 'lesson',
      title: current.subject,
      subtitle: formatTimeRange(current.start, current.end),
      countdown: formatCountdown(remainingMinutes(current.end, nowIso), 'lesson'),
      progress: progressRatio(current.start, current.end, nowIso),
      cards: selectContextCards(lessons, {
        kind: 'lesson',
        index: currentIndex,
      }),
      ...(nextSchoolDay ? { nextSchoolDay } : {}),
    };
  }

  const nextIndex = lessons.findIndex(
    (lesson) => nowMinutes < lessonStartMinutes(lesson),
  );
  if (nextIndex === 0) {
    const upcoming = lessons[0];
    return {
      kind: 'break',
      title: upcoming.subject,
      subtitle: formatTimeRange(upcoming.start, upcoming.end),
      countdown: formatCountdown(minutesUntil(upcoming.start, nowIso), 'waiting'),
      progress: progressRatio(upcoming.start, upcoming.end, nowIso),
      cards: selectContextCards(lessons, { kind: 'break', nextIndex: 0 }),
      ...(nextSchoolDay ? { nextSchoolDay } : {}),
    };
  }

  if (nextIndex > 0) {
    const previous = lessons[nextIndex - 1];
    const upcoming = lessons[nextIndex];
    return {
      kind: 'break',
      title: 'ПЕРЕМЕНА',
      subtitle: formatBreakRange(previous.end, upcoming.start),
      countdown: formatCountdown(minutesUntil(upcoming.start, nowIso), 'break'),
      progress: progressRatio(previous.end, upcoming.start, nowIso),
      cards: selectContextCards(lessons, {
        kind: 'break',
        nextIndex,
      }),
      ...(nextSchoolDay ? { nextSchoolDay } : {}),
    };
  }

  return {
    kind: 'day-finished',
    title: 'Учебный день окончен',
    cards: selectContextCards(lessons, { kind: 'day-finished' }),
    ...(nextSchoolDay ? { nextSchoolDay } : {}),
  };
}
