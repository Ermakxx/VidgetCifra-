import { weekWithLessonsAndEmptyDayFixture } from '../__fixtures__/schedule.fixtures';
import { resolveScheduleState } from '../domain/scheduleCore';
import { buildScheduleWidgetProps } from './widgetViewModel';

const week = weekWithLessonsAndEmptyDayFixture;

describe('widget view model (4.x, SPEC.md 4.1)', () => {
  it('maps a current lesson into the left card and 3 context cards', () => {
    const state = resolveScheduleState(week, '2026-12-14T09:15:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('lesson');
    expect(props.statusTitle).toBe('Математика');
    expect(props.statusDetail).toBe('09:00 - 10:30');
    expect(props.countdown).toBe('75 минут до конца');
    expect(props.cards).toEqual([
      {
        label: 'НЕТ ПАРЫ',
        subject: '—',
        detail: '—',
        timeRange: '—',
      },
      {
        label: 'ТЕКУЩАЯ',
        subject: 'Математика',
        detail: '101',
        timeRange: '09:00 - 10:30',
      },
      {
        label: 'СЛЕДУЮЩАЯ',
        subject: 'История',
        detail: '102',
        timeRange: '10:45 - 12:15',
      },
    ]);
  });

  it('maps a break with past and next lesson labels', () => {
    const state = resolveScheduleState(week, '2026-12-14T10:35:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.statusTitle).toBe('ПЕРЕМЕНА');
    expect(props.statusDetail).toBe('10:30 - 10:45');
    expect(props.countdown).toBe('10 минут до следующей пары');
    expect(props.cards.map((card) => card.label)).toEqual([
      'ПРОШЛАЯ',
      'СЛЕДУЮЩАЯ',
      'СЛЕДУЮЩАЯ',
    ]);
  });

  it('keeps subgroup and distance-learning format in card details', () => {
    const state = resolveScheduleState(week, '2026-12-18T09:15:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.cards[1]).toEqual({
      label: 'ТЕКУЩАЯ',
      subject: 'Физика',
      detail: '305 · 1 п/г · дистанционно',
      timeRange: '09:00 - 10:30',
    });
  });

  it('adds a real next school day summary after the last lesson', () => {
    const state = resolveScheduleState(week, '2026-12-14T18:00:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('day-finished');
    expect(props.statusTitle).toBe('Учебный день окончен');
    expect(props.nextDaySummary).toBe('2026-12-18 · Физика · 09:00');
    expect(props.cards[2].label).toBe('НЕТ ПАРЫ');
  });

  it('shows no next day summary when the week ends', () => {
    const state = resolveScheduleState(week, '2026-12-18T18:00:00');

    expect(buildScheduleWidgetProps(state).nextDaySummary).toBe('');
  });

  it('maps an empty day to three empty cards', () => {
    const state = resolveScheduleState(week, '2026-12-16T12:00:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.kind).toBe('day-off');
    expect(props.cards.every((card) => card.label === 'НЕТ ПАРЫ')).toBe(true);
    expect(props.nextDaySummary).toBe('2026-12-18 · Физика · 09:00');
  });
});
