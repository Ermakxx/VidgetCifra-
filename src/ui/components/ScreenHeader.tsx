import { StyleSheet, Text, View } from 'react-native';
import type { AppTheme } from '../theme';

export interface ScreenHeaderProps {
  theme: AppTheme;
  weekRange?: string;
  totalLabel?: string;
  todayLabel: string;
}

/** Top header: app name, current day chip and loaded week summary. */
export function ScreenHeader({
  theme,
  weekRange,
  totalLabel,
  todayLabel,
}: ScreenHeaderProps) {
  const subtitle = weekRange
    ? `Неделя ${weekRange}${totalLabel ? ` · ${totalLabel}` : ''}`
    : 'Расписание ещё не загружено';

  return (
    <View style={styles.root}>
      <View style={styles.topRow}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>CIFRAVIDGET</Text>
        <View
          style={[
            styles.dayChip,
            { backgroundColor: theme.chipBg, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.dayChipText, { color: theme.chipText }]}>
            {todayLabel}
          </Text>
        </View>
      </View>
      <Text style={[styles.title, { color: theme.textPrimary }]}>
        Расписание
      </Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        {subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 4 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1.4 },
  dayChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dayChipText: { fontSize: 12, fontWeight: '600' },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 14, fontWeight: '500' },
});
