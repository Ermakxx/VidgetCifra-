import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { AppTheme } from '../theme';
import type { NoticeTone, ScreenNotice } from '../scheduleScreenState';
import type { SyncStatusViewModel } from '../scheduleViewModel';

export interface SyncBannerProps {
  theme: AppTheme;
  status: SyncStatusViewModel;
  notice?: ScreenNotice;
  onDismiss: () => void;
}

function syncToneColor(theme: AppTheme, tone: SyncStatusViewModel['tone']): string {
  switch (tone) {
    case 'success':
      return theme.success;
    case 'cached':
      return theme.warning;
    case 'error':
      return theme.danger;
    default:
      return theme.textMuted;
  }
}

function noticeToneColor(theme: AppTheme, tone: NoticeTone): string {
  switch (tone) {
    case 'success':
      return theme.success;
    case 'warning':
      return theme.warning;
    case 'error':
      return theme.danger;
    default:
      return theme.accent;
  }
}

/** Last sync status (time / cached / error) plus a dismissible notice. */
export function SyncBanner({
  theme,
  status,
  notice,
  onDismiss,
}: SyncBannerProps) {
  const toneColor = syncToneColor(theme, status.tone);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: toneColor }]} />
        <View style={styles.statusText}>
          <Text style={[styles.statusTitle, { color: theme.textPrimary }]}>
            {status.title}
          </Text>
          <Text style={[styles.statusDetail, { color: theme.textSecondary }]}>
            {status.detail}
          </Text>
        </View>
      </View>

      {notice ? (
        <View
          style={[
            styles.notice,
            {
              backgroundColor: theme.surfaceMuted,
              borderColor: noticeToneColor(theme, notice.tone),
            },
          ]}
        >
          <Text style={[styles.noticeText, { color: theme.textPrimary }]}>
            {notice.text}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Скрыть уведомление"
            activeOpacity={0.75}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={onDismiss}
          >
            <Text style={[styles.dismiss, { color: theme.textMuted }]}>×</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { flex: 1, gap: 2 },
  statusTitle: { fontSize: 15, fontWeight: '700' },
  statusDetail: { fontSize: 13, fontWeight: '500' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  noticeText: { flex: 1, fontSize: 13, fontWeight: '500' },
  dismiss: { fontSize: 20, fontWeight: '600', lineHeight: 22 },
});
