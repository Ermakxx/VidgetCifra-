import { ZIFRA_SITE_URL } from '../auth/authSession';
import {
  SCHEDULE_WIDGET_OPEN_URL,
  isScheduleWidgetLaunchUrl,
  resolveWidgetTapAction,
} from './widgetTapAction';

describe('widget tap action (6.3, SPEC.md 4.1.3)', () => {
  it('opens the college schedule site in the in-app authenticated WebView by default', () => {
    expect(SCHEDULE_WIDGET_OPEN_URL).toBe(ZIFRA_SITE_URL);
    expect(
      resolveWidgetTapAction({ inAppWebViewAvailable: true }),
    ).toEqual({
      kind: 'in-app-webview',
      url: ZIFRA_SITE_URL,
    });
  });

  it('falls back to the system browser when the in-app WebView is unavailable', () => {
    expect(
      resolveWidgetTapAction({ inAppWebViewAvailable: false }),
    ).toEqual({
      kind: 'browser',
      url: ZIFRA_SITE_URL,
    });
  });

  it('recognises schedule site links and ignores unrelated links', () => {
    expect(isScheduleWidgetLaunchUrl(ZIFRA_SITE_URL)).toBe(true);
    expect(
      isScheduleWidgetLaunchUrl(
        'https://j.zifra42.ru/dist/?week=2026-12-14',
      ),
    ).toBe(true);
    expect(isScheduleWidgetLaunchUrl('https://example.com/dist/')).toBe(false);
    expect(isScheduleWidgetLaunchUrl('myvidget://schedule')).toBe(false);
    expect(isScheduleWidgetLaunchUrl(null)).toBe(false);
  });

  it('resolves a widget launch intent to the canonical schedule URL', () => {
    expect(
      resolveWidgetTapAction({
        launchUrl: 'https://j.zifra42.ru/dist/?from=widget',
        inAppWebViewAvailable: true,
      }),
    ).toEqual({
      kind: 'in-app-webview',
      url: ZIFRA_SITE_URL,
    });
  });

  it('ignores unrelated launch URLs', () => {
    expect(
      resolveWidgetTapAction({
        launchUrl: 'https://example.com/other',
        inAppWebViewAvailable: true,
      }),
    ).toBeNull();
  });
});
