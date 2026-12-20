import type { DaySchedule, WeekSchedule } from './schedule';
import { localDateString } from './timing';

/** Pure selector for the nearest upcoming school day (SPEC.md 4.1.1).
 * Days without lessons are skipped; the date comes from the source data.
 */
export function selectNextSchoolDay(
  week: WeekSchedule,
  nowIso: string,
): DaySchedule | undefined {
  const currentDate = localDateString(nowIso);

  return week.days
    .filter((day) => day.date > currentDate && day.lessons.length > 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}
