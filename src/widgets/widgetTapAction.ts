import { ZIFRA_SITE_URL } from '../auth/authSession';

/** Widget tap action resolution (task 6.3, SPEC.md 4.1.3).
 * Prefers the authenticated in-app WebView; falls back to the system browser
 * when the WebView cannot be shown.
 */

export const SCHEDULE_WIDGET_OPEN_URL = ZIFRA_SITE_URL;

export type WidgetTapAction =
  | { kind: 'in-app-webview'; url: string }
  | { kind: 'browser'; url: string };

export interface WidgetTapActionOptions {
  /** Incoming Android VIEW intent URL, if the app was launched from a link. */
  launchUrl?: string | null;
  inAppWebViewAvailable: boolean;
}

const SCHEDULE_LAUNCH_URL_RE =
  /^https:\/\/j\.zifra42\.ru\/dist(?:\/|\?|#|$)/i;

export function isScheduleWidgetLaunchUrl(
  url: string | null | undefined,
): boolean {
  if (typeof url !== 'string') {
    return false;
  }
  return SCHEDULE_LAUNCH_URL_RE.test(url.trim());
}

export function resolveWidgetTapAction(
  options: WidgetTapActionOptions,
): WidgetTapAction | null {
  const hasLaunchUrl =
    options.launchUrl !== undefined && options.launchUrl !== null;
  if (hasLaunchUrl && !isScheduleWidgetLaunchUrl(options.launchUrl)) {
    return null;
  }
  return {
    kind: options.inAppWebViewAvailable ? 'in-app-webview' : 'browser',
    url: SCHEDULE_WIDGET_OPEN_URL,
  };
}
