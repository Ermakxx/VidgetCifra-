import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import type { AppTheme } from '../theme';

export type ActionButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ActionButtonProps {
  label: string;
  onPress: () => void;
  theme: AppTheme;
  variant?: ActionButtonVariant;
  disabled?: boolean;
  busy?: boolean;
  flex?: boolean;
}

/** Shared pill-shaped action button in the unified light/dark palette. */
export function ActionButton({
  label,
  onPress,
  theme,
  variant = 'secondary',
  disabled = false,
  busy = false,
  flex = false,
}: ActionButtonProps) {
  const isPrimary = variant === 'primary';
  const isGhost = variant === 'ghost';

  const backgroundColor = isPrimary
    ? theme.accent
    : isGhost
      ? 'transparent'
      : theme.surface;
  const borderColor = isGhost ? 'transparent' : isPrimary ? theme.accent : theme.border;
  const textColor = isPrimary
    ? theme.onAccent
    : isGhost
      ? theme.accent
      : theme.textPrimary;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      activeOpacity={0.75}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        styles.button,
        {
          backgroundColor,
          borderColor,
          opacity: disabled ? 0.45 : 1,
        },
        flex ? styles.flex : null,
      ]}
    >
      {busy ? (
        <ActivityIndicator
          size="small"
          color={isPrimary ? theme.onAccent : theme.accent}
          style={styles.spinner}
        />
      ) : null}
      <Text style={[styles.label, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  spinner: { marginRight: 8 },
  label: { fontSize: 15, fontWeight: '600' },
});
