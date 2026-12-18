import { useEffect, useRef, type ComponentType, type Ref } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {
  WebView as RawWebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';
import {
  ZIFRA_SITE_URL,
  type AuthProbeResult,
} from './authSession';
import { probeAuthSession, probeSessionAndClose } from './authProbe';
import {
  createWebViewBridgeController,
  type BridgeController,
} from './webViewBridge';

interface WebViewHandle {
  injectJavaScript(script: string): void;
}

// react-native-webview 14 declares `WebView<P = undefined>`, which makes
// `WebViewProps & undefined` = never under strict TS. Re-type the imported
// component so JSX props and the imperative ref stay checked.
type TypedWebViewProps = WebViewProps & { ref?: Ref<WebViewHandle> };
const WebView = RawWebView as unknown as ComponentType<TypedWebViewProps>;

export interface AuthWebViewProps {
  /** Called when the page is loaded and the session probe finishes. */
  onAuthStateChange?: (result: AuthProbeResult) => void;
  /** Exposes the bridge so the sync layer can call schedule.php in-page. */
  onBridgeReady?: (controller: BridgeController) => void;
  onClose?: () => void;
}

/** Authenticated WebView for https://j.zifra42.ru/dist/ (SPEC.md 3.2).
 * Android/iOS WebView cookie stores persist cookies across app restarts; the
 * bridge executes API requests inside the page so HttpOnly session cookies are
 * sent without ever exposing them to JS/native storage.
 */
export function AuthWebView({
  onAuthStateChange,
  onBridgeReady,
  onClose,
}: AuthWebViewProps) {
  const dark = useColorScheme() === 'dark';
  const webViewRef = useRef<WebViewHandle | null>(null);
  const controllerRef = useRef<BridgeController | null>(null);
  const closingRef = useRef(false);

  if (!controllerRef.current) {
    controllerRef.current = createWebViewBridgeController({
      injectScript: (script) => {
        const webView = webViewRef.current;
        if (!webView) {
          throw new Error('WebView ещё не готов');
        }
        webView.injectJavaScript(script);
      },
    });
  }

  const controller = controllerRef.current;

  useEffect(() => {
    onBridgeReady?.(controller);
  }, [controller, onBridgeReady]);

  const probeSession = () => {
    void probeAuthSession(controller).then((result) =>
      onAuthStateChange?.(result),
    );
  };

  const handleClose = () => {
    if (closingRef.current) {
      return;
    }
    closingRef.current = true;
    // The login flow is an AJAX call without page navigation, so onLoadEnd
    // can fire before the user logs in. Probe auth/me.php once more before
    // closing to pick up the authenticated group.
    void probeSessionAndClose(
      () => probeAuthSession(controller),
      (result) => onAuthStateChange?.(result),
      onClose,
    );
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    controller.handleMessage(event.nativeEvent.data);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: dark ? '#121417' : '#F4F6F8' },
      ]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: dark ? '#1E2228' : '#FFFFFF',
            borderBottomColor: dark ? '#2C323A' : '#DDE2E8',
          },
        ]}
      >
        <Text style={[styles.title, { color: dark ? '#F2F4F7' : '#151A20' }]}>
          Вход в расписание
        </Text>
        {onClose ? (
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Text
              style={[
                styles.closeText,
                { color: dark ? '#8AB4F8' : '#1A73E8' },
              ]}
            >
              Готово
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <WebView
        ref={webViewRef}
        source={{ uri: ZIFRA_SITE_URL }}
        originWhitelist={['https://j.zifra42.ru/*']}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        onLoadEnd={probeSession}
        onMessage={handleMessage}
        onError={() => onAuthStateChange?.({ status: 'offline' })}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 17, fontWeight: '600' },
  closeButton: { paddingHorizontal: 8, paddingVertical: 4 },
  closeText: { fontSize: 16, fontWeight: '600' },
  webview: { flex: 1 },
});
