import { ZIFRA_API_BASE } from '../auth/authSession';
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
): ScheduleTransport {
  return {
    async postJson(
      path: string,
      body: unknown,
    ): Promise<ScheduleTransportResponse> {
      let response: FetchResponseLike;
      try {
        response = await fetchImpl(`${ZIFRA_API_BASE}${path}`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } catch {
        throw new Error('Нет связи с сервером');
      }
      const text = await response.text();
      return { status: response.status, body: parseBody(text) };
    },
  };
}
