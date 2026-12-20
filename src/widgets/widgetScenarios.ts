import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from '../domain/scheduleCore';
import { buildScheduleWidgetProps, type ScheduleWidgetProps } from './widgetViewModel';

/** Demo states used by the Stage 4 prototype (SPEC.md 6.1).
 * The times are fixture moments — no business rules are hard-coded here.
 */
export type WidgetScenarioId = 'lesson' | 'break' | 'dayFinished' | 'dayOff';

export interface WidgetScenario {
  id: WidgetScenarioId;
  label: string;
  nowIso: string;
}

export const WIDGET_SCENARIOS: WidgetScenario[] = [
  { id: 'lesson', label: 'Идёт пара', nowIso: '2026-12-14T09:15:00' },
  { id: 'break', label: 'Идёт перемена', nowIso: '2026-12-14T10:35:00' },
  {
    id: 'dayFinished',
    label: 'Учебный день окончен',
    nowIso: '2026-12-14T18:00:00',
  },
  { id: 'dayOff', label: 'Выходной', nowIso: '2026-12-16T12:00:00' },
];

export function buildScenarioProps(id: WidgetScenarioId): ScheduleWidgetProps {
  const scenario = WIDGET_SCENARIOS.find((item) => item.id === id);
  if (!scenario) {
    throw new Error(`Unknown widget scenario: ${id}`);
  }
  const state = resolveScheduleState(
    weekWithLessonsAndEmptyDayFixture,
    scenario.nowIso,
  );
  return buildScheduleWidgetProps(state);
}

/** Neutral widget state used before any schedule has been loaded. */
export function buildEmptyWidgetProps(): ScheduleWidgetProps {
  const emptyCard = {
    label: 'НЕТ ПАРЫ',
    subject: '—',
    room: '',
    detail: '',
    timeRange: '',
    tone: 'empty' as const,
  };
  return {
    kind: 'day-off',
    statusTitle: 'Расписание не загружено',
    statusDetail: '',
    countdown: '',
    progress: 0,
    roomLine: '',
    nextDaySummary: '',
    cards: [{ ...emptyCard }, { ...emptyCard }, { ...emptyCard }],
  };
}

export const emptyWidgetProps: ScheduleWidgetProps = buildEmptyWidgetProps();

/** Initial props for the native widget before the app pushes an update. */
export const initialWidgetProps: ScheduleWidgetProps =
  buildScenarioProps('lesson');
