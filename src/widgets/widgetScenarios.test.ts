import {
  WIDGET_SCENARIOS,
  buildScenarioProps,
  initialWidgetProps,
  type WidgetScenarioId,
} from './widgetScenarios';

describe('widget test scenarios (4.3, SPEC.md 6.1)', () => {
  it('exposes all four required demo states', () => {
    expect(WIDGET_SCENARIOS.map((scenario) => scenario.id)).toEqual([
      'lesson',
      'break',
      'dayFinished',
      'dayOff',
    ]);
    expect(WIDGET_SCENARIOS.map((scenario) => scenario.label)).toEqual([
      'Идёт пара',
      'Идёт перемена',
      'Учебный день окончен',
      'Выходной',
    ]);
  });

  it.each<[WidgetScenarioId, string, string]>([
    ['lesson', 'lesson', 'Математика'],
    ['break', 'break', 'ПЕРЕМЕНА'],
    ['dayFinished', 'day-finished', 'Учебный день окончен'],
    ['dayOff', 'day-off', 'Учебный день окончен'],
  ])('maps %s to kind %s', (id, kind, statusTitle) => {
    const props = buildScenarioProps(id);

    expect(props.kind).toBe(kind);
    expect(props.statusTitle).toBe(statusTitle);
    expect(props.cards).toHaveLength(3);
  });

  it('uses the lesson scenario as the initial widget state', () => {
    expect(initialWidgetProps).toEqual(buildScenarioProps('lesson'));
  });

  it('keeps the countdown text in the lesson scenario', () => {
    expect(buildScenarioProps('lesson').countdown).toBe(
      '1 час 15 минут до конца',
    );
  });

  it('keeps the real next school day in the day-finished scenario', () => {
    expect(buildScenarioProps('dayFinished').nextDaySummary).toBe(
      '18.12 · Физика · 09:00',
    );
  });
});
