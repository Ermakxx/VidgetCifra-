import type { WeekSchedule } from './schedule';
import { resolveScheduleState } from './scheduleCore';
import { buildScheduleWidgetProps } from '../widgets/widgetViewModel';

const week: WeekSchedule = {
  weekStart: '2026-12-14',
  weekEnd: '2026-12-20',
  days: [
    {
      date: '2026-12-14',
      lessons: [
        {
          id: 'p1',
          subject: 'Математика',
          room: '101',
          start: '09:00',
          end: '10:30',
        },
        {
          id: 'p3a',
          subject: 'Английский язык',
          room: '203',
          subgroup: '1 подгруппа',
          start: '11:50',
          end: '13:05',
        },
        {
          id: 'p3b',
          subject: 'Английский язык',
          room: '204',
          subgroup: '2 подгруппа',
          start: '11:50',
          end: '13:05',
        },
        {
          id: 'p4',
          subject: 'Физика',
          room: '305',
          start: '14:00',
          end: '15:30',
        },
      ],
    },
    {
      date: '2026-12-15',
      lessons: [],
    },
    {
      date: '2026-12-16',
      lessons: [
        {
          id: 'wed-1',
          subject: 'История',
          room: '102',
          start: '09:00',
          end: '10:30',
        },
      ],
    },
  ],
};

describe('audit: complex schedule with gaps, parallel subgroups and empty days', () => {
  it('handles a gap between the 1st and 3rd lesson', () => {
    const state = resolveScheduleState(week, '2026-12-14T10:40:00');

    expect(state.kind).toBe('break');
    expect(state.subtitle).toBe('10:30 - 11:50');
    expect(state.cards.map((card) => card.lesson?.id)).toEqual([
      'p1',
      'p3a',
      'p3b',
    ]);
    expect(state.cards.map((card) => card.state)).toEqual([
      'past',
      'next',
      'next',
    ]);
  });

  it('labels simultaneous subgroup cards as the same upcoming pair, not as later lessons', () => {
    const state = resolveScheduleState(week, '2026-12-14T10:40:00');
    const props = buildScheduleWidgetProps(state);

    expect(props.cards.map((card) => card.label)).toEqual([
      'ПРОШЛАЯ',
      'СЛЕДУЮЩАЯ',
      'ТА ЖЕ ПАРА',
    ]);
  });

  it('keeps both parallel subgroup lessons as current during the same pair', () => {
    const state = resolveScheduleState(week, '2026-12-14T12:30:00');

    expect(state.kind).toBe('lesson');
    expect(state.title).toBe('Английский язык');
    expect(state.cards.map((card) => card.lesson?.id)).toEqual([
      'p1',
      'p3a',
      'p3b',
    ]);
    expect(state.cards.map((card) => card.state)).toEqual([
      'past',
      'current',
      'current',
    ]);
    expect(state.cards.some((card) => card.state === 'next')).toBe(false);
  });

  it('continues with the next distinct pair after parallel subgroups', () => {
    const state = resolveScheduleState(week, '2026-12-14T13:30:00');

    expect(state.kind).toBe('break');
    expect(state.subtitle).toBe('13:05 - 14:00');
    expect(state.cards.map((card) => card.state)).toEqual([
      'past',
      'next',
      'empty',
    ]);
    expect(state.cards[1].lesson?.id).toBe('p4');
  });

  it('treats an empty day in the middle of the week as a day off and skips it', () => {
    const tuesday = resolveScheduleState(week, '2026-12-15T10:00:00');
    expect(tuesday.kind).toBe('day-off');
    expect(tuesday.nextSchoolDay?.date).toBe('2026-12-16');

    const wednesday = resolveScheduleState(week, '2026-12-16T09:30:00');
    expect(wednesday.kind).toBe('lesson');
    expect(wednesday.title).toBe('История');
  });
});
