import { useEffect, useReducer, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { AuthWebView } from '../auth/AuthWebView';
import type { AuthProbeResult } from '../auth/authSession';
import {
  formatLocalDateTime,
  type ScheduleRuntime,
} from '../runtime/scheduleRuntime';
import { getProductionRuntime } from '../runtime/productionRuntime';
import { ensureBatteryOptimizationRequest } from '../runtime/batteryOptimizationNative';
import { resolveWidgetTapAction } from '../widgets/widgetTapAction';
import { ActionButton } from './components/ActionButton';
import { DayCard } from './components/DayCard';
import { GroupCard } from './components/GroupCard';
import { ScreenHeader } from './components/ScreenHeader';
import { SyncBanner } from './components/SyncBanner';
import {
  initialScheduleScreenState,
  scheduleScreenReducer,
} from './scheduleScreenState';
import {
  buildWeekViewModel,
  describeSession,
  describeSyncStatus,
  formatDayLabel,
  lessonCountLabel,
} from './scheduleViewModel';
import { resolveTheme } from './theme';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Main application screen (Stage 7): weekly schedule from SQLite with
 * manual refresh, sync status, group info and personal-cabinet login.
 */
export function ScheduleScreen() {
  const dark = useColorScheme() === 'dark';
  const theme = resolveTheme(dark ? 'dark' : 'light');
  const [state, dispatch] = useReducer(
    scheduleScreenReducer,
    initialScheduleScreenState,
  );
  const runtimeRef = useRef<ScheduleRuntime | null>(null);
  const authSyncRef = useRef(false);
  const [nowIso, setNowIso] = useState(() => formatLocalDateTime(new Date()));

  useEffect(() => {
    const timer = setInterval(() => {
      setNowIso(formatLocalDateTime(new Date()));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  async function refreshWith(runtime: ScheduleRuntime): Promise<void> {
    dispatch({ type: 'refresh-started' });
    try {
      const result = await runtime.refresh();
      const loaded = await runtime.load();
      const group = await runtime.getGroup();
      dispatch({
        type: 'refresh-finished',
        week: loaded.week,
        metadata: loaded.metadata,
        status: result.status,
        fromCache: result.fromCache,
        ...(result.error !== undefined ? { error: result.error } : {}),
      });
      if (group) {
        dispatch({ type: 'group-updated', group });
      }
    } catch (error) {
      dispatch({ type: 'refresh-failed', message: errorText(error) });
    }
  }

  const handleRefresh = () => {
    const runtime = runtimeRef.current;
    if (runtime) {
      void refreshWith(runtime);
    }
  };

  useEffect(() => {
    let mounted = true;

    void ensureBatteryOptimizationRequest().catch(() => {});

    const openLaunchUrl = (url: string) => {
      const action = resolveWidgetTapAction({
        launchUrl: url,
        inAppWebViewAvailable: Platform.OS === 'android' || Platform.OS === 'ios',
      });
      if (!action) {
        return;
      }
      if (action.kind === 'in-app-webview') {
        dispatch({ type: 'auth-opened' });
      } else {
        void Linking.openURL(action.url).catch(() => {});
      }
    };

    void Linking.getInitialURL()
      .then((url) => {
        if (mounted && url) {
          openLaunchUrl(url);
        }
      })
      .catch(() => {});
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (url) {
        openLaunchUrl(url);
      }
    });

    void getProductionRuntime()
      .then(async (runtime) => {
        if (!mounted) {
          return;
        }
        runtimeRef.current = runtime;
        const loaded = await runtime.load();
        const group = await runtime.getGroup();
        if (!mounted) {
          return;
        }
        dispatch({
          type: 'initialized',
          ...(loaded.week ? { week: loaded.week } : {}),
          metadata: loaded.metadata,
          ...(group ? { group } : {}),
        });
        await runtime.registerBackgroundSync().catch(() => {});
      })
      .catch((error) => {
        if (mounted) {
          dispatch({
            type: 'init-failed',
            message: `Не удалось инициализировать приложение: ${errorText(error)}`,
          });
        }
      });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const handleAuthStateChange = async (result: AuthProbeResult) => {
    dispatch({ type: 'session-updated', result });
    const runtime = runtimeRef.current;
    if (!runtime) {
      return;
    }
    try {
      const group = await runtime.saveGroupFromAuth(result);
      if (group) {
        dispatch({ type: 'group-updated', group });
      }
      if (result.status === 'authenticated' && group && !authSyncRef.current) {
        authSyncRef.current = true;
        void refreshWith(runtime).finally(() => {
          authSyncRef.current = false;
        });
      }
    } catch {
      // Session state is already shown in the UI; refresh errors are surfaced
      // by refreshWith.
    }
  };

  if (state.authOpen) {
    return (
      <View style={[styles.root, { backgroundColor: theme.page }]}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <AuthWebView
          onClose={() => {
            dispatch({ type: 'auth-closed' });
            setNowIso(formatLocalDateTime(new Date()));
          }}
          onAuthStateChange={handleAuthStateChange}
        />
      </View>
    );
  }

  const weekView = state.week
    ? buildWeekViewModel(state.week, nowIso)
    : undefined;
  const sync = describeSyncStatus({
    metadata: state.metadata,
    nowIso,
    fromCache: state.fromCache,
  });
  const session = describeSession(state.session);
  const refreshing = state.phase === 'refreshing';
  const loading = state.phase === 'loading';
  const todayLabel = formatDayLabel(nowIso.slice(0, 10));

  return (
    <View style={[styles.root, { backgroundColor: theme.page }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.accent}
            colors={[theme.accent]}
            progressBackgroundColor={theme.surface}
          />
        }
      >
        <ScreenHeader
          theme={theme}
          weekRange={weekView?.rangeLabel}
          totalLabel={
            weekView ? lessonCountLabel(weekView.totalLessons) : undefined
          }
          todayLabel={todayLabel}
        />

        <GroupCard
          theme={theme}
          group={state.group}
          session={session}
          needsRelogin={sync.needsRelogin}
          onPress={() => dispatch({ type: 'auth-opened' })}
        />

        <SyncBanner
          theme={theme}
          status={sync}
          notice={state.notice}
          onDismiss={() => dispatch({ type: 'notice-dismissed' })}
        />

        <View style={styles.actions}>
          <ActionButton
            theme={theme}
            variant="primary"
            flex
            label={refreshing ? 'Обновление…' : 'Обновить расписание'}
            busy={refreshing}
            disabled={loading}
            onPress={handleRefresh}
          />
          <ActionButton
            theme={theme}
            variant="secondary"
            label="Личный кабинет"
            onPress={() => dispatch({ type: 'auth-opened' })}
          />
        </View>

        {loading && !weekView ? (
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Загрузка расписания…
          </Text>
        ) : null}

        {weekView && weekView.staleLabel ? (
          <Text style={[styles.stale, { color: theme.warning }]}>
            {weekView.staleLabel}
          </Text>
        ) : null}

        {weekView && weekView.days.length > 0 ? (
          <View style={styles.days}>
            {weekView.days.map((day) => (
              <DayCard key={day.date} theme={theme} day={day} />
            ))}
          </View>
        ) : !loading ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              Расписание пусто
            </Text>
            <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>
              Войдите в личный кабинет и нажмите «Обновить расписание», чтобы
              загрузить пары на неделю.
            </Text>
          </View>
        ) : null}

        <Text style={[styles.footer, { color: theme.textMuted }]}>
          Расписание хранится локально (SQLite), обновляется в фоне и на виджете.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 14,
  },
  actions: { flexDirection: 'row', gap: 10 },
  loadingText: { fontSize: 14, fontWeight: '500', paddingVertical: 12 },
  stale: { fontSize: 13, fontWeight: '600' },
  days: { gap: 12 },
  emptyCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptyHint: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  footer: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
});
