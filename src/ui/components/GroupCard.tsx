import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { AppTheme } from '../theme';
import type { SessionViewModel } from '../scheduleViewModel';

export interface GroupCardProps {
  theme: AppTheme;
  group?: string;
  session: SessionViewModel;
  /** A sync error reported by the backend also requires a fresh login. */
  needsRelogin?: boolean;
  onPress: () => void;
}

/** Study group info + entry point to the personal cabinet (WebView). */
export function GroupCard({
  theme,
  group,
  session,
  needsRelogin = false,
  onPress,
}: GroupCardProps) {
  const buttonLabel =
    needsRelogin ||
    ((session.tone === 'unauthenticated' || session.tone === 'offline') &&
      Boolean(group))
      ? 'Войти заново'
      : group
        ? 'Сменить'
        : 'Войти';

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.info}>
        <Text style={[styles.caption, { color: theme.textMuted }]}>
          УЧЕБНАЯ ГРУППА
        </Text>
        <Text
          style={[styles.value, { color: theme.textPrimary }]}
          numberOfLines={1}
        >
          {group ?? 'Не выбрана'}
        </Text>
        <Text
          style={[styles.session, { color: theme.textSecondary }]}
          numberOfLines={1}
        >
          {session.title}
        </Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        activeOpacity={0.75}
        onPress={onPress}
        style={[
          styles.button,
          { backgroundColor: theme.accentSoft, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.buttonText, { color: theme.accent }]}>
          {buttonLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  info: { flex: 1, gap: 2 },
  caption: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  value: { fontSize: 20, fontWeight: '700' },
  session: { fontSize: 13, fontWeight: '500' },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  buttonText: { fontSize: 14, fontWeight: '600' },
});
