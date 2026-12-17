import day14 from '../__fixtures__/zifra/day-2026-12-14.json';
import day15 from '../__fixtures__/zifra/day-2026-12-15.json';
import day16 from '../__fixtures__/zifra/day-2026-12-16.json';
import day17 from '../__fixtures__/zifra/day-2026-12-17.json';
import day18 from '../__fixtures__/zifra/day-2026-12-18.json';
import lessonTimesJson from '../__fixtures__/zifra/lesson-times.json';
import unauthorizedJson from '../__fixtures__/zifra/unauthorized.json';
import {
  ScheduleApiError,
  parseDayResponse,
  parseWeekResponses,
  type LessonTimeSlot,
} from './scheduleParser';

const times = lessonTimesJson as LessonTimeSlot[];

describe('Zifra schedule parser (5.3, SPEC.md 3.4/5.2)', () => {
  it('parses a raw array day response into domain lessons with source times', () => {
    const day = parseDayResponse(day14, {
      date: '2026-12-14',
      times,
    });

    expect(day.date).toBe('2026-12-14');
    expect(day.lessons).toHaveLength(4);
    expect(day.lessons.map((lesson) => lesson.subject)).toEqual([
      'Математика',
      'История',
      'Английский язык',
      'Английский язык',
    ]);
    expect(day.lessons[0]).toMatchObject({
      subject: 'Математика',
      room: '101',
      start: '08:30',
      end: '09:45',
    });
    expect(day.lessons[1]).toMatchObject({
      subject: 'История',
      room: '102',
      start: '09:55',
      end: '11:10',
    });
    expect(day.lessons[2].subgroup).toBe('1 подгруппа');
    expect(day.lessons[3].subgroup).toBe('2 подгруппа');
    expect(day.lessons[3].room).toBe('204');
    expect(new Set(day.lessons.map((lesson) => lesson.id)).size).toBe(4);
  });

  it('parses the { lessons: [...] } wrapper and keeps missing room undefined', () => {
    const day = parseDayResponse(day17, {
      date: '2026-12-17',
      times,
    });

    expect(day.lessons).toHaveLength(2);
    expect(day.lessons[0]).toMatchObject({
      subject: 'Базы данных',
      room: '401',
      subgroup: '2 подгруппа',
      start: '08:30',
      end: '09:45',
    });
    expect(day.lessons[1]).toMatchObject({
      subject: 'Физическая культура',
      start: '09:55',
      end: '11:10',
    });
    expect(day.lessons[1].room).toBeUndefined();
    expect(day.lessons[1].subgroup).toBeUndefined();
  });

  it('accepts empty array and { lessons: [] } as an empty day', () => {
    expect(
      parseDayResponse(day16, { date: '2026-12-16', times }),
    ).toEqual({ date: '2026-12-16', lessons: [] });
    expect(
      parseDayResponse({ lessons: [] }, { date: '2026-12-19', times }),
    ).toEqual({ date: '2026-12-19', lessons: [] });
  });

  it('passes distance-learning format through from explicit or remote fields', () => {
    const explicit = parseDayResponse(day15, {
      date: '2026-12-15',
      times,
    });
    expect(explicit.lessons[1].format).toBe('дистанционно');
    expect(explicit.lessons[1].room).toBe('Дистанционно');

    const remote = parseDayResponse(
      [
        {
          number: 1,
          subject: 'Онлайн-практика',
          room: '',
          remote: true,
        },
      ],
      { date: '2026-12-18', times },
    );
    expect(remote.lessons[0].format).toBe('дистанционно');
    expect(remote.lessons[0].room).toBeUndefined();
  });

  it('prefers start/end times from the lesson when the server provides them', () => {
    const day = parseDayResponse(
      [
        {
          number: 1,
          subject: 'Практика',
          startTime: '10:00:00',
          endTime: '11:30:00',
        },
      ],
      { date: '2026-12-18', times },
    );

    expect(day.lessons[0]).toMatchObject({
      subject: 'Практика',
      start: '10:00',
      end: '11:30',
    });
  });

  it('uses the site wording for a missing subject and skips malformed items', () => {
    const day = parseDayResponse(
      [
        null,
        { number: 'bad', subject: 'Не должно попасть' },
        { number: 1, subject: '  ', room: '301' },
      ],
      { date: '2026-12-18', times },
    );

    expect(day.lessons).toHaveLength(1);
    expect(day.lessons[0]).toMatchObject({
      subject: 'Предмет не указан',
      room: '301',
    });
  });

  it('preserves non-numeric subgroup labels and omits empty/zero subgroup', () => {
    const day = parseDayResponse(
      [
        {
          number: 1,
          subject: 'Иностранный язык',
          subgroup: 'подгруппа А',
        },
        {
          number: 2,
          subject: 'Лекция',
          subgroup: '0',
        },
      ],
      { date: '2026-12-18', times },
    );

    expect(day.lessons[0].subgroup).toBe('подгруппа А');
    expect(day.lessons[1].subgroup).toBeUndefined();
  });

  it('throws a typed API error for the real unauthorized response', () => {
    expect(() =>
      parseDayResponse(unauthorizedJson, {
        date: '2026-12-14',
        times,
      }),
    ).toThrow(ScheduleApiError);

    try {
      parseDayResponse(unauthorizedJson, {
        date: '2026-12-14',
        times,
      });
    } catch (error) {
      expect(error).toBeInstanceOf(ScheduleApiError);
      expect((error as ScheduleApiError).apiError).toBe('Не авторизован');
    }
  });

  it('throws when a lesson has no matching time slot', () => {
    expect(() =>
      parseDayResponse(
        [{ number: 9, subject: 'Девятая пара' }],
        { date: '2026-12-14', times },
      ),
    ).toThrow(ScheduleApiError);
  });

  it('combines seven day responses into a full Monday-Sunday week', () => {
    const week = parseWeekResponses(
      [day14, day15, day16, day17, day18, [], []],
      {
        weekStart: '2026-12-14',
        times,
      },
    );

    expect(week.weekStart).toBe('2026-12-14');
    expect(week.weekEnd).toBe('2026-12-20');
    expect(week.days.map((day) => day.date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(week.days.map((day) => day.lessons.length)).toEqual([
      4, 2, 0, 2, 1, 0, 0,
    ]);
  });

  it('rejects a week response with a wrong number of days', () => {
    expect(() =>
      parseWeekResponses([day14, day15], {
        weekStart: '2026-12-14',
        times,
      }),
    ).toThrow(ScheduleApiError);
  });
});
