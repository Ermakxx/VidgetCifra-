import unauthorizedJson from '../__fixtures__/zifra/unauthorized.json';
import {
  isSessionExpiredPayload,
  parseAuthMeResponse,
  ZIFRA_SITE_URL,
} from './authSession';

describe('auth session module (5.2, SPEC.md 3.2)', () => {
  it('points the WebView at the college SPA over HTTPS', () => {
    expect(ZIFRA_SITE_URL).toBe('https://j.zifra42.ru/dist/');
  });

  it('parses an authenticated /api/auth/me.php response and keeps safe user fields', () => {
    const result = parseAuthMeResponse(200, {
      user: {
        login: 'student-login',
        fullName: 'Иванов Иван',
        group: 'Веб-221',
        role: 'Студент',
        password: 'must-not-be-kept',
      },
    });

    expect(result).toEqual({
      status: 'authenticated',
      user: {
        login: 'student-login',
        fullName: 'Иванов Иван',
        group: 'Веб-221',
        role: 'Студент',
      },
    });
  });

  it('treats 401/403 and the real unauthorized fixture as an expired session', () => {
    expect(parseAuthMeResponse(401, unauthorizedJson)).toEqual({
      status: 'unauthenticated',
    });
    expect(parseAuthMeResponse(403, null)).toEqual({
      status: 'unauthenticated',
    });
  });

  it('treats an error payload or missing user as unauthenticated', () => {
    expect(parseAuthMeResponse(200, { error: 'Сессия истекла' })).toEqual({
      status: 'unauthenticated',
    });
    expect(parseAuthMeResponse(200, {})).toEqual({
      status: 'unauthenticated',
    });
  });

  it('reports offline for non-JSON / unexpected gateway failures', () => {
    expect(parseAuthMeResponse(502, null)).toEqual({
      status: 'offline',
      code: 502,
    });
    expect(parseAuthMeResponse(200, 'not-an-object')).toEqual({
      status: 'offline',
    });
  });

  it('detects session-expired API errors from schedule.php', () => {
    expect(isSessionExpiredPayload(401, unauthorizedJson)).toBe(true);
    expect(isSessionExpiredPayload(200, { error: 'Сессия истекла. Войдите заново' })).toBe(true);
    expect(isSessionExpiredPayload(200, [{ number: 1 }])).toBe(false);
    expect(isSessionExpiredPayload(500, { error: 'Ошибка сервера' })).toBe(false);
  });
});
