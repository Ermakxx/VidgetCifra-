import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { AuthWebView } from './src/auth/AuthWebView';
import type { AuthProbeResult } from './src/auth/authSession';
import { getProductionRuntime } from './src/runtime/productionRuntime';
import type { ScheduleRuntime } from './src/runtime/scheduleRuntime';
import type { SyncMetadata } from './src/storage/syncMetadataRepository';
import { resolveWidgetTapAction } from './src/widgets/widgetTapAction';

function describeSession(result: AuthProbeResult): string {
  if (result.status === 'authenticated') {
    const label = result.user?.fullName ?? result.user?.login;
    return label ? `Сессия активна: ${label}` : 'Сессия активна';
  }
  if (result.status === 'offline') {
    return 'Нет связи с сайтом колледжа';
  }
  return 'Требуется вход в расписание';
}

function describeSyncStatus(metadata: SyncMetadata): string {
  if (metadata.status === 'success') {
    const at = metadata.lastSuccessAt?.replace('T', ' ');
    return at
      ? `Последняя синхронизация: ${at}`
      : 'Синхронизация выполнена';
  }
  if (metadata.status === 'error') {
    const last = metadata.lastSuccessAt
      ? ` (последний успех: ${metadata.lastSuccessAt.replace('T', ' ')})`
      : '';
    return `Ошибка синхронизации: ${metadata.lastError ?? 'неизвестная ошибка'}${last}`;
  }
  return 'Синхронизация ещё не выполнялась';
}

export default function App() {
  const dark = useColorScheme() === 'dark';
  const text = dark ? '#F2F4F7' : '#151A20';
  const surface = dark ? '#1E2228' : '#FFFFFF';
  const page = dark ? '#121417' : '#F4F6F8';

  const runtimeRef = useRef<ScheduleRuntime | null>(null);
  const authSyncRef = useRef(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sessionStatus, setSessionStatus] = useState(
    'Вход в расписание не выполнялся',
  );
  const [syncMessage, setSyncMessage] = useState('Загрузка данных…');
  const [metadata, setMetadata] = useState<SyncMetadata>({ status: 'idle' });

  async function runRefresh(runtime: ScheduleRuntime): Promise<void> {
    setBusy(true);
    try {
      const result = await runtime.refresh();
      const status = await runtime.getStatus();
      setMetadata(status);
      setSyncMessage(
        result.status === 'success'
          ? 'Расписание обновлено'
          : result.error ?? 'Не удалось обновить расписание',
      );
    } catch (error) {
      setSyncMessage(
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    const openLaunchUrl = (url: string) => {
      const action = resolveWidgetTapAction({
        launchUrl: url,
        inAppWebViewAvailable:
          Platform.OS === 'android' || Platform.OS === 'ios',
      });
      if (!action) {
        return;
      }
      if (action.kind === 'in-app-webview') {
        setAuthOpen(true);
      } else {
        void Linking.openURL(action.url).catch(() => {});
      }
    };

    void Linking.getInitialURL()
      .then((url) => {
        if (url) {
          openLaunchUrl(url);
        }
      })
      .catch(() => {});
    const subscription = Linking.addEventListener('url', ({ url }) => {
      openLaunchUrl(url);
    });

    void getProductionRuntime()
      .then(async (runtime) => {
        if (!mounted) {
          return;
        }
        runtimeRef.current = runtime;
        const loaded = await runtime.load();
        if (mounted) {
          setMetadata(loaded.metadata);
          setSyncMessage(
            loaded.widgetUpdated
              ? 'Виджет обновлён из локальных данных'
              : 'Расписание ещё не загружено. Войдите в расписание и обновите.',
          );
        }
        await runtime.registerBackgroundSync().catch(() => {});
      })
      .catch((error) => {
        if (mounted) {
          setSyncMessage(
            `Не удалось инициализировать приложение: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const handleAuthStateChange = (result: AuthProbeResult) => {
    setSessionStatus(describeSession(result));
    if (result.status !== 'authenticated') {
      return;
    }
    const runtime = runtimeRef.current;
    if (!runtime || authSyncRef.current) {
      return;
    }
    authSyncRef.current = true;
    void runtime
      .saveGroupFromAuth(result)
      .then(async (group) => {
        if (group) {
          await runRefresh(runtime);
        }
      })
      .finally(() => {
        authSyncRef.current = false;
      });
  };

  if (authOpen) {
    return (
      <View style={[styles.container, { backgroundColor: page }]}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <AuthWebView
          onClose={() => setAuthOpen(false)}
          onAuthStateChange={handleAuthStateChange}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: page }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: text }]}>MyVidget</Text>
        <Text style={[styles.hint, { color: text }]}>
          {describeSyncStatus(metadata)}
        </Text>
        <Text style={[styles.hint, { color: text }]}>{syncMessage}</Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: surface }]}
          disabled={busy}
          onPress={() => {
            const runtime = runtimeRef.current;
            if (runtime) {
              void runRefresh(runtime);
            }
          }}
        >
          <Text style={[styles.buttonText, { color: text }]}>
            {busy ? 'Обновление…' : 'Обновить расписание'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: surface }]}
          onPress={() => setAuthOpen(true)}
        >
          <Text style={[styles.buttonText, { color: text }]}>
            Вход в расписание (WebView)
          </Text>
        </TouchableOpacity>
        <Text style={[styles.hint, { color: text }]}>{sessionStatus}</Text>
        <Text style={[styles.footer, { color: text }]}>
          Расписание хранится локально (SQLite) и обновляется в фоне.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold' },
  hint: { fontSize: 14, opacity: 0.75 },
  button: { padding: 16, borderRadius: 10 },
  buttonText: { fontSize: 16 },
  footer: { marginTop: 12, fontSize: 12, opacity: 0.6 },
});
