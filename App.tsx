import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { AuthWebView } from './src/auth/AuthWebView';
import type { AuthProbeResult } from './src/auth/authSession';
import ScheduleWidget from './src/widgets/ScheduleWidget';
import { WIDGET_SCENARIOS } from './src/widgets/widgetScenarios';
import { createWidgetUpdater } from './src/widgets/widgetUpdater';

const widgetUpdater = createWidgetUpdater(ScheduleWidget);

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

/** Prototype screen: fixture switch + WebView auth entry (tasks 4.x/5.2). */
export default function App() {
  const dark = useColorScheme() === 'dark';
  const text = dark ? '#F2F4F7' : '#151A20';
  const surface = dark ? '#1E2228' : '#FFFFFF';
  const page = dark ? '#121417' : '#F4F6F8';
  const [authOpen, setAuthOpen] = useState(false);
  const [sessionStatus, setSessionStatus] = useState(
    'Вход в расписание не выполнялся',
  );

  if (authOpen) {
    return (
      <View style={[styles.container, { backgroundColor: page }]}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <AuthWebView
          onClose={() => setAuthOpen(false)}
          onAuthStateChange={(result) =>
            setSessionStatus(describeSession(result))
          }
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: page }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: text }]}>MyVidget — прототип</Text>
        <Text style={[styles.hint, { color: text }]}>
          Выберите состояние: виджет на главном экране обновится сразу.
        </Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: surface }]}
          onPress={() => setAuthOpen(true)}
        >
          <Text style={[styles.buttonText, { color: text }]}>
            Вход в расписание (WebView)
          </Text>
        </TouchableOpacity>
        <Text style={[styles.hint, { color: text }]}>{sessionStatus}</Text>
        {WIDGET_SCENARIOS.map((scenario) => (
          <TouchableOpacity
            key={scenario.id}
            style={[styles.button, { backgroundColor: surface }]}
            onPress={() => widgetUpdater.apply(scenario.id)}
          >
            <Text style={[styles.buttonText, { color: text }]}>
              {scenario.label}
            </Text>
          </TouchableOpacity>
        ))}
        <Text style={[styles.footer, { color: text }]}>
          Время и пары — из тестовых фикстур (SPEC.md 3.4).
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
