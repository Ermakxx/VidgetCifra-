import { StatusBar } from 'expo-status-bar';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import ScheduleWidget from './src/widgets/ScheduleWidget';
import { WIDGET_SCENARIOS } from './src/widgets/widgetScenarios';
import { createWidgetUpdater } from './src/widgets/widgetUpdater';

const widgetUpdater = createWidgetUpdater(ScheduleWidget);

/** Stage 4 prototype screen: switch the widget between fixtures by hand. */
export default function App() {
  const dark = useColorScheme() === 'dark';
  const text = dark ? '#F2F4F7' : '#151A20';
  const surface = dark ? '#1E2228' : '#FFFFFF';
  const page = dark ? '#121417' : '#F4F6F8';

  return (
    <View style={[styles.container, { backgroundColor: page }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: text }]}>MyVidget — прототип</Text>
        <Text style={[styles.hint, { color: text }]}>
          Выберите состояние: виджет на главном экране обновится сразу.
        </Text>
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
