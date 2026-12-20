/** Domain model for the college schedule.
 *
 * Times are stored as strings exactly as they come from the source/fixture
 * ("HH:mm" in the current fixtures). The domain layer does not assume any
 * hard-coded lesson or break duration (SPEC.md 3.4).
 */
export interface Lesson {
  id: string;
  /** Source pair number (e.g. 5 when the day starts with the 5th slot). */
  number?: number;
  subject: string;
  room?: string;
  start: string;
  end: string;
  subgroup?: string;
  format?: string;
}

export interface DaySchedule {
  date: string;
  lessons: Lesson[];
}

export interface WeekSchedule {
  weekStart: string;
  weekEnd: string;
  days: DaySchedule[];
}

export type LessonState = 'past' | 'current' | 'next' | 'empty';

export interface WidgetLessonCard {
  state: LessonState;
  lesson?: Lesson;
}

export interface WidgetState {
  kind: 'lesson' | 'break' | 'day-finished' | 'day-off';
  title: string;
  subtitle?: string;
  countdown?: string;
  /** Elapsed fraction of the current lesson/break, clamped to 0..1. */
  progress?: number;
  cards: [WidgetLessonCard, WidgetLessonCard, WidgetLessonCard];
  nextSchoolDay?: DaySchedule;
}
