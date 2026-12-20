/** Pure timing/formatting helpers for the widget (SPEC.md 4.1.1).
 * All times come from source/fixture data; durations are never hard-coded.
 */

function clockMinutes(clock: string): number {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Local calendar date (YYYY-MM-DD) of a timestamp, honouring explicit
 * timezone offsets. Plain date-only strings are returned untouched.
 */
export function localDateString(nowIso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(nowIso)) {
    return nowIso;
  }
  const date = new Date(nowIso);
  if (Number.isNaN(date.getTime())) {
    return nowIso.slice(0, 10);
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
}

export function localNowMinutes(nowIso: string): number {
  const now = new Date(nowIso);
  if (!Number.isNaN(now.getTime())) {
    return now.getHours() * 60 + now.getMinutes();
  }
  const match = /[T ](\d{1,2}):(\d{2})/.exec(nowIso);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

export function remainingMinutes(end: string, nowIso: string): number {
  return Math.max(0, clockMinutes(end) - localNowMinutes(nowIso));
}

export function minutesUntil(start: string, nowIso: string): number {
  return Math.max(0, clockMinutes(start) - localNowMinutes(nowIso));
}

export function pluralizeMinutes(minutes: number): string {
  const lastTwo = minutes % 100;
  const lastOne = minutes % 10;

  if (lastTwo >= 11 && lastTwo <= 14) {
    return 'минут';
  }
  if (lastOne === 1) {
    return 'минута';
  }
  if (lastOne >= 2 && lastOne <= 4) {
    return 'минуты';
  }
  return 'минут';
}

export type CountdownContext = 'lesson' | 'break' | 'waiting';

export function formatCountdown(
  minutes: number,
  context: CountdownContext,
): string {
  const suffix =
    context === 'lesson'
      ? 'до конца'
      : context === 'break'
        ? 'до следующей пары'
        : 'до начала';
  return `${minutes} ${pluralizeMinutes(minutes)} ${suffix}`;
}

export function progressRatio(
  start: string,
  end: string,
  nowIso: string,
): number {
  const startMinutes = clockMinutes(start);
  const endMinutes = clockMinutes(end);
  const duration = endMinutes - startMinutes;
  if (duration <= 0) {
    return 0;
  }
  const elapsed = localNowMinutes(nowIso) - startMinutes;
  return Math.min(1, Math.max(0, elapsed / duration));
}

export function formatTimeRange(start: string, end: string): string {
  return `${start} - ${end}`;
}

export function formatBreakRange(previousEnd: string, nextStart: string): string {
  return formatTimeRange(previousEnd, nextStart);
}
