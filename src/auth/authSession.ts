/** Session helpers for the college SPA WebView (SPEC.md 3.2).
 * Pure functions so session/expiry logic is covered by Jest without Android.
 */

export const ZIFRA_ORIGIN = 'https://j.zifra42.ru';
export const ZIFRA_SITE_URL = `${ZIFRA_ORIGIN}/dist/`;
export const ZIFRA_API_BASE = `${ZIFRA_ORIGIN}/dist/api/`;
export const ZIFRA_AUTH_ME_PATH = 'auth/me.php';
export const ZIFRA_SCHEDULE_PATH = '1c/schedule.php';

export interface SessionUser {
  login?: string;
  fullName?: string;
  group?: string;
  role?: string;
}

export type SessionStatus =
  | 'authenticated'
  | 'unauthenticated'
  | 'offline';

export interface AuthProbeResult {
  status: SessionStatus;
  user?: SessionUser;
  code?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function keepString(
  source: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = source[key];
  return typeof value === 'string' && value.trim() !== ''
    ? value
    : undefined;
}

function normalizeUser(source: Record<string, unknown>): SessionUser {
  const user: SessionUser = {};
  const login = keepString(source, 'login');
  const fullName = keepString(source, 'fullName');
  const group = keepString(source, 'group');
  const role = keepString(source, 'role');
  if (login !== undefined) user.login = login;
  if (fullName !== undefined) user.fullName = fullName;
  if (group !== undefined) user.group = group;
  if (role !== undefined) user.role = role;
  return user;
}

/** Maps GET /api/auth/me.php (status + parsed body) to a session status. */
export function parseAuthMeResponse(
  httpStatus: number,
  payload: unknown,
): AuthProbeResult {
  if (httpStatus === 401 || httpStatus === 403) {
    return { status: 'unauthenticated' };
  }
  if (httpStatus >= 500 || httpStatus === 0) {
    return { status: 'offline', code: httpStatus };
  }
  if (!isRecord(payload)) {
    return { status: 'offline' };
  }
  if (payload.error || !isRecord(payload.user)) {
    return { status: 'unauthenticated' };
  }
  return {
    status: 'authenticated',
    user: normalizeUser(payload.user),
  };
}

const SESSION_EXPIRED_RE =
  /не авторизован|сессия истекла|войдите заново|unauthorized|нет доступа к расписанию/i;

/** Recognises a 401/403 or the server's session-expired error body. */
export function isSessionExpiredPayload(
  httpStatus: number,
  payload: unknown,
): boolean {
  if (httpStatus === 401 || httpStatus === 403) {
    return true;
  }
  if (!isRecord(payload)) {
    return false;
  }
  if (payload.status === 401 || payload.status === 403) {
    return true;
  }
  const error = payload.error;
  return typeof error === 'string' && SESSION_EXPIRED_RE.test(error);
}
