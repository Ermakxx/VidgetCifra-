import type { WeekSchedule } from '../domain/schedule';
import { isSessionExpiredPayload, ZIFRA_SCHEDULE_PATH } from '../auth/authSession';
import {
  parseWeekResponses,
  ScheduleApiError,
  type LessonTimeSlot,
} from './scheduleParser';

/** Transport executes JSON POST requests against the college API.
 * Production uses the authenticated WebView bridge; tests use a fake.
 */
export interface ScheduleTransportResponse {
  status: number;
  body: unknown;
}

export interface ScheduleTransport {
  postJson(path: string, body: unknown): Promise<ScheduleTransportResponse>;
}

export interface ZifraScheduleClientDependencies {
  transport: ScheduleTransport;
  group: string;
  times: LessonTimeSlot[];
  fresh?: boolean;
}

export interface ZifraScheduleClient {
  fetchWeek(weekStart: string): Promise<WeekSchedule>;
}

export class SessionExpiredError extends Error {
  constructor(message = 'Сессия истекла. Войдите заново') {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

function parseIsoDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date: string, days: number): string {
  const value = parseIsoDate(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function extractServerError(body: unknown): string | undefined {
  if (
    typeof body === 'object' &&
    body !== null &&
    !Array.isArray(body) &&
    typeof (body as Record<string, unknown>).error === 'string'
  ) {
    const error = (body as Record<string, unknown>).error as string;
    return error.trim() !== '' ? error.trim() : undefined;
  }
  return undefined;
}

/** Fetches the seven days of a week (Monday..Sunday) via schedule.php and
 * parses them into the domain model (tasks 5.1/5.3/5.4).
 */
export function createZifraScheduleClient(
  dependencies: ZifraScheduleClientDependencies,
): ZifraScheduleClient {
  const { transport, group, times, fresh } = dependencies;

  async function fetchDay(date: string): Promise<unknown> {
    const requestBody: Record<string, unknown> = {
      type: 'group',
      group,
      date,
    };
    if (fresh) {
      requestBody.fresh = 1;
    }

    const response = await transport.postJson(
      ZIFRA_SCHEDULE_PATH,
      requestBody,
    );

    if (isSessionExpiredPayload(response.status, response.body)) {
      throw new SessionExpiredError();
    }

    if (response.status < 200 || response.status >= 300) {
      const text = extractServerError(response.body);
      throw new ScheduleApiError(
        text ?? `Ошибка сервера (${response.status})`,
        text ? { apiError: text } : {},
      );
    }

    return response.body;
  }

  return {
    async fetchWeek(weekStart: string): Promise<WeekSchedule> {
      const dates = Array.from({ length: 7 }, (_, index) =>
        addDays(weekStart, index),
      );
      const responses = await Promise.all(dates.map(fetchDay));
      return parseWeekResponses(responses, { weekStart, times });
    },
  };
}
