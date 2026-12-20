import type { DaySchedule, Lesson, WeekSchedule } from '../domain/schedule';

/** Parser for the college AJAX schedule responses (task 5.1/5.3).
 * All lesson times come from the response or from the site's lesson-times
 * data passed in by the caller (SPEC.md 3.4); nothing is assumed here.
 */

export interface LessonTimeSlot {
  lessonNumber: number;
  startTime: string;
  endTime: string;
}

export interface ParseDayOptions {
  date: string;
  times: LessonTimeSlot[];
}

export interface ParseWeekOptions {
  weekStart: string;
  times: LessonTimeSlot[];
}

export class ScheduleApiError extends Error {
  readonly apiError?: string;

  constructor(message: string, options: { apiError?: string } = {}) {
    super(message);
    this.name = 'ScheduleApiError';
    this.apiError = options.apiError;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeClockTime(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) {
    return undefined;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) {
    return undefined;
  }
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
}

function normalizeSubgroup(value: unknown): string | undefined {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) {
      return undefined;
    }
    return `${value} подгруппа`;
  }
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed === '0') {
    return undefined;
  }
  if (/^\d+$/.test(trimmed)) {
    const number = Number(trimmed);
    return number > 0 ? `${number} подгруппа` : undefined;
  }
  return trimmed;
}

function normalizeFormat(raw: Record<string, unknown>): string | undefined {
  if (typeof raw.format === 'string' && raw.format.trim() !== '') {
    return raw.format.trim();
  }
  if (
    raw.isOnline === true ||
    raw.remote === true ||
    raw.distance === true ||
    raw.online === true ||
    raw.kind === 'remote' ||
    raw.type === 'remote'
  ) {
    return 'дистанционно';
  }
  if (
    typeof raw.kind === 'string' &&
    raw.kind.trim() !== '' &&
    raw.kind.trim() !== 'lesson'
  ) {
    return raw.kind.trim();
  }
  return undefined;
}

function normalizeRoom(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function extractRawLessons(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw;
  }
  if (isRecord(raw)) {
    if (typeof raw.error === 'string' && raw.error.trim() !== '') {
      throw new ScheduleApiError(`Сервер вернул ошибку: ${raw.error}`, {
        apiError: raw.error,
      });
    }
    if (Array.isArray(raw.lessons)) {
      return raw.lessons;
    }
  }
  throw new ScheduleApiError('Неожиданный формат ответа расписания');
}

export function parseDayResponse(
  raw: unknown,
  options: ParseDayOptions,
): DaySchedule {
  const rawLessons = extractRawLessons(raw);
  const timesByNumber = new Map(
    options.times.map((slot) => [slot.lessonNumber, slot]),
  );

  const candidates: Array<{ number: number; index: number; lesson: Omit<Lesson, 'id'>; id?: string }> = [];

  rawLessons.forEach((item, index) => {
    if (!isRecord(item)) {
      return;
    }
    const number = Number(item.number ?? item.lessonNumber);
    if (!Number.isInteger(number) || number < 1) {
      return;
    }

    const subject =
      typeof item.subject === 'string' && item.subject.trim() !== ''
        ? item.subject.trim()
        : 'Предмет не указан';

    const slot = timesByNumber.get(number);
    const start =
      normalizeClockTime(item.startTime ?? item.start) ??
      (slot ? normalizeClockTime(slot.startTime) : undefined);
    const end =
      normalizeClockTime(item.endTime ?? item.end) ??
      (slot ? normalizeClockTime(slot.endTime) : undefined);
    if (!start || !end) {
      throw new ScheduleApiError(
        `Нет времени для пары №${number} (${options.date})`,
      );
    }

    const subgroup = normalizeSubgroup(item.subgroup);
    const format = normalizeFormat(item);
    const room = normalizeRoom(item.room);
    const explicitId =
      typeof item.id === 'string' && item.id.trim() !== ''
        ? item.id.trim()
        : undefined;

    candidates.push({
      number,
      index,
      ...(explicitId !== undefined ? { id: explicitId } : {}),
      lesson: {
        subject,
        start,
        end,
        ...(room !== undefined ? { room } : {}),
        ...(subgroup !== undefined ? { subgroup } : {}),
        ...(format !== undefined ? { format } : {}),
      },
    });
  });

  candidates.sort(
    (a, b) => a.number - b.number || a.index - b.index,
  );

  const ordinalByNumber = new Map<number, number>();
  const lessons: Lesson[] = candidates.map((candidate) => {
    const ordinal = (ordinalByNumber.get(candidate.number) ?? 0) + 1;
    ordinalByNumber.set(candidate.number, ordinal);
    return {
      id:
        candidate.id ??
        `${options.date}-${candidate.number}-${ordinal}`,
      number: candidate.number,
      ...candidate.lesson,
    };
  });

  return { date: options.date, lessons };
}

export function parseIsoDate(date: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ScheduleApiError(`Некорректная дата недели: ${date}`);
  }
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(value.getTime()) ||
    value.toISOString().slice(0, 10) !== date
  ) {
    throw new ScheduleApiError(`Некорректная дата недели: ${date}`);
  }
  return value;
}

function addDays(date: string, days: number): string {
  const value = parseIsoDate(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function parseWeekResponses(
  responses: unknown[],
  options: ParseWeekOptions,
): WeekSchedule {
  if (responses.length !== 7) {
    throw new ScheduleApiError(
      `Ожидалось 7 ответов за неделю, получено ${responses.length}`,
    );
  }
  parseIsoDate(options.weekStart);

  const days = responses.map((response, index) => {
    const date = addDays(options.weekStart, index);
    return parseDayResponse(response, { date, times: options.times });
  });

  return {
    weekStart: options.weekStart,
    weekEnd: addDays(options.weekStart, 6),
    days,
  };
}
