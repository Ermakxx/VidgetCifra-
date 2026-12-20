import type { AuthProbeResult } from '../auth/authSession';
import type { Lesson, WeekSchedule } from '../domain/schedule';
import {
  localDateString,
  localNowMinutes,
} from '../domain/timing';
import type { SyncMetadata } from '../storage/syncMetadataRepository';
import { currentWeekStart } from '../sync/scheduleSyncService';

/** Pure view-model builders for the app main screen (tasks 7.1/7.2).
 * No React Native / platform APIs so every state is covered by Jest.
 */

export const WEEKDAY_SHORT: readonly string[] = [
  'Пн',
  'Вт',
  'Ср',
  'Чт',
  'Пт',
  'Сб',
  'Вс',
];

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/;

function parseIsoDate(isoDate: string): Date | undefined {
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) {
    return undefined;
  }
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  if (date.toISOString().slice(0, 10) !== isoDate) {
    return undefined;
  }
  return date;
}

function shiftIsoDate(isoDate: string, days: number): string | undefined {
  const date = parseIsoDate(isoDate);
  if (!date) {
    return undefined;
  }
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function weekdayIndex(isoDate: string): number | undefined {
  const date = parseIsoDate(isoDate);
  if (!date) {
    return undefined;
  }
  return (date.getUTCDay() + 6) % 7;
}

function clockMinutes(clock: string): number {
  const [hours, minutes] = clock.split(':').map(Number);
  return (Number.isFinite(hours) ? hours : 0) * 60 +
    (Number.isFinite(minutes) ? minutes : 0);
}

function shortDate(isoDate: string): string {
  const match = ISO_DATE_RE.exec(isoDate);
  return match ? `${match[3]}.${match[2]}` : isoDate;
}

export function formatWeekRange(weekStart: string, weekEnd: string): string {
  const start = ISO_DATE_RE.exec(weekStart);
  const end = ISO_DATE_RE.exec(weekEnd);
  if (!start || !end) {
    return `${weekStart} — ${weekEnd}`;
  }
  if (start[1] !== end[1]) {
    return `${start[3]}.${start[2]}.${start[1]} — ${end[3]}.${end[2]}.${end[1]}`;
  }
  return `${start[3]}.${start[2]} — ${end[3]}.${end[2]}`;
}

export function formatDayLabel(isoDate: string): string {
  const index = weekdayIndex(isoDate);
  if (index === undefined) {
    return isoDate;
  }
  return `${WEEKDAY_SHORT[index]}, ${shortDate(isoDate)}`;
}

export function pluralizeLessons(count: number): string {
  const abs = Math.abs(count);
  const lastTwo = abs % 100;
  const lastOne = abs % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return 'пар';
  }
  if (lastOne === 1) {
    return 'пара';
  }
  if (lastOne >= 2 && lastOne <= 4) {
    return 'пары';
  }
  return 'пар';
}

export function lessonCountLabel(count: number): string {
  if (count <= 0) {
    return 'Нет пар';
  }
  return `${count} ${pluralizeLessons(count)}`;
}

/** `2026-12-18T14:32:00` relative to `nowIso` (task 7.2). */
export function formatRelativeDateTime(
  iso: string | undefined,
  nowIso: string,
): string {
  if (!iso) {
    return '';
  }
  const match = DATE_TIME_RE.exec(iso);
  if (!match) {
    return '';
  }
  const [, year, month, day, hours, minutes] = match;
  const datePart = `${year}-${month}-${day}`;
  const time = `${hours}:${minutes}`;
  const today = localDateString(nowIso);

  if (datePart === today) {
    return `Сегодня, ${time}`;
  }
  const yesterday = shiftIsoDate(today, -1);
  if (yesterday && datePart === yesterday) {
    return `Вчера, ${time}`;
  }
  if (year === today.slice(0, 4)) {
    return `${day}.${month}, ${time}`;
  }
  return `${day}.${month}.${year}, ${time}`;
}

export interface LessonItemViewModel {
  id: string;
  number: number;
  subject: string;
  timeRange: string;
  room?: string;
  /** Subgroup / distance-learning notes in source order. */
  notes: string[];
  isCurrent: boolean;
  isPast: boolean;
}

export interface DayViewModel {
  date: string;
  label: string;
  isToday: boolean;
  isWeekend: boolean;
  isPast: boolean;
  lessons: LessonItemViewModel[];
  lessonCountLabel: string;
  /** Filled only when the day has no lessons. */
  emptyLabel: string;
}

export interface WeekViewModel {
  rangeLabel: string;
  isCurrentWeek: boolean;
  /** Shown when the cached snapshot belongs to another week. */
  staleLabel?: string;
  days: DayViewModel[];
  totalLessons: number;
}

function lessonNotes(lesson: Lesson): string[] {
  return [lesson.subgroup, lesson.format].filter(
    (value): value is string => typeof value === 'string' && value !== '',
  );
}

