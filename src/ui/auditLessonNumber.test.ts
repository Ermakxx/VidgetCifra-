import realWeek from '../__fixtures__/zifra/week-2026-12-14-is-251.json';
import lessonTimesJson from '../__fixtures__/zifra/lesson-times.json';
import type { LessonTimeSlot } from '../parser/scheduleParser';
import {
  parseDayResponse,
  parseWeekResponses,
} from '../parser/scheduleParser';
import { buildWeekViewModel } from './scheduleViewModel';

const times = lessonTimesJson as LessonTimeSlot[];

describe('audit: source lesson numbers for gaps and parallel subgroups', () => {
  it('shows real non-contiguous pair numbers (5 and 6) from the week fixture', () => {
    const week = parseWeekResponses(realWeek, {
      weekStart: '2026-12-14',
      times,
    });
    const view = buildWeekViewModel(week, '2026-12-16T12:00:00');
    const wednesday = view.days.find((day) => day.date === '2026-12-16');

    expect(wednesday?.lessons.map((lesson) => lesson.number)).toEqual([5, 6]);
  });

  it('keeps the same pair number for both parallel subgroups', () => {
    const day = parseDayResponse(
      [
        { number: 3, subject: 'Английский язык', subgroup: '1', room: '203' },
        { number: 3, subject: 'Английский язык', subgroup: '2', room: '204' },
      ],
      { date: '2026-12-14', times },
    );

    expect(day.lessons.map((lesson) => lesson.number)).toEqual([3, 3]);
  });

  it('does not renumber a day whose lessons are 1 and 4 into 1 and 2', () => {
    const day = parseDayResponse(
      [
        { number: 1, subject: 'Первая пара' },
        { number: 4, subject: 'Четвёртая пара' },
      ],
      { date: '2026-12-14', times },
    );
    const view = buildWeekViewModel(
      {
        weekStart: '2026-12-14',
        weekEnd: '2026-12-20',
        days: [day],
      },
      '2026-12-14T09:00:00',
    );

    expect(view.days[0].lessons.map((lesson) => lesson.number)).toEqual([1, 4]);
  });
});
