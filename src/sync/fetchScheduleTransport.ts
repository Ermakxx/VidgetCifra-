import {
  ZIFRA_API_BASE,
  ZIFRA_ORIGIN,
  ZIFRA_SITE_URL,
} from '../auth/authSession';
import type {
  ScheduleTransport,
  ScheduleTransportResponse,
} from '../parser/zifraScheduleClient';

/** RN fetch-based transport for background/headless sync (task 6.2).
 * React Native forwards cookies from the Android WebView CookieManager
 * (`credentials: 'include'`), so the authenticated WebView session is reused
 * without exposing HttpOnly cookies to JS.
 */

export interface FetchRequestInit {
  method: 'POST';
  credentials: 'include';
  headers: Record<string, string>;
  body: string;
}

export interface FetchResponseLike {
  status: number;
  text(): Promise<string>;
}

export type FetchLike = (
  url: string,
  init: FetchRequestInit,
) => Promise<FetchResponseLike>;

export interface FetchScheduleTransportOptions {
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15000;
const OFFLINE_ERROR = 'Нет связи с сервером';
const TIMEOUT_ERROR = 'Превышено время ожидания ответа сайта';

function parseBody(text: string): unknown {
  if (text.trim() === '') {
    return { raw: text };
  }
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export function createFetchScheduleTransport(
  fetchImpl: FetchLike,
  options: FetchScheduleTransportOptions = {},
): ScheduleTransport {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return {
    async postJson(
      path: string,
      body: unknown,
    ): Promise<ScheduleTransportResponse> {
      const request = (async (): Promise<ScheduleTransportResponse> => {
        let response: FetchResponseLike;
        try {
          response = await fetchImpl(`${ZIFRA_API_BASE}${path}`, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              // The college site rejects API calls without a matching site
              // Origin/Referer ("Не удалось подтвердить адрес сайта").
              Origin: ZIFRA_ORIGIN,
              Referer: ZIFRA_SITE_URL,
            },
            body: JSON.stringify(body),
          });
        } catch {
          throw new Error(OFFLINE_ERROR);
        }
        let text: string;
        try {
          text = await response.text();
        } catch {
          throw new Error(OFFLINE_ERROR);
        }
        return { status: response.status, body: parseBody(text) };
      })();

      if (timeoutMs <= 0) {
        return request;
      }

      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(TIMEOUT_ERROR)), timeoutMs);
      });
      try {
        return await Promise.race([request, timeout]);
      } finally {
        if (timer !== undefined) {
          clearTimeout(timer);
        }
      }
    },
  };
}