function buildDay(day: WeekSchedule['days'][number], nowIso: string): DayViewModel {
  const today = localDateString(nowIso);
  const nowMinutes = localNowMinutes(nowIso);
  const index = weekdayIndex(day.date);
  const isWeekend = index !== undefined && index >= 5;
  const isToday = day.date === today;
  const isPast = day.date < today;

  const sortedLessons = [...day.lessons].sort(
    (a, b) => clockMinutes(a.start) - clockMinutes(b.start),
  );

  const lessons: LessonItemViewModel[] = sortedLessons.map((lesson, position) => {
    const start = clockMinutes(lesson.start);
    const end = clockMinutes(lesson.end);
    const isCurrent = isToday && nowMinutes >= start && nowMinutes < end;
    const isPastLesson = isPast || (isToday && nowMinutes >= end);
    return {
      id: lesson.id,
      number: lesson.number ?? position + 1,
      subject: lesson.subject,
      timeRange: `${lesson.start} - ${lesson.end}`,
      ...(lesson.room ? { room: lesson.room } : {}),
      notes: lessonNotes(lesson),
      isCurrent,
      isPast: isPastLesson,
    };
  });

  const emptyLabel = lessons.length
    ? ''
    : isWeekend
      ? 'Выходной'
      : 'Нет пар';

  return {
    date: day.date,
    label: formatDayLabel(day.date),
    isToday,
    isWeekend,
    isPast,
    lessons,
    lessonCountLabel: lessonCountLabel(lessons.length),
    emptyLabel,
  };
}

/** Schedule Core data -> weekly list for the app screen (task 7.1). */
export function buildWeekViewModel(
  week: WeekSchedule,
  nowIso: string,
): WeekViewModel {
  const days = [...week.days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => buildDay(day, nowIso));
  const isCurrentWeek = week.weekStart === currentWeekStart(nowIso);
  const rangeLabel = formatWeekRange(week.weekStart, week.weekEnd);

  return {
    rangeLabel,
    isCurrentWeek,
    ...(isCurrentWeek
      ? {}
      : { staleLabel: `Показаны данные за ${rangeLabel}` }),
    days,
    totalLessons: days.reduce((sum, day) => sum + day.lessons.length, 0),
  };
}

export interface SyncStatusViewModel {
  tone: 'idle' | 'success' | 'cached' | 'error';
  title: string;
  detail: string;
  needsRelogin: boolean;
}

export interface SyncStatusInput {
  metadata: SyncMetadata;
  nowIso: string;
  fromCache?: boolean;
}

const RELOGIN_RE =
  /не авторизован|сессия истекла|войдите заново|unauthorized|группа не выбрана|нет доступа к расписанию|\b401\b/i;

export function needsRelogin(error?: string): boolean {
  return typeof error === 'string' && RELOGIN_RE.test(error);
}

/** Sync metadata -> status banner text (task 7.2, SPEC.md 3.3). */
export function describeSyncStatus(input: SyncStatusInput): SyncStatusViewModel {
  const { metadata, nowIso, fromCache } = input;

  if (metadata.status === 'error') {
    const errorText = metadata.lastError ?? 'Неизвестная ошибка';
    const last = formatRelativeDateTime(metadata.lastSuccessAt, nowIso);
    return {
      tone: 'error',
      title: 'Ошибка синхронизации',
      detail: last ? `${errorText} · последний успех: ${last}` : errorText,
      needsRelogin: needsRelogin(metadata.lastError),
    };
  }

  if (metadata.status === 'success') {
    const at = formatRelativeDateTime(metadata.lastSuccessAt, nowIso);
    if (fromCache) {
      return {
        tone: 'cached',
        title: 'Данные из кеша',
        detail: at
          ? `Последнее обновление: ${at}`
          : 'Показаны сохранённые данные',
        needsRelogin: false,
      };
    }
    return {
      tone: 'success',
      title: 'Синхронизировано',
      detail: at ? `Обновлено: ${at}` : 'Время обновления неизвестно',
      needsRelogin: false,
    };
  }

  return {
    tone: 'idle',
    title: 'Синхронизация не выполнялась',
    detail: 'Нажмите «Обновить», чтобы загрузить расписание.',
    needsRelogin: false,
  };
}

export interface SessionViewModel {
  tone: 'authenticated' | 'unauthenticated' | 'offline' | 'unknown';
  title: string;
  detail: string;
}

/** WebView session probe -> readable status (task 7.2). */
export function describeSession(
  result: AuthProbeResult | undefined,
): SessionViewModel {
  if (!result) {
    return {
      tone: 'unknown',
      title: 'Вход не выполнялся',
      detail: 'Войдите через личный кабинет колледжа.',
    };
  }

  if (result.status === 'authenticated') {
    const name = result.user?.fullName?.trim();
    const group = result.user?.group?.trim();
    return {
      tone: 'authenticated',
      title: name ? `Вы вошли как ${name}` : 'Сессия активна',
      detail: group ? `Группа: ${group}` : 'Группа не определена',
    };
  }

  if (result.status === 'offline') {
    return {
      tone: 'offline',
      title: 'Нет связи с сайтом',
      detail: 'Проверьте подключение и повторите попытку.',
    };
  }

  return {
    tone: 'unauthenticated',
    title: 'Требуется вход',
    detail: 'Сессия истекла или вход не выполнялся.',
  };
}
