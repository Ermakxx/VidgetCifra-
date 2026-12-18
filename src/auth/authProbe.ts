import {
  ZIFRA_AUTH_ME_PATH,
  parseAuthMeResponse,
  type AuthProbeResult,
} from './authSession';

/** Narrow interface matching the WebView bridge controller request method. */
export interface AuthProbeRequester {
  request(
    path: string,
    options?: { method?: 'GET' | 'POST' },
  ): Promise<{ status: number; body: unknown }>;
}

/** Runs auth/me.php inside the authenticated WebView page. The site's login
 * form is an AJAX call without navigation, so the session must be re-probed
 * explicitly (for example when the user presses "Готово").
 */
export async function probeAuthSession(
  requester: AuthProbeRequester,
): Promise<AuthProbeResult> {
  try {
    const response = await requester.request(ZIFRA_AUTH_ME_PATH, {
      method: 'GET',
    });
    return parseAuthMeResponse(response.status, response.body);
  } catch {
    return { status: 'offline' };
  }
}

/** Probes the session, reports the result and only then closes the WebView.
 * The callback may be async (e.g. saving the group to SQLite); close is
 * guaranteed even if the probe or callback fails.
 */
export async function probeSessionAndClose(
  probe: () => Promise<AuthProbeResult>,
  onAuthStateChange?: (result: AuthProbeResult) => void | Promise<void>,
  onClose?: () => void,
): Promise<AuthProbeResult> {
  let result: AuthProbeResult;
  try {
    result = await probe();
  } catch {
    result = { status: 'offline' };
  }
  try {
    await onAuthStateChange?.(result);
  } finally {
    onClose?.();
  }
  return result;
}
