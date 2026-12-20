import type { WeekSchedule } from '../domain/schedule';
import { resolveScheduleState } from '../domain/scheduleCore';
import { buildScheduleWidgetProps, type ScheduleWidgetProps } from './widgetViewModel';

/** Pure scheduling logic for exact widget refresh moments (task 6.1).
 * Lesson and break boundaries are derived only from source schedule data
 * (SPEC.md 3.4/5.1).
 */

export const DEFAULT_MAX_WIDGET_TRIGGERS = 256;
export const DAY_ROLLOVER_TIME = '00:01';

export interface WidgetTimelineEntry {
  /** Local epoch milliseconds when this snapshot should be shown. */
  at: number;
  props: ScheduleWidgetProps;
}

function parseLocalBoundary(date: string, time: string): number | undefined {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!dateMatch || !timeMatch) {
    return undefined;
  }
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  if (
    hours > 23 ||
    minutes > 59 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return undefined;
  }
  const value = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    value.getFullYear() !== year ||
    value.getMonth() !== month - 1 ||
    value.getDate() !== day ||
    value.getHours() !== hours ||
    value.getMinutes() !== minutes
  ) {
    return undefined;
  }
  return value.getTime();
}

function formatLocalIso(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
}

function nextIsoDate(date: string): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    return undefined;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const value = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(value.getTime()) ||
    value.getUTCFullYear() !== year ||
    value.getUTCMonth() !== month - 1 ||
    value.getUTCDate() !== day
  ) {
    return undefined;
  }
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

function addDayRollovers(
  week: WeekSchedule,
  now: number,
  moments: Set<number>,
): void {
  if (!week.days.some((day) => day.lessons.length > 0)) {
    return;
  }
  const lastDate = nextIsoDate(week.weekEnd) ?? week.weekEnd;
  let date = week.weekStart;
  for (let guard = 0; guard <= 370; guard += 1) {
    const rollover = parseLocalBoundary(date, DAY_ROLLOVER_TIME);
    if (rollover !== undefined && rollover > now) {
      moments.add(rollover);
    }
    if (date === lastDate) {
      break;
    }
    const next = nextIsoDate(date);
    if (!next || next > lastDate) {
      break;
    }
    date = next;
  }
}

/** Sorted unique lesson/break/day-rollover boundary timestamps after `nowIso`. */
export function computeWidgetTriggerTimes(
  week: WeekSchedule,
  nowIso: string,
  limit: number = DEFAULT_MAX_WIDGET_TRIGGERS,
): number[] {
  const now = new Date(nowIso).getTime();
  if (!Number.isFinite(now) || limit <= 0) {
    return [];
  }
  const moments = new Set<number>();
  for (const day of week.days) {
    for (const lesson of day.lessons) {
      const start = parseLocalBoundary(day.date, lesson.start);
      const end = parseLocalBoundary(day.date, lesson.end);
      if (start !== undefined && start > now) {
        moments.add(start);
      }
      if (end !== undefined && end > now) {
        moments.add(end);
      }
    }
  }
  addDayRollovers(week, now, moments);
  return [...moments].sort((a, b) => a - b).slice(0, limit);
}

/** Precomputes widget snapshots for all upcoming schedule boundaries. */
export function buildWidgetTimeline(
  week: WeekSchedule,
  nowIso: string,
  maxEntries: number = DEFAULT_MAX_WIDGET_TRIGGERS,
): WidgetTimelineEntry[] {
  return computeWidgetTriggerTimes(week, nowIso, maxEntries).map((at) => {
    const state = resolveScheduleState(week, formatLocalIso(at));
    return { at, props: buildScheduleWidgetProps(state) };
  });
}
