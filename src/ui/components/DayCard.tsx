import { StyleSheet, Text, View } from 'react-native';
import type { AppTheme } from '../theme';
import type { DayViewModel, LessonItemViewModel } from '../scheduleViewModel';

export interface DayCardProps {
  theme: AppTheme;
  day: DayViewModel;
}

function LessonRow({
  theme,
  lesson,
}: {
  theme: AppTheme;
  lesson: LessonItemViewModel;
}) {
  const accent = lesson.isCurrent;
  const subjectColor = lesson.isPast ? theme.textMuted : theme.textPrimary;
  const timeColor = accent
    ? theme.accent
    : lesson.isPast
      ? theme.textMuted
      : theme.textSecondary;
  const [startTime, endTime] = lesson.timeRange.split(' - ');

  return (
    <View
      style={[
        styles.lesson,
        { borderTopColor: theme.border },
        accent
          ? { backgroundColor: theme.accentSoft, borderRadius: 12 }
          : null,
      ]}
    >
      <View style={styles.timeColumn}>
        <View
          style={[
            styles.numberBadge,
            {
              backgroundColor: accent ? theme.accent : theme.chipBg,
            },
          ]}
        >
          <Text
            style={[
              styles.numberText,
              { color: accent ? theme.onAccent : theme.chipText },
            ]}
          >
            {lesson.number}
          </Text>
        </View>
        <Text style={[styles.timeRange, { color: timeColor }]}>
          {startTime}
        </Text>
        <Text style={[styles.timeRange, { color: timeColor }]}>
          {endTime ?? ''}
        </Text>
      </View>

      <View style={styles.body}>
        <Text
          style={[styles.subject, { color: subjectColor }]}
          numberOfLines={2}
        >
          {lesson.subject}
        </Text>
        {lesson.notes.length > 0 ? (
          <Text
            style={[styles.notes, { color: theme.textSecondary }]}
            numberOfLines={2}
          >
            {lesson.notes.join(' · ')}
          </Text>
        ) : null}
        <View style={styles.metaRow}>
          {lesson.room ? (
            <View
              style={[
                styles.roomChip,
                {
                  backgroundColor: accent ? theme.surface : theme.chipBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.roomText,
                  { color: accent ? theme.accent : theme.chipText },
                ]}
              >
                ауд. {lesson.room}
              </Text>
            </View>
          ) : null}
          {accent ? (
            <View
              style={[
                styles.nowChip,
                { backgroundColor: theme.accent },
              ]}
            >
              <Text style={[styles.nowText, { color: theme.onAccent }]}>
                СЕЙЧАС
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** One day of the weekly schedule: header, lesson list or empty state. */
export function DayCard({ theme, day }: DayCardProps) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: day.isToday ? theme.surfaceAccent : theme.surface,
          borderColor: day.isToday ? theme.accent : theme.border,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.dayLabel, { color: theme.textPrimary }]}>
            {day.label}
          </Text>
          {day.isToday ? (
            <View
              style={[
                styles.todayChip,
                { backgroundColor: theme.accent },
              ]}
            >
              <Text style={[styles.todayText, { color: theme.onAccent }]}>
                Сегодня
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.countLabel, { color: theme.textMuted }]}>
          {day.lessonCountLabel}
        </Text>
      </View>

      {day.lessons.length === 0 ? (
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>
          {day.emptyLabel}
        </Text>
      ) : (
        <View style={styles.lessons}>
          {day.lessons.map((lesson) => (
            <LessonRow key={lesson.id} theme={theme} lesson={lesson} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayLabel: { fontSize: 16, fontWeight: '700' },
  todayChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  todayText: { fontSize: 11, fontWeight: '700' },
  countLabel: { fontSize: 12, fontWeight: '600' },
  lessons: { gap: 0 },
  lesson: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timeColumn: { width: 48, alignItems: 'center', gap: 4 },
  numberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 12, fontWeight: '700' },
  timeRange: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 13,
  },
  body: { flex: 1, gap: 5 },
  subject: { fontSize: 15, fontWeight: '700' },
  notes: { fontSize: 12, fontWeight: '500' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  roomChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  roomText: { fontSize: 11, fontWeight: '700' },
  nowChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  nowText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  emptyText: { fontSize: 13, fontWeight: '500', paddingVertical: 4 },
});
