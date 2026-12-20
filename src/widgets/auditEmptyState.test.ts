import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { InMemoryScheduleRepository } from '../storage/scheduleRepository';
import { createWidgetUpdatePipeline } from './widgetUpdatePipeline';
import {
  buildEmptyWidgetProps,
  emptyWidgetProps,
} from './widgetScenarios';

describe('audit: widget state before first authorization / empty database', () => {
  it('builds a neutral empty state without demo lesson data', () => {
    const props = buildEmptyWidgetProps();

    expect(props.statusTitle).toBe('Расписание не загружено');
    expect(props.statusDetail).toBe('');
    expect(props.countdown).toBe('');
    expect(props.cards.every((card) => card.label === 'НЕТ ПАРЫ')).toBe(true);
    expect(props.cards.every((card) => card.subject === '—')).toBe(true);
    expect(JSON.stringify(props)).not.toContain('Математика');
    expect(emptyWidgetProps).toEqual(props);
  });

  it('pushes the empty state to the widget instead of leaving demo props on first launch', async () => {
    const repository = new InMemoryScheduleRepository();
    const updates: unknown[] = [];
    let clearedAlarms = 0;
    const pipeline = createWidgetUpdatePipeline({
      scheduleRepository: repository,
      target: { updateSnapshot: (props) => updates.push(props) },
      now: () => '2026-12-14T09:15:00',
      emptyProps: buildEmptyWidgetProps(),
      onEmpty: () => {
        clearedAlarms += 1;
      },
    });

    const result = await pipeline.update();

    expect(result.updated).toBe(true);
    expect(result.props).toEqual(buildEmptyWidgetProps());
    expect(updates).toEqual([buildEmptyWidgetProps()]);
    expect(clearedAlarms).toBe(1);
  });

  it('uses the empty props as the native widget initial layout fallback', () => {
    const source = readFileSync(join(__dirname, 'ScheduleWidget.tsx'), 'utf8');

    expect(source).toMatch(
      /createWidget\(\s*'ScheduleWidget',\s*ScheduleWidgetView,\s*emptyWidgetProps,?\s*\)/,
    );
  });
});
