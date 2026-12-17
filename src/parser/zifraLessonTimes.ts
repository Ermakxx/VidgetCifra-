import lessonTimesJson from '../__fixtures__/zifra/lesson-times.json';
import type { LessonTimeSlot } from './scheduleParser';

/** Lesson bell times as served by the college SPA (task 5.1).
 * Kept as source data in a fixture rather than invented in domain code
 * (SPEC.md 3.4).
 */
export const ZIFRA_LESSON_TIMES: LessonTimeSlot[] =
  lessonTimesJson as LessonTimeSlot[];
